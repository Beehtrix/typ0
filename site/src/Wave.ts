export const commands = " /help /diff /undo /redo /sandbox --mode ask git status git diff blood check blood build --release blood test race --check read edit write grep glob shell /model /connect ask --json /resume /compact /fork git add git commit "

const footer = " git clone git switch -c fix /help /model /diff /undo /redo /compact /fork git status git add git commit git push gh pr create gh pr review gh pr merge "

export const crest = (x: number) => Math.round(9*Math.sin(2*Math.PI*x/400))

export function wave(canvas: HTMLCanvasElement) {
  const text = canvas.closest("footer") ? footer : commands
  const style = getComputedStyle(canvas)
  const red = style.getPropertyValue("--bs-red")
  const shadow = style.getPropertyValue("--bs-red-shadow")
  const ctx = canvas.getContext("2d")
  const texture = document.createElement("canvas"), ink = texture.getContext("2d")
  if (!ctx || !ink) return
  const tags = Array.from(canvas.parentElement!.querySelectorAll("a"))
  const still = matchMedia("(prefers-reduced-motion: reduce)")
  let width = 0, height = 0, visible = false, frame = 0, last = 0, time = 0
  let pointer = 0, depth = 0, over = false

  function offset(x: number) {
    const u = x / Math.min(1200, width * 1.6)
    const swell = Math.sin(7 * u + time) * 16 + Math.sin(15 * u - time * 1.2) * 8
      + Math.sin(34 * u + time) * 3 + Math.sin(80 * u - time * 2) * 1.5
    const d = (x - pointer) / Math.min(72, width * .13)
    return swell * Math.min(1, width / 720) + depth * Math.exp(-d * d)
  }

  const paint = () => {
    if (!width || !height) return
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(texture, 0, 0, width, height)
    const rise = Math.min(1, time / .65)
    const motion = rise * rise * (3 - 2 * rise)
    for (let x = 0; x < width; x += 8) {
      const rest = motion < 1 ? crest(x) : 0
      const y = Math.round(height * .38 + rest * (1 - motion) + offset(x) * motion)
      ctx.clearRect(x, 0, 8, y + 26)
      ctx.fillStyle = red
      ctx.fillRect(x, y, 7, 16)
      ctx.fillStyle = shadow
      ctx.fillRect(x, y + 17, 7, 9)
    }
    tags.forEach((tag, i) => {
      if (tag.matches(":hover, :focus-visible")) return
      const x = width * (i + .5) / tags.length
      const tilt = Math.max(-3, Math.min(3, (offset(x + 35) - offset(x - 35)) * .35))
      tag.style.transform = `translateY(${offset(x) * motion}px) rotate(${tilt * motion}deg)`
    })
  }

  // Typeset once per size, then cut the crest out of the cached rows.
  const resize = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(2, devicePixelRatio)
    canvas.width = texture.width = Math.round(width * ratio)
    canvas.height = texture.height = Math.round(height * ratio)
    ctx.scale(ratio, ratio)
    ink.scale(ratio, ratio)
    ink.font = '700 13px "OpenMono Kinky", monospace'
    const fade = ink.createLinearGradient(0, height * .4, 0, height)
    fade.addColorStop(0, red)
    fade.addColorStop(1, "#280f16")
    ink.fillStyle = fade
    const period = ink.measureText(text).width
    const row = text.repeat(1 + Math.ceil(width / period))
    const baseline = Math.round(height*.38)+16
    for (let i = 0; baseline+i*15 < height+15; i++) ink.fillText(row, -Math.round(i * 173 % period), baseline+i*15)
    paint()
    canvas.parentElement!.querySelector(".crest")?.remove()
  }
  const tick = (now: number) => {
    if (now - last >= 32) {
      const dt = last ? Math.min(.06, (now - last) / 1000) : 0
      last = now
      time += dt * .85
      depth += ((over ? 48 : 0) - depth) * dt * 9
      paint()
    }
    frame = requestAnimationFrame(tick)
  }
  const play = () => {
    cancelAnimationFrame(frame)
    if (visible && !still.matches) frame = requestAnimationFrame(tick)
    else if (visible) { depth = 0; paint() }
  }
  const ripple = (e: PointerEvent) => {
    if (still.matches) return
    pointer = e.offsetX
    over = true
  }
  const leave = () => { over = false }
  if (!canvas.closest("footer")) resize()
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && (width !== canvas.clientWidth || height !== canvas.clientHeight)) resize()
    play()
  })
  const size = new ResizeObserver(() => { if (visible && (width !== canvas.clientWidth || height !== canvas.clientHeight)) resize() })
  view.observe(canvas)
  size.observe(canvas)
  document.fonts.ready.then(() => { if (width) resize() })
  still.addEventListener("change", play)
  canvas.addEventListener("pointermove", ripple)
  canvas.addEventListener("pointerdown", ripple)
  canvas.addEventListener("pointerleave", leave)
}
