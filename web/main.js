// The game loop: keys in, Blood rules, picture out.
import * as THREE from 'three'
import { loadSim, K } from './sim.js'
import { World, Foe, Event } from './layout.js'
import { createStage } from './render/stage.js'
import { createFx } from './render/fx.js'
import { createActors } from './render/actors.js'
import { buildTown } from './render/town.js'
import { lights } from './render/light.js'
import { createUi } from './ui.js'
import { startAudio, sound, setMusic, tickMusic, toggleMute } from './audio.js'

const debug = new URLSearchParams(location.search).has('debug')
const $ = s => document.querySelector(s)
const fail = e => { $('#fail').style.display = 'block'; $('#fail').textContent = `The game could not start: ${e.message ?? e}`; console.error(e) }

async function main() {
  const response = await fetch('medina.wasm')
  if (!response.ok) throw new Error('medina.wasm is missing. Run: npm run build')
  const sim = await loadSim(await response.arrayBuffer())
  sim.init(7)
  const stage = createStage($('#view'))
  const town = buildTown(stage.scene, sim)
  const fx = createFx(stage.scene)
  const actors = createActors(stage.scene, sim, fx)
  const ui = createUi()

  ui.warm()

  let mode = 'title', slow = 1, freeze = 0, wait = 0, dawn = 0, clock = 0
  const held = new Map() // Key code -> direction.
  const MOVES = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }

  // Keys are read by letter: WASD on QWERTY, ZQSD on AZERTY, and the arrows everywhere.
  const LETTERS = { w: 'KeyW', z: 'KeyW', s: 'KeyS', a: 'KeyA', q: 'KeyA', d: 'KeyD' }
  const moveOf = e => LETTERS[e.key?.toLowerCase()] ?? (e.code.startsWith('Arrow') ? e.code : null)
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const move = moveOf(e)
    if (move) held.set(e.code, MOVES[move])
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    if (e.repeat) return
    if (ui.choosing) {
      if (move && MOVES[move][0]) ui.choosing.move(MOVES[move][0])
      const digit = e.code.match(/^(?:Digit|Numpad)([1-4])$/)
      if (digit) ui.choosing.take(Number(digit[1]) - 1)
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); ui.choosing.take() }
      return
    }
    if (e.key.toLowerCase() === 'm') toggleMute()
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault()
      if (mode === 'title' || (mode === 'over' && wait <= 0)) start()
      else if (mode === 'pause') pause(false)
    }
    if (e.key.toLowerCase() === 'p' || e.code === 'Escape') {
      if (mode === 'play') pause(true)
      else if (mode === 'pause') pause(false)
    }
  })
  addEventListener('keyup', e => held.delete(e.code))
  addEventListener('blur', () => { held.clear(); if (mode === 'play' && !debug) pause(true) })
  $('#start').onclick = () => start()
  $('#pause button').onclick = () => pause(false)
  $('#end button').onclick = () => start()

  // Touch: the stick appears under the thumb, anywhere on the picture.
  const stick = $('#stick'), knob = $('#stick i'), REACH = 52
  let thumb = null
  const touchOn = () => document.body.classList.add('touch')
  if (matchMedia('(pointer: coarse)').matches) touchOn()
  $('#view').addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return
    touchOn()
    if (thumb || mode === 'title') return
    thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
    $('#view').setPointerCapture(e.pointerId)
    moveStick()
    stick.classList.add('on')
  })
  const moveStick = () => {
    stick.style.transform = `translate(${thumb.x}px, ${thumb.y}px)`
    knob.style.transform = `translate(${thumb.dx}px, ${thumb.dy}px)`
  }
  $('#view').addEventListener('pointermove', e => {
    if (e.pointerId !== thumb?.id) return
    thumb.dx = e.clientX - thumb.x
    thumb.dy = e.clientY - thumb.y
    const d = Math.hypot(thumb.dx, thumb.dy)
    if (d > REACH) {
      // The base follows the thumb: a change of direction is always one short move.
      const over = 1 - REACH / d
      thumb.x += thumb.dx * over; thumb.y += thumb.dy * over
      thumb.dx -= thumb.dx * over; thumb.dy -= thumb.dy * over
    }
    moveStick()
  })
  const release = e => { if (e.pointerId === thumb?.id) { thumb = null; stick.classList.remove('on') } }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) $('#view').addEventListener(type, release)
  addEventListener('contextmenu', e => { if (document.body.classList.contains('touch')) e.preventDefault() })
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(true) })
  $('#menu').onclick = () => { if (mode === 'play') pause(true) }
  $('#mute').onclick = () => $('#mute').classList.toggle('off', toggleMute())

  function start() {
    startAudio()
    document.activeElement?.blur()
    sound('gong')
    sim.init(Math.floor(Math.random() * 1e9))
    // The town was drawn from the first seed: keep the same solid scenery.
    sim.f.set(scenery, sim.at + World.rocks)
    sim.u[sim.at + World.n_rocks] = sceneryCount
    setReach()
    ui.reset()
    actors.reset()
    actors.rooster.on = false
    ui.el.title.classList.add('off')
    ui.el.hud.classList.remove('off')
    mode = 'play'; slow = 1; freeze = 0; dawn = 0; stage.close = 0; stage.drop = 0
    held.clear()
    ui.toast('The night begins', 'Watch out for the cats')
  }
  const setReach = () => {
    sim.f[sim.at + World.view_x] = stage.reach[0]
    sim.f[sim.at + World.view_y] = stage.reach[1]
  }
  addEventListener('resize', setReach)
  function pause(on) {
    mode = on ? 'pause' : 'play'
    held.clear()
    ui.pause(on)
  }
  const sceneryCount = sim.getU('n_rocks')
  const scenery = sim.f.slice(sim.at + World.rocks, sim.at + World.grid_head)

  // Title picture: the hero waits by the fountain, and some cats already watch him.
  sim.f[sim.hero] = 4.7
  sim.f[sim.hero + 1] = 1.2
  sim.f[sim.hero + 6] = -0.4
  for (const [x, z, face] of [[6.3, 2.0, -1.2], [3.2, 2.7, 0.9], [-3.4, 2.6, 0.9], [6.9, 0.2, -1.4], [-4.4, 1.2, 1.2], [-2.6, 4.0, 1.0]]) {
    sim.debug(2, K.CAT)
    const p = sim.at + World.foes + (sim.getU('n_foes') - 1) * Foe.SIZE
    sim.f[p] = x; sim.f[p + 1] = z; sim.f[p + Foe.face] = face; sim.f[p + Foe.age] = 9
  }

  // Draw every kind of thing once now, so that nothing compiles during the fight.
  for (const troop of Object.values(actors.troops).flat()) for (const m of troop.meshes) { m.count = 1; m.visible = true }
  stage.render()

  const v3 = new THREE.Vector3()
  const project = (x, y, z) => { v3.set(x, y, z).project(stage.camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (0.5 - v3.y * 0.5) * innerHeight] }
  const find = uid => {
    for (let i = 0, n = sim.getU('n_foes'); i < n; i++) {
      const p = sim.at + World.foes + i * Foe.SIZE
      if (sim.u[p + Foe.uid] === uid) return [sim.f[p], sim.f[p + 1]]
    }
  }
  const flares = [] // Short lights: { x, z, r, color, power, t, life }
  const flare = (x, z, r, c, power, life = 0.3) => { if (flares.length < 8) flares.push({ x, z, r, color: new THREE.Color(c), power, t: 0, life }) }

  let budget = 0 // Hit effects still allowed now; refills with time.
  /** Turns what happened in the rules into light, sound and motion. */
  function react() {
    const n = sim.getU('n_events')
    for (let i = 0; i < n; i++) {
      const p = sim.at + World.events + i * Event.SIZE
      const x = sim.f[p], z = sim.f[p + 1], a = sim.f[p + 2], b = sim.f[p + 3], kind = sim.u[p + 4], c = sim.u[p + 5]
      switch (kind) {
        case K.E_HIT: {
          const crit = b > 0
          // In a big crowd, only some hits get the full show: the hero must stay visible.
          if (budget < (crit ? 0.5 : 1)) { sound('hit'); break }
          budget -= crit ? 0.5 : 1
          fx.number(Math.max(1, Math.round(a)) + (crit ? '!' : ''), x + fx.rand(-0.35, 0.35), c >= K.TAXI ? 2.8 : 1.3, z, crit ? 0.72 : 0.42, crit ? '#ffb01f' : '#fff6e0')
          fx.sparks(x, 0.7, z, crit ? 9 : 4, crit ? '#ffb03a' : '#ffe0a0', { speed: crit ? 11 : 7 })
          if (c < K.TAXI) fx.spawn(11, x, 0.75, z, 0, 0, 0, 0.13, 0.35, crit ? 1.5 : 0.95, '#fff0c8', { power: 1.6 })
          sound(crit ? 'crit' : 'hit')
          if (crit) stage.shake(0.07)
          break
        }
        case K.E_KILL: {
          const big = c >= 100, who = big ? c - 100 : c
          if (who < K.TAXI) {
            actors.launch(who, big, x, z, a, b)
            fx.stars(x, 0.8, z, big ? 14 : 4, ['#ffe07a', '#ffffff', '#ff9a5a'], { speed: big ? 8 : 5 })
            fx.ring(x, z, big ? 2.6 : 1.25, '#ffd9a0', { life: 0.28, power: 0.9 })
            fx.puff(x, z, big ? 9 : 3, '#e8d8f0', { size: big ? 0.9 : 0.5, speed: 2.5 })
            sound('kill')
            if (who === K.CAT && Math.random() < 0.14) sound('meow')
            if (big || who !== K.CAT) { stage.shake(0.2); freeze = Math.max(freeze, 0.035); sound('thud') }
          } else {
            stage.shake(1); stage.flash(); freeze = 0.28; slow = 0.15
            fx.stars(x, 1.2, z, 60, ['#ffe07a', '#ff6a4a', '#8af0ff', '#ffffff'], { speed: 15, size: 0.34, life: 1.4 })
            fx.puff(x, z, 30, who === K.AICHA ? '#a8d8f0' : '#5a4a5a', { size: 1.7, speed: 8, life: 1.3 })
            for (let k = 0; k < 4; k++) fx.ring(x, z, 5 + k * 3.5, '#ffd98a', { life: 0.5 + k * 0.16, power: 2 })
            flare(x, z, 18, '#ffb060', 5, 1)
            sound('crash'); sound('win')
            ui.toast(who === K.AICHA ? 'She goes back to the river' : 'The taxi is parked', who === K.AICHA ? 'The dawn is near. Hold on!' : 'For good, this time')
          }
          ui.kill()
          break
        }
        case K.E_GEM: sound('gem'); fx.sparks(x, 0.6, z, 2, '#7afff0', { speed: 4 }); ui.gem(); break
        case K.E_HURT:
          stage.shake(0.55); stage.hurt(); if (thumb) navigator.vibrate?.(25); ui.hurt(); sound('hurt'); freeze = Math.max(freeze, 0.06)
          fx.number(Math.round(a), x, 1.9, z, 0.85, '#ff4a4a')
          fx.stars(x, 1, z, 9, ['#ff5a5a', '#ffffff'], { speed: 7 })
          break
        case K.E_BLOCK:
          stage.shake(0.4); stage.flash(0.5); sound('block'); freeze = 0.07
          fx.ring(x, z, 5, '#5ac8ff', { life: 0.5, power: 2.6 }); fx.ring(x, z, 3, '#ffffff', { life: 0.35, power: 2 })
          fx.stars(x, 1, z, 22, ['#5ac8ff', '#ffffff'], { speed: 10 }); flare(x, z, 9, '#4ab8ff', 3)
          break
        case K.E_LEVEL:
          sound('level'); stage.gold()
          for (let k = 0; k < 3; k++) fx.ring(x, z, 2.4 + k * 1.6, '#ffd98a', { life: 0.4 + k * 0.12, power: 2.2 })
          for (let k = 0; k < 34; k++) { const q = Math.random() * 6.28, r = fx.rand(0.4, 1.3); fx.spawn(1, x + Math.cos(q) * r, fx.rand(0, 0.7), z + Math.sin(q) * r, 0, fx.rand(5, 13), 0, fx.rand(0.4, 0.8), 0.07, 0.03, '#ffcf5a', { power: 2.6, drag: 1.5 }) }
          flare(x, z, 9, '#ffc060', 3.5, 0.6)
          wait = 0.3; mode = 'choose'
          break
        case K.E_THROW: sound('throw'); if (b) stage.kick.set(-Math.sin(a) * 0.14, -Math.cos(a) * 0.14); else stage.kick.set(-Math.sin(a) * 0.05, -Math.cos(a) * 0.05); break
        case K.E_CATCH: fx.ring(x, z, 0.7, '#ffcf6a', { life: 0.18, y: 0.7 }); break
        case K.E_TEA: sound('tea'); flare(x, z, a + 3, '#ffb040', 1.6, 0.7); if (b) stage.shake(0.25); break
        case K.E_SAY: ui.say(a, c); sound(a === K.DEALER ? 'psst' : a === K.CHARMER ? 'flute' : a === K.TAXI ? 'horn' : a === K.AICHA ? 'spirit' : 'talk'); break
        case K.E_SMOKE: sound('smoke'); fx.puff(x, z, 26, '#a8d080', { size: 1.5, speed: 6.5, life: 1.1 }); fx.sparks(x, 0.4, z, 12, '#c8ff8a'); break
        case K.E_LAND: sound('thud'); stage.shake(0.22); fx.puff(x, z, 11, '#d8b898', { size: 0.7, speed: 5, y: 0.2, rise: 0.4 }); break
        case K.E_BOSS:
          if (c === K.TAXI) { ui.toast('Petit Taxi!', 'He takes a shortcut. Through you.', 'bad'); sound('horn') } else { ui.toast('Aicha Kandicha', 'Do not follow her', 'spirit'); sound('spirit') }
          sound('gong'); stage.shake(0.5)
          break
        case K.E_CHARGE: sound('engine'); fx.puff(x, z, 14, '#6a5a6a', { size: 1.1, speed: 5 }); stage.shake(0.35); break
        case K.E_CRASH:
          sound('crash'); stage.shake(0.8); freeze = 0.06
          fx.sparks(x, 0.8, z, 36, '#ffb03a', { speed: 15, life: 0.5 }); fx.puff(x, z, 16, '#8a7a8a', { size: 1.3, speed: 6 }); fx.ring(x, z, 5, '#ffd9a0')
          flare(x, z, 9, '#ff9a4a', 3)
          break
        case K.E_LUCK: ui.luck(c); sound('luck'); if (c) { stage.flash(0.5); stage.gold(); for (let k = 0; k < 4; k++) fx.ring(x, z, 4 + k * 4, ['#ffd98a', '#8af0ff'][k % 2], { life: 0.5 + k * 0.15, power: 2 }) } if (c === 3) { stage.shake(0.8); flare(x, z, 20, '#ffd090', 4, 0.6) } break
        case K.E_HEAL: sound('heal'); fx.number(`+${Math.round(a)}`, x, 1.8, z, 0.75, '#8aff9a'); fx.stars(x, 0.8, z, 12, '#ff9ab0', { shape: 5, speed: 4, gravity: 3, size: 0.24 }); break
        case K.E_MAGNET: sound('luck'); fx.ring(x, z, 16, '#7afff0', { life: 0.7, power: 1.6 }); break
        case K.E_NAIL: sound('nail'); fx.ring(x, z, a, '#cfe4ff', { life: 0.35, power: 2 }); fx.sparks(x, 0.5, z, 12, '#e8f4ff'); stage.shake(0.12); break
        case K.E_STEAL: sound('steal'); fx.stars(x, 0.8, z, 2, '#7afff0', { speed: 3 }); break
        case K.E_PUFF:
          if (a >= 1) { fx.puff(x, z, 24, a === 1 ? '#a8e0ff' : '#c8a8f0', { size: 1.3, speed: 6 }); fx.ring(x, z, 3.5, '#8af0ff', { power: 2 }); sound('spirit') } else { fx.puff(x, z, 4, '#c8ffd0', { size: 0.5 }); fx.sparks(x, 0.7, z, 8, '#ffcf8a'); sound('hit') }
          break
        case K.E_ORBS: sound('spirit'); fx.ring(x, z, 4, '#5ab8ff', { power: 2.6 }); flare(x, z, 9, '#4ab0ff', 3, 0.5); stage.shake(0.2); break
        case K.E_WAVE: ui.toast(['Somebody opened a tin of sardines!', 'The cats have called their cousins!', 'Fish market is closed. They are angry.', 'All the cats of the medina!', 'Even the lions from the gate!'][Math.min(4, c > 3 ? c - 2 : c - 1)], '', 'bad'); sound('meow'); sound('gong'); break
        case K.E_GOATS: sound('goats'); stage.shake(0.35); break
        case K.E_SLIP: fx.sparks(x, 0.15, z, 2, '#ffc84a', { speed: 4 }); break
        case K.E_PICK:
          fx.ring(x, z, 5, c >= 14 ? '#ff9a3a' : '#8af0e0', { life: 0.45, power: 2 })
          if (c >= 14) { stage.flash(0.9); stage.shake(0.7); slow = 0.2; flare(x, z, 14, '#ff9a3a', 5, 0.8); fx.stars(x, 1, z, 46, ['#ffe07a', '#ff6a3a', '#ffffff'], { speed: 13, size: 0.3, life: 1.1 }) }
          break
        case K.E_DEAD:
          sound('dead'); slow = 0.2; stage.shake(1); mode = 'over'; wait = 1.7
          fx.puff(x, z, 16, '#d8c8e8', { size: 0.9, speed: 4 }); fx.stars(x, 1.2, z, 16, '#ffe07a', { speed: 6 })
          setTimeout(() => { if (mode === 'over') { ui.end(sim, false); ui.el.hud.classList.add('off') } }, 1500)
          break
        case K.E_DAWN: finale(x, z); break
      }
    }
  }

  /** Dawn: the rooster calls and the whole street goes home. */
  function finale(x, z) {
    mode = 'over'; wait = 4.4
    stage.drop = 2.6
    sound('rooster')
    stage.flash(1)
    actors.rooster.on = true
    Object.assign(actors.rooster, { x: x + 1.7, z: z - 0.3, y: 0, t: 0 })
    fx.stars(x + 1.7, 1, z, 24, ['#ffe07a', '#ff9a5a', '#ffffff'], { speed: 8 })
    ui.el.hud.classList.add('off')
    const crowd = []
    for (let i = 0; i < sim.getU('n_foes'); i++) {
      const p = sim.at + World.foes + i * Foe.SIZE
      crowd.push([sim.f[p], sim.f[p + 1], sim.u[p + Foe.kind], sim.f[p + Foe.scale]])
    }
    // The renderer owns them from here: the rules have stopped.
    sim.u[sim.at + World.n_foes] = 0
    sim.u[sim.at + World.n_shots] = 0
    sim.u[sim.at + World.n_zones] = 0
    sim.f[sim.hero + 10] = 0
    for (const [fx_, fz, kind, scale] of crowd) {
      const dx = fx_ - x, dz = fz - z, d = Math.hypot(dx, dz)
      setTimeout(() => {
        if (mode !== 'over') return
        actors.launch(kind, scale > 1.5, fx_, fz, dx / (d || 1) * 20, dz / (d || 1) * 20)
        if (d < 18) fx.puff(fx_, fz, 3, '#ffe0c0', { size: 0.7 })
      }, 120 + d * 45)
    }
    for (let k = 0; k < 6; k++) setTimeout(() => fx.ring(x, z, 9 + k * 5, '#ffd08a', { life: 0.9, power: 1.6 }), k * 130)
    setTimeout(() => sound('win'), 1700)
    setTimeout(() => { if (mode === 'over') ui.end(sim, true) }, 4000)
  }

  const nightLamp = new THREE.Color(1.0, 0.62, 0.3), blue = new THREE.Color(0.25, 0.75, 1), hot = new THREE.Color(1, 0.35, 0.1), headlamp = new THREE.Color(1, 0.85, 0.5), green = new THREE.Color(0.5, 1, 0.35)
  function light(now, dt) {
    lights.begin()
    const hx = sim.heroF('x'), hz = sim.heroF('y')
    if (mode === 'title') lights.add(hx + 0.6, hz + 2.6, 7, nightLamp, 2.4)
    else lights.add(hx, hz, 8.5, nightLamp, (sim.heroF('power_t') > 0 ? 1.5 : 0.95) * (1 - dawn * 0.6) * (0.95 + Math.sin(now * 9) * 0.05))
    for (let i = flares.length - 1; i >= 0; i--) {
      const l = flares[i]
      l.t += dt
      if (l.t > l.life) { flares.splice(i, 1); continue }
      lights.add(l.x, l.z, l.r, l.color, l.power * (1 - l.t / l.life) ** 2)
    }
    for (let i = 0, n = sim.getU('n_foes'); i < n; i++) {
      const p = sim.at + World.foes + i * Foe.SIZE, kind = sim.u[p + Foe.kind]
      if (kind === K.AICHA) lights.add(sim.f[p], sim.f[p + 1], 10, blue, 1.6)
      else if (kind === K.TAXI) lights.add(sim.f[p] + Math.sin(sim.f[p + Foe.face]) * 4.5, sim.f[p + 1] + Math.cos(sim.f[p + Foe.face]) * 4.5, 7, headlamp, 1.8)
      else if (kind === K.DEALER) lights.add(sim.f[p], sim.f[p + 1], 3.5, green, 0.5)
    }
    if (sim.level(K.A_FURY)) lights.add(hx, hz, 5, hot, 0.5)
    lights.end()
  }

  const smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
  let before = performance.now(), motes = 0
  const meter = { frames: [], cpu: [], last: before }

  function frame(at) {
    requestAnimationFrame(frame)
    const started = performance.now()
    const real = Math.min(0.05, Math.max(0.0005, (at - before) / 1000))
    meter.frames.push(at - before)
    if (meter.frames.length > 600) meter.frames.shift()
    before = at
    clock += real
    budget = Math.min(12, budget + real * 110)

    // Impact: a very short stop, then time flows back in.
    freeze = Math.max(0, freeze - real)
    slow += (1 - slow) * Math.min(1, real * (mode === 'over' ? 0.8 : 4))
    let dt = mode === 'pause' ? 0 : freeze > 0 ? real * 0.04 : real * slow
    if (mode === 'choose') {
      wait -= real
      dt = real * (wait > 0 ? 0.35 : 0.08)
      if (wait <= 0 && !ui.choosing) ui.cards(sim, i => {
        sim.pick(i)
        mode = 'play'
        react()
        if (sim.getU('phase') === K.CHOOSE) { mode = 'choose'; wait = 0.1 }
      })
    }
    if (mode === 'over') wait -= real

    if (mode === 'play') {
      let ix = 0, iy = 0
      for (const [x, y] of held.values()) { ix += x; iy += y }
      if (thumb && Math.hypot(thumb.dx, thumb.dy) > 7) { ix = thumb.dx; iy = thumb.dy }
      if (pilot) [ix, iy] = pilot()
      // Small steps keep fast things honest; no input is ever delayed by a frame.
      let left = dt
      while (left > 0.00001 && sim.getU('phase') === K.PLAY) {
        const step = Math.min(left, 1 / 60)
        sim.tick(step, ix, iy)
        react()
        left -= step
      }
      ui.hud(sim)
    }

    const t = sim.getF('time')
    const hx = mode === 'title' ? 0 : sim.heroF('x'), hz = mode === 'title' ? 5 : sim.heroF('y')
    const moving = mode === 'play' ? 1 : 0
    const goal = mode === 'title' ? 0 : sim.getU('phase') === K.WON ? 1 : smoothstep(285, 365, t) * 0.55
    dawn += (goal - dawn) * Math.min(1, real * 1.1)
    stage.title += ((mode === 'title' ? 1 : 0) - stage.title) * (1 - Math.exp(-real * 4.2))
    if (stage.title < 0.002) stage.title = 0
    const end = mode === 'over' ? 1 : 0
    stage.close += (end - stage.close) * Math.min(1, real * 1.3)
    stage.mood(real, {
      haze: mode !== 'title' && sim.heroF('smoke') > 0 ? 1 : 0, charm: mode === 'play' && sim.heroF('pull') > 0 ? 1 : 0,
      low: mode === 'play' && sim.heroF('hp') / sim.heroF('max_hp') < 0.3 ? 1 : 0, dawn,
    })

    // Dust and sparks in the lamp light.
    motes += real
    while (motes > 0.045) {
      motes -= 0.045
      fx.spawn(0, hx + fx.rand(-16, 16), fx.rand(0.3, 4), hz + fx.rand(-12, 9), fx.rand(-0.4, 0.4), fx.rand(0.05, 0.5), fx.rand(-0.3, 0.3), fx.rand(2, 4), 0.02, 0.075, Math.random() < 0.7 ? '#ffb860' : '#8ab8ff', { power: 1.7 })
    }
    // The fountain.
    if (Math.hypot(hx, hz) < 24) for (let k = 0; k < 2; k++) {
      const q = Math.random() * 6.28
      fx.spawn(1, 0, 2.7, 0, Math.cos(q) * 1.3, fx.rand(2, 3.2), Math.sin(q) * 1.3, 0.85, 0.045, 0.03, '#8af0ff', { gravity: -9, power: 1.1 })
    }

    fx.update(dt)
    actors.update(dt, fx.now)
    light(fx.now, dt)
    stage.follow(real, hx, hz, sim.heroF('vx') * moving, sim.heroF('vy') * moving, clock)
    ui.moveBubbles(dt, find, project)
    const hp = sim.heroF('hp') / (sim.heroF('max_hp') || 1)
    setMusic(mode !== 'title' && mode !== 'over' && mode !== 'pause', Math.min(1, t / 240 + (hp < 0.3 ? 0.2 : 0)), sim.getF('boss_hp') > 0)
    tickMusic()
    stage.render()
    if (mode === 'play' && !document.hidden) stage.watch((at - meter.last) / 1000)
    meter.last = at
    meter.cpu.push(performance.now() - started)
    if (meter.cpu.length > 600) meter.cpu.shift()
  }

  let pilot = null
  if (debug) window.game = { sim, stage, fx, actors, ui, K, meter, start, town, set pilot(p) { pilot = p }, get mode() { return mode }, react }
  requestAnimationFrame(t => { before = t; frame(t); document.body.classList.add('ready') })
}

main().catch(fail)
