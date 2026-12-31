// Blood's hero star shader and motion, adapted for the sponsor heart and star (see LICENSE).
// https://github.com/anomalyco/blood/blob/dev/site/app/ex_hero_star.blood
import { advance } from "./Spring"

const vertex = `#version 300 es
out vec2 v_uv;
void main() {
  v_uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(v_uv * 2. - 1., 0., 1.);
}`

const fragment = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 color;
uniform vec3 angles;
uniform vec4 pose;
uniform vec4 light;
mat2 turn(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
vec3 local(vec3 p) {
  p.xy = turn(-angles.z)*p.xy;
  p.yz = turn(-angles.x)*p.yz;
  p.xz = turn(-angles.y)*p.xz;
  return p;
}
uniform bool heart;
float jewel(vec3 p) {
  if (heart) {
    vec2 q = vec2(abs(p.x), p.y - .29);
    float d = q.y > q.x - .42 ? length(q-vec2(.42,0))-.54
                              : (q.x-q.y)*.707107-.837;
    float crown = .16-.28*d-.12*dot(p.xy,p.xy);
    vec2 h = vec2(d, .88*(abs(p.z)-crown));
    return min(max(h.x,h.y),0.) + length(max(h,0.)) - .06;
  }
  vec2 q = vec2(abs(p.x),p.y);
  const vec2 a = vec2(-.309017,-.951057), b = vec2(.809017,-.587785);
  q -= 2.*max(0.,dot(q,a))*a;
  q -= 2.*max(0.,dot(q,b))*b;
  q = vec2(sqrt(q.x*q.x+.0006),q.y-.935);
  const vec2 edge = vec2(.25,-.591);
  float d = length(q-edge*clamp(dot(q,edge)/dot(edge,edge),0.,1.))*sign(dot(q,vec2(.591,.25)));
  float crown = .13-.42*d-.065*dot(p.xy,p.xy);
  vec2 h = vec2(d,.88*(abs(p.z)-crown));
  return min(max(h.x,h.y),0.) + length(max(h,0.)) - .085;
}
float sq(float x) { return x*x; }
float highlight(vec3 v, vec3 dir, float shine) {
  return pow(max(0.,dot(v,normalize(dir))),shine);
}
vec3 ruby(vec3 p, vec3 n, float depth) {
  vec3 r = reflect(vec3(0,0,-1),n);
  float rim = pow(1.-clamp(n.z,0.,1.),2.);
  vec2 back = p.xy + depth*refract(vec3(0,0,-1),n,.67).xy;
  float caustic = exp(-22.*sq(length(back+vec2(-.13,.45))-.44));
  float red = .44 + .46*dot(n,normalize(vec3(-.7,.9,.5))) + .16*p.y;
  vec3 c = mix(vec3(.24,.001,.028),vec3(.99,.10,.19),clamp(red,0.,1.));
  c += vec3(.57,.047,.02)*caustic*(.76+.15*sin(light.x*2.3)+.35*light.y);
  c += vec3(.42,.036,.01)*highlight(n,vec3(.28,-.68,.65),9.);
  float strip = exp(-120.*sq(r.y-.29*r.x-.82))*smoothstep(.12,.6,-r.x);
  float edge = exp(-300.*sq(r.x+.24*r.y-.85))*smoothstep(-.65,.5,r.y);
  c += vec3(1.,.74,.67)*(strip+.82*edge+1.6*highlight(r,vec3(-.62,.58,.51),56.));
  c += vec3(1.,.32,.36)*(.78*rim+.31*highlight(r,vec3(.54,.89,.07),8.));
  c += vec3(1.,.84,.73)*light.z*(.14+exp(-24.*sq(p.x-.45*p.y+.12)));
  return c;
}
void main() {
  vec2 screen = v_uv * 2. - 1.;
  vec2 uv = screen*1.55;
  vec2 xy = (uv-pose.xy)/pose.z;
  mat3 basis = mat3(local(vec3(1,0,0)),local(vec3(0,1,0)),local(vec3(0,0,1)));
  vec3 origin = basis*vec3(xy,1.06), ray = -basis[2];
  color = vec4(0.);
  if (dot(xy,xy)<1.25) {
    float t = 0., closest = 1., hit = 0.;
    for (int i=0;i<36;i++) {
      float d = jewel(origin + ray*t);
      if (d<closest) { closest=d; hit=t; }
      if (d<.001 || t>2.12) break;
      t += d*.9;
    }
    float alpha = 1.-smoothstep(.001,pose.w,closest);
    if (alpha>0.) {
      vec3 p = origin + ray*hit;
      vec2 e = vec2(.009,0.);
      vec3 n = normalize(vec3(jewel(p+e.xyy)-jewel(p-e.xyy),
                              jewel(p+e.yxy)-jewel(p-e.yxy),
                              jewel(p+e.yyx)-jewel(p-e.yyx)))*basis;
      vec3 c = ruby(vec3(xy,1.06-hit),n,.22+abs(p.z));
      color = vec4(min(c,1.)*alpha,alpha);
    }
  }
  float f = light.w;
  if (f<1.) for (int i=0;i<5;i++) {
    float k = float(i);
    vec2 dir = turn(.84+k*1.02+.23*f)*vec2(1.,0.);
    vec2 v = uv-dir*(.57+(.87+.07*cos(k*3.))*(1.-sq(1.-f)));
    v.y += .42*f*f;
    float radius = (.069+.024*cos(k*3.))*sin(3.14159*pow(f,.63));
    float mask = 1.-smoothstep(radius-pose.w*.5,radius+pose.w*.5,length(v));
    vec3 bead = vec3(.95,.045,.12)+.86*exp(-1800.*dot(v+vec2(.02,-.023),v+vec2(.02,-.023)));
    color = mix(color,vec4(min(bead,1.),1.),mask*(1.-smoothstep(.75,1.,f)));
  }
}
`

function jewel(link: HTMLElement, heart: boolean) {
  const fallback = link.querySelector("svg")!
  const canvas = document.createElement("canvas")
  canvas.setAttribute("aria-hidden", "true")
  const width = canvas.width = canvas.height = Math.round(fallback.clientWidth * Math.min(devicePixelRatio, 2))
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, powerPreference: "low-power" })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, "heart"), Number(heart))
  const angles = gl.getUniformLocation(program, "angles")
  const pose = gl.getUniformLocation(program, "pose")
  const light = gl.getUniformLocation(program, "light")
  let pitch = {x: 0, v: 0}, yaw = pitch, twist = pitch, lift = pitch
  let x = 0, y = 0, flip = 0, roll = 0, spray = 1, flash = 1
  let hover = false, down = false
  const enter = () => {
    if (!hover && flip - yaw.x < .65) { flip += Math.PI; spray = 0 }
    hover = true
  }
  const leave = () => { hover = down = false; x = y = 0 }
  link.onpointerenter = enter
  link.onpointerleave = link.onpointercancel = link.onblur = leave
  link.onfocus = enter
  link.onpointermove = e => {
    const rect = link.getBoundingClientRect()
    x = 2 * (e.clientX - rect.left) / rect.width - 1
    y = 2 * (e.clientY - rect.top) / rect.height - 1
  }
  link.onpointerdown = () => { down = true }
  link.onpointerup = () => { down = false }
  link.onclick = () => {
    if (!heart) roll += 2 * Math.PI / 5
    lift = {x: lift.x, v: 24}
    spray = flash = 0
  }

  let frame = 0, last = 0, t = 0
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw)
    if (now - last < (hover || spray < 1 ? 15 : 32)) return
    const dt = Math.min(.05, (now - last) / 1000)
    last = now
    t += dt
    spray = Math.min(1, spray + dt / .57)
    flash = Math.min(1, flash + dt / .46)
    pitch = advance(pitch.x, pitch.v, y * .38, dt, .32)
    yaw = advance(yaw.x, yaw.v, flip + x * .46, dt, .53)
    twist = advance(twist.x, twist.v, roll + x * .14, dt, .39)
    lift = advance(lift.x, lift.v, down ? -1.2 : hover ? 1 : 0, dt, .25)
    const h = lift.x, glint = Math.sin(Math.PI * flash)
    gl.uniform3f(angles, -.17 + .11 * Math.sin(t * 1.57) + pitch.x,
      .19 + .18 * Math.sin(t * 1.23) + yaw.x, -.12 + .046 * Math.sin(t * 1.76) + twist.x)
    gl.uniform4f(pose, 0, -.045 + .048 * Math.sin(t * 2.18) + .075 * h,
      1 + .12 * h + .055 * glint + .013 * Math.sin(t * 2.18), 3.1 / width)
    gl.uniform4f(light, t, h, glint, spray)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!canvas.isConnected) fallback.replaceWith(canvas)
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)")
  let visible = false
  const play = () => {
    cancelAnimationFrame(frame)
    if (visible && !still.matches) frame = requestAnimationFrame(draw)
    else canvas.replaceWith(fallback)
  }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play() })
  observer.observe(link)
  still.addEventListener("change", play)
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    still.removeEventListener("change", play)
    canvas.replaceWith(fallback)
  })
}

export function rubies() {
  jewel(document.querySelector<HTMLElement>(".heart")!, true)
  jewel(document.querySelector<HTMLElement>(".repo-link")!, false)
}
