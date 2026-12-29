// Draws the entities of the rules: reads wasm memory each frame, writes instance matrices.
import * as THREE from 'three'
import { World, Foe, Shot, Zone, Gem, K } from '../layout.js'
import * as models from './models.js'
import { dress, outlineMaterial, puppetDepth } from './light.js'

const COATS = ['#ff9a4a', '#e8e4f0', '#9a94b8', '#ffd9a0', '#c87a4a', '#6a6488', '#ffb870'].map(c => new THREE.Color(c))
const GEMS = [['#2ff0d0', 1.25], ['#4aa0ff', 1.6], ['#c86aff', 1.7], ['#ffc23a', 1.7], ['#ff4a6a', 1.9]].map(([c, k]) => new THREE.Color(c).multiplyScalar(k))
const gemTier = v => v < 2 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 20 ? 3 : 4
const WHITE = new THREE.Color(1, 1, 1)
const backOut = t => { const u = t - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u }

class Troop {
  constructor(scene, geometry, max, { outline = 0.035, outlineColor, shadow = true, rim = 0.5 } = {}) {
    this.max = max
    this.n = 0
    this.state = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aState', this.state)
    this.mesh = new THREE.InstancedMesh(geometry, dress(new THREE.MeshLambertMaterial({ vertexColors: true }), { puppet: true, rim }), max)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage)
    this.mesh.castShadow = shadow
    this.mesh.receiveShadow = true
    this.mesh.customDepthMaterial = puppetDepth()
    this.meshes = [this.mesh]
    if (outline) {
      const o = new THREE.InstancedMesh(geometry, outlineMaterial(outlineColor, outline), max)
      o.instanceMatrix = this.mesh.instanceMatrix
      this.meshes.push(o)
    }
    for (const m of this.meshes) { m.frustumCulled = false; m.count = 0; scene.add(m) }
    this.m = this.mesh.instanceMatrix.array
    this.c = this.mesh.instanceColor.array
    this.s = this.state.array
  }
  begin() { this.n = 0 }
  /** Position, yaw, pitch, roll, scale, then limb phase, limb movement, flash and colour. */
  put(x, y, z, yaw, pitch, roll, sx, sy, sz, phase = 0, move = 0, flash = 0, tint = WHITE) {
    if (this.n >= this.max) return
    const i = this.n++, o = i * 16, m = this.m
    const cy = Math.cos(yaw), ny = Math.sin(yaw), cx = Math.cos(pitch), nx = Math.sin(pitch), cz = Math.cos(roll), nz = Math.sin(roll)
    // Yaw * pitch * roll * scale.
    m[o] = (cy * cz + ny * nx * nz) * sx; m[o + 1] = cx * nz * sx; m[o + 2] = (-ny * cz + cy * nx * nz) * sx; m[o + 3] = 0
    m[o + 4] = (-cy * nz + ny * nx * cz) * sy; m[o + 5] = cx * cz * sy; m[o + 6] = (ny * nz + cy * nx * cz) * sy; m[o + 7] = 0
    m[o + 8] = ny * cx * sz; m[o + 9] = -nx * sz; m[o + 10] = cy * cx * sz; m[o + 11] = 0
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1
    this.s[i * 4] = phase; this.s[i * 4 + 1] = move; this.s[i * 4 + 2] = flash
    this.c[i * 3] = tint.r; this.c[i * 3 + 1] = tint.g; this.c[i * 3 + 2] = tint.b
  }
  end() {
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor, this.state]) {
      a.clearUpdateRanges()
      if (this.n) { a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true }
    }
    for (const m of this.meshes) { m.count = this.n; m.visible = this.n > 0 }
  }
}

