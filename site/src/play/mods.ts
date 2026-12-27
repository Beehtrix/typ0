import { Runtime, supported } from "../term/host"
import { seed } from "../term/project"

declare const APP_NAME: string
export const defaults = { ice: false, fire: false, night: false, range: false, reinforce: false, wind: false }
export type Rules = typeof defaults
export const keys = Object.keys(defaults) as (keyof Rules)[]
export function parse(value: string): Rules {
  const data = JSON.parse(value)
  if (!data || keys.some((k) => typeof data[k] !== "boolean") || Object.keys(data).length !== keys.length)
    throw Error("Reglas inválidas")
  return data
}

export function change(before: Rules, cmd: string) {
  const s = cmd
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
  if (/reset|default|original|restaura|reinicia/.test(s)) return { ...defaults }
  const result = { ...before }
  let known = false
  for (const phrase of s.split(/,|(?=\b(?:sin|without)\b)|\b(?:y|and|pero|but)\b/)) {
    const on = !/\b(sin|no|quita|quitar|elimina|desactiva|off|disable|remove|without)\b/.test(phrase)
    function match(key: keyof Rules, positive: RegExp, negative: RegExp) {
      if (negative.test(phrase)) {
        result[key] = false
        known = true
      } else if (positive.test(phrase)) {
        result[key] = on
        known = true
      }
    }
    match("ice", /congela|hielo|helad|freeze|ice|frozen|slow|ralentiza/, /deshiela|descongela|derrite|thaw|melt/)
    match("fire", /fuego|incendia|ardiente|flam|fire|burn|explos/, /apaga|extingu/)
    match("night", /anoche|noche|oscure|night|sunset|dark/, /amanec|dia|day|sunrise/)
    match("range", /alcance|lejos|rango|range|further/, /menos alcance|shorter/)
    match(
      "reinforce",
      /refuerz|mas (soldados|arquer|guard)|dobla|duplica|reinforc|more (troops|guards|archers)|double the guard/,
      /retira|menos (soldados|guardias)/,
    )
    match("wind", /viento|tempestad|storm|wind|tormenta|faster/, /calma|calm/)
  }
  if (!known) throw Error("Prueba «más arqueros», «doble alcance» o «viento».")
  return result
}

export const wasm = supported()
  ? WebAssembly.compileStreaming(fetch("/" + APP_NAME + ".wasm")).catch(() => null)
  : Promise.resolve(null)

// A deterministic offline gateway. Only the validated rules enter the edit tool.
export async function write(module: WebAssembly.Module, before: Rules, after: Rules) {
  return parse(await edit(module, "game.json", JSON.stringify(before, null, 2), JSON.stringify(after, null, 2)))
}

export async function edit(
  module: WebAssembly.Module,
  name: string,
  before: string,
  content: string,
  instruction = "",
) {
  const [config, dir] = seed()
  config.data = JSON.stringify({ sandbox: "off", api_key: "offline" })
  const path = dir.path + "/" + name
  let step = 0
  const host = new Runtime(
    { cols: 80, rows: 20, write() {} },
    [config, dir, { kind: 1, path, data: before }],
    () => ({ code: 1, out: "Shell disabled" }),
    async (url, init) => {
      if (!init.body || !url.endsWith("/chat/completions")) return new Response(null, { status: 404 })
      const index = step++
      const done = index >= 2
      const args = index === 0 ? { path: name } : { path: name, old_text: before, new_text: content }
      const call = {
        index: 0,
        id: "mod" + index,
        type: "function",
        function: { name: index === 0 ? "read" : "edit", arguments: JSON.stringify(args) },
      }
      const delta = done ? { content: "OK" } : { tool_calls: [call] }
      const frames = [{ delta }, { delta: {}, finish_reason: done ? "stop" : "tool_calls" }]
      if (done) queueMicrotask(() => host.quit())
      return new Response(
        frames.map((f) => "data: " + JSON.stringify({ choices: [{ index: 0, ...f }] }) + "\n\n").join("") +
          "data: [DONE]\n\n",
      )
    },
  )
  const timer = setTimeout(() => host.quit(), 2500)
  try {
    const request = instruction.replace(/[\x00-\x1f\x7f-\x9f]/g, " ").slice(0, 160)
    host.type("Update " + name + " " + request + "\r")
    const code = await host.start(module)
    const file = host.left?.find((item) => item.path === path)
    if (code !== 0 || file?.data.trim() !== content) throw Error("No se pudo guardar el cambio.")
    return file.data
  } finally {
    clearTimeout(timer)
  }
}
