// All sound is made here with Web Audio: no recordings. Music: a slow-burning 12/8 groove.
let ctx, master, sfx, music, noise, reverb
let volume = 0.8, playing = false, next = 0, step = 0, heat = 0, boss = false
const last = {}

export function startAudio() {
  if (ctx) { ctx.resume(); return }
  ctx = new AudioContext({ latencyHint: 'interactive' })
  master = ctx.createGain(); master.gain.value = volume
  const squeeze = ctx.createDynamicsCompressor()
  squeeze.threshold.value = -16; squeeze.ratio.value = 5; squeeze.release.value = 0.12
  master.connect(squeeze).connect(ctx.destination)
  sfx = ctx.createGain(); sfx.gain.value = 0.75; sfx.connect(master)
  music = ctx.createGain(); music.gain.value = 0.42; music.connect(master)
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const t = tail.getChannelData(c)
    for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * (1 - i / t.length) ** 3
  }
  reverb = ctx.createConvolver(); reverb.buffer = tail
  const wet = ctx.createGain(); wet.gain.value = 0.22
  reverb.connect(wet).connect(master)
  music.connect(reverb)
}

export const toggleMute = () => {
  volume = volume ? 0 : 0.8
  if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02)
  return volume === 0
}

/** One note: a frequency glide with a fast attack and a decay. */
function tone(t, f0, f1, len, gain, { type = 'sine', out = sfx, attack = 0.004, cut = 0, q = 1, wet = 0 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  let end = o
  if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = q; o.connect(f); end = f }
  end.connect(g).connect(out)
  if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(reverb) }
  o.start(t); o.stop(t + len + 0.02)
}

function hiss(t, len, gain, f0, f1, { type = 'bandpass', q = 1.2, out = sfx, attack = 0.003 } = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noise
  f.type = type; f.Q.value = q
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  s.connect(f).connect(g).connect(out)
  s.start(t, Math.random()); s.stop(t + len + 0.02)
}

const vary = (v, k = 0.08) => v * (1 + (Math.random() * 2 - 1) * k)
// Hijaz on D: the scale of the night.
const HIJAZ = [0, 1, 4, 5, 7, 8, 10]
const note = (degree, base = 146.83) => base * 2 ** ((HIJAZ[((degree % 7) + 7) % 7] + 12 * Math.floor(degree / 7)) / 12)
let chain = 0, chainAt = 0

