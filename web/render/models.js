// Every character and object, built from simple shapes. All designs are original. Models face +z.
import { box, ball, cyl, cone, torus, lathe, capsule, wedge, part, join, pair } from './shapes.js'

const SKIN = '#c98a5a', SKIN2 = '#a86a3f', DARK = '#2a1a22', WHITE = '#fff4e0'

const eyes = (x, y, z, r = 0.07, pupil = 0.55) => pair(s => [
  part(ball(r, 1), '#ffffff', { at: [x * s, y, z], scale: [1, 1.15, 0.6], glow: 1.15, shade: 0 }),
  part(ball(r * pupil, 0), '#1a0f1c', { at: [x * s, y, z + r * 0.45], shade: 0 }),
])
const slippers = (color, spread = 0.16, amp = 0.8) => pair((s, o) => part(wedge(0.18, 0.13, 0.36, 0.8), color,
  { at: [spread * s, 0.08, 0.06], joint: [spread * s, 0.5, 0], swing: [amp, 0, 0], offset: o }))
const arm = (sleeve, hand, x, y, amp = 0.9) => pair((s, o) => [
  part(capsule(0.09, 0.3), sleeve, { at: [x * s, y - 0.17, 0.02], rot: [0, 0, 0.25 * s], joint: [x * s, y, 0], swing: [-amp, 0, 0], offset: o }),
  part(ball(0.09, 0), hand, { at: [(x + 0.1) * s, y - 0.42, 0.02], joint: [x * s, y, 0], swing: [-amp, 0, 0], offset: o }),
])

export function hero() {
  const robe = '#f3e3c3', stripe = '#c8452f'
  return join([
    slippers('#ffc23d', 0.17, 0.95),
    // Djellaba with stripes and a pointed hood on the back.
    part(cyl(0.24, 0.42, 0.72, 10), robe, { at: [0, 0.56, 0] }),
    part(cyl(0.405, 0.435, 0.07, 10), stripe, { at: [0, 0.27, 0] }),
    part(cyl(0.325, 0.35, 0.05, 10), stripe, { at: [0, 0.55, 0] }),
    part(box(0.05, 0.5, 0.04), stripe, { at: [0, 0.62, 0.32], rot: [-0.25, 0, 0] }),
    part(cone(0.2, 0.5, 6), robe, { at: [0, 0.86, -0.3], rot: [-2.5, 0, 0], joint: [0, 0.95, -0.15], swing: [0.22, 0, 0.1] }),
    part(torus(0.2, 0.07, 9), '#e6cfa0', { at: [0, 0.95, 0], rot: [Math.PI / 2, 0, 0] }),
    arm(robe, SKIN, 0.27, 0.87),
    // Head: big, friendly, with a proud moustache.
    part(ball(0.31, 1), SKIN, { at: [0, 1.24, 0.02], scale: [1, 0.95, 0.95], shade: 0.05 }),
    part(ball(0.075, 0), '#b87446', { at: [0, 1.2, 0.33] }),
    pair(s => part(cone(0.055, 0.24, 5), DARK, { at: [0.1 * s, 1.11, 0.3], rot: [0, 0, 1.75 * s] })),
    eyes(0.115, 1.3, 0.265, 0.075),
    pair(s => part(box(0.13, 0.035, 0.04), DARK, { at: [0.12 * s, 1.41, 0.27], rot: [0, 0, -0.15 * s] })),
    pair(s => part(ball(0.07, 0), SKIN, { at: [0.31 * s, 1.23, 0] })),
    // Tarbouche with a tassel that swings.
    part(cyl(0.2, 0.265, 0.3, 10), '#d8262f', { at: [0, 1.6, -0.02], rot: [-0.08, 0, 0] }),
    part(cyl(0.02, 0.02, 0.05, 5), '#1c1420', { at: [0, 1.77, -0.03] }),
    part(box(0.03, 0.26, 0.03), '#ffcf4a', { at: [0.2, 1.66, -0.08], rot: [0, 0, 0.35], joint: [0.05, 1.77, -0.03], swing: [0.5, 0.4, 0.3], offset: 1 }),
    part(ball(0.05, 0), '#ffcf4a', { at: [0.24, 1.53, -0.08], glow: 1.3, joint: [0.05, 1.77, -0.03], swing: [0.5, 0.4, 0.3], offset: 1 }),
  ])
}

