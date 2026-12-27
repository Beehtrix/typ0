import { background, beam, boat, ports, guard, post, oval, line, tower, type Point } from "./art"
import { defaults, change, parse, keys, wasm, write, type Rules } from "./mods"

const el = <T extends HTMLElement = HTMLButtonElement>(id: string) => document.getElementById(id) as T
const launch = el("launch"),
  hint = el("hint"),
  prompt = el<HTMLInputElement>("prompt"),
  undo = el("undo")
const labels = { ice: "Hielo", fire: "Fuego", night: "Noche", range: "Alcance", reinforce: "Refuerzos", wind: "Viento" }
let rules = { ...defaults }
const history: Rules[] = []
let busy = false,
  notice = 0
const status = el("status")
function message(value: string, error = false) {
  status.textContent = value
  status.classList.toggle("error", error)
  notice = performance.now() + 4500
}
function summary() {
  const active = keys.filter((k) => rules[k]).map((k) => labels[k])
  status.classList.remove("error")
  status.textContent = active.join(" · ") || "Escribe «más arqueros»"
  notice = 0
}
function settings() {
  summary()
  document.querySelector("main")!.className = [rules.night ? "night" : "", rules.ice ? "ice" : ""].join(" ")
  for (const button of mods) button.setAttribute("aria-pressed", String(rules[button.dataset.rule as keyof Rules]))
}
const mods = document.querySelectorAll<HTMLButtonElement>("[data-rule]")
void wasm.then((m) => {
  el("mode").textContent = m ? "WASM · Reglas locales" : "JS · Reglas locales"
})
async function modify(cmd: string, back = false) {
  if (busy) return
  if (!cmd.trim() && !back) {
    prompt.focus()
    return
  }
  busy = true
  undo.disabled = true
  try {
    const next = back ? history.at(-1)! : change(rules, cmd)
    const diff = keys.filter((k) => next[k] !== rules[k])
    if (!diff.length) {
      message("Sin cambios")
      return
    }
    const module = await wasm
    const result = module ? await write(module, rules, next) : next
    if (back) history.pop()
    else {
      history.push(rules)
      if (history.length > 30) history.shift()
    }
    rules = result
    prompt.value = ""
    prompt.blur()
    settings()
    message("✓ game.json  " + diff.map((k) => (rules[k] ? "+" : "−") + labels[k]).join(" "))
    tone(420, 760, 0.18)
  } catch (e) {
    message(e instanceof Error ? e.message : "Revisa la orden", true)
  } finally {
    busy = false
    undo.disabled = !history.length
  }
}
document.querySelector("form")!.onsubmit = (e) => {
  e.preventDefault()
  void modify(prompt.value)
}
undo.onclick = () => void modify("", true)
for (const button of mods)
  button.onclick = () => {
    const key = button.dataset.rule as keyof Rules
    void modify((rules[key] ? "sin " : "") + labels[key])
  }
el("share").onclick = async () => {
  const url = new URL("/play/", location.href)
  url.hash = keys.map((k) => Number(rules[k])).join("")
  try {
    await navigator.clipboard.writeText(url.href)
    message("Enlace con tus reglas copiado")
  } catch {
    message(url.href)
  }
}
if (/^#[01]{6}$/.test(location.hash)) {
  rules = parse(JSON.stringify(Object.fromEntries(keys.map((k, i) => [k, location.hash[i + 1] === "1"]))))
}
settings()

let audio: AudioContext | undefined,
  sound = false
function tone(hz: number, end: number, duration: number) {
  if (!audio || !sound) return
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  osc.type = "triangle"
  osc.frequency.value = hz
  osc.frequency.exponentialRampToValueAtTime(end, t + duration)
  gain.gain.value = 0.1
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(t + duration)
}
function icon(id: string, href: string, title: string) {
  const button = el(id)
  button.querySelector("use")!.setAttribute("href", "#" + href)
  button.setAttribute("aria-label", title)
  button.title = title
}
el("audio").onclick = () => {
  audio ??= new AudioContext()
  void audio.resume()
  sound = !sound
  icon("audio", sound ? "volume" : "mute", sound ? "Silenciar" : "Activar sonido")
  tone(370, 660, 0.18)
}

type Raid = { lane: number; delay: number; stage: number; progress: number; hp: number; max: number; p: Point }
type Effect = { from: Point; to: Point; age: number; kind: "arrow" | "fire" | "splash" | "hit" }
const routes: Point[][] = [
  [[111, 239], [186, 327], ports[0], [370, 377], [500, 372], tower],
  [[881, 234], [818, 342], ports[1], [643, 373], [521, 372], tower],
  [[771, 491], [575, 492], ports[2], [514, 380], tower],
]
const waves = [
  [0, 1, 2],
  [2, 0, 1, 2, 1],
  [1, 0, 2, 0, 1, 2, 0],
]
let mode: "ready" | "battle" | "won" | "lost" = "ready"
let paused = false,
  hp = 5,
  wave = 0,
  selected = 0,
  clock = 0,
  reload = 0,
  cooldown = 0,
  pulse = 0,
  hurt = 0
