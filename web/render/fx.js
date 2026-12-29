// Particles, damage numbers and ground effects. The GPU animates them; JavaScript only writes births.
import * as THREE from 'three'
import { K } from '../layout.js'
import { uniforms } from './light.js'

const QUAD = new THREE.PlaneGeometry(1, 1)
const NOISE = /* glsl */`
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.0) * 0.3 + noise(p * 4.3 + 3.0) * 0.15; }
`
const PREMULTIPLIED = {
  transparent: true, depthWrite: false, blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
}

function instanced(max, attributes) {
  const g = new THREE.InstancedBufferGeometry()
  g.index = QUAD.index
  g.setAttribute('position', QUAD.attributes.position)
  g.setAttribute('uv', QUAD.attributes.uv)
  const a = {}
  for (const [name, size] of Object.entries(attributes)) {
    a[name] = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size).setUsage(THREE.DynamicDrawUsage)
    g.setAttribute(name, a[name])
  }
  g.instanceCount = max
  return { g, a }
}

/** Ring buffer: writes births and uploads only the part that changed. */
class Pool {
  constructor(max, attributes) {
    Object.assign(this, instanced(max, attributes), { max, at: 0, dirty: 0 })
    this.list = Object.values(this.a)
  }
  next() {
    const i = this.at
    this.at = (this.at + 1) % this.max
    this.dirty = Math.min(this.max, this.dirty + 1)
    return i
  }
  flush() {
    if (!this.dirty) return
    const start = this.at - this.dirty
    for (const a of this.list) {
      a.clearUpdateRanges()
      if (start >= 0) a.addUpdateRange(start * a.itemSize, this.dirty * a.itemSize)
      else {
        a.addUpdateRange(0, this.at * a.itemSize)
        a.addUpdateRange((this.max + start) * a.itemSize, -start * a.itemSize)
      }
      a.needsUpdate = true
    }
    this.dirty = 0
  }
}

export const SOFT = 0, STREAK = 1, SMOKE = 2, STAR = 3, PETAL = 4, HEART = 5, RING = 10, BURST = 11, SCORCH = 12
const color = new THREE.Color()
const colors = new Map()
const rgb = c => {
  if (typeof c !== 'string') return c
  if (!colors.has(c)) colors.set(c, new THREE.Color(c))
  return colors.get(c)
}
const rand = (a, b) => a + Math.random() * (b - a)

