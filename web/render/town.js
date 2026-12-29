// The medina: ground, walls, stalls, lamps and sky. Everything static is instanced.
import * as THREE from 'three'
import { World, Rock } from '../layout.js'
import { box, ball, cyl, cone, torus, lathe, wedge, part, join, pair } from './shapes.js'
import { dress, paintLightMap, uniforms } from './light.js'

const ARENA = 54

function rng(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
}

function canvas(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function star(g, x, y, r, inner = 0.76, points = 8, turn = 0) {
  g.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = turn + i / (points * 2) * Math.PI * 2, d = i % 2 ? r * inner : r
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  g.closePath()
}

const cobbles = () => canvas(1024, (g, S) => {
  const r = rng(77)
  g.fillStyle = '#4b3a40'
  g.fillRect(0, 0, S, S)
  const rows = 12, h = S / rows
  for (let y = 0; y < rows; y++) {
    const n = 8 + (y * 5) % 3, shift = r() * S
    for (let i = 0; i < n; i++) {
      const w = S / n, x = (shift + i * w) % S
      const hue = 14 + r() * 16, sat = 16 + r() * 14, lum = 46 + r() * 13
      for (const ox of [0, -S]) {
        const px = x + ox + 4, py = y * h + 4, pw = w - 8, ph = h - 8
        g.fillStyle = `hsl(${hue},${sat}%,${lum - 13}%)`
        g.beginPath(); g.roundRect(px, py + 2, pw, ph, 16); g.fill()
        g.fillStyle = `hsl(${hue},${sat}%,${lum}%)`
        g.beginPath(); g.roundRect(px, py - 1, pw, ph - 5, 16); g.fill()
        g.fillStyle = `hsla(${hue + 10},45%,82%,.14)`
        g.beginPath(); g.roundRect(px + 6, py + 3, pw - 14, ph * 0.32, 10); g.fill()
      }
    }
  }
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,220,190,.07)' : 'rgba(20,5,20,.12)'
    g.fillRect(r() * S, r() * S, 2 + r() * 4, 2 + r() * 3)
  }
})

/** Zellige: stars and crosses cut from glazed tile. */
const zellige = () => canvas(1024, (g, S) => {
  const n = 4, p = S / n
  g.fillStyle = '#12355f'
  g.fillRect(0, 0, S, S)
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) {
    const cx = x * p, cy = y * p, mx = cx + p / 2, my = cy + p / 2
    // Cross between four stars.
    g.fillStyle = '#c9562f'; star(g, mx, my, p * 0.31, 0.5, 4); g.fill()
    g.lineWidth = 6; g.strokeStyle = '#f2e3c4'; g.stroke()
    g.fillStyle = '#e9b13c'; star(g, mx, my, p * 0.12, 0.7, 8); g.fill()
    g.fillStyle = '#1c8a86'; star(g, cx, cy, p * 0.47, 0.765, 8); g.fill()
    g.lineWidth = 8; g.strokeStyle = '#f2e3c4'; g.stroke()
    g.fillStyle = '#f2e3c4'; star(g, cx, cy, p * 0.31, 0.765, 8, Math.PI / 8); g.fill()
    g.fillStyle = '#1f5aa8'; star(g, cx, cy, p * 0.26, 0.765, 8, Math.PI / 8); g.fill()
    g.fillStyle = '#e9b13c'; star(g, cx, cy, p * 0.13, 0.6, 8); g.fill()
    g.fillStyle = '#f2e3c4'; g.beginPath(); g.arc(cx, cy, p * 0.045, 0, 7); g.fill()
  }
  g.strokeStyle = 'rgba(10,10,30,.22)'; g.lineWidth = 3
  for (let i = 0; i < n * 2; i++) { g.strokeRect(-4, i * p / 2, S + 8, p / 2); g.strokeRect(i * p / 2, -4, p / 2, S + 8) }
})

