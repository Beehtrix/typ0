import { friction, soundContext } from "./blood/bloodSfx"

// The fan, the static in the tube and the air intake share a release envelope.
export function machineSound(hold: number) {
  const ac = soundContext()
  if (!ac) return {start() {}, stop() {}}
  const bus = ac.createGain()
  bus.connect(ac.destination)
  const at = ac.currentTime, open = at + hold
  const air = ac.createGain()
  air.gain.value = .56
  air.connect(bus)
  const fan = friction(ac, air, 82, 3)
  fan.frequency.setValueAtTime(82, at)
  fan.frequency.linearRampToValueAtTime(167, open)
  fan.frequency.exponentialRampToValueAtTime(79, open+.7)
  fan.level.setValueAtTime(0, at)
  fan.level.linearRampToValueAtTime(.58, at+hold*.23)
  fan.level.linearRampToValueAtTime(1.6, open)
  fan.level.linearRampToValueAtTime(.86, open+.68)

  const staticAir = friction(ac, air, 3300, .85)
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

  const intake = friction(ac, air, 640, .6)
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
  const drums = rhythm(ac,bus,open)
  return {
    start: drums.drop,
    stop() {
      const now = ac.currentTime
      bus.gain.setValueAtTime(1,now)
      bus.gain.exponentialRampToValueAtTime(.0001,now+.38)
      for (const source of sources) source.stop(now+.4)
      drums.stop(now+.4)
      fan.source.onended = () => bus.disconnect()
    },
  }
}

// One struck A with slightly detuned strings and faster decay in the upper partials.
let key: AudioBuffer | undefined
function piano(ac: AudioContext) {
  if (key) return key
  key = ac.createBuffer(1, 52800, 24000)
  const pcm = key.getChannelData(0)
  for (let i=0; i<pcm.length; i++) {
    const t = i/key.sampleRate, a = 2*Math.PI*220*t
    const strings = .46*Math.sin(a)+.3*Math.sin(a*1.0019)+.24*Math.sin(a*.9988)
    const body = strings+.53*Math.sin(a*2.001)*Math.exp(-1.9*t)
    const attack = .32*Math.sin(a*3.004)+.14*Math.sin(a*4.01)+.16*Math.sin(a*5.018)
    const hammer = (Math.random()-.5)*Math.exp(-152*t)
    pcm[i] = .65*Math.min(1,t*300)*(body*Math.exp(-2.3*t)+attack*Math.exp(-7*t)+hammer)*(1-(t/2.2)**6)
  }
  return key
}

// The crack reaches the listener before the low, rolling reflections.
function thunder(ac: AudioContext) {
  const sample = ac.createBuffer(1, 67200, 24000)
  const pcm = sample.getChannelData(0)
  let bass = 0, mid = 0, ground = 0
  for (let i=0; i<pcm.length; i++) {
    const t = i/sample.sampleRate
    const noise = Math.random()*2-1
    mid += .19*(noise-mid)
    bass += .03*(mid-bass)
    ground += .006*(bass-ground)
    const crack = Math.exp(-32*t)+.53*Math.exp(-48*Math.abs(t-.084))
    const tail = 1+.34*Math.sin(17*t)+.27*Math.cos(29*t)+.17*Math.sin(43*t)
    const rumble = (bass-ground)*8*tail*Math.exp(-1.42*t)
    pcm[i] = Math.min(1,t*380,10*(2.8-t))*Math.tanh((noise*.4+mid*2)*crack+rumble)
  }
  return sample
}

