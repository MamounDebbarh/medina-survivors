// Renderer, camera, moon, and the final image: bloom, colour, smoke haze, hurt flash.
import * as THREE from 'three'
import { EffectComposer } from '../vendor/three/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from '../vendor/three/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from '../vendor/three/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from '../vendor/three/jsm/postprocessing/UnrealBloomPass.js'
import { uniforms, PHONE } from './light.js'

const lerp = (a, b, t) => a + (b - a) * t
const VIEW = new THREE.Vector3(0, 18.4, 11.2)

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NoToneMapping
  renderer.info.autoReset = false
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog(0x140c2c, 46, 150)
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 400)

  const sky = new THREE.HemisphereLight(0x6a78d8, 0x3a2440, 0.95)
  const moon = new THREE.DirectionalLight(0x9ab0ff, 1.15)
  moon.castShadow = true
  const shadowSize = PHONE ? 1024 : 2048
  moon.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(moon.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 70 })
  moon.shadow.bias = -0.0006
  moon.shadow.normalBias = 0.04
  moon.shadow.radius = 2.5
  scene.add(sky, moon, moon.target)

  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: PHONE ? 2 : 4 })
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.65, 1.0)
  composer.addPass(bloom)
  const grade = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, uTime: uniforms.uTime, uDawn: uniforms.uDawn,
      uHurt: { value: 0 }, uHaze: { value: 0 }, uCharm: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 1 }, uGold: { value: 0 }, uLow: { value: 0 },
      uAspect: { value: 1 },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform float uTime, uDawn, uHurt, uHaze, uCharm, uFlash, uFade, uGold, uLow, uAspect; varying vec2 vUv;
      vec3 film(vec3 x) { x *= 0.92; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        vec2 uv = vUv, c = uv - 0.5; float r = length(c * vec2(uAspect, 1.0)) / length(vec2(uAspect, 1.0) * 0.5);
        uv += uHaze * 0.011 * vec2(sin(uv.y * 13.0 + uTime * 2.7), cos(uv.x * 11.0 + uTime * 2.1)) * (0.4 + r);
        float split = uHurt * 0.007 * r + uHaze * 0.0028 + uFlash * 0.004 * r;
        vec3 col = vec3(texture2D(tDiffuse, uv + c * split).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - c * split).b);
        col = film(col * mix(vec3(1.03, 1.0, 1.06), vec3(1.12, 1.0, 0.92), uDawn));
        float l = dot(col, vec3(0.3, 0.59, 0.11));
        col = mix(vec3(l), col, 1.16);
        col += (vec3(0.035, 0.0, 0.07) * (1.0 - l)) * (1.0 - uDawn);
        float edge = smoothstep(0.42, 1.08, r);
        col *= 1.0 - edge * 0.62;
        col = mix(col, vec3(0.85, 0.05, 0.10), edge * (uHurt * 0.5 + uLow * (0.22 + 0.13 * sin(uTime * 6.0))));
        col = mix(col, col * vec3(0.8, 1.15, 0.72) + vec3(0.03, 0.07, 0.0), uHaze * 0.75);
        col = mix(col, vec3(0.25, 0.75, 1.0), edge * uCharm * 0.5);
        col += vec3(1.0, 0.72, 0.28) * edge * uGold * 0.4;
        col = mix(col, vec3(1.0, 0.95, 0.85), uFlash * 0.55);
        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
        col += (fract(sin(dot(vUv + fract(uTime), vec2(12.98, 78.2))) * 43758.5) - 0.5) * 0.013;
        gl_FragColor = vec4(col * uFade, 1.0);
      }`,
  }))
  composer.addPass(grade)
  const g = grade.uniforms

  const stage = {
    renderer, scene, camera, bloom, moon,
    look: new THREE.Vector3(0, 0, 6),
    trauma: 0, kick: new THREE.Vector2(), punch: 0,
    title: 1, // 1 = title view, 0 = game view.
    close: 0, // Extra zoom for the finale.
    drop: 0, // Moves the finale picture up, above the panel.
    quality: 1,
    zoom: 1, // Tall screens see from higher up, so that the sides stay in view.
    /** Distance from the hero to just outside the screen: [x, y]. */
    reach: [19, 15.2],
    resize() {
      const w = innerWidth, h = innerHeight
      const ratio = Math.min(devicePixelRatio, PHONE ? 1.6 : 2, Math.sqrt(2560 * 1440 / (w * h))) * stage.quality
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
      composer.setPixelRatio(ratio)
      composer.setSize(w, h)
      camera.aspect = w / h
      g.uAspect.value = w / h
      stage.zoom = Math.min(1.75, Math.max(1, (1.25 / camera.aspect) ** 0.62))
      const half = Math.tan(19 * Math.PI / 180) * VIEW.length() * stage.zoom
      stage.reach = [Math.max(13, half * camera.aspect * 1.28 + 2), half * 1.75 + 2.2]
      camera.updateProjectionMatrix()
    },
    shake(amount) { stage.trauma = Math.min(1, stage.trauma + amount) },
    hurt() { g.uHurt.value = 1 },
    flash(v = 1) { g.uFlash.value = Math.max(g.uFlash.value, v) },
    gold() { g.uGold.value = 1 },
    follow(dt, x, z, vx, vz, now) {
      const k = 1 - Math.exp(-dt * 9)
      stage.look.x += (x + vx * 0.09 - stage.look.x) * k
      stage.look.z += (z + vz * 0.09 - stage.look.z) * k
      stage.trauma = Math.max(0, stage.trauma - dt * 1.9)
      stage.punch *= Math.exp(-dt * 9)
      stage.kick.multiplyScalar(Math.exp(-dt * 16))
      const s = stage.trauma ** 2
      const sx = (Math.sin(now * 71) + Math.sin(now * 43.7)) * 0.32 * s + stage.kick.x
      const sz = (Math.sin(now * 63.1 + 2) + Math.sin(now * 51.3)) * 0.32 * s + stage.kick.y
      const t = stage.title * stage.title * (3 - 2 * stage.title), c = stage.close
      // A far near-plane gives the ground effects enough depth precision.
      camera.near = t > 0 ? 1 : 5
      camera.far = t > 0 ? 400 : 160
      camera.updateProjectionMatrix()
      // Title: a slow walk round the fountain, with the houses and the moon behind.
      const a = 0.32 + Math.sin(now * 0.06) * 0.22
      const near = (1 - stage.punch * 0.05 - c * 0.42) * stage.zoom
      camera.position.set(
        lerp(stage.look.x + sx, Math.sin(a) * 9.6 - 1, t),
        lerp(VIEW.y * near - c * 2, 2.7 + Math.sin(now * 0.11) * 0.25, t),
        lerp(stage.look.z + VIEW.z * near + sz + c * stage.drop, Math.cos(a) * 9.6 + 0.5, t))
      camera.lookAt(lerp(stage.look.x + sx, 1.5, t), lerp(0.4, 3.7, t), lerp(stage.look.z - 0.6 + sz + c * stage.drop, -4, t))
      camera.rotateZ(Math.sin(now * 57) * 0.012 * s)
      const mx = lerp(stage.look.x, 0, t), mz = lerp(stage.look.z, 0, t)
      // Whole shadow texels, so the shadow edges do not swim.
      const q = 48 / shadowSize
      moon.target.position.set(Math.round(mx / q) * q, 0, Math.round(mz / q) * q)
      moon.position.copy(moon.target.position).add(new THREE.Vector3(-13, 27, -12))
    },
    mood(dt, { haze, charm, low, dawn }) {
      const ease = (u, v, s) => { u.value += (v - u.value) * Math.min(1, dt * s) }
      ease(g.uHaze, haze, 4); ease(g.uCharm, charm, 6); ease(g.uLow, low, 3)
      g.uHurt.value = Math.max(0, g.uHurt.value - dt * 3.2)
      g.uFlash.value = Math.max(0, g.uFlash.value - dt * 3.5)
      g.uGold.value = Math.max(0, g.uGold.value - dt * 1.2)
      uniforms.uDawn.value = dawn
      uniforms.uLamp.value = 1 - dawn * 0.65
      moon.color.setRGB(lerp(0.36, 1.0, dawn), lerp(0.45, 0.62, dawn), lerp(1, 0.36, dawn))
      moon.intensity = lerp(1.5, 3.4, dawn)
      sky.color.setRGB(lerp(0.16, 0.6, dawn), lerp(0.2, 0.5, dawn), lerp(0.7, 0.72, dawn))
      sky.groundColor.setRGB(lerp(0.06, 0.4, dawn), lerp(0.02, 0.2, dawn), lerp(0.09, 0.2, dawn))
      sky.intensity = lerp(1.35, 2.2, dawn)
      scene.fog.color.setRGB(lerp(0.03, 0.75, dawn), lerp(0.018, 0.36, dawn), lerp(0.08, 0.28, dawn))
    },
    render() { renderer.info.reset(); composer.render() },
  }
  addEventListener('resize', stage.resize)

  // Keeps the game smooth on slow machines: fewer pixels when frames are late.
  let slowTime = 0
  stage.watch = real => {
    slowTime = real > 1 / 48 ? slowTime + Math.min(real, 0.05) : Math.max(0, slowTime - real * 2)
    if (slowTime < 1.2 || stage.quality <= 0.5) return
    slowTime = 0
    stage.quality = Math.max(0.5, stage.quality * 0.82)
    if (stage.quality < 0.7) for (const t of [composer.renderTarget1, composer.renderTarget2]) { t.samples = 0; t.dispose() }
    stage.resize()
  }
  stage.resize()
  return stage
}