/** The light that falls through a pierced brass lantern. */
const lace = () => canvas(512, (g, S) => {
  const c = S / 2
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S)
  g.fillStyle = '#fff'; g.globalAlpha = 0.9
  for (let ring = 0; ring < 5; ring++) {
    const n = 16, r = c * (0.3 + ring * 0.145)
    for (let i = 0; i < n; i++) {
      const a = (i + (ring % 2) / 2) / n * Math.PI * 2
      g.globalAlpha = 0.95 - ring * 0.19
      star(g, c + Math.cos(a) * r, c + Math.sin(a) * r, c * (0.035 + ring * 0.011), ring % 2 ? 0.42 : 0.7, ring % 2 ? 4 : 8, a)
      g.fill()
    }
  }
  g.globalAlpha = 0.6
  star(g, c, c, c * 0.2, 0.6, 8); g.fill()
})

const AWNINGS = [['#d8343f', '#fff0d0'], ['#1f7a8a', '#fff0d0'], ['#e0902c', '#7b2f5a'], ['#2f58b8', '#ffd98a']]

function awning([a, b], w = 3.1, d = 1.9) {
  const n = 7, parts = []
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w / n, c = i % 2 ? b : a
    parts.push(part(box(w / n, 0.06, d), c, { at: [x, 2.18, 0.1], rot: [0.24, 0, 0], shade: 0.03 }))
    parts.push(part(box(w / n, 0.26, 0.05), c, { at: [x, 1.86, d / 2 + 0.09], shade: 0.03 }))
    parts.push(part(ball(w / n / 2.2, 0), c, { at: [x, 1.74, d / 2 + 0.09], scale: [1, 0.8, 0.25] }))
  }
  parts.push(pair(s => part(cyl(0.05, 0.06, 2.3, 5), '#6a4430', { at: [w / 2 * s - 0.08 * s, 1.15, -0.65] })))
  parts.push(pair(s => part(cyl(0.05, 0.06, 1.95, 5), '#6a4430', { at: [w / 2 * s - 0.08 * s, 0.95, 0.85] })))
  return parts
}

const hangingLamp = (x, y, z, color) => [
  part(cyl(0.09, 0.14, 0.2, 6), color, { at: [x, y, z], glow: 2.8 }),
  part(cone(0.16, 0.14, 6), '#b8863a', { at: [x, y + 0.17, z] }),
]

const spiceStall = v => join([
  awning(AWNINGS[v % 4]),
  part(box(2.8, 0.7, 1.2), '#7a4a2e', { at: [0, 0.35, 0.1] }),
  part(box(2.9, 0.08, 1.3), '#a8703f', { at: [0, 0.73, 0.1] }),
  ['#ffb01f', '#d8341f', '#8a5a1f', '#7fae2f', '#e06a1f', '#c02f6a', '#f5d95a', '#5a2f8a'].map((c, i) => {
    const x = (i % 4 - 1.5) * 0.66, z = i < 4 ? 0.42 : -0.18
    return [
      part(cyl(0.28, 0.2, 0.2, 8), '#c89a5a', { at: [x, 0.86, z] }),
      part(cone(0.26, 0.4, 9), c, { at: [x, 1.14, z], glow: 1.15 }),
    ]
  }),
  hangingLamp(0, 1.72, 0.3, '#ffb04a'),
])

const fabricStall = v => join([
  awning(AWNINGS[(v + 2) % 4]),
  part(box(2.8, 0.55, 1.1), '#6a4430', { at: [0, 0.28, 0.1] }),
  [0, 1, 2, 3, 4, 5].map(i => part(cyl(0.16, 0.16, 1.05, 8), ['#c02f45', '#2f58b8', '#e0902c', '#1f7a6a', '#7b3fa0', '#d8c08a'][(i + v) % 6], { at: [(i - 2.5) * 0.43, 0.7, 0.12], rot: [Math.PI / 2, 0, 0] })),
  [0, 1, 2].map(i => part(cyl(0.16, 0.16, 1.05, 8), ['#ffd166', '#e0506a', '#35a0a0'][i], { at: [(i - 1) * 0.43, 0.97, 0.12], rot: [Math.PI / 2, 0, 0] })),
  // Slippers and trays hang at the back.
  [-1.1, -0.4, 0.4, 1.1].map((x, i) => part(box(0.55, 1.1, 0.05), ['#c02f45', '#ffb03a', '#1f7a8a', '#7b3fa0'][i], { at: [x, 1.45, -0.6] })),
  hangingLamp(-0.8, 1.72, 0.35, '#ff7aa0'), hangingLamp(0.8, 1.72, 0.35, '#6ad8ff'),
])