// One bar of percussion lasts two seconds. Synthesize the drum heads once per run.
export const beat = .5
function rhythm(ac: AudioContext, bus: GainNode, open: number) {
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
  const tom = hit(.66,83,61,5,.11)
  const boom = hit(1.32,42,97,3,.07)
  const roll = hit(.4,137,70,12,.36)
  const wash = hit(1.1,0,0,5,1)
  // Short bowed accents above the drums leave the low end free for the kick.
  const strings = ac.createBuffer(1,Math.round(ac.sampleRate*.31),ac.sampleRate)
  const pcm = strings.getChannelData(0)
  for (let i=0; i<pcm.length; i++) {
    const t = i/ac.sampleRate, a = 2*Math.PI*220*t
    const attack = Math.min(1,t/.031), tail = (1-i/pcm.length)**2
    const body = Math.sin(a)+.57*Math.sin(2.007*a)+.23*Math.sin(3*a)
    pcm[i] = attack*tail*(body+.7*Math.sin(.992*a))*.52
  }
  const drums = ac.createBiquadFilter()
  drums.frequency.setValueAtTime(870,ac.currentTime)
  drums.frequency.exponentialRampToValueAtTime(4200,open-.25)
  drums.frequency.setValueAtTime(9400,open)
  drums.frequency.exponentialRampToValueAtTime(540,open+14)
  drums.connect(bus)
  const echo = ac.createDelay(), room = ac.createGain()
  echo.delayTime.value = beat*.75
  room.gain.value = .22
  drums.connect(echo).connect(room).connect(bus)

  // Steps are sixteenths relative to the instant the CRT opens.
  const sources: AudioScheduledSourceNode[] = []
  function play(sample: AudioBuffer, step: number, volume: number, rate = 1) {
    const src = ac.createBufferSource(), gain = ac.createGain()
    src.buffer = sample
    src.playbackRate.value = rate
    gain.gain.value = volume
    src.connect(gain).connect(drums)
    src.start(open+step*beat/4)
    sources.push(src)
  }
  function swell(step: number, root: number, duration: number, peak: number) {
    const at = open+step*beat/4
    const low = ac.createBiquadFilter(), gain = ac.createGain()
    low.frequency.setValueAtTime(170,at)
    low.frequency.exponentialRampToValueAtTime(880,at+duration*.58)
    low.frequency.exponentialRampToValueAtTime(140,at+duration)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(peak,at+duration*.33)
    gain.gain.linearRampToValueAtTime(0,at+duration)
    low.connect(gain).connect(drums)
    for (const ratio of [1,1.005,1.5,2.003]) {
      const osc = ac.createOscillator()
      osc.type = ratio===1 ? "sine" : "sawtooth"
      osc.frequency.value = root*ratio
      osc.connect(low)
      osc.start(at)
      osc.stop(at+duration)
      sources.push(osc)
    }
  }

  const note = piano(ac)
  for (const [step,semitones] of [[-40,0],[-26,12],[-16,7],[-10,8],[-6,7],[-3,13]]) {
    play(note,step,.123,2**(semitones/12))
  }
  for (let step=-44; step<-2; step+=4) {
    const intensity = (step+48)/48
    play(kick,step,.135+.1*intensity)
    if (step>=-32) play(tom,step+2,.09*intensity,1.25)
    if (step>=-16) play(rim,step+.1,.07)
  }
  swell(-32,55,3.82,.06)
  for (let i=0; i<6; i++) play(roll,-8+i,.07+i*.019,.92+i*.09)

  return {
    drop() {
      const thunderclap = thunder(ac)
      for (const [step,rate] of [[0,1.08],[24,.82],[44,1.23],[64,.92],[80,.73]]) {
        play(thunderclap,step+1.2,.25,rate)
      }
      for (const [step,semitones] of [
        [0,-12],[.2,0],[12,15],[24,10],[31,16],[48,-7],[60,5],
        [68,12],[74,13],[78,12],[81,19],[84,20],[96,-12],
      ]) {
        play(note,step,.126,2**(semitones/12))
      }
      for (let bar=0; bar<7; bar++) {
        const base = bar*16
        const root = [55,55,65.41,49,43.65,49,55][bar]
        swell(base,root,1.94,bar<3 ? .064 : .082)
        if (bar%2===0) play(wash,base,.092)
        if (bar>0) {
          for (const step of [0,3,6,8,11,14]) {
            const octave = step===6 || step===14 ? 1.5 : 1
            play(strings,base+step,bar<3 ? .087 : .133,octave*root/55)
          }
        }
        for (const step of [0,4,8,12]) {
          play(kick,base+step,step ? .24 : .28)
          if (step%8===4) play(rim,base+step+.06,.146)
          play(hat,base+step+2,.068)
          if (bar>=2) play(hat,base+step+3.12,.026,.9)
        }
        for (const step of [0,3,10,14]) play(tom,base+step,.146,step===3 ? 1.33 : 1)
        if (bar%2) play(kick,base+14,.12)
        if (bar===4 || bar===6) {
          for (let i=0; i<6; i++) play(roll,base+10+i,.055+.018*i,1.14-.057*i)
        }
      }
      for (const step of [0,64,96,112]) play(boom,step,.215)
    },
    stop(at: number) {
      for (const source of sources) source.stop(at)
    },
  }
}