/** A stray cat. White fur, so that the instance colour gives each cat its coat. */
export function cat() {
  const fur = '#ffffff', dark = '#8d8d9a', pink = '#ff9d94'
  const leg = (x, z, o) => part(cyl(0.055, 0.05, 0.26, 5), fur, { at: [x, 0.13, z], joint: [x, 0.28, z], swing: [1.0, 0, 0], offset: o })
  return join([
    part(capsule(0.17, 0.32), fur, { at: [0, 0.36, -0.04], rot: [Math.PI / 2, 0, 0] }),
    part(box(0.2, 0.05, 0.08), dark, { at: [0, 0.52, 0.05] }),
    part(box(0.2, 0.05, 0.08), dark, { at: [0, 0.52, -0.12] }),
    leg(0.1, 0.16, 0), leg(-0.1, 0.16, Math.PI), leg(0.1, -0.22, Math.PI), leg(-0.1, -0.22, 0),
    part(ball(0.23, 1), fur, { at: [0, 0.56, 0.27], scale: [1.08, 0.92, 0.9], shade: 0.05 }),
    pair(s => part(cone(0.095, 0.2, 4), fur, { at: [0.14 * s, 0.79, 0.25], rot: [0, 0, -0.25 * s] })),
    pair(s => part(cone(0.05, 0.12, 4), pink, { at: [0.14 * s, 0.78, 0.29], rot: [0, 0, -0.25 * s] })),
    // Lamp-bright eyes: they are seen before the cat is.
    pair(s => part(ball(0.062, 1), '#c8ff4a', { at: [0.095 * s, 0.59, 0.445], scale: [1, 1.1, 0.5], glow: 1.9, shade: 0 })),
    pair(s => part(box(0.02, 0.085, 0.02), '#10100c', { at: [0.095 * s, 0.59, 0.478], shade: 0 })),
    part(ball(0.03, 0), pink, { at: [0, 0.53, 0.48] }),
    // Tail in two pieces, held high.
    part(capsule(0.045, 0.26), fur, { at: [0, 0.56, -0.38], rot: [-0.45, 0, 0], joint: [0, 0.42, -0.3], swing: [0.12, 0, 0.5], offset: 0.6 }),
    part(capsule(0.04, 0.2), dark, { at: [0, 0.8, -0.42], rot: [0.35, 0, 0], joint: [0, 0.42, -0.3], swing: [0.12, 0, 0.62], offset: 0.6 }),
  ])
}

/** False guide: white shirt, sunglasses at night, a map and a very long pointing finger. */
export function guide() {
  return join([
    slippers('#6b3b2a', 0.14, 0.9),
    pair((s, o) => part(cyl(0.1, 0.09, 0.5, 6), '#2f4a86', { at: [0.13 * s, 0.38, 0], joint: [0.13 * s, 0.62, 0], swing: [0.8, 0, 0], offset: o })),
    part(cyl(0.27, 0.24, 0.55, 8), '#fff7ea', { at: [0, 0.86, 0] }),
    part(wedge(0.36, 0.48, 0.1, 0.8), '#7b3fa0', { at: [0, 0.86, 0.2] }),
    part(box(0.12, 0.44, 0.06), '#fff7ea', { at: [0, 0.88, 0.25] }),
    // The arm that shows the way. It is never the way.
    part(capsule(0.08, 0.42), '#fff7ea', { at: [-0.42, 1.12, 0.12], rot: [0.2, 0, 1.25], joint: [-0.24, 1.05, 0], swing: [0, 0.35, 0.25], offset: 0 }),
    part(cyl(0.03, 0.03, 0.24, 5), SKIN, { at: [-0.76, 1.25, 0.18], rot: [0.2, 0, 1.25], joint: [-0.24, 1.05, 0], swing: [0, 0.35, 0.25], offset: 0 }),
    part(capsule(0.08, 0.26), '#fff7ea', { at: [0.32, 0.92, 0.12], rot: [-0.9, 0, 0.2] }),
    part(box(0.3, 0.02, 0.24), '#ffe08a', { at: [0.33, 0.86, 0.36], rot: [0.5, 0, 0], glow: 1.1 }),
    part(ball(0.28, 1), SKIN, { at: [0, 1.4, 0.02], shade: 0.05 }),
    part(cyl(0.29, 0.29, 0.14, 9), DARK, { at: [0, 1.54, -0.03] }),
    part(ball(0.25, 1), DARK, { at: [0, 1.58, -0.05], scale: [1.1, 0.6, 1.1] }),
    part(box(0.46, 0.13, 0.06), '#181026', { at: [0, 1.42, 0.27] }),
    pair(s => part(box(0.12, 0.025, 0.02), '#8fd0ff', { at: [0.11 * s, 1.45, 0.305], glow: 1.8 })),
    part(box(0.2, 0.05, 0.04), '#ffffff', { at: [0, 1.27, 0.27], glow: 1.3 }),
  ])
}