const SOUNDS = {
  throw: t => { hiss(t, 0.16, 0.32, 900, 2600, { q: 2 }) },
  hit: t => { tone(t, vary(260), 90, 0.09, 0.34, { type: 'triangle' }); hiss(t, 0.05, 0.3, 2400, 900) },
  crit: t => { tone(t, vary(420), 80, 0.16, 0.5, { type: 'square', cut: 1600 }); hiss(t, 0.1, 0.45, 3800, 700) },
  kill: t => { tone(t, vary(520, 0.2), vary(1050, 0.2), 0.09, 0.16, { type: 'triangle' }); hiss(t + 0.02, 0.12, 0.22, 700, 260) },
  meow: t => { const f = vary(620, 0.2); tone(t, f, f * 1.5, 0.12, 0.13, { type: 'sawtooth', cut: 1900, q: 5 }); tone(t + 0.1, f * 1.5, f * 0.8, 0.2, 0.12, { type: 'sawtooth', cut: 1500, q: 5 }) },
  gem: t => {
    chain = t - chainAt < 0.5 ? Math.min(chain + 1, 20) : 0
    chainAt = t
    tone(t, note(chain, 587), note(chain, 587) * 1.01, 0.16, 0.16, { type: 'triangle', wet: 0.3 })
    tone(t, note(chain, 1174), note(chain, 1174), 0.08, 0.06)
  },
  hurt: t => { tone(t, 210, 60, 0.28, 0.75, { type: 'sawtooth', cut: 900 }); hiss(t, 0.18, 0.5, 900, 200) },
  level: t => { [0, 2, 4, 7, 9].forEach((n, i) => tone(t + i * 0.055, note(n, 440), note(n, 440), 0.45, 0.2, { type: 'triangle', wet: 0.5 })); hiss(t, 0.6, 0.12, 3000, 9000) },
  pick: t => { [0, 4, 7].forEach((n, i) => tone(t + i * 0.03, note(n, 293), note(n, 293), 0.35, 0.22, { type: 'triangle', wet: 0.4 })); tone(t, 90, 45, 0.3, 0.6) },
  evolve: t => { [0, 2, 4, 5, 7, 9, 11, 14].forEach((n, i) => tone(t + i * 0.06, note(n, 293), note(n, 293), 0.8, 0.2, { type: 'triangle', wet: 0.7 })); tone(t, 70, 30, 1.2, 0.9); hiss(t, 1.2, 0.25, 400, 8000) },
  hover: t => tone(t, 880, 990, 0.05, 0.07, { type: 'triangle' }),
  tea: t => { hiss(t, 0.5, 0.26, 1700, 3600, { q: 5 }); for (let i = 0; i < 6; i++) tone(t + i * 0.07, vary(900, 0.3), vary(1500, 0.3), 0.06, 0.06) },
  smoke: t => { hiss(t, 0.9, 0.36, 1400, 240, { q: 0.7 }); tone(t, 300, 900, 0.05, 0.2) },
  psst: t => { hiss(t, 0.07, 0.3, 5200, 5200, { q: 3 }); hiss(t + 0.1, 0.22, 0.34, 6200, 5400, { q: 3 }) },
  talk: t => { for (let i = 0; i < 4; i++) { const f = vary(230, 0.35); tone(t + i * 0.085, f, f * vary(1, 0.3), 0.08, 0.13, { type: 'sawtooth', cut: 900, q: 6 }) } },
  flute: t => { [4, 5, 4, 2].forEach((n, i) => tone(t + i * 0.09, note(n, 587), note(n, 587) * 1.02, 0.11, 0.09, { type: 'square', cut: 1800 })) },
  thud: t => { tone(t, 120, 40, 0.25, 0.8); hiss(t, 0.14, 0.3, 500, 150) },
  horn: t => { for (const d of [0, 0.2]) { tone(t + d, 415, 412, 0.16, 0.26, { type: 'square', cut: 2200 }); tone(t + d, 523, 520, 0.16, 0.22, { type: 'square', cut: 2200 }) } },
  engine: t => { tone(t, 60, 190, 1.0, 0.45, { type: 'sawtooth', cut: 700 }); hiss(t, 0.7, 0.35, 3000, 1500, { q: 6 }) },
  crash: t => { tone(t, 150, 28, 0.6, 1); hiss(t, 0.6, 0.9, 3500, 180, { q: 0.5 }); for (let i = 0; i < 5; i++) tone(t + 0.05 + i * 0.06, vary(1800, 0.5), vary(900, 0.4), 0.12, 0.1, { type: 'square' }) },
  block: t => { [1200, 1810, 2700].forEach(f => tone(t, f, f * 0.98, 0.7, 0.15, { wet: 0.6 })); tone(t, 200, 60, 0.2, 0.5) },
  nail: t => { tone(t, 2400, 1900, 0.2, 0.2, { type: 'triangle' }); tone(t, 160, 60, 0.12, 0.5) },
  steal: t => { [0, 1, 2].forEach(i => tone(t + i * 0.05, vary(900), vary(1500), 0.05, 0.11, { type: 'square', cut: 3000 })) },
  spirit: t => { [0, 3, 7].forEach((n, i) => tone(t + i * 0.04, note(n, 587), note(n, 587) * 0.5, 0.9, 0.13, { wet: 1 })); hiss(t, 0.7, 0.16, 5000, 900) },
  goats: t => { for (let i = 0; i < 4; i++) { const s = t + i * 0.13, f = vary(430, 0.25); for (let k = 0; k < 5; k++) tone(s + k * 0.05, f * (k % 2 ? 0.92 : 1.04), f * 0.95, 0.055, 0.12, { type: 'sawtooth', cut: 1500, q: 4 }) } hiss(t, 1.0, 0.3, 300, 140) },
  heal: t => [0, 2, 4].forEach((n, i) => tone(t + i * 0.06, note(n, 523), note(n, 523), 0.25, 0.14, { wet: 0.4 })),
  luck: t => { for (let i = 0; i < 9; i++) tone(t + i * 0.045, note(i * 2 % 11, 440), note(i, 440), 0.12, 0.13, { type: 'triangle', wet: 0.5 }) },
  gong: t => { [82, 123, 165, 233].forEach(f => tone(t, f, f * 0.985, 2.4, 0.32, { wet: 0.8 })); hiss(t, 0.5, 0.25, 1500, 200) },
  dead: t => { [7, 5, 4, 1, 0].forEach((n, i) => tone(t + i * 0.17, note(n, 293), note(n, 293) * 0.97, 0.4, 0.26, { type: 'sawtooth', cut: 1100, wet: 0.5 })) },
  rooster: t => {
    const cry = [[0, 620, 760, 0.16], [0.18, 760, 740, 0.16], [0.38, 780, 1120, 0.24], [0.62, 1120, 1060, 0.55], [1.16, 1060, 480, 0.42]]
    for (const [d, a, b, len] of cry) { tone(t + d, a, b, len + 0.05, 0.34, { type: 'sawtooth', cut: 2600, q: 3, wet: 0.8 }); tone(t + d, a * 2.01, b * 2, len + 0.05, 0.08, { type: 'square', cut: 4000, wet: 0.6 }) }
  },
  win: t => [0, 4, 7, 9, 11, 14].forEach((n, i) => tone(t + i * 0.12, note(n, 293), note(n, 293), 1.6, 0.17, { type: 'triangle', wet: 0.8 })),
}
const GAP = { hit: 0.035, kill: 0.04, gem: 0.03, meow: 0.35, throw: 0.06, crit: 0.06, talk: 0.25, psst: 0.4, steal: 0.12, flute: 0.3 }