export function createFx(scene) {
  let now = 0
  const time = { value: 0 }

  const p = new Pool(7000, { aPos: 3, aVel: 3, aTime: 4, aCol: 4, aShape: 4 })
  p.a.aTime.array.fill(-100)
  const particles = new THREE.Mesh(p.g, new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { uTime: time },
    vertexShader: /* glsl */`
      attribute vec3 aPos, aVel; attribute vec4 aTime, aCol, aShape;
      uniform float uTime; varying vec2 vUv; varying vec4 vCol; varying float vK, vType, vSeed;
      void main() {
        float t = uTime - aTime.x, k = t / aTime.y;
        vUv = uv * 2.0 - 1.0; vK = k; vType = aShape.x; vCol = aCol; vSeed = aPos.x + aPos.z + aTime.x;
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float drag = max(aTime.w, 0.001);
        vec3 pos = aPos + aVel * (1.0 - exp(-drag * t)) / drag;
        pos.y += 0.5 * aTime.z * t * t;
        if (aTime.z < 0.0) pos.y = max(pos.y, 0.05);
        float size = mix(aShape.y, aShape.z, 1.0 - pow(1.0 - k, 3.0));
        if (aShape.x >= 9.5) {
          gl_Position = projectionMatrix * viewMatrix * vec4(pos + vec3(position.x, 0.0, -position.y) * size * 2.0, 1.0);
          return;
        }
        vec4 mv = viewMatrix * vec4(pos, 1.0);
        vec2 q = position.xy * size * 2.0;
        if (aShape.x > 0.5 && aShape.x < 1.5) {
          vec3 v = (viewMatrix * vec4(aVel * exp(-drag * t) + vec3(0.0, aTime.z * t, 0.0), 0.0)).xyz;
          float speed = length(v.xy); vec2 dir = speed > 0.01 ? v.xy / speed : vec2(0.0, 1.0);
          q = dir * position.y * (size * 2.0 + speed * 0.075) + vec2(-dir.y, dir.x) * position.x * size;
        } else {
          float a = aShape.w * t + vSeed; float c = cos(a), s = sin(a); q = mat2(c, s, -s, c) * q;
        }
        mv.xy += q;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying vec4 vCol; varying float vK, vType, vSeed;
      ${NOISE}
      void main() {
        float d = length(vUv), a = 0.0; vec3 c = vCol.rgb;
        float fade = 1.0 - vK;
        if (vType < 0.5) a = pow(max(0.0, 1.0 - d), 2.0) * fade;
        else if (vType < 1.5) a = max(0.0, 1.0 - abs(vUv.x)) * smoothstep(1.0, 0.4, abs(vUv.y)) * fade;
        else if (vType < 2.5) {
          float n = fbm(vUv * 1.7 + vSeed);
          float edge = d + (n - 0.5) * 0.7;
          a = smoothstep(0.95, 0.55, edge) * smoothstep(1.0, 0.35, vK) * smoothstep(0.0, 0.08, vK) * 0.8;
          c *= 0.72 + 0.5 * smoothstep(0.5, -0.6, vUv.x * 0.4 - vUv.y + (n - 0.5));
        } else if (vType < 3.5) {
          float an = atan(vUv.y, vUv.x); float r = 0.45 + 0.4 * abs(cos(an * 2.0)) * abs(cos(an * 2.0));
          a = smoothstep(r, r - 0.12, d) * smoothstep(1.0, 0.6, vK);
        } else if (vType < 4.5) a = smoothstep(1.0, 0.8, length(vUv * vec2(1.0, 2.1))) * smoothstep(1.0, 0.7, vK);
        else if (vType < 5.5) {
          vec2 h = vUv * vec2(1.2, -1.2) + vec2(0.0, 0.1); h.y = -h.y; h.y -= sqrt(abs(h.x)) * 0.55;
          a = smoothstep(0.8, 0.68, length(h)) * smoothstep(1.0, 0.6, vK);
        } else if (vType < 10.5) {
          float w = mix(0.34, 0.04, vK); a = smoothstep(w, 0.0, abs(d - 0.86)) * fade * step(d, 1.0);
        } else if (vType < 11.5) {
          float an = atan(vUv.y, vUv.x) + vSeed; float ray = pow(abs(cos(an * 4.0)), 5.0);
          a = (1.0 - d) * ray * fade * step(d, 1.0) + pow(max(0.0, 1.0 - d), 3.0) * fade;
        } else a = smoothstep(1.0, 0.2, d + noise(vUv * 4.0 + vSeed) * 0.5) * smoothstep(1.0, 0.5, vK) * 0.55;
        if (a < 0.004) discard;
        gl_FragColor = vec4(c * a, a * (1.0 - vCol.a));
      }`,
  }))
  particles.frustumCulled = false
  particles.renderOrder = 8
  scene.add(particles)

  /** add: 1 = light, 0 = paint. */
  function spawn(shape, x, y, z, vx, vy, vz, life, size, end, tint, { add = 1, gravity = 0, drag = 0, spin = 0, power = 1 } = {}) {
    const i = p.next(), c = rgb(tint), a = p.a
    a.aPos.setXYZ(i, x, y, z)
    a.aVel.setXYZ(i, vx, vy, vz)
    a.aTime.setXYZW(i, now, life, gravity, drag)
    a.aCol.setXYZW(i, c.r * power, c.g * power, c.b * power, add)
    a.aShape.setXYZW(i, shape, size, end, spin)
  }

  // Digits: a small atlas drawn once.
  const GLYPHS = '0123456789+!KO'
  const atlas = document.createElement('canvas')
  atlas.width = 1024; atlas.height = 96
  const g = atlas.getContext('2d')
  const cell = 1024 / 16
  const paint = () => {
    g.clearRect(0, 0, 1024, 96)
    g.font = '700 58px Lemonada, sans-serif'
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    ;[...GLYPHS].forEach((ch, i) => {
      g.lineWidth = 13; g.strokeStyle = '#00f'; g.strokeText(ch, (i + 0.5) * cell, 50)
      g.fillStyle = '#f00'; g.fillText(ch, (i + 0.5) * cell, 50)
    })
    atlasTex.needsUpdate = true
  }
  const atlasTex = new THREE.CanvasTexture(atlas)
  document.fonts.load('700 58px Lemonada').then(paint, paint)
  const d = new Pool(1200, { aPos: 3, aChar: 4, aTint: 3 })
  d.a.aChar.array.fill(-100)
  const digits = new THREE.Mesh(d.g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uTime: time, uMap: { value: atlasTex } },
    vertexShader: /* glsl */`
      attribute vec3 aPos, aTint; attribute vec4 aChar; uniform float uTime;
      varying vec2 vUv; varying vec3 vC; varying float vA;
      void main() {
        float t = (uTime - aChar.z) / 0.62;
        if (t < 0.0 || t >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float pop = t < 0.16 ? mix(0.3, 1.45, t / 0.16) : mix(1.45, 1.0, min(1.0, (t - 0.16) / 0.2));
        pop *= 1.0 - smoothstep(0.75, 1.0, t) * 0.6;
        vec4 mv = viewMatrix * vec4(aPos + vec3(0.0, 1.25 * (1.0 - pow(1.0 - t, 3.0)), 0.0), 1.0);
        mv.xy += (vec2(aChar.y, 0.0) + position.xy * vec2(1.0, 1.5)) * aChar.w * pop;
        gl_Position = projectionMatrix * mv;
        vUv = vec2((aChar.x + uv.x) / 16.0, uv.y); vC = aTint; vA = 1.0 - smoothstep(0.7, 1.0, t);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vC; varying float vA;
      void main() { vec4 m = texture2D(uMap, vUv); if (m.a < 0.05) discard;
        gl_FragColor = vec4(mix(vec3(0.05, 0.015, 0.07), vC, m.r), m.a * vA); }`,
  }))
  digits.frustumCulled = false
  digits.renderOrder = 20
  scene.add(digits)
  function number(text, x, y, z, size, tint) {
    const s = String(text), c = rgb(tint)
    for (let k = 0; k < s.length; k++) {
      const i = d.next()
      d.a.aPos.setXYZ(i, x, y, z)
      d.a.aChar.setXYZW(i, GLYPHS.indexOf(s[k]), (k - (s.length - 1) / 2) * 0.62, now, size)
      d.a.aTint.setXYZ(i, c.r, c.g, c.b)
    }
  }

  // Ground zones from the rules.
  const z = instanced(K.MAX_ZONES, { aPlace: 4, aInfo: 4, aMore: 2 })
  const zones = new THREE.Mesh(z.g, new THREE.ShaderMaterial({
    ...PREMULTIPLIED, uniforms: { uTime: time },
    vertexShader: /* glsl */`
      attribute vec4 aPlace, aInfo; attribute vec2 aMore; varying vec2 vP; varying vec4 vInfo; varying vec2 vMore; varying float vR;
      void main() {
        vec2 q = position.xy * 2.0; vP = q; vInfo = aInfo; vMore = aMore; vR = aPlace.w;
        vec3 w = vec3(aPlace.x, aPlace.y, aPlace.z);
        if (aInfo.x == ${K.Z_LINE}.0) {
          float s = sin(aInfo.w), c = cos(aInfo.w); vec2 f = vec2(s, c), r = vec2(c, -s);
          vec2 o = f * (q.y * 0.5 + 0.5) * aMore.x + r * q.x * aPlace.w; w.xz += o;
        } else w.xz += vec2(q.x, -q.y) * aPlace.w * 1.12;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime; varying vec2 vP; varying vec4 vInfo; varying vec2 vMore; varying float vR;
      ${NOISE}
      void main() {
        float kind = floor(vInfo.x + 0.5), t = vInfo.y, life = vInfo.z, a = 0.0, add = 0.0; vec3 c = vec3(0.0);
        vec2 p = vP * 1.12; float d = length(p);
        float out_ = smoothstep(life, life - 0.45, t), in_ = smoothstep(0.0, 0.18, t);
        if (kind == ${K.Z_TEA}.0) {
          // vMore.x = how far the stream has gone, vInfo.w = where it started.
          float ang = mod(atan(p.x, -p.y) - vInfo.w, 6.28318);
          float wet = step(ang, vMore.x); float head = exp(-max(0.0, vMore.x - ang) * 3.2) * wet;
          float wave = noise(vec2(ang * 5.0, d * 6.0 - uTime * 3.0));
          float ring = smoothstep(0.24, 0.0, abs(d - 0.8 - (wave - 0.5) * 0.12));
          float inner = smoothstep(1.0, 0.55, d) * smoothstep(0.05, 0.6, d);
          float end = smoothstep(life, 0.42, t);
          a = (ring * 0.95 + inner * 0.25) * wet * end;
          c = mix(vec3(0.75, 0.42, 0.06), vec3(1.0, 0.85, 0.3), wave) * 0.9 + vec3(1.9, 1.7, 0.7) * head * ring;
          c += vec3(0.3, 0.75, 0.2) * smoothstep(0.62, 0.8, noise(p * 6.0 + 3.0)) * ring; add = 0.55;
        } else if (kind == ${K.Z_OIL}.0) {
          float edge = d + (fbm(p * 2.0 + vInfo.w * 9.0) - 0.5) * 0.5; float grow = mix(0.3, 1.0, 1.0 - pow(1.0 - min(1.0, t * 3.5), 3.0));
          a = smoothstep(0.9 * grow, 0.8 * grow, edge) * out_ * 0.86;
          float sheen = fbm(p * 2.6 + vec2(uTime * 0.25, vInfo.w)); float band = 0.5 + 0.5 * sin(sheen * 22.0 + uTime * 1.5);
          c = mix(vec3(0.62, 0.30, 0.03), vec3(1.0, 0.66, 0.12), sheen) + vec3(0.9, 0.75, 0.4) * pow(band, 9.0) * 0.8;
          c += vec3(1.2, 1.0, 0.6) * smoothstep(0.12, 0.0, abs(edge - 0.78 * grow)) * 0.45;
        } else if (kind == ${K.Z_SMOKE}.0) {
          float s = fbm(p * 2.4 + vec2(uTime * 0.35, -uTime * 0.2) + vInfo.w); a = smoothstep(1.0, 0.35, d + (s - 0.5) * 0.6) * in_ * out_ * 0.5;
          c = mix(vec3(0.20, 0.36, 0.16), vec3(0.62, 0.85, 0.42), s);
        } else if (kind == ${K.Z_NAIL}.0) {
          float sprung = step(0.5, vInfo.w); float r = smoothstep(0.05, 0.0, abs(d - 0.92));
          a = mix(r * 0.28 * step(0.0, sin(atan(p.y, p.x) * 16.0 + uTime)), (r + 0.4 * (1.0 - d)) * out_, sprung) * step(d, 1.0);
          c = vec3(0.8, 0.95, 1.4); add = 0.8;
        } else if (kind == ${K.Z_LINE}.0) {
          float k = t / life, y = vP.y * 0.5 + 0.5; float side = smoothstep(0.86, 0.98, abs(vP.x));
          float arrow = step(0.5, fract(y * 9.0 - abs(vP.x) * 0.35 - uTime * 2.6));
          a = (side * 0.9 + arrow * 0.32 + 0.12) * smoothstep(1.0, 0.7, y) * (0.6 + 0.4 * sin(uTime * 30.0)) * step(y, k * 2.5);
          c = vec3(1.9, 0.24, 0.12); add = 0.7;
        } else if (kind == ${K.Z_CHARM}.0) {
          float rings = pow(0.5 + 0.5 * sin(d * 26.0 + uTime * 11.0), 4.0); float an = atan(p.y, p.x);
          float pet = 0.7 + 0.3 * cos(an * 8.0 + uTime); a = rings * pet * smoothstep(1.0, 0.7, d) * in_ * out_ * 0.4;
          c = mix(vec3(0.35, 1.3, 1.6), vec3(1.6, 0.35, 1.0), d); add = 0.85;
        }
        if (a < 0.004) discard;
        gl_FragColor = vec4(c * a, a * (1.0 - add));
      }`,
  }))
  zones.frustumCulled = false
  zones.renderOrder = 2
  scene.add(zones)

  // Soft contact shadows keep every character on the ground.
  const b = instanced(1024, { aPlace: 4 })
  const blobs = new THREE.Mesh(b.g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aPlace; varying vec2 vP; varying float vA;
      void main() { vP = position.xy * 2.0; vA = aPlace.w; gl_Position = projectionMatrix * viewMatrix * vec4(aPlace.x + vP.x * aPlace.z, 0.045, aPlace.y - vP.y * aPlace.z, 1.0); }`,
    fragmentShader: 'varying vec2 vP; varying float vA; void main() { float k = 1.0 - dot(vP, vP); if (k < 0.0) discard; gl_FragColor = vec4(0.03, 0.01, 0.07, k * vA); }',
  }))
  blobs.frustumCulled = false
  blobs.renderOrder = 1
  scene.add(blobs)

  const puff = (x, z, n, tint, { size = 0.5, speed = 2, y = 0.4, life = 0.6, rise = 1 } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = rand(0.3, 1) * speed
      spawn(SMOKE, x, y, z, Math.cos(a) * v, rand(0.2, 1) * rise, Math.sin(a) * v, life * rand(0.7, 1.2), size * 0.4, size * rand(0.8, 1.3), tint, { add: 0, drag: 3, spin: rand(-1, 1) })
    }
  }
  const sparks = (x, y, z, n, tint, { speed = 8, dx = 0, dz = 0, size = 0.06, life = 0.32, power = 2.2 } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = rand(0.3, 1) * speed
      spawn(STREAK, x, y, z, Math.cos(a) * v + dx, rand(0.1, 0.8) * speed, Math.sin(a) * v + dz, life * rand(0.6, 1.3), size, size * 0.3, tint, { gravity: -16, drag: 2.5, power })
    }
  }
  const ring = (x, z, size, tint, { life = 0.4, power = 1.5, start = 0.2, y = 0.08 } = {}) =>
    spawn(RING, x, y, z, 0, 0, 0, life, start, size, tint, { power })
  const stars = (x, y, z, n, tint, { speed = 5, size = 0.18, life = 0.7, gravity = -12, shape = STAR, power = 1.7, add = 0.6 } = {}) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = rand(0.4, 1) * speed
      spawn(shape, x, y, z, Math.cos(a) * v, rand(0.5, 1.2) * speed, Math.sin(a) * v, life * rand(0.7, 1.2), size, size * 0.2, Array.isArray(tint) ? tint[i % tint.length] : tint, { add, gravity, drag: 1.2, spin: rand(-9, 9), power })
    }
  }

  return {
    spawn, number, puff, sparks, ring, stars, rand, color,
    zones: z, blobs: b,
    get now() { return now },
    update(dt) {
      now += dt
      time.value = now
      uniforms.uTime.value = now
      p.flush()
      d.flush()
    },
  }
}