/** Carpet seller: a round man under a tower of rolled carpets. */
export function seller() {
  const roll = (y, z, color, r = 0.15) => [
    part(cyl(r, r, 1.15, 8), color, { at: [0, y, z], rot: [0, 0, Math.PI / 2], joint: [0, 0.8, -0.2], swing: [0, 0, 0.09] }),
    pair(s => part(cyl(r * 0.6, r * 0.6, 0.03, 8), '#ffe3a8', { at: [0.585 * s, y, z], rot: [0, 0, Math.PI / 2], joint: [0, 0.8, -0.2], swing: [0, 0, 0.09] })),
    pair(s => part(cyl(r * 1.03, r * 1.03, 0.07, 8), '#ffd166', { at: [0.34 * s, y, z], rot: [0, 0, Math.PI / 2], joint: [0, 0.8, -0.2], swing: [0, 0, 0.09] })),
  ]
  return join([
    slippers('#ffd166', 0.2, 0.6),
    part(cyl(0.3, 0.5, 0.75, 10), '#2f7a6b', { at: [0, 0.55, 0] }),
    part(ball(0.4, 1), '#358a78', { at: [0, 0.68, 0.1], scale: [1, 0.8, 0.9] }),
    part(cyl(0.44, 0.46, 0.1, 10), '#ffb03a', { at: [0, 0.55, 0.03] }),
    arm('#2f7a6b', SKIN2, 0.36, 0.96, 0.6),
    part(ball(0.28, 1), SKIN2, { at: [0, 1.2, 0.08], shade: 0.05 }),
    part(ball(0.2, 1), '#e9e2d6', { at: [0, 1.05, 0.2], scale: [1.1, 0.9, 0.7] }),
    eyes(0.1, 1.27, 0.3, 0.065),
    part(ball(0.07, 0), '#8f5732', { at: [0, 1.19, 0.36] }),
    part(cyl(0.16, 0.24, 0.16, 8), '#fff0cf', { at: [0, 1.46, 0.04] }),
    roll(0.95, -0.38, '#c02f45'), roll(1.24, -0.4, '#2f58b8'), roll(1.52, -0.34, '#e0702c', 0.14), roll(1.76, -0.28, '#7b3fa0', 0.12),
  ])
}

/** Snake charmer: turban, flute, and a basket with an opinion. */
export function charmer() {
  return join([
    part(ball(0.42, 1), '#e08a2c', { at: [0, 0.3, 0], scale: [1.15, 0.6, 1] }),
    pair((s, o) => part(capsule(0.12, 0.32), '#e08a2c', { at: [0.28 * s, 0.16, 0.2], rot: [0, 0.8 * s, Math.PI / 2], joint: [0, 0.2, 0], swing: [0.12, 0, 0], offset: o })),
    part(cyl(0.24, 0.32, 0.5, 9), '#8a2f5a', { at: [0, 0.68, 0] }),
    part(ball(0.27, 1), SKIN2, { at: [0, 1.12, 0.04], shade: 0.05 }),
    part(ball(0.33, 1), '#f6f0ff', { at: [0, 1.36, 0], scale: [1.05, 0.62, 1.05] }),
    part(torus(0.27, 0.09, 10), '#ffd166', { at: [0, 1.3, 0], rot: [1.45, 0, 0] }),
    part(ball(0.07, 0), '#35e0c0', { at: [0, 1.42, 0.31], glow: 2.2 }),
    eyes(0.1, 1.15, 0.27, 0.06),
    part(cone(0.12, 0.3, 5), DARK, { at: [0, 0.93, 0.2], rot: [Math.PI, 0, 0] }),
    part(cyl(0.035, 0.06, 0.55, 6), '#d8a050', { at: [0, 0.9, 0.52], rot: [1.15, 0, 0], joint: [0, 1.05, 0.25], swing: [0.12, 0.3, 0] }),
    part(ball(0.09, 0), '#b87430', { at: [0, 0.98, 0.42] }),
    pair(s => part(capsule(0.075, 0.28), '#8a2f5a', { at: [0.24 * s, 0.85, 0.24], rot: [1.1, 0.45 * s, 0] })),
    part(cyl(0.24, 0.19, 0.3, 9), '#c08a4a', { at: [0.62, 0.15, 0.25] }),
    part(cyl(0.255, 0.255, 0.06, 9), '#e0b070', { at: [0.62, 0.3, 0.25] }),
    part(capsule(0.06, 0.32), '#4fbf5a', { at: [0.62, 0.5, 0.25], joint: [0.62, 0.3, 0.25], swing: [0.2, 0, 0.35], offset: 1 }),
    part(ball(0.11, 0), '#63d86e', { at: [0.62, 0.76, 0.28], scale: [1.3, 0.7, 1], joint: [0.62, 0.3, 0.25], swing: [0.2, 0, 0.35], offset: 1 }),
  ])
}

