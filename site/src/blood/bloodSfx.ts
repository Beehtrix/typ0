type SfxKind = "tab" | "copy" | "drop" | "tick"

const BANK = 4

interface BloodSfxWasm {
  memory: WebAssembly.Memory
  blood_alloc: (size: number, align: number) => number
  blood_free: (ptr: number, size: number) => void
  blood_sfx_render: (ptr: number, len: number, sr: number, kindBank: number, pitch: number, seed: number) => number
}

const MUTE_KEY = "sfx-muted"
const KIND_ID: Record<SfxKind, number> = { tab: 0, copy: 1, drop: 2, tick: 3 }
const KIND_SEC: Record<SfxKind, number> = { tab: 0.078, copy: 0.142, drop: 0.142, tick: 0.056 }
const BASS_PEAK: Record<SfxKind, number> = { tab: 0.29, copy: 0.42, drop: 0.34, tick: 0.22 }

const SYNTH_PITCHES = [0.8909, 1.0, 1.1225, 1.1892, 1.3348, 1.4983, 1.0, 1.1892] as const
const SEEDS = [0.4173, 0.2917, 0.6341, 0.7823, 0.3519, 0.5629, 0.8191, 0.2387] as const

let wasmPromise: Promise<BloodSfxWasm | null> | null = null
let wasmReady: BloodSfxWasm | null = null
let ctx: AudioContext | null = null
const cache = new Map<string, AudioBuffer>()
const lastByKind: Record<SfxKind, number> = { tab: 0, copy: 0, drop: 0, tick: 0 }
let rr = 0

let muted = false
if (typeof window !== "undefined") {
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1"
  } catch {}
}

export function isSfxMuted(): boolean { return muted }

export function toggleSfxMuted(): boolean {
  muted = !muted
  try { window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0") } catch {}
  if (!muted) playSfx("tab", 2)
  return muted
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
}

function ensureWasm(): Promise<BloodSfxWasm | null> {
  if (wasmReady) return Promise.resolve(wasmReady)
  if (!wasmPromise) {
    wasmPromise = (async () => {
      try {
        const res = await fetch("./wasm/blood_sfx.wasm")
        if (!res.ok) return null
        const { instance } = await WebAssembly.instantiateStreaming(res, {})
        const exp = instance.exports as unknown as BloodSfxWasm
        if (typeof exp.blood_sfx_render !== "function") return null
        wasmReady = exp
        return exp
      } catch {
        return null
      }
    })()
  }
  return wasmPromise
}

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    try { ctx = new Ctor() } catch { return null }
  }
  return ctx
}

function bufferFor(w: BloodSfxWasm, ac: AudioContext, kind: SfxKind, variant: number): AudioBuffer {
  const key = `${kind}:${variant}`
  const hit = cache.get(key)
  if (hit) return hit
  const sr = ac.sampleRate || 48000
  const frames = Math.max(256, Math.round(sr * KIND_SEC[kind]))
  const bytes = frames * 4
  const ptr = w.blood_alloc(bytes, 4)
  const pitch = SYNTH_PITCHES[variant % SYNTH_PITCHES.length]!
  w.blood_sfx_render(ptr, frames, sr, (BANK << 3) | KIND_ID[kind], pitch, SEEDS[variant % SEEDS.length]!)
  const raw = new Float32Array(w.memory.buffer, ptr, frames)
  let maxAbs = 0
  for (let i = 0; i < frames; i++) {
    const a = Math.abs(raw[i]!)
    if (a > maxAbs) maxAbs = a
  }
  const targetPeak = BASS_PEAK[kind]
  const scale = maxAbs > 1e-5 ? targetPeak / maxAbs : 1
  const pcm = new Float32Array(frames)
  for (let i = 0; i < frames; i++) pcm[i] = raw[i]! * scale
  w.blood_free(ptr, bytes)
  const buf = ac.createBuffer(1, frames, sr)
  buf.copyToChannel(pcm, 0)
  cache.set(key, buf)
  return buf
}

function fire(w: BloodSfxWasm, ac: AudioContext, kind: SfxKind, variant: number) {
  const start = () => {
    const buf = bufferFor(w, ac, kind, variant)
    const src = ac.createBufferSource()
    src.buffer = buf
    src.connect(ac.destination)
    src.start()
  }
  if (ac.state === "suspended") {
    void ac.resume().then(start).catch(() => {})
  } else {
    start()
  }
}

export function playSfx(kind: SfxKind, index?: number): void {
  if (typeof window === "undefined" || muted || reducedMotion()) return
  const now = performance.now()
  if (now - lastByKind[kind] < (kind === "tick" ? 60 : 16)) return
  lastByKind[kind] = now
  const ac = ensureCtx()
  if (!ac) return
  // Safari and iOS only start audio inside the gesture that asked for it: resume now, before
  // the wasm module resolves, so the first click of a visit is never swallowed.
  if (ac.state !== "running") void ac.resume().catch(() => {})
  const variant = index !== undefined ? Math.abs(index) & 7 : (++rr & 7)
  if (wasmReady) {
    fire(wasmReady, ac, kind, variant)
    return
  }
  void ensureWasm().then(w => { if (w && !muted) fire(w, ac, kind, variant) })
}

export function drop() {
  if (ctx?.state === "running") playSfx("drop")
}

export function clicks() {
  document.addEventListener("click", e => {
    if (!(e.target instanceof Element)) return
    const hit = e.target.closest("button,a")
    if (hit && !hit.matches(".bs-command,button.bs-corner-btn,:disabled")) {
      playSfx(hit.matches("[role=tab]") ? "tab" : "tick")
    }
  })
}
