import type { Rules } from "./mods"

export type Point = [number, number]
export const ports: Point[] = [
  [260, 312],
  [729, 316],
  [508, 449],
]
export const tower: Point = [490, 267]
const tau = Math.PI * 2
type Paint = string | CanvasGradient
export const screen = document.querySelector<HTMLCanvasElement>("#screen")!
const ctx = screen.getContext("2d")!
let c = ctx
let state = 24
function random() {
  state = (state * 16807) % 2147483647
  return state / 2147483647
}
function poly(points: Point[], color: Paint, stroke?: string, width = 1) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke()
  }
}
export function line(points: Point[], color: Paint, w = 1) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
export function oval(x: number, y: number, w: number, h: number, color: Paint, stroke?: string, weight = 1) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fillStyle = color
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = weight
    c.stroke()
  }
}
function glow(x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + "00")
  oval(x, y, r, r, g)
}
function shift(x: number, y: number, size = 1) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
}
function rock(x: number, y: number, w: number) {
  shift(x, y, w / 12)
  oval(0, 0, 15, 6, "#2759624a", "#ebffff85", 1.4)
  poly(
    [
      [-12, 1],
      [-6, -10],
      [4, -12],
      [11, -6],
      [13, 2],
      [3, 5],
    ],
    "#72878a",
  )
  poly(
    [
      [-12, 1],
      [-6, -10],
      [4, -12],
      [1, -3],
      [-4, 3],
    ],
    "#c8cebf",
  )
  poly(
    [
      [1, -3],
      [11, -6],
      [13, 2],
      [3, 5],
      [-4, 3],
    ],
    "#4c6871",
  )
  c.restore()
}
function coastline(shape: Point[], height: number) {
  for (const [offset, color, w] of [
    [34, "#c9e7d732", 30],
    [20, "#bceee561", 18],
    [10, "#ebf6df78", 9],
    [4, "#ffffeee0", 6],
  ] as const) {
    const p: Point[] = shape.map(([x, y]) => [x + ((x - 500) * offset) / 310, y + height + ((y - 325) * offset) / 200])
    poly(p, color, color, w)
  }
}
function ledge(shape: Point[], height: number, green: string) {
  const wall = ["#e8dec1", "#d1cbaf", "#c5c2ad", "#99a39b", "#778d8f", "#637883"]
  for (let i = 0; i < shape.length; i++) {
    const [x, y] = shape[i],
      [u, v] = shape[(i + 1) % shape.length]
    if (u > x) continue
    const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 19))
    let a = x,
      b = y
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        px = x + (u - x) * t,
        py = y + (v - y) * t
      const light = Math.min(4, Math.max(0, Math.round(2 - ((v - y) / (x - u + 0.01)) * 3 + random() * 1.5)))
      const h = height * (0.25 + 0.65 * random())
      poly(
        [
          [a, b],
          [px, py],
          [px, py + height],
          [a, b + height],
        ],
        wall[light],
        wall[light],
        0.8,
      )
      poly(
        [
          [a, b + height],
          [px, py + height],
          [px, py + h],
          [a - 3, b + h * 0.72],
        ],
        wall[light + 1],
      )
      line(
        [
          [a, b + 4],
          [px, py + 4],
        ],
        "#465f4266",
        5,
      )
      a = px
      b = py
    }
  }
  poly(shape, green, "#dae09e", 2)
  c.save()
  c.clip()
  for (let i = 0; i < 1400; i++) {
    const x = 150 + random() * 690,
      y = 150 + random() * 330
    oval(x, y, random() * 3 + 0.4, 0.5 + random(), i % 4 ? "#f7f0bc55" : "#435d4329")
  }
  c.restore()
}
function pine(x: number, y: number, s: number) {
  shift(x, y, s)
  poly(
    [
      [-3, 0],
      [3, 2],
      [26, -3],
      [23, -8],
      [11, -10],
    ],
    "#29474338",
  )
  line(
    [
      [0, 0],
      [0, -13],
    ],
    "#684c30",
    4,
  )
  const pal = random() < 0.5 ? ["#1d4b45", "#347057", "#628a54"] : ["#193e42", "#25564c", "#45745a"]
  for (let j = 0; j < 3; j++) {
    const w = 15 - j * 3,
      base = -7 - j * 11,
      top = base - 27
    poly(
      [
        [-w, base],
        [0, top],
        [w, base],
        [3, base + 5],
        [-6, base + 4],
      ],
      pal[0],
    )
    poly(
      [
        [-w, base],
        [0, top],
        [3, base + 5],
        [-6, base + 4],
      ],
      pal[1],
    )
    poly(
      [
        [-w, base],
        [0, top],
        [-6, base + 4],
      ],
      pal[2],
    )
  }
  c.restore()
}
function house(x: number, y: number, s: number) {
  shift(x, y, s)
  poly(
    [
      [-20, -1],
      [8, 12],
      [48, 1],
      [23, -16],
    ],
    "#475b4e60",
  )
  poly(
    [
      [-22, 0],
      [-22, -23],
      [-1, -15],
      [-1, 9],
    ],
    "#fff4cd",
  )
  poly(
    [
      [-1, 9],
      [-1, -15],
      [13, -36],
      [29, -25],
      [29, -3],
    ],
    "#beae92",
  )
  poly(
    [
      [-28, -21],
      [-11, -45],
      [15, -36],
      [-1, -12],
    ],
    "#ad4932",
  )
  poly(
    [
      [-28, -21],
      [-11, -45],
      [-7, -44],
      [-24, -20],
    ],
    "#ef9c5c",
  )
  line(
    [
      [-28, -21],
      [-1, -12],
      [15, -36],
      [34, -23],
    ],
    "#773b2c",
    3,
  )
  line(
    [
      [-11, -45],
      [15, -36],
    ],
    "#ffb472",
    2,
  )
  poly(
    [
      [-9, -36],
      [-9, -51],
      [-3, -49],
      [-3, -33],
    ],
    "#f5e4c3",
  )
  poly(
    [
      [8, 5],
      [8, -10],
      [16, -13],
      [16, 2],
    ],
    "#4d443b",
  )
  for (const a of [-18, -10])
    poly(
      [
        [a, -13],
        [a + 4, -11],
        [a + 4, -4],
        [a, -6],
      ],
      "#466066",
    )
  oval(13, -22, 3, 4, "#67503d")
  c.restore()
}
function lighthouse() {
  shift(...tower)
  poly(
    [
      [-22, 1],
      [12, 12],
      [107, -2],
      [93, -15],
      [20, -9],
    ],
    "#2d43474d",
  )
  function drum(y: number, r: number, h: number, top: number, colors: string[]) {
    const p = (i: number, r: number, y: number): Point => [
      Math.cos((i * tau) / 12) * r,
      y + Math.sin((i * tau) / 12) * r * 0.34,
    ]
    for (let i = 0; i < 6; i++) {
      const col = colors[Math.floor(i / 2)]
      poly([p(i, r, y), p(i + 1, r, y), p(i + 1, top, y - h), p(i, top, y - h)], col, col, 0.65)
    }
    oval(0, y - h, top, top * 0.34, colors[2])
  }
  const stone = ["#a49d8d", "#dfd5b8", "#fff9df"],
    red = ["#862f27", "#d24b33", "#f16a42"],
    metal = ["#142d37", "#264047", "#4a5556"]
  drum(0, 33, 9, 32, metal)
  drum(-8, 29, 33, 24, stone)
  drum(-41, 24, 24, 21, red)
  drum(-65, 21, 25, 18, stone)
  drum(-90, 18, 18, 16, red)
  for (const y of [-27, -56, -82])
    line(
      [
        [-5, y],
        [-5, y + 8],
      ],
      "#264349",
      4,
    )
  poly(
    [
      [8, 8],
      [8, -10],
      [17, -12],
      [17, 6],
    ],
    "#63422b",
  )
  drum(-107, 23, 5, 23, metal)
  drum(-111, 15, 21, 15, ["#db8c31", "#ffcb50", "#fff4a5"])
  for (let i = -1; i <= 1; i++)
    line(
      [
        [i * 14, -110],
        [i * 14, -132],
      ],
      "#263b40",
      2.5,
    )
  drum(-131, 19, 4, 19, metal)
  drum(-135, 20, 15, 3, red)
  line(
    [
      [0, -149],
      [0, -164],
    ],
    "#47342e",
    2,
  )
  poly(
    [
      [0, -164],
      [20, -159],
      [0, -155],
    ],
    "#dd4b31",
  )
  c.restore()
}
function landscape() {
  state = 37
  const coast: Point[] = [
    [157, 321],
    [211, 249],
    [325, 220],
    [397, 185],
    [520, 165],
    [620, 202],
    [703, 217],
    [802, 273],
    [835, 328],
    [772, 363],
    [688, 374],
    [623, 424],
    [567, 465],
    [474, 481],
    [405, 462],
    [348, 410],
    [317, 375],
    [235, 368],
    [183, 348],
  ]
  oval(504, 363, 356, 155, "#26686c34")
  coastline(coast, 29)
  ledge(coast, 29, "#aabf75")
  for (const [x, y] of [
    [173, 389],
    [300, 422],
    [374, 485],
    [602, 510],
    [705, 421],
    [812, 390],
    [862, 321],
    [146, 267],
    [724, 209],
    [350, 199],
    [106, 433],
    [897, 380],
    [356, 517],
  ]) {
    for (let j = 0; j < 5; j++) rock(x + random() * 50 - 25, y + random() * 20 - 10, 4 + random() * 13)
  }
  for (let j = 0; j < 25; j++) pine(350 + random() * 300, 216 + random() * 35, 0.64 + random() * 0.67)
  for (const [x, y] of ports) {
    line([[...tower], [x, y]], "#cebc87", 18)
    line([[...tower], [x, y]], "#e6d49f", 12)
  }
  line(
    [
      [412, 332],
      [484, 362],
      [582, 349],
      [693, 312],
    ],
    "#dac996",
    11,
  )
  for (const [x, y, n] of [
    [242, 275, 10],
    [716, 275, 13],
    [342, 350, 7],
    [660, 365, 6],
    [428, 423, 7],
    [584, 430, 3],
    [282, 355, 3],
  ]) {
    for (let j = 0; j < n; j++) pine(x - 38 + random() * 78, y + j * 2, 0.56 + random() * 0.55)
  }
  ledge(
    [
      [302, 260],
      [345, 219],
      [443, 187],
      [550, 192],
      [638, 227],
      [676, 265],
      [603, 298],
      [515, 332],
      [405, 318],
      [337, 296],
    ],
    45,
    "#91ac68",
  )
  for (let j = 0; j < 13; j++) pine(356 + random() * 75, 227 + j * 4, 0.65 + random() * 0.58)
  for (let j = 0; j < 8; j++) pine(551 + random() * 79, 215 + j * 5, 0.72 + random() * 0.51)
  line(
    [
      [505, 279],
      [480, 309],
      [502, 333],
    ],
    "#dacc98",
    13,
  )
  for (let i = 0; i < 10; i++)
    line(
      [
        [492 + i * 0.3, 329 + i * 5],
        [522 + i * 0.3, 325 + i * 5],
      ],
      i % 2 ? "#82694e" : "#bb9765",
      5.3,
    )
  lighthouse()
  house(564, 291, 0.78)
  house(410, 391, 0.83)
  house(606, 396, 0.98)
  house(552, 408, 0.63)
  for (const [x, y] of ports) {
    oval(x, y, 47, 24, "#d5c389", "#b8aa70", 1.5)
    oval(x, y, 39, 19, "#ebd39f", "#e8daab", 2)
  }
}
function sea(ice: boolean) {
  state = 27
  for (let i = 0; i < 750; i++) {
    const x = random() * 1050 - 25,
      y = random() * 600 + 10
    c.globalAlpha = Math.max(0, Math.min(1, x / 100, (970 - x) / 100, y / 85, (630 - y) / 80))
    if (ice) {
      const w = random() * 34
      poly(
        [
          [x, y],
          [x + w, y - 4],
          [x + w * 1.5, y + 7],
          [x + 5, y + 11],
        ],
        "#f2feff38",
        "#f5ffff42",
      )
    } else oval(x, y, random() * 14, 0.2 + random() * 0.9, i % 5 ? "#f3ffff62" : "#2a7d8924")
  }
  c.globalAlpha = 1
  for (const [x, y] of [
    [79, 347],
    [135, 155],
    [928, 207],
    [856, 468],
    [273, 490],
    [767, 112],
  ]) {
    rock(x, y, 11)
    rock(x + 14, y + 4, 5)
    rock(x - 10, y + 10, 4)
  }
}
let cached: HTMLCanvasElement | undefined,
  lastIce = false