/** Monkey: long arms, red waistcoat, small fez, no regrets. */
export function monkey() {
  const fur = '#8a5a34', face = '#e8b884'
  return join([
    pair((s, o) => part(capsule(0.065, 0.2), fur, { at: [0.12 * s, 0.17, 0], joint: [0.12 * s, 0.34, 0], swing: [1.1, 0, 0], offset: o })),
    part(capsule(0.17, 0.2), fur, { at: [0, 0.48, 0], rot: [0.35, 0, 0] }),
    part(cyl(0.19, 0.2, 0.26, 8, true), '#d8343f', { at: [0, 0.52, 0.01], rot: [0.35, 0, 0] }),
    pair((s, o) => part(capsule(0.055, 0.4), fur, { at: [0.25 * s, 0.42, 0.1], rot: [0.2, 0, 0.35 * s], joint: [0.17 * s, 0.62, 0.05], swing: [-1.2, 0, 0], offset: o })),
    part(ball(0.23, 1), fur, { at: [0, 0.84, 0.1], shade: 0.06 }),
    part(ball(0.17, 1), face, { at: [0, 0.8, 0.22], scale: [1.1, 0.85, 0.6] }),
    pair(s => part(ball(0.09, 0), face, { at: [0.24 * s, 0.86, 0.08] })),
    eyes(0.08, 0.89, 0.28, 0.055),
    part(cyl(0.09, 0.12, 0.13, 7), '#ffc23d', { at: [0.04, 1.1, 0.06], rot: [0, 0, -0.2] }),
    part(torus(0.18, 0.035, 8, 4.4), fur, { at: [0, 0.55, -0.35], rot: [0, Math.PI / 2, 0], joint: [0, 0.4, -0.18], swing: [0.25, 0.4, 0], offset: 0.7 }),
    // The bag for what he borrows.
    part(ball(0.17, 0), '#5a3a86', { at: [-0.2, 0.62, -0.2] }),
  ])
}

/** Hash dealer: hood up, eyes red, coat open, always a cloud nearby. */
export function dealer() {
  const coat = '#3f5a3a'
  return join([
    slippers('#d8d0c0', 0.15, 0.7),
    part(cyl(0.24, 0.4, 0.85, 8), coat, { at: [0, 0.6, 0] }),
    part(box(0.16, 0.7, 0.05), '#1e2a20', { at: [0, 0.62, 0.32], rot: [-0.18, 0, 0] }),
    // Goods inside the coat.
    [0.78, 0.6, 0.42].map((y, i) => part(box(0.1, 0.09, 0.04), ['#b8ff6a', '#ffcf4a', '#b8ff6a'][i], { at: [i % 2 ? -0.02 : 0.03, y, 0.31 + (0.78 - y) * 0.2], glow: 1.5 })),
    arm(coat, SKIN, 0.29, 0.98, 0.5),
    part(ball(0.27, 1), SKIN, { at: [0, 1.22, 0.05], shade: 0.05 }),
    part(ball(0.34, 1), coat, { at: [0, 1.27, -0.07], scale: [1, 1.05, 0.95] }),
    part(cone(0.18, 0.4, 6), coat, { at: [0, 1.52, -0.26], rot: [-0.95, 0, 0], joint: [0, 1.4, -0.15], swing: [0.25, 0, 0.15] }),
    pair(s => part(ball(0.07, 1), '#ffffff', { at: [0.1 * s, 1.25, 0.28], scale: [1.1, 0.75, 0.5], shade: 0 })),
    pair(s => part(ball(0.04, 0), '#ff3a2c', { at: [0.1 * s, 1.24, 0.315], glow: 1.7, shade: 0 })),
    pair(s => part(box(0.17, 0.05, 0.05), SKIN2, { at: [0.1 * s, 1.3, 0.3], rot: [0, 0, 0.12 * s] })),
    part(box(0.18, 0.03, 0.03), '#6a3020', { at: [0.02, 1.09, 0.3], rot: [0, 0, 0.18] }),
    part(cyl(0.018, 0.025, 0.2, 5), WHITE, { at: [0.13, 1.09, 0.38], rot: [1.3, 0, -0.3] }),
    part(ball(0.035, 0), '#ff7a2c', { at: [0.16, 1.11, 0.48], glow: 3 }),
  ])
}

