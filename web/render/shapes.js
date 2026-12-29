// A small kit for low-poly models: coloured parts, merged into one geometry with joints.
import * as THREE from 'three'
import { mergeVertices } from '../vendor/three/jsm/utils/BufferGeometryUtils.js'

const tmpColor = new THREE.Color()

export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
export const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail)
export const cyl = (top, bottom, h, seg = 8, open = false) => new THREE.CylinderGeometry(top, bottom, h, seg, 1, open)
export const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg)
export const torus = (r, tube, seg = 10, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tube, 5, seg, arc)
export const lathe = (points, seg = 10) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg)
export const capsule = (r, h) => new THREE.CapsuleGeometry(r, h, 2, 7)

/** A box with a soft, chunky silhouette: the top is narrower than the bottom. */
export function wedge(w, h, d, top = 0.7) {
  const g = box(w, h, d)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * top, p.getY(i), p.getZ(i) * top)
  return g
}

/**
 * One part of a model.
 * at, rot, scale: placement. glow: brightness above 1 feeds the bloom.
 * joint: [x, y, z], swing: [x, y, z] radians, offset: phase of the swing.
 */
export function part(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], scale = 1, glow = 1, joint, swing, offset = 0, shade = 0.12 } = {}) {
  let g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  const s = Array.isArray(scale) ? scale : [scale, scale, scale]
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...s)))
  g.deleteAttribute('uv')
  // Smooth normals make a closed outline; flat normals make the facets.
  const welded = new THREE.BufferGeometry()
  welded.setAttribute('position', g.attributes.position.clone())
  const merged = mergeVertices(welded, 1e-3)
  merged.computeVertexNormals()
  const n = g.attributes.position.count
  const smooth = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const j = merged.index.getX(i)
    smooth[i * 3] = merged.attributes.normal.getX(j)
    smooth[i * 3 + 1] = merged.attributes.normal.getY(j)
    smooth[i * 3 + 2] = merged.attributes.normal.getZ(j)
  }
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  const colors = new Float32Array(n * 3), pivot = new Float32Array(n * 4), swings = new Float32Array(n * 3)
  tmpColor.set(color)
  for (let i = 0; i < n; i += 3) {
    // Each facet gets its own tint, like cut paper.
    const k = glow * (1 + (hash(i * 0.37 + at[0] * 7 + at[1] * 13) - 0.5) * 2 * shade)
    for (let j = i; j < i + 3; j++) {
      colors.set([tmpColor.r * k, tmpColor.g * k, tmpColor.b * k], j * 3)
      if (joint) {
        pivot.set([...joint, offset], j * 4)
        swings.set(swing, j * 3)
      }
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.setAttribute('aSmooth', new THREE.BufferAttribute(smooth, 3))
  g.setAttribute('aPivot', new THREE.BufferAttribute(pivot, 4))
  g.setAttribute('aSwing', new THREE.BufferAttribute(swings, 3))
  return g
}

const hash = x => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s) }

/** Joins parts into one geometry. */
export function join(parts) {
  const out = new THREE.BufferGeometry()
  const list = parts.flat(3).filter(Boolean)
  for (const name of ['position', 'normal', 'color', 'aSmooth', 'aPivot', 'aSwing']) {
    const size = list[0].attributes[name].itemSize
    const total = list.reduce((a, g) => a + g.attributes[name].array.length, 0)
    const array = new Float32Array(total)
    let at = 0
    for (const g of list) { array.set(g.attributes[name].array, at); at += g.attributes[name].array.length }
    out.setAttribute(name, new THREE.BufferAttribute(array, size))
  }
  return out
}

/** The same part on the left and on the right; the second one swings in opposite phase. */
export const pair = make => [make(1, 0), make(-1, Math.PI)]