const lampPost = () => join([
  part(cyl(0.2, 0.32, 0.3, 8), '#5a4a5a', { at: [0, 0.15, 0] }),
  part(cyl(0.06, 0.09, 2.5, 6), '#3a2c3c', { at: [0, 1.5, 0] }),
  part(torus(0.18, 0.04, 8), '#b8863a', { at: [0, 2.62, 0], rot: [Math.PI / 2, 0, 0] }),
  part(lathe([[0.1, 0], [0.27, 0.16], [0.3, 0.42], [0.16, 0.66], [0, 0.7]], 8), '#ffb347', { at: [0, 2.66, 0], glow: 3.2, shade: 0.25 }),
  [0, 1, 2, 3, 4, 5, 6, 7].map(i => part(box(0.035, 0.62, 0.035), '#5a3a1a', { at: [Math.sin(i * Math.PI / 4) * 0.28, 2.98, Math.cos(i * Math.PI / 4) * 0.28] })),
  part(cone(0.3, 0.34, 8), '#b8863a', { at: [0, 3.42, 0] }),
  part(ball(0.07, 0), '#ffd98a', { at: [0, 3.64, 0], glow: 1.5 }),
])

const palm = () => join([
  [0, 1, 2, 3, 4, 5].map(i => part(cyl(0.17, 0.24, 0.62, 7), i % 2 ? '#8a6040' : '#775036', { at: [Math.sin(i * 0.25) * 0.14, 0.3 + i * 0.56, 0] })),
  part(cyl(0.75, 0.85, 0.3, 9), '#b0603a', { at: [0, 0.12, 0] }),
  part(cyl(0.65, 0.65, 0.04, 9), '#3a2a24', { at: [0, 0.27, 0] }),
  Array.from({ length: 9 }, (_, i) => {
    const a = i / 9 * Math.PI * 2, y = 3.55
    return [0, 1, 2].map(k => {
      const d = 0.4 + k * 0.62
      return part(box(0.42 - k * 0.1, 0.05, 0.75), ['#4f9a4a', '#3f8a4f', '#357a4a'][k], {
        at: [0.14 + Math.sin(a) * d, y + 0.18 - k * k * 0.17, Math.cos(a) * d], rot: [0.05 + k * 0.38, a, 0], shade: 0.2 })
    })
  }),
  [0, 1, 2, 3].map(i => part(ball(0.13, 0), '#e0902c', { at: [0.14 + Math.sin(i * 1.6) * 0.25, 3.3, Math.cos(i * 1.6) * 0.25] })),
])

const orangeTree = () => join([
  part(cyl(0.7, 0.85, 0.4, 8), '#2f7a8a', { at: [0, 0.2, 0] }),
  part(cyl(0.6, 0.6, 0.05, 8), '#3a2a24', { at: [0, 0.4, 0] }),
  part(cyl(0.1, 0.16, 1.1, 6), '#6a4a34', { at: [0, 0.9, 0] }),
  part(ball(0.85, 1), '#3f8a45', { at: [0, 1.95, 0], shade: 0.25 }),
  part(ball(0.6, 1), '#4f9d4c', { at: [0.4, 2.25, 0.2], shade: 0.25 }),
  part(ball(0.55, 1), '#357a42', { at: [-0.45, 2.1, -0.2], shade: 0.25 }),
  Array.from({ length: 11 }, (_, i) => part(ball(0.12, 0), '#ff9a2c', { at: [Math.sin(i * 2.4) * 0.82, 1.7 + (i % 4) * 0.27, Math.cos(i * 2.4) * 0.8], glow: 1.35 })),
])

const pottery = () => {
  const pot = (x, z, s, c, band) => [
    part(lathe([[0.18, 0], [0.4, 0.28], [0.36, 0.6], [0.16, 0.82], [0.22, 0.96]], 9), c, { at: [x, 0, z], scale: s }),
    part(cyl(0.41, 0.405, 0.09, 9), band, { at: [x, 0.38 * s, z], scale: s }),
    part(cyl(0.17, 0.17, 0.03, 9), '#1a1018', { at: [x, 0.93 * s, z], scale: s }),
  ]
  return join([
    pot(0, 0, 1.25, '#c8622f', '#fff0cf'), pot(0.68, 0.2, 0.85, '#1f6a9a', '#ffd166'), pot(-0.6, 0.34, 0.95, '#d8a04a', '#7b2f3a'),
    pot(-0.2, -0.65, 0.8, '#2f8a7a', '#fff0cf'), pot(0.42, -0.55, 0.65, '#c8622f', '#1f6a9a'), pot(0.2, 0.75, 0.6, '#f0e0c0', '#2f58b8'),
  ])
}