/** Boss: a small red taxi with a large ego and no brakes. */
export function taxi() {
  const red = '#d92f2a', wheel = (x, z) => [
    part(cyl(0.34, 0.34, 0.24, 10), '#1c1620', { at: [x, 0.34, z], rot: [0, 0, Math.PI / 2], joint: [x, 0.34, z], swing: [0, 0, 0] }),
    part(cyl(0.18, 0.18, 0.26, 6), '#d8d8e4', { at: [x, 0.34, z], rot: [0, 0, Math.PI / 2] }),
  ]
  return join([
    part(box(1.7, 0.55, 3.2), red, { at: [0, 0.68, 0] }),
    part(box(1.74, 0.12, 3.24), '#fff0d0', { at: [0, 0.62, 0] }),
    part(wedge(1.6, 0.62, 1.75, 0.78), red, { at: [0, 1.24, -0.2] }),
    part(wedge(1.42, 0.42, 1.82, 0.82), '#ffd98a', { at: [0, 1.22, -0.2], glow: 0.9 }),
    part(box(1.3, 0.05, 1.3), red, { at: [0, 1.56, -0.2] }),
    // Roof rack with somebody's whole house on it.
    pair(s => part(box(0.06, 0.12, 1.3), '#8a8a98', { at: [0.55 * s, 1.63, -0.2] })),
    part(box(0.95, 0.34, 0.6), '#8a5a34', { at: [0, 1.84, -0.45], rot: [0, 0.15, 0] }),
    part(cyl(0.14, 0.14, 1.2, 8), '#2f58b8', { at: [0, 1.8, 0.12], rot: [0, 0.1, Math.PI / 2] }),
    part(ball(0.2, 0), '#ffb03a', { at: [0.25, 2.1, -0.45] }),
    part(box(0.5, 0.2, 0.2), '#ffe58a', { at: [0, 1.7, 0.48], glow: 2.2 }),
    // Angry headlamps and a grille that smiles too much.
    pair(s => part(cyl(0.2, 0.22, 0.12, 9), '#fff6c8', { at: [0.56 * s, 0.76, 1.62], rot: [Math.PI / 2, 0, 0], glow: 3 })),
    pair(s => part(box(0.52, 0.1, 0.12), '#7a1414', { at: [0.54 * s, 0.98, 1.6], rot: [0, 0, 0.32 * s] })),
    part(box(0.72, 0.24, 0.08), '#2a1a22', { at: [0, 0.6, 1.62] }),
    [-0.27, -0.09, 0.09, 0.27].map(x => part(box(0.13, 0.16, 0.1), '#ffffff', { at: [x, 0.6, 1.63], glow: 1.1 })),
    part(box(1.8, 0.16, 0.16), '#c8c8d4', { at: [0, 0.4, 1.66] }),
    part(box(1.8, 0.16, 0.16), '#c8c8d4', { at: [0, 0.4, -1.66] }),
    pair(s => part(box(0.24, 0.14, 0.06), '#ff3a2c', { at: [0.6 * s, 0.8, -1.62], glow: 2.4 })),
    wheel(0.8, 1.0), wheel(-0.8, 1.0), wheel(0.8, -1.0), wheel(-0.8, -1.0),
    // The blue eye against bad luck. It is not enough.
    part(ball(0.1, 0), '#2f9bff', { at: [0, 1.25, 0.72], glow: 1.8 }),
  ])
}

