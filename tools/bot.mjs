// Plays full nights without a screen: finds traps and shows the balance.
// Usage: node tools/bot.mjs [nights] [clumsy]   (clumsy = slow reactions, like a new player)
import { readFileSync } from 'node:fs'
import { loadSim, K } from '../web/sim.js'
import { World, Foe, Shot, Gem, Event } from '../web/layout.js'

const sim = await loadSim(readFileSync(new URL('../web/medina.wasm', import.meta.url)))
const nights = Number(process.argv[2] ?? 6)
const clumsy = process.argv[3] === 'clumsy'
let wins = 0
const row = (base, S, i) => sim.at + base + i * S.SIZE
const kindOf = Object.fromEntries(Object.entries(K).filter(([k]) => k.startsWith('E_')).map(([k, v]) => [v, k]))

for (let n = 0; n < nights; n++) {
  sim.init(1000 + n * 77)
  const seen = {}
  let peak = 0, worst = 0, total = 0, ticks = 0, log = [], next = 30, mx = 0, my = 0
  while (sim.getU('phase') < 3) {
    if (sim.getU('phase') === 2) {
      const c = sim.choices()
      const best = c.map((id, i) => [id >= 14 ? 99 : id <= 3 ? 5 + sim.level(id) : 4 + Math.random() * 4, i]).sort((a, b) => b[0] - a[0])[0][1]
      sim.pick(best)
      continue
    }
    const hx = sim.heroF('x'), hy = sim.heroF('y')
    let ax = -hx * 0.012, ay = -hy * 0.012
    for (let i = 0; i < sim.getU('n_foes'); i++) {
      const p = row(World.foes, Foe, i), dx = hx - sim.f[p], dy = hy - sim.f[p + 1], d = Math.hypot(dx, dy)
      if (d < 5.5) { ax += dx / d ** 3 * 2; ay += dy / d ** 3 * 2 }
    }
    for (let i = 0; i < sim.getU('n_shots'); i++) {
      const p = row(World.shots, Shot, i)
      if (sim.u[p + Shot.kind] < K.COBRA) continue
      const dx = hx - sim.f[p], dy = hy - sim.f[p + 1], d = Math.hypot(dx, dy)
      if (d < 3) { ax += dx / d ** 3 * 4; ay += dy / d ** 3 * 4 }
    }
    let bg = 1e9, gx = 0, gy = 0
    for (let i = 0; i < sim.getU('n_gems'); i++) {
      const p = row(World.gems, Gem, i), dx = sim.f[p] - hx, dy = sim.f[p + 1] - hy, d = Math.hypot(dx, dy)
      if (d < bg) { bg = d; gx = dx / d; gy = dy / d }
    }
    ax += gx * 0.45; ay += gy * 0.45
    if (!clumsy || ticks % 16 === 0) {
      const slip = clumsy ? (Math.random() - 0.5) * 1.8 : 0, a = Math.round((Math.atan2(ay, ax) + slip) / (Math.PI / 4)) * Math.PI / 4
      mx = clumsy ? Math.cos(a) : ax
      my = clumsy ? Math.sin(a) : ay
    }
    const t0 = performance.now()
    sim.tick(1 / 60, mx, my)
    const ms = performance.now() - t0
    worst = Math.max(worst, ms); total += ms; ticks++
    peak = Math.max(peak, sim.getU('n_foes'))
    for (let i = 0; i < sim.getU('n_events'); i++) {
      const k = kindOf[sim.u[row(World.events, Event, i) + Event.kind]]
      seen[k] = (seen[k] ?? 0) + 1
    }
    if (!Number.isFinite(sim.heroF('x'))) throw new Error('hero position is not a number')
    if (sim.getF('time') > next) {
      log.push(`${next}s lv${sim.getU('level')} foes${sim.getU('n_foes')} hp${sim.heroF('hp') | 0}`)
      next += 30
    }
  }
  if (sim.getU('phase') === 4) wins++
  const lv = Array.from({ length: 18 }, (_, i) => sim.level(i)).join('')
  console.log(`${sim.getU('phase') === 4 ? 'WON ' : 'DEAD'} t=${sim.getF('time') | 0}s lv${sim.getU('level')} kills=${sim.getU('kills')} peak=${peak} tick avg=${(total / ticks).toFixed(3)}ms max=${worst.toFixed(2)}ms levels=${lv}`)
  console.log('   ', log.join(' | '))
  if (n === 0) console.log('   ', JSON.stringify(seen))
}
console.log(`${wins}/${nights} nights survived`)
