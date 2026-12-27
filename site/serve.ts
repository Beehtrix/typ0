// Serves dist/ with the headers from vercel.json, so the content policy is tested here too.
import { mkdir, writeFile } from "node:fs/promises"
import { handle } from "./api/remix"

const folder = ".vercel/sonda-local"
const local = {
  async put(id: string, bytes: Uint8Array) {
    await mkdir(folder, {recursive:true})
    await writeFile(folder + "/" + id, bytes, {flag:"wx", mode:0o600})
  },
  async get(id: string) {
    const file = Bun.file(folder + "/" + id)
    return await file.exists() ? file.bytes() : null
  },
}
const rules = (await Bun.file("vercel.json").json()).headers as { source: string; headers: { key: string; value: string }[] }[]
const server = Bun.serve({
  port: Number(process.env.PORT ?? 4173), hostname: "127.0.0.1",
  async fetch(req) {
    const path = new URL(req.url).pathname
    const headers = Object.fromEntries(rules.filter(r => new RegExp(`^${r.source}$`).test(path)).flatMap(r => r.headers.map(h => [h.key, h.value])))
    if (path === "/api/remix" || path.startsWith("/r/")) {
      const response = await handle(req, local)
      for (const [name,value] of Object.entries(headers)) response.headers.set(name,value)
      return response
    }
    const file = Bun.file("dist" + (path.endsWith("/") ? path + "index.html" : path))
    return await file.exists() ? new Response(file, { headers }) : new Response("not found\n", { status: 404 })
  },
})
console.log(server.url.href)
export {}