/** Final boss: Aicha Kandicha of the legend. White veils, long hair, and hooves. */
export function aicha() {
  const veil = '#e4f4ff', hair = '#1a1030'
  return join([
    pair((s, o) => [
      part(cyl(0.09, 0.07, 0.5, 6), '#8a6a4a', { at: [0.17 * s, 0.3, 0], joint: [0.17 * s, 0.6, 0], swing: [0.5, 0, 0], offset: o }),
      part(cyl(0.09, 0.14, 0.14, 6), '#241624', { at: [0.17 * s, 0.07, 0.03], joint: [0.17 * s, 0.6, 0], swing: [0.5, 0, 0], offset: o }),
    ]),
    part(cyl(0.2, 0.72, 1.15, 11), veil, { at: [0, 0.95, 0], glow: 1.05 }),
    [0, 1, 2, 3, 4, 5].map(i => {
      const a = i / 6 * Math.PI * 2
      return part(cone(0.16, 0.75, 4), '#a8d8ff', { at: [Math.sin(a) * 0.58, 0.48, Math.cos(a) * 0.58], rot: [Math.PI, 0, 0], glow: 1.2, joint: [Math.sin(a) * 0.4, 0.95, Math.cos(a) * 0.4], swing: [0.3, 0.2, 0.3], offset: i })
    }),
    part(cyl(0.24, 0.22, 0.12, 10), '#ffd166', { at: [0, 1.45, 0], glow: 1.5 }),
    part(cyl(0.2, 0.2, 0.42, 9), veil, { at: [0, 1.7, 0] }),
    pair((s, o) => part(capsule(0.075, 0.6), veil, { at: [0.45 * s, 1.85, 0.16], rot: [0.5, 0, 1.05 * s], joint: [0.2 * s, 1.85, 0], swing: [0.25, 0.1, 0.35], offset: o })),
    pair((s, o) => part(cone(0.1, 0.5, 4), '#a8d8ff', { at: [0.62 * s, 1.62, 0.2], rot: [Math.PI, 0, 0], glow: 1.2, joint: [0.2 * s, 1.85, 0], swing: [0.25, 0.1, 0.45], offset: o })),
    part(ball(0.26, 1), '#bfe0d8', { at: [0, 2.12, 0.05], shade: 0.03 }),
    part(ball(0.33, 1), hair, { at: [0, 2.18, -0.07] }),
    [-0.24, -0.08, 0.08, 0.24].map((x, i) => part(capsule(0.09, 0.85), hair, { at: [x, 1.7, -0.24], rot: [0.12, 0, 0], joint: [x, 2.1, -0.2], swing: [0.28, 0, 0.2], offset: i })),
    pair(s => part(ball(0.06, 1), '#6affea', { at: [0.1 * s, 2.13, 0.28], scale: [1.2, 0.8, 0.5], glow: 3.4, shade: 0 })),
    part(box(0.12, 0.03, 0.03), '#c02f55', { at: [0, 1.98, 0.29], glow: 1.4 }),
    part(torus(0.24, 0.035, 10), '#ffd166', { at: [0, 2.3, 0.02], rot: [1.3, 0, 0], glow: 1.8 }),
    [-1, 0, 1].map(i => part(ball(0.05, 0), '#ff4a6a', { at: [i * 0.14, 2.32 + (i ? 0 : 0.05), 0.25], glow: 2.4 })),
  ])
}

export function babouche(main = '#ffc23d', trim = '#e0702c') {
  return join([
    part(wedge(0.36, 0.14, 0.8, 0.85), trim, { at: [0, 0, 0] }),
    part(ball(0.23, 1), main, { at: [0, 0.09, 0.2], scale: [0.95, 0.75, 1.35] }),
    part(cone(0.12, 0.34, 6), main, { at: [0, 0.14, 0.55], rot: [1.0, 0, 0] }),
    part(ball(0.06, 0), '#fff0c0', { at: [0, 0.27, 0.62], glow: 1.6 }),
    part(torus(0.15, 0.045, 8), '#fff0c0', { at: [0, 0.11, -0.14], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.4] }),
  ])
}