const well = () => join([
  part(cyl(1.15, 1.25, 0.8, 12, true), '#b8785a', { at: [0, 0.4, 0] }),
  part(torus(1.1, 0.14, 14), '#e0b080', { at: [0, 0.82, 0], rot: [Math.PI / 2, 0, 0] }),
  part(cyl(1.0, 1.0, 0.05, 12), '#1f5a8a', { at: [0, 0.5, 0], glow: 1.4 }),
  pair(s => part(cyl(0.07, 0.09, 1.7, 5), '#6a4430', { at: [1.05 * s, 1.5, 0] })),
  part(cyl(0.08, 0.08, 2.3, 6), '#8a5a3a', { at: [0, 2.25, 0], rot: [0, 0, Math.PI / 2] }),
  part(cyl(0.02, 0.02, 0.9, 4), '#e0d0a0', { at: [0.1, 1.8, 0] }),
  part(cyl(0.18, 0.14, 0.26, 7), '#a8703f', { at: [0.1, 1.3, 0] }),
])

const fountain = () => join([
  part(cyl(2.7, 2.85, 0.55, 8), '#c8a47a', { at: [0, 0.27, 0], rot: [0, Math.PI / 8, 0] }),
  part(cyl(2.76, 2.76, 0.16, 8), '#1f6aa8', { at: [0, 0.34, 0], rot: [0, Math.PI / 8, 0] }),
  part(cyl(0.3, 0.42, 1.2, 8), '#f0dcb4', { at: [0, 0.9, 0] }),
  part(lathe([[0.2, 0], [0.9, 0.22], [1.2, 0.42], [1.12, 0.44], [0, 0.4]], 12), '#b8946a', { at: [0, 1.3, 0] }),
  part(cyl(0.13, 0.2, 0.7, 8), '#f0dcb4', { at: [0, 2.0, 0] }),
  part(lathe([[0.1, 0], [0.45, 0.12], [0.6, 0.26], [0, 0.24]], 10), '#b8946a', { at: [0, 2.3, 0] }),
  part(ball(0.17, 1), '#ffd166', { at: [0, 2.72, 0], glow: 1.4 }),
])

const WALLS = ['#c8704a', '#d88a5a', '#b85f48', '#e0a06a', '#c87a5a', '#d8946a']

