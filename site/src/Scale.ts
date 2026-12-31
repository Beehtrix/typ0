import { advance } from "./blood/Spring"

/** The largest pitch at which n squares fit in w by h. */
function pitch(n: number, w: number, h: number) {
  let p = Math.sqrt(w * h / n)
  while (Math.floor(w / p) * Math.floor(h / p) < n) p *= .995
  return Math.min(p, 26)
}

export function scale(canvas: HTMLCanvasElement) {
  const red = getComputedStyle(canvas).getPropertyValue("--bs-red")
  const mine = Number(canvas.dataset.mine)
  const section = canvas.closest("section")!
  const stamp = section.querySelector<HTMLElement>(".speed-stamp")!
  let goal = Number(section.querySelector<HTMLElement>("[data-count]")!.dataset.count)
  const c = canvas.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)")
  // The count moves on a log scale, so every zoom takes the same time.
  let x = Math.log(goal), v = 0, raf = 0, last = 0
  const paint = () => {
    const dpr = devicePixelRatio, w = canvas.clientWidth, h = canvas.clientHeight, n = Math.exp(x)
    if (!w || !h) return
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const p = pitch(n, w, h), cols = Math.floor(w / p), side = Math.min(8, cols), size = p * .68
    // Ours is the block in the corner. The others fill the rest of each row.
    const ours = (i: number) => { const col = i % cols, row = Math.floor(i / cols); return col < side && row * side + col < mine }
    for (let i = 0, total = Math.round(n); i < total; i++) {
      const col = i % cols, row = Math.floor(i / cols), own = ours(i)
      c.fillStyle = own ? red : (col + row) % 2 ? "#45423d" : "#5b5750"
      c.fillRect(col * p, row * p, size, size)
    }
  }
  const tick = (now: number) => {
    const to = Math.log(goal)
    const next = advance(x, v, to, Math.min(.032, (now - last) / 1000), .55)
    last = now
    const done = still.matches || Math.abs(next.x - to) < .0005 && Math.abs(next.v) < .005
    x = done ? to : next.x; v = done ? 0 : next.v
    paint()
    raf = done ? 0 : requestAnimationFrame(tick)
  }
  const size = new ResizeObserver(paint)
  const view = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      size.observe(canvas)
      view.disconnect()
    }
  }, { rootMargin: "300px" })
  view.observe(canvas)
  return (tab: HTMLElement) => {
    goal = Number(tab.dataset.count)
    stamp.textContent = tab.dataset.share!
    stamp.nextElementSibling!.textContent = tab.dataset.note!
    canvas.setAttribute("aria-label", `${mine} red squares out of ${goal} for ${tab.textContent}`)
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
  }
}