export function lid() {
  return join([
    part(lathe([[0.62, 0], [0.6, 0.08], [0.4, 0.22], [0.2, 0.55], [0.13, 0.78], [0, 0.8]], 11), '#d8622e', { at: [0, -0.1, 0] }),
    part(cyl(0.63, 0.63, 0.07, 11), '#8a2f1e', { at: [0, -0.1, 0] }),
    part(torus(0.47, 0.035, 11), '#fff0cf', { at: [0, 0.08, 0], rot: [Math.PI / 2, 0, 0], glow: 1.2 }),
    part(torus(0.28, 0.03, 11), '#35c0c0', { at: [0, 0.32, 0], rot: [Math.PI / 2, 0, 0], glow: 1.4 }),
    part(ball(0.13, 1), '#ffd166', { at: [0, 0.76, 0], glow: 1.2 }),
  ])
}

export function goat() {
  const fur = '#f6ead6'
  const leg = (x, z, o) => part(cyl(0.07, 0.055, 0.45, 5), '#4a342c', { at: [x, 0.22, z], joint: [x, 0.5, z], swing: [1.1, 0, 0], offset: o })
  return join([
    part(capsule(0.3, 0.5), fur, { at: [0, 0.72, -0.05], rot: [Math.PI / 2, 0, 0] }),
    leg(0.17, 0.28, 0), leg(-0.17, 0.28, 0.5), leg(0.17, -0.4, Math.PI), leg(-0.17, -0.4, Math.PI + 0.5),
    part(wedge(0.3, 0.3, 0.5, 0.8), fur, { at: [0, 1.12, 0.5], rot: [0.3, 0, 0] }),
    part(ball(0.12, 0), '#d8b8a0', { at: [0, 1.0, 0.76] }),
    pair(s => part(cone(0.07, 0.45, 5), '#5a4a44', { at: [0.11 * s, 1.42, 0.32], rot: [-0.7, 0, -0.15 * s] })),
    pair(s => part(cone(0.07, 0.26, 4), fur, { at: [0.24 * s, 1.16, 0.42], rot: [0, 0, -1.8 * s] })),
    eyes(0.14, 1.17, 0.66, 0.06),
    part(cone(0.08, 0.28, 5), '#e0d0b8', { at: [0, 0.82, 0.72], rot: [Math.PI, 0, 0] }),
    part(cone(0.07, 0.2, 5), fur, { at: [0, 0.98, -0.6], rot: [-0.7, 0, 0], joint: [0, 0.9, -0.5], swing: [0.4, 0.5, 0] }),
    // An argan twig: the reason for all this.
    part(ball(0.1, 0), '#8fd04a', { at: [0.13, 0.98, 0.82], glow: 1.2 }),
  ])
}

export function cobra() {
  const g = '#4fbf5a', seg = [0, 1, 2, 3, 4, 5]
  return join([
    seg.map(i => part(ball(0.15 - i * 0.017, 0), i % 2 ? '#ffd166' : g, { at: [0, 0.18, -0.05 - i * 0.2], glow: 1.15, joint: [0, 0.18, 0.8], swing: [0, 0.24 + i * 0.03, 0], offset: -i * 0.8 })),
    part(capsule(0.1, 0.2), g, { at: [0, 0.35, 0.14], rot: [0.35, 0, 0] }),
    part(ball(0.24, 1), '#63d86e', { at: [0, 0.55, 0.2], scale: [1.25, 0.9, 0.45], glow: 1.1 }),
    part(ball(0.13, 0), '#8af08a', { at: [0, 0.62, 0.32], scale: [1, 0.8, 1.2] }),
    pair(s => part(ball(0.045, 0), '#ff4a2c', { at: [0.08 * s, 0.67, 0.4], glow: 2.8 })),
    part(box(0.03, 0.02, 0.2), '#ff5a7a', { at: [0, 0.57, 0.5], glow: 1.8 }),
  ])
}

export function carpet() {
  return join([
    part(cyl(0.34, 0.34, 2.1, 10), '#c02f45', { at: [0, 0.34, 0], rot: [0, 0, Math.PI / 2] }),
    [-0.8, -0.45, 0, 0.45, 0.8].map((x, i) => part(cyl(0.352, 0.352, i === 2 ? 0.3 : 0.1, 10), i === 2 ? '#2f58b8' : '#ffd166', { at: [x, 0.34, 0], rot: [0, 0, Math.PI / 2] })),
    pair(s => [
      part(cyl(0.22, 0.22, 0.03, 10), '#ffe3a8', { at: [1.06 * s, 0.34, 0], rot: [0, 0, Math.PI / 2] }),
      part(cyl(0.1, 0.1, 0.05, 8), '#c02f45', { at: [1.07 * s, 0.34, 0], rot: [0, 0, Math.PI / 2] }),
    ]),
  ])
}