export function sound(name) {
  if (!ctx || !volume) return
  const t = ctx.currentTime
  if (t - (last[name] ?? -9) < (GAP[name] ?? 0.05)) return
  last[name] = t
  SOUNDS[name](t)
}

/** heat: 0 = calm, 1 = the whole street is after you. */
export function setMusic(on, level = 0, isBoss = false) {
  if (on && !playing && ctx) { next = ctx.currentTime + 0.1; step = 0 }
  playing = on; heat = level; boss = isBoss
}

const pluck = (t, f, len, gain, cut) => tone(t, f, f * 0.995, len, gain, { type: 'sawtooth', out: music, cut, q: 3 })
const BASS = [[0, 0, null, 0, null, 3, 4, null, 3, 1, null, 0], [0, null, 0, 0, null, 4, 5, null, 4, 3, 1, null]]
const LEAD = [[7, null, 8, 9, null, 8, 7, null, null, 5, null, 4], [4, null, 5, 7, null, null, 8, 7, 5, 4, null, null], [11, null, 9, 8, null, 9, 8, 7, null, null, null, null], [null, 7, 8, 7, 5, null, 4, 5, 4, 1, 0, null]]

export function tickMusic() {
  if (!playing || !ctx) return
  const len = 60 / (boss ? 138 : 104 + heat * 22) / 3
  while (next < ctx.currentTime + 0.14) {
    const t = next, s = step % 12, bar = Math.floor(step / 12)
    // Iron castanets: long-short-short, the pulse of the street.
    hiss(t, 0.045, s % 3 === 0 ? 0.3 : 0.15 + heat * 0.08, 6200, 5200, { q: 3, out: music })
    const b = BASS[bar % 4 === 3 ? 1 : 0][s]
    if (b !== null) pluck(t, note(b, 73.4), 0.34, 0.8, 520 + heat * 260)
    if (s === 0 || (s === 7 && heat > 0.15)) tone(t, 120, 44, 0.22, 1.0, { out: music })
    if ((s === 3 || s === 9) && heat > 0.08) { hiss(t, 0.1, 0.4, 1900, 900, { out: music }); tone(t, 240, 170, 0.09, 0.3, { type: 'triangle', out: music }) }
    if (heat > 0.45 && s % 3 === 2) tone(t, 330, 280, 0.05, 0.22, { type: 'triangle', out: music })
    if (bar % 8 >= (heat > 0.3 ? 2 : 4)) {
      const n = LEAD[bar % 4][s]
      if (n !== null) { pluck(t, note(n, 293.7), 0.3, 0.3, 2100); if (Math.random() < 0.3) pluck(t + len / 2, note(n + 1, 293.7), 0.12, 0.14, 2400) }
    }
    if (boss && s % 6 === 0) tone(t, note(0, 36.7), note(0, 36.7), 0.5, 0.7, { type: 'sawtooth', out: music, cut: 260 })
    if (s === 0 && bar % 4 === 0) [0, 4].forEach(n => tone(t, note(n, 146.8), note(n, 146.8), len * 44, 0.05, { type: 'sawtooth', out: music, attack: 1, cut: 480 }))
    next += len; step++
  }
}
