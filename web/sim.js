// The bridge to the Blood rules: one shared block of wasm memory, read in place.
import { World, Hero, K } from './layout.js'

export async function loadSim(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes, {})
  const e = instance.exports
  e.__wasm_call_ctors?.()
  const size = e.world_size()
  const ptr = e.blood_alloc(size, 16) >>> 0
  if (!ptr) throw new Error('wasm: no memory for the world')
  const at = ptr >>> 2
  const sim = {
    f: null, u: null, at,
    hero: at + World.hero,
    view() {
      if (!sim.f || sim.f.buffer !== e.memory.buffer) {
        sim.f = new Float32Array(e.memory.buffer)
        sim.u = new Uint32Array(e.memory.buffer)
      }
    },
    init(seed) {
      sim.view()
      sim.u.fill(0, at, at + size / 4)
      e.game_init(ptr, seed >>> 0)
      sim.view()
    },
    tick(dt, ix, iy) { e.game_tick(ptr, dt, ix, iy); sim.view() },
    pick(i) { e.game_pick(ptr, i); sim.view() },
    debug(what, value) { e.game_debug(ptr, what, value); sim.view() },
    getF: field => sim.f[at + World[field]],
    getU: field => sim.u[at + World[field]],
    heroF: field => sim.f[at + World.hero + Hero[field]],
    heroU: field => sim.u[at + World.hero + Hero[field]],
    level: id => sim.u[at + World.levels + id],
    choices() {
      return [...sim.u.subarray(at + World.choices, at + World.choices + sim.getU('n_choices'))]
    },
  }
  return sim
}
export { K }