let squad: Point = ports[0],
  path: Point[] = []
let raids: Raid[] = [],
  effects: Effect[] = []
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

const buttons = ports.map(([x, y], i) => {
  const b = document.createElement("button")
  b.style.left = x / 10 + "%"
  b.style.top = y / 6.3 + "%"
  b.setAttribute("aria-label", "Mover guardia al puesto " + (i + 1))
  const label = document.createElement("span")
  label.textContent = String(i + 1)
  b.append(label)
  el("ports").append(b)
  b.onclick = () => order(i)
  return b
})
function order(i: number) {
  if (mode === "lost" || mode === "won" || selected === i) return
  selected = i
  if (mode === "ready") {
    squad = ports[i]
    path = []
  } else {
    const via: Point = [508, 369]
    path = Math.abs(squad[0] - ports[i][0]) > 280 ? [via, ports[i]] : [ports[i]]
  }
  tone(420, 630, 0.09)
  controls()
}
function prepare(n: number) {
  wave = n
  mode = "ready"
  paused = false
  reload = cooldown = pulse = hurt = 0
  effects = []
  path = []
  selected = waves[n][0]
  squad = ports[selected]
  raids = waves[n].map((lane, i) => {
    const max = 4 + n + (i >= 5 ? 1 : 0)
    return { lane, delay: i * [4.5, 3.7, 3.1][n], stage: 0, progress: 0, hp: max, max, p: routes[lane][0] }
  })
  controls()
}
function visible(r: Raid) {
  if (r.stage > 0) return true
  return raids.find((other) => other.lane === r.lane && other.stage === 0) === r
}
function controls() {
  const finished = mode === "lost" || mode === "won"
  el("hp").textContent = hp + " / 5"
  el("wave").textContent =
    mode === "won" ? "Faro a salvo" : mode === "lost" ? "Faro destruido" : "Oleada " + (wave + 1) + " de 3"
  el("toggle").disabled = mode !== "battle"
  icon("toggle", paused ? "play" : "pause", paused ? "Continuar" : "Pausa")
  buttons.forEach((b, i) => {
    b.setAttribute("aria-pressed", String(i === selected))
    b.disabled = finished
  })
  launch.title = ""
  launch.disabled = false
  if (finished) {
    hint.textContent = mode === "won" ? "Victoria · Has defendido el faro" : "El faro se ha apagado"
    launch.textContent = "Volver a jugar"
  } else if (mode === "ready") {
    hint.textContent = wave === 0 ? "Elige un puesto para tu guardia" : "Oleada superada · Reubica tu guardia"
    launch.textContent = "Iniciar oleada " + (wave + 1)
  } else if (paused) {
    hint.textContent = "En pausa · Puedes dar órdenes"
    launch.textContent = "Continuar"
  } else {
    const first = raids[0]
    hint.textContent =
      document.activeElement === prompt
        ? "Tiempo detenido mientras escribes"
        : first
          ? "Mueve la guardia · Ataque en " + (first.lane + 1) + " · Quedan " + raids.length
          : ""
    launch.disabled = cooldown > 0
    launch.textContent = cooldown > 0 ? "Destello en " + Math.ceil(cooldown) + " s" : "Destello del faro"
    launch.title = "Daña a todos los atacantes visibles"
  }
}
function destroy(r: Raid) {
  effects.push({ from: r.p, to: r.p, age: 0, kind: r.stage ? "hit" : "splash" })
  raids.splice(raids.indexOf(r), 1)
  tone(150, 45, 0.3)
}
function damage(r: Raid, n: number) {
  r.hp -= n
  if (r.hp <= 0) destroy(r)
}
function toggle() {
  if (mode !== "battle") return
  paused = !paused
  controls()
}
function action() {
  if (mode === "won" || mode === "lost") {
    hp = 5
    prepare(0)
    return
  }
  if (mode === "ready") {
    mode = "battle"
    tone(190, 370, 0.5)
  } else if (paused) {
    toggle()
    return
  } else if (cooldown <= 0) {
    pulse = 0.8
    cooldown = 12
    tone(180, 840, 0.65)
    for (const r of raids.filter(visible)) damage(r, 2)
  }
  controls()
}
prompt.onfocus = () => controls()
prompt.onblur = () => controls()
launch.onclick = action
el("toggle").onclick = toggle
el("reset").onclick = () => {
  hp = 5
  prepare(0)
}
window.addEventListener("keydown", (e) => {
  if (e.target === prompt || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (/^[123]$/.test(e.key)) order(Number(e.key) - 1)
  if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    action()
  }
  if (e.code === "KeyP" || e.key === "Escape") toggle()
})
document.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "battle" && !paused) toggle()
})