/** A house: crenels, a horseshoe door, lit windows. */
function house(r, w, h, d) {
  const c = WALLS[Math.floor(r() * WALLS.length)], parts = []
  parts.push(part(box(w, h, d), c, { at: [0, h / 2, 0], shade: 0.03 }))
  parts.push(part(box(w + 0.1, 0.25, d + 0.1), '#f0d0a0', { at: [0, h - 0.7, 0], shade: 0.05 }))
  const n = Math.max(3, Math.round(w / 0.9))
  for (let i = 0; i < n; i++) parts.push(part(wedge(0.5, 0.55, 0.4, 0.55), c, { at: [(i + 0.5) / n * w - w / 2, h + 0.27, d / 2 - 0.2] }))
  const door = r() < 0.65, z = d / 2
  if (door) {
    const dc = ['#1f6a8a', '#2f7a5a', '#6a3a2a', '#2f4a9a'][Math.floor(r() * 4)]
    parts.push(part(box(1.5, 2.1, 0.12), '#f0d8a8', { at: [0, 1.05, z + 0.03] }))
    parts.push(part(cyl(0.9, 0.9, 0.14, 12), '#f0d8a8', { at: [0, 2.05, z + 0.03], rot: [Math.PI / 2, 0, 0] }))
    parts.push(part(box(1.12, 2.0, 0.14), dc, { at: [0, 1.0, z + 0.06] }))
    parts.push(part(cyl(0.68, 0.68, 0.16, 12), dc, { at: [0, 2.02, z + 0.06], rot: [Math.PI / 2, 0, 0] }))
    for (let i = 0; i < 6; i++) parts.push(part(ball(0.06, 0), '#ffd166', { at: [(i % 2 - 0.5) * 0.6, 0.6 + Math.floor(i / 2) * 0.55, z + 0.15], glow: 1.4 }))
  }
  const cols = Math.max(1, Math.floor(w / 1.9)), rows = Math.floor((h - (door ? 3 : 1.2)) / 1.7)
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (r() < 0.25) continue
    const px = (x + 0.5) / cols * w - w / 2, py = h - 1.6 - y * 1.7, lit = r() < 0.7
    parts.push(part(box(0.72, 0.95, 0.1), '#f0d8a8', { at: [px, py, z + 0.02] }))
    parts.push(part(box(0.5, 0.72, 0.12), lit ? ['#ffb347', '#ffcf6a', '#ff8a4a'][Math.floor(r() * 3)] : '#3a2a4a', { at: [px, py, z + 0.04], glow: lit ? 1.7 : 1 }))
    parts.push(part(box(0.05, 0.72, 0.14), '#4a2a1a', { at: [px, py, z + 0.05] }))
    parts.push(part(box(0.5, 0.05, 0.14), '#4a2a1a', { at: [px, py, z + 0.05] }))
  }
  if (r() < 0.4) parts.push(part(ball(w * 0.24, 1), '#f0e0c8', { at: [0, h, -d * 0.1], scale: [1, 0.85, 1] }))
  return parts
}

const minaret = () => join([
  part(box(3.2, 13, 3.2), '#d8895a', { at: [0, 6.5, 0], shade: 0.02 }),
  part(box(3.35, 1.1, 3.35), '#1f8a86', { at: [0, 11.6, 0], shade: 0.15 }),
  [0, 1, 2, 3].map(i => part(wedge(0.55, 0.7, 0.55, 0.5), '#d8895a', { at: [(i - 1.5) * 0.85, 13.3, 1.35] })),
  [0, 1, 2].map(i => part(box(0.7, 1.4, 0.1), '#ffb347', { at: [0, 3.6 + i * 2.6, 1.62], glow: 1.8 })),
  part(box(1.8, 2.6, 1.8), '#e0a06a', { at: [0, 14.3, 0] }),
  part(ball(1.0, 1), '#2f9a8a', { at: [0, 15.9, 0] }),
  [0, 1, 2].map(i => part(ball(0.3 - i * 0.07, 1), '#ffd166', { at: [0, 17.05 + i * 0.48, 0], glow: 1.5 })),
])

