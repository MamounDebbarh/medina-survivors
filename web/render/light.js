// Shared look of every solid thing: lantern light map, moving lights, rim light, flash, puppet limbs.
import * as THREE from 'three'

export const TOWN = 64 // Half size of the light map, in metres.
// Phones and tablets: a finger is the main pointer.
export const PHONE = matchMedia('(pointer: coarse)').matches
export const MAX_LIGHTS = PHONE ? 5 : 10

export const uniforms = {
  uTime: { value: 0 },
  uLightMap: { value: null },
  uLamp: { value: 1 },
  uDawn: { value: 0 },
  uLights: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0, 1)) },
  uLightColors: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Color(0, 0, 0)) },
}

/** Moving lights. `add` one each frame; the shader reads at most MAX_LIGHTS. */
export const lights = {
  n: 0,
  begin() { this.n = 0 },
  add(x, z, radius, color, power) {
    if (this.n >= MAX_LIGHTS) return
    uniforms.uLights.value[this.n].set(x, z, radius, 1)
    uniforms.uLightColors.value[this.n].copy(color).multiplyScalar(power)
    this.n++
  },
  end() {
    for (let i = this.n; i < MAX_LIGHTS; i++) uniforms.uLightColors.value[i].setRGB(0, 0, 0)
  },
}

/** Paints all the lanterns of the town into one texture. */
export function paintLightMap(lamps) {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, size, size)
  g.globalCompositeOperation = 'lighter'
  const k = size / (TOWN * 2)
  for (const { x, z, radius, color, power } of lamps) {
    const px = (x + TOWN) * k, py = (z + TOWN) * k, r = radius * k
    const grad = g.createRadialGradient(px, py, 0, px, py, r)
    for (let i = 0; i <= 10; i++) {
      const t = i / 10
      const fall = (1 - t) ** 2 / (1 + t * t * 5)
      grad.addColorStop(t, `rgba(${color[0]},${color[1]},${color[2]},${fall * power})`)
    }
    g.fillStyle = grad
    g.fillRect(px - r, py - r, r * 2, r * 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.NoColorSpace
  tex.flipY = false
  uniforms.uLightMap.value = tex
}

const LIGHT_GLSL = /* glsl */`
  uniform sampler2D uLightMap;
  uniform float uLamp, uTime, uDawn;
  uniform vec4 uLights[${MAX_LIGHTS}];
  uniform vec3 uLightColors[${MAX_LIGHTS}];
  varying vec3 vWorld;
  vec3 lampAt(vec2 p) { return texture2D(uLightMap, p / ${(TOWN * 2).toFixed(1)} + 0.5).rgb; }
  vec3 townLight(vec3 p, vec3 n) {
    vec3 here = lampAt(p.xz);
    float e = 0.7;
    float dx = dot(lampAt(p.xz + vec2(e, 0.0)) - here, vec3(0.4));
    float dz = dot(lampAt(p.xz + vec2(0.0, e)) - here, vec3(0.4));
    vec2 toLamp = vec2(dx, dz);
    float slope = length(toLamp);
    float side = slope > 0.0004 ? dot(n.xz, toLamp / slope) : 0.0;
    float flicker = 0.94 + 0.06 * sin(uTime * 7.0 + p.x * 0.35) * sin(uTime * 4.3 + p.z * 0.3);
    vec3 sum = here * uLamp * flicker * (0.62 + 0.38 * n.y + 0.5 * side) * 2.6;
    // Roofs and awnings are above the lamps: little light reaches their top.
    sum *= 1.0 - 0.8 * smoothstep(1.7, 2.1, p.y) * smoothstep(0.5, 0.8, n.y);
    for (int i = 0; i < ${MAX_LIGHTS}; i++) {
      vec4 l = uLights[i];
      vec3 d = vec3(l.x, 1.1, l.y) - p;
      float dist = length(d);
      float fall = max(0.0, 1.0 - dist / l.z);
      sum += uLightColors[i] * fall * fall * (0.35 + 0.65 * max(0.0, dot(n, d / max(dist, 0.001))));
    }
    return sum;
  }
`

const PUPPET_GLSL = /* glsl */`
  attribute vec4 aPivot;   // xyz = joint, w = phase offset
  attribute vec3 aSwing;   // how far the joint turns about x, y, z
  attribute vec4 aState;   // phase, movement 0..1, flash, wobble
  varying float vFlash;
  vec3 turnX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
  vec3 turnY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
  vec3 turnZ(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
  vec3 puppet(vec3 p, bool isDir) {
    float w = sin(aState.x + aPivot.w) * aState.y;
    vec3 a = aSwing * w;
    vec3 q = isDir ? p : p - aPivot.xyz;
    q = turnZ(turnY(turnX(q, a.x), a.y), a.z);
    return isDir ? q : q + aPivot.xyz;
  }
`

/**
 * Gives a standard three.js material the look of the town.
 * puppet: the geometry has joints. sway: the top moves in the wind (palms, awnings).
 */
export function dress(material, { puppet = false, sway = 0, rim = 0.5, ground = false } = {}) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    let v = shader.vertexShader, f = shader.fragmentShader
    v = v.replace('#include <common>', `#include <common>
      varying vec3 vWorld;
      uniform float uTime;
      ${puppet ? PUPPET_GLSL : ''}`)
    if (puppet) {
      v = v.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = puppet(objectNormal, true);`)
      v = v.replace('#include <begin_vertex>', `vec3 transformed = puppet(position, false);
        vFlash = aState.z;`)
    }
    if (sway) {
      v = v.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float h = max(0.0, position.y - 1.0);
          vec4 o = instanceMatrix[3];
          transformed.x += sin(uTime * 1.3 + o.x) * h * ${sway.toFixed(3)};
          transformed.z += cos(uTime * 1.1 + o.z) * h * ${sway.toFixed(3)}; }`)
    }
    v = v.replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWorld = (modelMatrix * wp).xyz; }`)
    f = f.replace('#include <common>', `#include <common>
      ${LIGHT_GLSL}
      ${puppet ? 'varying float vFlash;' : ''}`)
    f = f.replace('#include <opaque_fragment>', `
      { vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        outgoingLight += diffuseColor.rgb * townLight(vWorld, wn);
        ${ground ? '' : `float rimK = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += mix(vec3(0.20, 0.32, 0.75), vec3(1.0, 0.6, 0.35), uDawn) * rimK * ${rim.toFixed(2)};`}
        ${puppet ? 'outgoingLight = mix(outgoingLight, vec3(1.9, 1.75, 1.5), clamp(vFlash, 0.0, 1.0) * 0.85);' : ''}
      }
      #include <opaque_fragment>`)
    shader.vertexShader = v
    shader.fragmentShader = f
  }
  material.customProgramCacheKey = () => `medina-${puppet}-${sway}-${rim}-${ground}`
  return material
}

/** Dark cartoon outline: the back faces of a slightly fatter copy. */
export function outlineMaterial(color = 0x140a24, width = 0.035) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uWidth: { value: width } },
    vertexShader: /* glsl */`
      ${PUPPET_GLSL}
      attribute vec3 aSmooth;
      uniform float uWidth;
      void main() {
        vec3 p = puppet(position + aSmooth * uWidth, false);
        vFlash = aState.z;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      varying float vFlash;
      void main() { gl_FragColor = vec4(mix(uColor, vec3(1.8, 1.4, 0.9), vFlash * 0.8), 1.0); }`,
  })
}

/** Shadow material that follows the same joints. */
export function puppetDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PUPPET_GLSL}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = puppet(position, false); vFlash = 0.0;')
  }
  return m
}
