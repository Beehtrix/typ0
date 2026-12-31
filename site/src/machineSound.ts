import { friction, soundContext } from "./blood/bloodSfx"

// The fan, the static in the tube and the air intake share a release envelope.
export function machineSound(hold: number) {
  const ac = soundContext()
  if (!ac) return {start() {}, stop() {}}
  const bus = ac.createGain()
  bus.connect(ac.destination)
  const at = ac.currentTime, open = at + hold
  const fan = friction(ac, bus, 82, 3)
  fan.frequency.setValueAtTime(82, at)
  fan.frequency.linearRampToValueAtTime(167, open)
  fan.frequency.exponentialRampToValueAtTime(79, open+.7)
  fan.level.setValueAtTime(0, at)
  fan.level.linearRampToValueAtTime(.58, at+hold*.23)
  fan.level.linearRampToValueAtTime(1.6, open)
  fan.level.linearRampToValueAtTime(.86, open+.68)

  const staticAir = friction(ac, bus, 3300, .85)
  staticAir.level.setValueAtTime(0, at)
  for (const t of [.9, 2.1, 2.16, 3.34, 3.51, 4.18, 4.91, 5.02]) {
    const crackle = at + t*hold/6
    staticAir.level.setValueAtTime(0, crackle)
    staticAir.level.linearRampToValueAtTime(.045, crackle+.006)
    staticAir.level.exponentialRampToValueAtTime(.0001, crackle+.045)
  }
  staticAir.frequency.setValueAtTime(2800,open-hold*.13)
  staticAir.frequency.exponentialRampToValueAtTime(390,open+.43)
  staticAir.level.linearRampToValueAtTime(.24,open)
  staticAir.level.linearRampToValueAtTime(0,open+.48)

  const intake = friction(ac, bus, 640, .6)
  intake.level.setValueAtTime(0,open-hold*.04)
  intake.level.linearRampToValueAtTime(.7,open+.19)
  intake.level.exponentialRampToValueAtTime(.18,open+.96)
  intake.frequency.setValueAtTime(640,open)
  intake.frequency.exponentialRampToValueAtTime(170,open+.9)
  // Individual eddies taper off after the final strips disappear.
  for (const t of [1.71, 2.22, 2.66, 3.16, 3.93, 4.62, 5.15, 5.99, 6.9, 7.8, 8.16]) {
    intake.level.linearRampToValueAtTime(.15,open+t-.22)
    intake.level.linearRampToValueAtTime(.27,open+t)
    intake.level.exponentialRampToValueAtTime(.15,open+t+.12)
  }
  intake.level.linearRampToValueAtTime(.065, open+9)
  intake.frequency.setValueAtTime(170,open+10.85)
  intake.frequency.exponentialRampToValueAtTime(1280,open+12.6)
  intake.frequency.exponentialRampToValueAtTime(125,open+13.9)
  intake.level.linearRampToValueAtTime(.34,open+12.5)
  intake.level.exponentialRampToValueAtTime(.001,open+14)
  fan.level.setValueAtTime(.86,open+13)
  fan.level.linearRampToValueAtTime(0,open+14.26)
  const flutter = ac.createOscillator(), depth = ac.createGain()
  flutter.frequency.value = 1.85
  depth.gain.value = 65
  flutter.connect(depth).connect(intake.frequency)
  const sources = [fan.source,staticAir.source,intake.source,flutter]
  for (const source of sources) source.start()
  let drums: BiquadFilterNode | undefined
  return {
    start() {
      drums = rhythm(ac,bus,ac.currentTime)
    },
    stop() {
      const now = ac.currentTime
      bus.gain.setValueAtTime(1,now)
      bus.gain.exponentialRampToValueAtTime(.0001,now+.38)
      for (const source of sources) source.stop(now+.4)
      fan.source.onended = () => { drums?.disconnect(); bus.disconnect() }
    },
  }
}

// One bar of percussion lasts two seconds. Synthesize the drum heads once per run.
export const beat = .5
function rhythm(ac: AudioContext, bus: GainNode, start: number) {
  const hit = (duration: number, hz: number, snap: number, decay: number, wire: number) => {
    const b = ac.createBuffer(1, Math.round(ac.sampleRate*duration), ac.sampleRate)
    const pcm = b.getChannelData(0)
    let phase = 0, previous = 0
    for (let i=0; i<pcm.length; i++) {
      const t = i/ac.sampleRate
      const noise = Math.random()*2-1
      phase += 2*Math.PI*(hz+snap*Math.exp(-t*49))/ac.sampleRate
      const skin = hz ? Math.sin(phase)*Math.exp(-decay*t) : 0
      const hiss = (noise-previous)*wire*Math.exp(-t*(hz===50 ? 240 : decay*.7))
      pcm[i] = Math.min(1,t*1800)*(1-t/duration)*Math.tanh(skin*1.45+hiss)
      previous = noise
    }
    return b
  }
  const kick = hit(.41,50,139,9,.25)
  const rim = hit(.23,173,92,26,.8)
  const hat = hit(.09,0,0,53,1)
  const drums = ac.createBiquadFilter()
  drums.frequency.setValueAtTime(960,start)
  drums.frequency.exponentialRampToValueAtTime(8300,start+8)
  drums.frequency.exponentialRampToValueAtTime(500,start+14)
  drums.connect(bus)
  const play = (sample: AudioBuffer, step: number, volume: number) => {
    const src = ac.createBufferSource(), gain = ac.createGain()
    src.buffer = sample
    gain.gain.value = volume
    src.connect(gain).connect(drums)
    src.start(start+step*beat/4)
  }
  for (let bar=0; bar<7; bar++) {
    const base = bar*16
    for (const step of [0,4,8,12]) {
      play(kick,base+step,step ? .19 : .24)
      if (bar>0 && step%8===4) play(rim,base+step+.06,.09)
      if (bar>0) play(hat,base+step+2,.048)
      if (bar>2) play(hat,base+step+3.12,.018)
    }
    if (bar%2) play(kick,base+14,.12)
  }
  play(kick,112,.29)
  return drums
}