export function background(t: number, rules: Rules) {
  const dpr = Math.min(2, devicePixelRatio)
  const w = Math.round(screen.clientWidth * dpr)
  if (!w) return
  if (!cached || lastIce !== rules.ice || screen.width !== w) {
    cached = document.createElement("canvas")
    cached.width = screen.width = w
    cached.height = screen.height = Math.round(w * 0.63)
    c = cached.getContext("2d")!
    c.scale(w / 1000, screen.height / 630)
    c.lineJoin = "round"
    c.lineCap = "round"
    sea(rules.ice)
    landscape()
    lastIce = rules.ice
    c = ctx
    c.setTransform(w / 1000, 0, 0, screen.height / 630, 0, 0)
    c.lineCap = "round"
    c.lineJoin = "round"
  }
  c.clearRect(0, 0, 1000, 630)
  c.drawImage(cached, 0, 0, 1000, 630)
  if (rules.wind)
    for (let i = 0; i < 92; i++) {
      const x = (i * 263 + t * 123) % 1000,
        y = ((i * 173) % 521) + 52
      line(
        [
          [x, y],
          [x + 15, y + 4],
        ],
        "#efffff8c",
        1.5,
      )
    }
  if (!rules.ice)
    for (let i = 0; i < 70; i++) {
      const x = ((i * 83) % 930) + 35,
        y = ((i * 379) % 460) + 90
      if (((x - 500) / 366) ** 2 + ((y - 340) / 187) ** 2 > 1)
        oval(x + Math.sin(t + i) * 8, y, 5 + Math.sin(t * 1.7 + i) * 5, 1, "#ffffffba")
    }
  for (let i = 0; i < 7; i++) {
    const a = t * 0.18 + i * 0.21
    const x = 488 + Math.sin(a) * 355,
      y = 172 + Math.cos(a) * 46 + Math.sin(i * 3) * 22
    const v = Math.sin(t * 3 + i) * 3
    line(
      [
        [x - 9, y - 2 + v],
        [x - 4, y - 3],
        [x, y],
        [x + 5, y - 3],
        [x + 10, y - 2 + v],
      ],
      "#375059ae",
      1.9,
    )
  }
  if (rules.night) {
    c.globalCompositeOperation = "source-atop"
    c.fillStyle = "#0d244da1"
    c.fillRect(0, 0, 1000, 630)
    c.globalCompositeOperation = "source-over"
    for (const [x, y] of [
      [401, 383],
      [597, 387],
      [557, 284],
      [548, 402],
    ]) {
      glow(x, y, 36, "#ffb54fbb")
      oval(x, y, 2, 3, "#ffe38d")
    }
  }
  glow(490, 147, 38, rules.night ? "#fff5aada" : "#ffd35277")
}
export function beam(angle: number, night: boolean) {
  const a = angle,
    x = 490,
    y = 147
  const end = (v: number): Point => [x + Math.sin(v) * 469, 309 + Math.cos(v) * 281]
  const [u, v] = end(a),
    g = c.createLinearGradient(x, y, u, v)
  g.addColorStop(0, night ? "#fff3adc4" : "#fff7c483")
  g.addColorStop(1, "#fff3a100")
  poly([[x, y], end(a - 0.19), end(a + 0.19)], g)
}
export function boat(x: number, y: number, dir: number, time: number, hp: number, initial: number) {
  shift(x, y + Math.sin(time * 2 + x * 0.03) * 2)
  c.scale(dir, 1)
  line(
    [
      [-18, 3],
      [-55, -18],
      [-26, 0],
    ],
    "#ffffffa0",
    2,
  )
  oval(-1, 4, 34, 8, "#294b5480", "#fff9df", 2)
  poly(
    [
      [-33, -10],
      [-4, -3],
      [34, -8],
      [19, 5],
      [-5, 7],
      [-26, 1],
    ],
    "#392d2a",
  )
  poly(
    [
      [-32, -11],
      [-5, -15],
      [33, -8],
      [-6, -2],
    ],
    "#9f6340",
  )
  line(
    [
      [-30, -9],
      [-5, -1],
      [30, -7],
    ],
    "#e2a25c",
    2,
  )
  line(
    [
      [1, -6],
      [1, -61],
    ],
    "#472e23",
    3,
  )
  poly(
    [
      [1, -60],
      [1, -51],
      [-18, -56],
    ],
    "#aa372c",
  )
  poly(
    [
      [-20, -43],
      [19, -51],
      [25, -17],
      [-16, -12],
      [-23, -24],
    ],
    "#922e2b",
  )
  poly(
    [
      [-20, -43],
      [19, -51],
      [12, -35],
      [-22, -25],
    ],
    "#d34b36",
  )
  poly(
    [
      [-3, -35],
      [5, -29],
      [0, -21],
      [-8, -27],
    ],
    "#ffe8b9",
  )
  for (let i = -2; i <= 2; i++)
    line(
      [
        [i * 8, 0],
        [i * 8 - 6, 8 + Math.sin(time * 4) * 2],
      ],
      "#51342c",
      1.5,
    )
  if (hp < initial) {
    line(
      [
        [-23, -69],
        [23, -69],
      ],
      "#452622",
      5,
    )
    line(
      [
        [-23, -69],
        [-23 + (46 * hp) / initial, -69],
      ],
      "#ec754d",
      4,
    )
  }
  c.restore()
}
export function guard(x: number, y: number, enemy: boolean, t: number) {
  shift(x, y)
  oval(2, 0, 7, 3, "#1d38396e")
  poly(
    [
      [-6, 0],
      [-4, -14],
      [4, -14],
      [6, 0],
    ],
    enemy ? "#862c28" : "#164b73",
  )
  oval(0, -15, 5, 5, "#573b2a")
  oval(0, -17, 6, 4, enemy ? "#522f29" : "#d8e3dc")
  line(
    [
      [-6, -15],
      [6, -15],
    ],
    enemy ? "#d64330" : "#1f3c58",
    2,
  )
  if (enemy)
    line(
      [
        [4, -6],
        [10, -16],
      ],
      "#eee4ce",
      3,
    )
  else
    line(
      [
        [5, -16],
        [8 + Math.sin(t * 4), -9],
        [5, -2],
      ],
      "#553721",
      2,
    )
  c.restore()
}
export function post(p: Point, selected: boolean, t: number) {
  const [x, y] = p
  oval(x, y, 44, 23, selected ? "#fff49841" : "#ffffff15", selected ? "#fff2ac" : "#fffbdbc4", selected ? 4 : 2)
  if (selected) oval(x, y, 49, 26, "transparent", "#fff4a7ad", 2)
  line(
    [
      [x - 30, y],
      [x - 30, y - 53],
    ],
    "#594227",
    3,
  )
  const u = x - 57 + Math.sin(t * 3) * 2
  poly(
    [
      [x - 30, y - 52],
      [u, y - 55],
      [u + 5, y - 46],
      [u, y - 37],
      [x - 30, y - 34],
    ],
    selected ? "#08628b" : "#fff8dc",
  )
  line(
    [
      [x - 43, y - 49],
      [x - 43, y - 40],
    ],
    selected ? "#ffedaf" : "#8d7354",
    3,
  )
  oval(x - 30, y - 54, 3, 3, "#ffcf69")
}