export function buildTown(scene, sim) {
  const group = new THREE.Group()
  scene.add(group)
  const lamps = [], glows = []
  const lamp = (x, z, y, radius, rgb, power) => lamps.push({ x, z, y, radius, color: rgb, power })
  const solid = dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.18 })
  const windy = dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.18, sway: 0.022 })
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const place = (geometry, spots, material = solid) => {
    if (!spots.length) return
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
    spots.forEach(({ x, z, turn = 0, size = 1 }, i) =>
      mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(size, size, size))))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }

  // Ground.
  const stones = cobbles()
  stones.repeat.set(140 / 7, 140 / 7)
  const floorMat = dress(new THREE.MeshLambertMaterial({ map: stones, color: '#b8a4a8' }), { ground: true })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140).rotateX(-Math.PI / 2), floorMat)
  floor.receiveShadow = true
  group.add(floor)
  const tiles = zellige()
  const disc = (inner, outer, y, scale, color = '#ffffff') => {
    const g = new THREE.RingGeometry(inner, outer, 64, 1).rotateX(-Math.PI / 2)
    const p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / scale, p.getZ(i) / scale)
    const mesh = new THREE.Mesh(g, dress(new THREE.MeshLambertMaterial({ map: tiles, color }), { ground: true }))
    mesh.position.y = y
    mesh.receiveShadow = true
    group.add(mesh)
  }
  const band = (inner, outer, color) => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64).rotateX(-Math.PI / 2), dress(new THREE.MeshLambertMaterial({ color }), { ground: true }))
    mesh.position.y = 0.022
    mesh.receiveShadow = true
    group.add(mesh)
  }
  disc(2, 9.6, 0.012, 7.4, '#8d86a0')
  band(9.5, 9.8, '#9a8f86'); band(9.8, 10.2, '#1c4a86'); band(10.2, 10.4, '#9a8f86')

  // Scenery that the rules know about.
  const by = Array.from({ length: 8 }, () => [])
  const r = rng(4242)
  const n = sim.getU('n_rocks')
  for (let i = 0; i < n; i++) {
    const p = sim.at + World.rocks + i * Rock.SIZE
    by[sim.u[p + Rock.kind]].push({ x: sim.f[p], z: sim.f[p + 1], turn: r() * 6.28 })
  }
  const facing = s => ({ ...s, turn: (r() - 0.5) * 0.7 })
  place(fountain(), by[0].map(s => ({ ...s, turn: 0 })))
  const spice = by[1].map(facing), cloth = by[5].map(facing)
  for (let v = 0; v < 2; v++) {
    place(spiceStall(v), spice.filter((_, i) => i % 2 === v), windy)
    place(fabricStall(v), cloth.filter((_, i) => i % 2 === v), windy)
  }
  // Water that moves, with the lamps and the falling drops in it.
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uDawn: uniforms.uDawn },
    vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; uniform float uTime, uDawn;
      float cell(vec2 p) { vec2 i = floor(p), f = fract(p); float m = 1.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = fract(sin(vec2(dot(i + g, vec2(127.1, 311.7)), dot(i + g, vec2(269.5, 183.3)))) * 43758.5);
          m = min(m, length(g + 0.5 + 0.4 * sin(uTime * 1.4 + 6.28 * o) - f)); } return m; }
      void main() { float d = length(vP.xz); float web = pow(cell(vP.xz * 1.7), 3.0) + 0.6 * pow(cell(vP.xz * 3.1 + 4.0), 3.0);
        float ripple = pow(0.5 + 0.5 * sin(d * 13.0 - uTime * 6.0), 6.0) * smoothstep(2.5, 0.5, d);
        vec3 c = mix(vec3(0.015, 0.16, 0.30), vec3(0.04, 0.42, 0.52), smoothstep(2.4, 0.4, d));
        c += vec3(0.25, 0.95, 1.05) * web * 0.75 + vec3(0.5, 0.9, 1.0) * ripple * 0.3 + vec3(1.0, 0.5, 0.2) * smoothstep(1.9, 2.4, d) * 0.22;
        gl_FragColor = vec4(c * (1.0 + uDawn * 0.7), 1.0); }`,
  })
  for (const [radius, y, seg] of [[2.42, 0.57, 8], [1.08, 1.72, 12]]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(radius, seg, Math.PI / 8).rotateX(-Math.PI / 2), waterMat)
    w.position.y = y
    group.add(w)
  }
  place(palm(), by[2].map(s => ({ ...s, size: 0.9 + r() * 0.3 })), windy)
  place(lampPost(), by[3])
  place(pottery(), by[4])
  place(orangeTree(), by[6], windy)
  place(well(), by[7])

  const warm = [255, 142, 52], tints = [warm, warm, warm, [255, 96, 84], [255, 170, 70], [90, 190, 255], [230, 90, 220]]
  by[3].forEach((s, i) => {
    const t = i < 8 ? warm : tints[Math.floor(r() * tints.length)]
    lamp(s.x, s.z, 3, 8.5, t, 0.85)
    glows.push({ ...s, color: t })
  })
  for (const s of [...spice, ...cloth]) lamp(s.x, s.z + 0.8, 1.8, 5.5, [255, 160, 80], 0.6)
  lamp(0, 0, 1, 10, [60, 190, 210], 0.5)
  for (const s of by[7]) lamp(s.x, s.z, 1, 3.5, [60, 140, 230], 0.5)

  // Rugs left on the ground.
  const rugTex = canvas(256, (g, S) => {
    g.fillStyle = '#b02a40'; g.fillRect(0, 0, S, S)
    g.fillStyle = '#ffd98a'; g.fillRect(10, 10, S - 20, S - 20)
    g.fillStyle = '#24407a'; g.fillRect(20, 20, S - 40, S - 40)
    g.fillStyle = '#c23a45'; g.fillRect(38, 38, S - 76, S - 76)
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#ffd98a', '#1f7a7a', '#fff0d0'][i]
      star(g, S / 2, S / 2, 76 - i * 24, 0.7, 4 + (i % 2) * 4); g.fill()
    }
    g.fillStyle = '#ffd98a'
    for (let i = 0; i < 9; i++) { star(g, 29, 26 + i * 25.5, 7, 0.4, 4); g.fill(); star(g, S - 29, 26 + i * 25.5, 7, 0.4, 4); g.fill() }
  })
  const rugs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.1, 3.3).rotateX(-Math.PI / 2), dress(new THREE.MeshLambertMaterial({ map: rugTex }), { ground: true }), 42)
  const tint = new THREE.Color()
  for (let i = 0; i < 42; i++) {
    let x, z
    do { x = (r() - 0.5) * 100; z = (r() - 0.5) * 100 } while (Math.hypot(x, z) < 13)
    rugs.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.016 + i * 0.0002, z), q.setFromAxisAngle(up, r() * 6.28), new THREE.Vector3(1, 1, 1)))
    rugs.setColorAt(i, tint.setHSL(r(), 0.25, 0.78))
  }
  rugs.receiveShadow = true
  rugs.frustumCulled = false
  group.add(rugs)

  // Houses around the square. The south side stays low, so it never hides the hero.
  const north = [], sides = [], south = []
  for (let x = -62; x < 62;) {
    const w = 3.6 + r() * 3.4, h = 5 + r() * 4.5
    const move = (list, dx, dy, dz, turn) => list.map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationY(turn)).translate(dx, dy, dz))
    north.push(move(house(r, w, h, 5).flat(3), x + w / 2, 0, -ARENA - 3, 0))
    sides.push(move(house(r, w, h * 0.8, 5).flat(3), -ARENA - 3, 0, x + w / 2, Math.PI / 2))
    sides.push(move(house(r, w, h * 0.8, 5).flat(3), ARENA + 3, 0, x + w / 2, -Math.PI / 2))
    south.push(part(box(w, 1, 0.8), WALLS[Math.floor(r() * 6)], { at: [x + w / 2, 0.5, ARENA + 0.9] }))
    for (let i = 0; i < 4; i++) south.push(part(wedge(0.5, 0.4, 0.6, 0.6), '#e0a06a', { at: [x + (i + 0.5) / 4 * w, 1.2, ARENA + 0.9] }))
    south.push(part(box(w - 0.3, 1.2 + r() * 1.2, 5), WALLS[Math.floor(r() * 6)], { at: [x + w / 2, 0.6, ARENA + 5.5] }))
    if (r() < 0.8) {
      const t = r() < 0.75 ? warm : [255, 90, 130]
      lamp(x + w / 2, -ARENA + 0.4, 2, 7, t, 0.75)
      lamp(-ARENA + 0.4, x + w / 2, 2, 7, t, 0.7)
      lamp(ARENA - 0.4, x + w / 2, 2, 7, t, 0.7)
    }
    x += w
  }
  for (const list of [north, sides, south]) {
    const mesh = new THREE.Mesh(join(list), solid)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  place(minaret(), [{ x: -14, z: -62 }, { x: 40, z: -64, size: 0.75 }])

  // Strings of small lamps between the posts of the square.
  const posts = by[3].slice(0, 8), bulbs = []
  posts.forEach((a, i) => {
    const b = posts[(i + 1) % posts.length]
    for (let k = 1; k < 10; k++) {
      const t = k / 10
      bulbs.push([a.x + (b.x - a.x) * t, 3.35 - Math.sin(t * Math.PI) * 0.85, a.z + (b.z - a.z) * t, k + i])
    }
  })
  const bulbMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial(), bulbs.length)
  bulbs.forEach(([x, y, z, k], i) => {
    bulbMesh.setMatrixAt(i, m.makeTranslation(x, y, z))
    bulbMesh.setColorAt(i, tint.set(['#ffb347', '#ff5a6a', '#5ad8ff', '#ffe58a', '#b87aff'][k % 5]).multiplyScalar(2.6))
  })
  bulbMesh.frustumCulled = false
  group.add(bulbMesh)

  paintLightMap(lamps)

  // Lace of light on the ground, turning very slowly, and a halo around each lamp.
  const laceMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: lace() }, uTime: uniforms.uTime, uLamp: uniforms.uLamp },
    vertexShader: `varying vec2 vUv; varying vec3 vC; varying float vS; uniform float uTime;
      void main() { vUv = uv; vC = instanceColor; vS = instanceMatrix[3].x;
        float a = uTime * 0.06 + instanceMatrix[3].z; vec3 p = position; float c = cos(a), s = sin(a);
        p.xz = mat2(c, s, -s, c) * p.xz;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vS; uniform sampler2D uMap; uniform float uTime, uLamp;
      void main() { float d = length(vUv - 0.5) * 2.0;
        float k = texture2D(uMap, vUv).r * smoothstep(1.0, 0.25, d);
        gl_FragColor = vec4(vC * k * 0.42 * uLamp * (0.9 + 0.1 * sin(uTime * 6.0 + vS)), 1.0); }`,
  })
  const laceMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.5, 9.5).rotateX(-Math.PI / 2), laceMat, glows.length)
  const haloMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uLamp: uniforms.uLamp, uTime: uniforms.uTime },
    vertexShader: `varying vec2 vUv; varying vec3 vC; varying float vS;
      void main() { vUv = uv; vC = instanceColor; vS = instanceMatrix[3].x;
        vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); c.xy += position.xy; c.z += 0.6;
        gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vC; varying float vS; uniform float uLamp, uTime;
      void main() { float d = length(vUv - 0.5) * 2.0; float k = pow(max(0.0, 1.0 - d), 2.6);
        gl_FragColor = vec4(vC * k * 0.7 * uLamp * (0.92 + 0.08 * sin(uTime * 8.0 + vS * 3.0)), 1.0); }`,
  })
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 4.6), haloMat, glows.length)
  glows.forEach((s, i) => {
    tint.setRGB(s.color[0] / 255, s.color[1] / 255, s.color[2] / 255)
    laceMesh.setMatrixAt(i, m.makeTranslation(s.x, 0.035, s.z))
    laceMesh.setColorAt(i, tint)
    halo.setMatrixAt(i, m.makeTranslation(s.x, 3.0, s.z))
    halo.setColorAt(i, tint)
  })
  for (const mesh of [laceMesh, halo]) { mesh.frustumCulled = false; group.add(mesh) }
  halo.renderOrder = 6

  // Sky: seen on the title screen and in the finale.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uDawn: uniforms.uDawn, uTime: uniforms.uTime },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; uniform float uDawn, uTime;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      void main() { vec3 d = normalize(vP); float y = max(d.y, 0.0);
        vec3 night = mix(vec3(0.20, 0.10, 0.34), vec3(0.015, 0.02, 0.09), pow(y, 0.45));
        vec3 dawn = mix(vec3(1.5, 0.62, 0.32), vec3(0.22, 0.32, 0.62), pow(y, 0.5));
        vec3 c = mix(night, dawn, uDawn);
        vec2 g = vec2(atan(d.x, d.z) * 46.0 * sqrt(1.0 - d.y * d.y), d.y * 46.0) * 1.5; vec2 id = floor(g); float s = h(id);
        float tw = 0.6 + 0.4 * sin(uTime * 2.0 + s * 90.0);
        c += step(0.93, s) * smoothstep(0.02 + 0.16 * fract(s * 77.0), 0.0, length(fract(g) - 0.5)) * tw * (1.0 - uDawn) * 1.6;
        vec3 md = normalize(vec3(0.40, 0.255, -0.85)); float m = dot(d, md);
        float moon = smoothstep(0.9978, 0.9981, m) * (1.0 - smoothstep(0.9979, 0.9982, dot(d, normalize(md + vec3(0.034, 0.02, 0.0)))));
        c += (moon * vec3(1.25, 1.15, 0.9) + pow(max(m, 0.0), 260.0) * vec3(0.16, 0.14, 0.26)) * (1.0 - uDawn);
        gl_FragColor = vec4(c, 1.0); }`,
  }))
  sky.frustumCulled = false
  sky.renderOrder = -10
  group.add(sky)
  return { group, sky, posts: by[3] }
}
