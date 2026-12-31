import { Terminal } from "@xterm/xterm"
import { FitAddon } from "@xterm/addon-fit"
import { EV, Host } from "./term/host"

const SPAN = 12_000 // ms of history in the trace
const LANES = [["keys", EV.stdin], ["model", EV.net], ["shell", EV.proc], ["timer", 0]] as const
type Wake = { at: number; events: number }

function trace(wakes: Wake[], red: string) {
  const canvas = document.querySelector<HTMLCanvasElement>(".trace canvas")!, c = canvas.getContext("2d")!
  let raf = 0, last = 0, visible = false
  const draw = (now: number) => {
    raf = visible ? requestAnimationFrame(draw) : 0
    if (now - last < 32) return
    last = now
    const dpr = devicePixelRatio, w = canvas.clientWidth, h = canvas.clientHeight, row = h / LANES.length
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr) }
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, w, h)
    while (wakes[0] && now - wakes[0].at > SPAN) wakes.shift()
    c.fillStyle = "#24221f"
    for (let i = 0; i < LANES.length; i++) for (let x = i % 2 * 3; x < w; x += 6) c.fillRect(x, row * (i + .5) - .5, 1, 1)
    for (const { at, events } of wakes) LANES.forEach(([, bit], i) => {
      if (bit ? !(events & bit) : events) return
      c.fillStyle = bit ? red : "#77736c"
      c.fillRect(Math.round(w - (now - at) / SPAN * w), row * i + 3, 2, row - 6)
    })
  }
  const io = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(draw) })
  io.observe(canvas)
}

export function start(box: HTMLElement, module: WebAssembly.Module, tick: () => void) {
  const screen = box.querySelector<HTMLElement>(".term-screen")!
  const red = getComputedStyle(box).getPropertyValue("--bs-red").trim()
  const theme = { background: "#0c0c0c", foreground: "#e3e1dd", cursor: red, selectionBackground: red + "66" }
  let host: Host | undefined
  const term = new Terminal({
    fontFamily: '"Open Mono", Menlo, monospace', fontSize: innerWidth < 560 ? 11 : 14, lineHeight: 1.25, convertEol: true, scrollback: 2000,
    cursorBlink: true, cursorInactiveStyle: "outline", fontWeightBold: "700",
    theme,
  })
  const fit = new FitAddon()
  term.loadAddon(fit)
  screen.replaceChildren()
  term.open(screen)
  fit.fit()
  // The wheel scrolls the page until the reader has clicked into the terminal.
  let clicked = false
  const click = (e: PointerEvent) => { clicked = box.contains(e.target as Node) }
  addEventListener("pointerdown", click)
  term.attachCustomWheelEventHandler(() => clicked)
  // A direct link can start the program before the browser scrolls to its anchor.
  let visible = false
  new IntersectionObserver(([entry]) => {
    if (visible && !entry.isIntersecting && screen.contains(document.activeElement)) term.blur()
    visible = entry.isIntersecting
  }).observe(box)
  // The program keeps its input on the last rows, so the text above has to move with the bottom edge.
  const below = () => term.rows - 1 - term.buffer.active.cursorY
  const size = new ResizeObserver(() => {
    const old = below(), { cols, rows } = term
    fit.fit()
    if (cols === term.cols && rows === term.rows) return
    const gap = below() - old
    term.write(gap > 0 ? `\x1b7\x1b[${gap}T\x1b8` : `\x1b7\x1b[${term.rows};1H${"\n".repeat(-gap)}\x1b8`)
    host?.resize()
  })
  size.observe(screen)

  // /copy
  term.parser.registerOscHandler(52, data => {
    const text = new TextDecoder().decode(Uint8Array.from(atob(data.slice(data.indexOf(";") + 1)), c => c.charCodeAt(0)))
    void navigator.clipboard?.writeText(text).catch(() => {})
    return true
  })
  // /theme. Rows from before keep the colors they were written in, so on another ground those that got too pale are corrected.
  term.parser.registerOscHandler(10, data => {
    const [foreground, background, cursor] = data.split(";")
    if (!background || !cursor) return false
    term.options.theme = { ...theme, foreground, background, cursor, selectionBackground: cursor + "66" }
    term.options.minimumContrastRatio = background === theme.background ? 1 : 3
    box.style.setProperty("--ground", background)
    return true
  })
  let ended: (() => void) | null = null
  // A sample must never submit a prompt the visitor has started typing.
  let interactive = false
  term.onData(data => {
    // xterm reports focus and background color before the first keystroke.
    if (!interactive && data !== "\x1b[I" && data !== "\x1b[O" && !data.startsWith("\x1b]11;rgb:")) {
      interactive = true
      document.querySelectorAll<HTMLButtonElement>(".sample").forEach(b => b.disabled = true)
    }
    if (ended) { ended(); return }
    if (data.length === 1 || data === "\x7f") tick()
    host?.type(data)
  })
  const wakes: Wake[] = []
  trace(wakes, red)
  async function run() {
    while (true) {
      const next: Host = new Host(term, host?.left)
      next.onWake = events => {
        const at = performance.now()
        while (wakes.length && at - wakes[0].at > SPAN) wakes.shift()
        wakes.push({ at, events })
      }
      host = next
      await next.start(module).catch(e => {
        console.error(e)
        term.write("\n\x1b[31mthe program stopped, and that is our fault\x1b[0m\n")
      })
      term.write("\n\x1b[90mpress any key to start again\x1b[0m\n")
      await new Promise<void>(done => { ended = done })
      ended = null
      term.reset()
    }
  }
  void run()
  box.dataset.state = "live"
  return (command?: string) => {
    term.focus()
    if (command && !interactive) host?.type(command + "\r")
  }
}