export function createActors(scene, sim, fx) {
  const t = {
    hero: new Troop(scene, models.hero(), 1, { outline: 0.045, outlineColor: 0x2a0d1a, rim: 0.8 }),
    foes: [
      new Troop(scene, models.cat(), 820, { outline: 0.038 }),
      new Troop(scene, models.guide(), 24), new Troop(scene, models.seller(), 24), new Troop(scene, models.charmer(), 24),
      new Troop(scene, models.monkey(), 24), new Troop(scene, models.dealer(), 24),
      new Troop(scene, models.taxi(), 6, { outline: 0.06 }), new Troop(scene, models.aicha(), 4, { outline: 0.045, outlineColor: 0x0a2a4a, rim: 1.2 }),
    ],
    shoe: new Troop(scene, models.babouche(), 64),
    mum: new Troop(scene, models.babouche('#ff6aa0', '#8a2f6a'), 32),
    fury: new Troop(scene, models.babouche('#ff7a2a', '#ffd166'), 64, { outlineColor: 0x5a0a0a }),
    goat: new Troop(scene, models.goat(), 40),
    cobra: new Troop(scene, models.cobra(), 48),
    carpet: new Troop(scene, models.carpet(), 64),
    bottle: new Troop(scene, models.bottle(), 24),
    orb: new Troop(scene, models.orb(), 128, { shadow: false, outlineColor: 0x1a3aff }),
    lid: new Troop(scene, models.lid(), 8),
    nail: new Troop(scene, models.nail(), 40),
    gem: new Troop(scene, models.gem(), K.MAX_GEMS, { outline: 0.03, shadow: false }),
    orange: new Troop(scene, models.orange(), 24),
    magnet: new Troop(scene, models.magnet(), 24),
    rooster: new Troop(scene, models.rooster(), 1),
  }
  const all = [t.hero, ...t.foes, t.shoe, t.mum, t.fury, t.goat, t.cobra, t.carpet, t.bottle, t.orb, t.lid, t.nail, t.gem, t.orange, t.magnet, t.rooster]
  const gone = [] // Defeated enemies that still fly through the air.
  const blob = fx.blobs.a.aPlace
  let blobs = 0
  const shade = (x, z, r, a) => { if (blobs < 1024) blob.setXYZW(blobs++, x, z, r, a) }
  let lean = 0, tilt = 0, trail = 0

  const actors = {
    troops: t,
    reset() { gone.length = 0 },
    /** Sends a defeated enemy flying. */
    launch(kind, big, x, z, kx, kz) {
      if (gone.length > 150) gone.shift()
      const v = Math.hypot(kx, kz) || 1, push = Math.min(13, 5 + v * 0.45)
      gone.push({ kind, x, z, y: 0.2, vx: kx / v * push, vz: kz / v * push, vy: 7 + Math.random() * 4, spin: (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 8), yaw: Math.random() * 6, t: 0, size: big ? 1.9 : 1, tint: kind === K.CAT ? COATS[Math.floor(Math.random() * COATS.length)] : WHITE })
    },
    rooster: { on: false, x: 0, z: 0, y: 0, t: 0 },
    /** dt: game time that passed in this frame. */
    update(dt, now) {
      const { f, u, at } = sim
      for (const x of all) x.begin()
      blobs = 0
      const hx = sim.heroF('x'), hz = sim.heroF('y'), vx = sim.heroF('vx'), vz = sim.heroF('vy')
      const speed = Math.hypot(vx, vz), phase = sim.heroF('phase'), face = sim.heroF('face')
      const phaseNow = sim.getU('phase')

      // Hero: leans into the run, bounces with each step.
      {
        const go = Math.min(1, speed / 5), step = Math.abs(Math.sin(phase * 2.1))
        const fwd = vx * Math.sin(face) + vz * Math.cos(face), side = vx * Math.cos(face) - vz * Math.sin(face)
        lean += (fwd * 0.035 - lean) * Math.min(1, dt * 14)
        tilt += (-side * 0.05 - tilt) * Math.min(1, dt * 14)
        const hit = sim.heroF('squash'), breathe = Math.sin(now * 3.2) * 0.018 * (1 - go)
        const sq = 1 + breathe - Math.sin(hit * Math.PI) * 0.3 + (step - 0.5) * 0.09 * go
        const blink = sim.heroF('iframe') > 0 && phaseNow === K.PLAY && Math.sin(now * 38) > 0.2 ? 0.55 : 0
        const smoke = sim.heroF('smoke') > 0 ? Math.sin(now * 5) * 0.22 : 0
        if (phaseNow === K.DEAD) t.hero.put(hx, 0.25, hz, face, -1.45, 0, 1.3, 1.3, 1.3, 0, 0, 0)
        else t.hero.put(hx, step * 0.16 * go, hz, face, lean, tilt + smoke, 1.3 / Math.sqrt(sq), 1.3 * sq, 1.3 / Math.sqrt(sq), phase * 2.1, Math.max(go, 0.06), blink)
        shade(hx, hz, 0.66, 0.6)
      }

      // Enemies.
      const nf = sim.getU('n_foes')
      for (let i = 0; i < nf; i++) {
        const p = at + World.foes + i * Foe.SIZE
        const kind = u[p + Foe.kind], uid = u[p + Foe.uid], age = f[p + Foe.age]
        const x = f[p], z = f[p + 1], sp = Math.hypot(f[p + Foe.vx], f[p + Foe.vy]), ph = f[p + Foe.phase]
        const pop = age < 0.4 ? Math.max(0.01, backOut(age / 0.4)) : 1
        const s = f[p + Foe.scale] * pop, hit = f[p + Foe.squash], slip = f[p + Foe.slip], root = f[p + Foe.root]
        const go = Math.min(1, sp / 2.5)
        let y = 0, pitch = 0, roll = 0, sy = 1 - Math.sin(hit * Math.PI) * 0.38, limb = ph * 3.2, move = go
        let sxz = 1 / Math.sqrt(Math.max(0.3, sy)), tint = WHITE, sz = 1
        if (kind === K.CAT) {
          // Bounding gallop: stretch in the air, squash on landing.
          const hop = Math.sin(ph * 2.4 + uid)
          y = Math.max(0, hop) * 0.24 * go
          pitch = -Math.cos(ph * 2.4 + uid) * 0.26 * go
          sz = 1 + hop * 0.12 * go
          sy *= 1 - hop * 0.06 * go
          limb = ph * 2.4 + uid + (go < 0.1 ? now * 3 : 0)
          tint = COATS[uid % COATS.length]
          move = Math.max(0.12, go)
          sxz *= 1.12; sy *= 1.12
        } else if (kind === K.TAXI) {
          const st = u[p + Foe.state]
          y = Math.abs(Math.sin(now * 26)) * (st === 4 ? 0.1 : 0.03)
          roll = Math.sin(now * 31) * (st === 4 ? 0.05 : 0.012)
          pitch = st === 1 ? -0.07 : st === 4 ? Math.sin(now * 40) * 0.03 : 0
          if (st === 3) { roll = Math.sin(now * 9) * 0.07; y = 0.02 }
        } else if (kind === K.AICHA) {
          y = 0.35 + Math.sin(now * 2.2) * 0.16
          limb = now * 3.2; move = 1
          sxz *= 1.35; sy *= 1.35
        } else {
          y = Math.abs(Math.sin(ph * 1.7)) * 0.12 * go
          roll = Math.sin(ph * 1.7) * 0.07 * go
          pitch = 0.06 * go
          limb = go > 0.1 ? ph * 1.7 * 1.8 : now * 3 + uid
          move = Math.max(0.35, go)
          sxz *= 1.18; sy *= 1.18
        }
        if (slip > 0) { roll += Math.sin(now * 17 + uid) * 0.5; pitch += 0.3; move = 1; limb = now * 24 }
        if (root > 0) { roll += Math.sin(now * 40 + uid) * 0.09; move = 0.1 }
        t.foes[kind].put(x, y, z, f[p + Foe.face], pitch, roll, s * sxz, s * sy, s * sxz * sz, limb, move, f[p + Foe.flash], tint)
        shade(x, z, f[p + Foe.r] * 1.35 * pop, 0.42)
      }

      // Defeated enemies tumble away and shrink.
      for (let i = gone.length - 1; i >= 0; i--) {
        const g = gone[i]
        g.t += dt; g.vy -= 26 * dt
        g.x += g.vx * dt; g.z += g.vz * dt; g.y += g.vy * dt
        if (g.y < 0 && g.vy < 0) { g.vy *= -0.45; g.y = 0 }
        const s = g.size * 1.15 * Math.min(1, Math.max(0, (0.75 - g.t) * 4))
        if (s <= 0) {
          fx.puff(g.x, g.z, 3, '#d8c8e8', { size: 0.42 * g.size, speed: 1.4, y: g.y + 0.3 })
          gone.splice(i, 1)
          continue
        }
        t.foes[g.kind].put(g.x, g.y + 0.3 * g.size, g.z, g.yaw, g.t * g.spin, g.t * g.spin * 0.4, s, s, s, g.t * 40, 1, Math.max(0, 1 - g.t * 7), g.tint)
      }

      // Things in the air.
      trail += dt
      const puffNow = trail > 0.022
      if (puffNow) trail = 0
      const ns = sim.getU('n_shots')
      for (let i = 0; i < ns; i++) {
        const p = at + World.shots + i * Shot.SIZE
        const kind = u[p + Shot.kind], x = f[p], z = f[p + 1], svx = f[p + 2], svz = f[p + 3]
        const spin = f[p + Shot.spin], life = f[p + Shot.life], st = f[p + Shot.t]
        const yaw = Math.atan2(svx, svz), k = Math.min(1, st / life)
        if (kind <= K.FURY) {
          const big = kind === K.FURY ? 1.75 : 1.25
          const troop = kind === K.SHOE ? t.shoe : kind === K.MUM ? t.mum : t.fury
          troop.put(x, 0.75, z, spin, 0.35, 0.25, big, big, big)
          shade(x, z, 0.4 * big, 0.3)
          if (puffNow) {
            const c = kind === K.SHOE ? '#ffb347' : kind === K.MUM ? '#ff6ab0' : '#ff5a1f'
            fx.spawn(0, x, 0.75, z, 0, 0, 0, kind === K.FURY ? 0.32 : 0.2, 0.32 * big, 0.06, c, { power: kind === K.FURY ? 1.3 : 0.75 })
            if (kind === K.FURY) fx.spawn(1, x, 0.8, z, fx.rand(-2, 2), fx.rand(1, 4), fx.rand(-2, 2), 0.35, 0.07, 0.02, '#ffb03a', { power: 2.4, gravity: 3 })
          }
        } else if (kind === K.GOAT) {
          const hop = Math.abs(Math.sin(st * 13 + i))
          t.goat.put(x, hop * 0.5, z, yaw, -0.25 + hop * 0.35, 0, 1.25, 1.25, 1.25, st * 26, 1, 0)
          shade(x, z, 0.8, 0.4)
          if (puffNow && Math.random() < 0.5) fx.puff(x, z, 1, '#c8a890', { size: 0.5, speed: 1, y: 0.2 })
        } else if (kind === K.COBRA) {
          t.cobra.put(x, 0, z, yaw + Math.sin(st * 11) * 0.3, 0, 0, 1.25, 1.25, 1.25, st * 14, 1.6, 0)
          shade(x, z, 0.5, 0.35)
        } else if (kind === K.CARPET || kind === K.BOTTLE) {
          const y = 0.6 + 4 * k * (1 - k) * 3.2
          if (kind === K.CARPET) t.carpet.put(x, y, z, st * 9, st * 5, 0, 1.05, 1.05, 1.05)
          else t.bottle.put(x, y, z, st * 9, st * 12, 0, 1.3, 1.3, 1.3)
          shade(f[p + Shot.tx], f[p + Shot.ty], (kind === K.CARPET ? 1.2 : 1.5) * k, 0.45)
          if (puffNow && kind === K.BOTTLE) fx.puff(x, z, 1, '#a8d870', { size: 0.35, speed: 0.4, y })
        } else {
          const s = Math.min(1, st * 6) * (1.2 + Math.sin(now * 14 + i) * 0.12)
          t.orb.put(x, 0.8, z, now * 3, now * 2, 0, s, s, s)
          if (puffNow) fx.spawn(0, x, 0.8, z, 0, 0, 0, 0.26, 0.62, 0.1, '#3a9aff', { power: 0.8 })
        }
      }

      // Ground zones.
      const zn = sim.getU('n_zones'), za = fx.zones.a
      for (let i = 0; i < zn; i++) {
        const p = at + World.zones + i * Zone.SIZE
        const kind = u[p + Zone.kind], x = f[p], z = f[p + 1], r = f[p + 2], zt = f[p + 3], life = f[p + 4], a = f[p + 5], b = f[p + 6]
        za.aPlace.setXYZW(i, x, kind === K.Z_TEA ? 0.13 : 0.06 + (u[p + Zone.uid] % 16) * 0.003, z, r)
        za.aInfo.setXYZW(i, kind, zt, life, a)
        za.aMore.setXY(i, b, 0)
        if (kind === K.Z_CARPET) {
          const land = Math.min(1, zt * 5), out = Math.min(1, (life - zt) * 4)
          const sy = zt < 0.3 ? 1 - Math.sin(zt / 0.3 * Math.PI) * 0.35 : 1
          t.carpet.put(x, 0, z, a, 0, 0, 1.12 * out * land, 1.7 * sy * out, 1.7 * out)
        } else if (kind === K.Z_NAIL) {
          const drop = Math.max(0, 1 - zt * 5), s = 1.15 * (a > 0 ? Math.max(0.01, (life - zt) * 2) : 1)
          t.nail.put(x, drop * 3, z, 0, 0.14, a > 0 ? Math.sin(now * 60) * 0.1 : 0.08, s, s, s, 0, 0, a > 0 ? 0.6 : 0)
        } else if (kind === K.Z_SMOKE && puffNow && Math.random() < 0.75) {
          const q = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r * 0.85, left = Math.min(1, life - zt)
          fx.spawn(2, x + Math.cos(q) * d, 0.5, z + Math.sin(q) * d, fx.rand(-0.4, 0.4), fx.rand(0.2, 0.7), fx.rand(-0.4, 0.4), 1.3, 0.5 * left, 1.35 * left, Math.random() < 0.6 ? '#8fb86a' : '#b89ad8', { add: 0, spin: fx.rand(-0.7, 0.7) })
        } else if (kind === K.Z_TEA && zt < 0.5) {
          // The stream itself: poured from very high, as it should be.
          const ang = a + b, ex = x + Math.sin(ang) * r * 0.8, ez = z + Math.cos(ang) * r * 0.8
          for (let s = 0; s < 3; s++) fx.spawn(1, ex + fx.rand(-0.15, 0.15), fx.rand(1.2, 3), ez + fx.rand(-0.15, 0.15), 0, -9, 0, 0.16, 0.09, 0.05, '#ffcf5a', { power: 1.6 })
          fx.spawn(1, ex, 0.2, ez, fx.rand(-3, 3), fx.rand(2, 5), fx.rand(-3, 3), 0.35, 0.07, 0.03, '#e8a02a', { power: 1.5, gravity: -14 })
          if (Math.random() < 0.6) fx.spawn(2, ex, 0.4, ez, 0, 1.6, 0, 0.7, 0.2, 0.6, '#f0e8d0', { add: 0.5, drag: 1 })
        }
      }
      fx.zones.g.instanceCount = zn
      if (zn) for (const a of Object.values(fx.zones.a)) { a.clearUpdateRanges(); a.addUpdateRange(0, zn * a.itemSize); a.needsUpdate = true }

      // Lids.
      const lids = sim.heroU('lid_count')
      if (phaseNow < K.DEAD) {
        const r = sim.heroF('lid_radius'), base = sim.heroF('lid_angle'), grand = sim.level(K.A_COUSCOUS) > 0, s = grand ? 1.75 : 1.08
        for (let i = 0; i < lids; i++) {
          const a = base + i / lids * Math.PI * 2, x = hx + Math.sin(a) * r, z = hz + Math.cos(a) * r
          t.lid.put(x, 0.35 + Math.sin(now * 5 + i * 2) * 0.08, z, now * 9, 0.16, 0, s, s, s)
          shade(x, z, 0.7 * s, 0.35)
          if (puffNow) fx.spawn(0, x, 0.5, z, 0, 0.2, 0, 0.24, 0.42 * s, 0.1, grand ? '#ffcf6a' : '#ff8a3a', { power: 0.5 })
          if (grand && puffNow && Math.random() < 0.35) fx.spawn(2, x, 1.2, z, 0, 1.5, 0, 0.8, 0.3, 0.8, '#fff4e0', { add: 0.4 })
        }
      }

      // Gems.
      const ng = sim.getU('n_gems')
      for (let i = 0; i < ng; i++) {
        const p = at + World.gems + i * Gem.SIZE
        const x = f[p], z = f[p + 1], gt = f[p + 4], value = u[p + 5], kind = u[p + 6], on = u[p + 7]
        const born = on ? 1 : Math.min(1, gt * 4), y = 0.42 + Math.sin(now * 3 + x * 2 + z) * 0.09 + (gt < 0.4 && !on ? Math.sin(gt / 0.4 * Math.PI) * 0.7 : 0)
        if (kind === K.G_GEM) {
          const tier = gemTier(value), s = (0.8 + tier * 0.22) * born * (on ? 1.15 : 1)
          t.gem.put(x, y, z, now * 2.4 + i, 0, 0, s, s * 1.15, s, 0, 0, on ? 0.35 : 0, GEMS[tier])
          if (on && puffNow) fx.spawn(0, x, y, z, 0, 0, 0, 0.18, 0.2, 0.03, GEMS[tier], { power: 0.7 })
          else if (Math.random() < 0.0012) fx.spawn(3, x, y + 0.2, z, 0, 0.4, 0, 0.45, 0.2, 0.02, '#ffffff', { power: 2, spin: 5 })
        } else (kind === K.G_ORANGE ? t.orange : t.magnet).put(x, y + 0.12, z, now * 2, 0, 0, 1.35 * born, 1.35 * born, 1.35 * born)
        shade(x, z, 0.26, 0.35)
      }

      if (actors.rooster.on) {
        const r = actors.rooster
        r.t += dt
        const crow = Math.max(0, Math.sin(r.t * 2.4)), s = 1.7 * Math.min(1, backOut(Math.min(1, r.t * 2)))
        t.rooster.put(r.x, r.y, r.z, 0.4, -crow * 0.45, 0, s, s * (1 + crow * 0.12), s, now * 6, 1, 0)
      }

      for (const x of all) x.end()
      fx.blobs.g.instanceCount = blobs
      blob.clearUpdateRanges(); blob.addUpdateRange(0, blobs * 4); blob.needsUpdate = true
    },
  }
  return actors
}