function advance(dt: number) {
  const speed = rules.wind ? 1.5 : 1
  reload -= dt
  const was = Math.ceil(cooldown)
  cooldown = Math.max(0, cooldown - dt)
  if (was !== Math.ceil(cooldown)) controls()
  pulse = Math.max(0, pulse - dt)
  hurt = Math.max(0, hurt - dt)
  if (path.length) {
    const d = distance(squad, path[0])
    if (d <= dt * 175) squad = path.shift()!
    else squad = mix(squad, path[0], (dt * 175) / d)
  }
  const count = raids.length
  let target: Raid | undefined
  for (const r of raids.slice()) {
    if (r.delay > 0) {
      r.delay -= dt
      continue
    }
    if (!visible(r)) continue
    const route = routes[r.lane],
      a = route[r.stage],
      b = route[r.stage + 1]
    r.progress +=
      r.stage === 0
        ? (dt * speed * (rules.ice ? 0.36 : 1)) / (5.2 - wave * 0.48)
        : (dt * (32 + wave * 5)) / distance(a, b)
    r.p = mix(a, b, Math.min(1, r.progress))
    if (r.progress >= 1) {
      r.progress = 0
      r.stage++
      if (r.stage >= route.length - 1) {
        hp--
        hurt = 0.45
        destroy(r)
        controls()
        if (hp === 0) {
          mode = "lost"
          controls()
          return
        }
        continue
      }
    }
    if (!path.length && distance(squad, r.p) < (rules.range ? 289 : 151) && !target) target = r
  }
  if (target && reload <= 0) {
    reload = rules.reinforce ? 0.27 : 0.54
    effects.push({ from: squad, to: target.p, age: 0, kind: rules.fire ? "fire" : "arrow" })
    tone(760, 280, 0.065)
    damage(target, rules.fire ? 2 : 1)
  }
  if (!raids.length) {
    if (wave === waves.length - 1) {
      mode = "won"
      controls()
      tone(330, 760, 0.55)
    } else prepare(wave + 1)
    return
  }
  if (count !== raids.length) controls()
}
function draw(dt: number) {
  if (!paused) clock += dt
  if (mode === "battle" && !paused && document.activeElement !== prompt) advance(dt)
  background(clock, rules)
  if (hp > 0) beam(clock * 0.46, rules.night)
  for (let i = 0; i < 3; i++) post(ports[i], selected === i, clock)
  for (const r of raids) {
    if (r.stage === 0) {
      if (!visible(r)) continue
      const end = routes[r.lane][1]
      for (let i = 1; i < 9; i++) {
        const p = mix(r.p, end, ((i + clock) % 9) / 9)
        oval(...p, 2, 1.5, "#fff6dcde")
      }
      boat(...r.p, r.lane === 0 ? 1 : -1, clock, r.hp, r.max)
    } else {
      for (let j = 0; j < Math.ceil(r.hp / 2); j++)
        guard(r.p[0] + j * 10 - 7, r.p[1] + (j % 2) * 7 + Math.sin(clock * 15 + j) * 2, true, clock)
      const [x, y] = r.p
      line(
        [
          [x - 15, y - 27],
          [x + 15, y - 27],
        ],
        "#503434",
        4,
      )
      line(
        [
          [x - 15, y - 27],
          [x - 15 + (30 * r.hp) / r.max, y - 27],
        ],
        "#f36948",
        4,
      )
    }
  }
  const columns = rules.reinforce ? 4 : 3
  for (let i = 0; i < (rules.reinforce ? 8 : 5); i++) {
    const dx = i % columns,
      dy = Math.floor(i / columns)
    guard(
      squad[0] + (dx - (columns - 1) / 2) * 13 + dy * 5,
      squad[1] + dy * 10 + (path.length ? Math.sin(clock * 13 + i) * 3 : 0),
      false,
      clock,
    )
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const fx = effects[i]
    if (!paused && document.activeElement !== prompt) fx.age += dt
    const t = fx.age / 0.34
    if (t > 1) {
      effects.splice(i, 1)
      continue
    }
    if (fx.kind === "arrow" || fx.kind === "fire") {
      const arc = (n: number): Point => {
        const [x, y] = mix(fx.from, fx.to, n)
        return [x, y - 12 - 140 * n * (1 - n)]
      }
      line([arc(Math.max(t - 0.15, 0)), arc(t)], fx.kind === "fire" ? "#ff5b1b" : "#2c2723", fx.kind === "fire" ? 5 : 2)
      oval(...arc(t), 2, 2, "#fff6c8")
    } else {
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        oval(
          fx.to[0] + Math.cos(a) * t * 36,
          fx.to[1] + Math.sin(a) * t * 20 - 60 * t * (1 - t),
          4 * (1 - t),
          6 * (1 - t),
          fx.kind === "hit" ? "#faaf4d" : "#fff",
        )
      }
    }
  }
  if (pulse > 0) oval(490, 300, 550 * (1 - pulse), 300 * (1 - pulse), "#fffede2a", "#fff7b6", pulse * 10)
  if (hurt > 0) oval(...tower, 41, 22, "#f03b3060", "#feb446", 4)
  if (notice && performance.now() > notice) summary()
}
let last = 0
function frame(now: number) {
  if (now - last >= 1000 / (mode === "battle" && !paused ? 60 : 30) - 1) {
    draw(Math.min((now - last) / 1000, 0.066))
    last = now
  }
  requestAnimationFrame(frame)
}
prepare(0)
requestAnimationFrame(frame)