export function bottle() {
  return join([
    part(ball(0.2, 1), '#8fd04a', { at: [0, 0, 0], glow: 1.5 }),
    part(cyl(0.06, 0.09, 0.2, 6), '#5a8a34', { at: [0, 0.22, 0] }),
    part(ball(0.08, 0), '#e8ffc0', { at: [0, 0.36, 0], glow: 2 }),
  ])
}

export function orb() {
  return join([part(ball(0.3, 1), '#8af4ff', { glow: 2.6, shade: 0.02 })])
}

export function nail() {
  return join([
    part(cyl(0.05, 0.02, 0.8, 6), '#c8d0e0', { at: [0, 0.4, 0], glow: 1.1 }),
    part(cyl(0.19, 0.19, 0.08, 8), '#eef4ff', { at: [0, 0.82, 0], glow: 1.3 }),
    part(torus(0.16, 0.03, 8), '#ffcf4a', { at: [0, 0.6, 0], rot: [1.4, 0, 0], glow: 1.5 }),
  ])
}

export function gem() {
  // Khatam: an eight-point star, cut like a jewel.
  return join([
    part(cone(0.26, 0.26, 4), '#ffffff', { at: [0, 0.13, 0], shade: 0.35 }),
    part(cone(0.26, 0.26, 4), '#ffffff', { at: [0, -0.13, 0], rot: [Math.PI, 0, 0], shade: 0.35 }),
    part(cone(0.24, 0.18, 4), '#ffffff', { at: [0, 0.09, 0], rot: [0, Math.PI / 4, 0], shade: 0.35 }),
    part(cone(0.24, 0.18, 4), '#ffffff', { at: [0, -0.09, 0], rot: [Math.PI, Math.PI / 4, 0], shade: 0.35 }),
  ])
}

export function orange() {
  return join([
    part(ball(0.3, 1), '#ff9a2c', { glow: 1.5 }),
    part(cone(0.1, 0.22, 4), '#6ad04a', { at: [0.08, 0.34, 0], rot: [0, 0, -0.8], glow: 1.2 }),
  ])
}

export function magnet() {
  return join([
    part(torus(0.24, 0.09, 9, Math.PI), '#ff4a4a', { at: [0, 0.05, 0], glow: 1.5 }),
    pair(s => part(cyl(0.09, 0.09, 0.16, 7), '#ffffff', { at: [0.24 * s, -0.03, 0], glow: 1.8 })),
  ])
}

export function rooster() {
  return join([
    part(ball(0.4, 1), '#e0702c', { at: [0, 0.6, 0], scale: [0.85, 0.9, 1.15] }),
    part(cone(0.24, 0.6, 7), '#ffb03a', { at: [0, 1.0, 0.26], rot: [0.2, 0, 0] }),
    part(ball(0.2, 1), '#ffb03a', { at: [0, 1.32, 0.36] }),
    part(cone(0.07, 0.22, 4), '#ffe58a', { at: [0, 1.32, 0.62], rot: [Math.PI / 2, 0, 0] }),
    [0, 1, 2].map(i => part(ball(0.09, 0), '#e0262f', { at: [0, 1.54 - Math.abs(i - 1) * 0.04, 0.24 + i * 0.12], glow: 1.3 })),
    part(ball(0.07, 0), '#e0262f', { at: [0, 1.16, 0.55] }),
    eyes(0.12, 1.36, 0.48, 0.05),
    [0, 1, 2, 3, 4].map(i => part(capsule(0.07, 0.6), ['#1f6a5a', '#2f58b8', '#7b3fa0', '#c02f45', '#1f6a5a'][i], { at: [(i - 2) * 0.12, 1.0, -0.55], rot: [-0.55, 0, (2 - i) * 0.22], joint: [0, 0.7, -0.35], swing: [0.15, 0, 0.1], offset: i })),
    pair(s => part(cyl(0.035, 0.035, 0.35, 5), '#ffb03a', { at: [0.14 * s, 0.17, 0.02] })),
  ])
}
