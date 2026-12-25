import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, type Color, type Texture } from 'three'
import { clamp, lerp, smooth } from '@/lib/random'
import { drawGreatWave, GREAT_WAVE } from '../art/greatWave'
import { drawMountains, drawVillage, MOUNTAINS, VILLAGE } from '../art/shore'
import { drawSwell } from '../art/swell'
import { NOISE } from '../glsl'
import { Koi, undulate } from '../koi/Koi'
import { ink, inkOf } from '../palette'
import { Petals } from '../petals'
import { block, printLayer, SEPARATION, separationFade, type PressUniforms, type PrintColours } from '../print'
import type { Frame, StageAssets, StageScene, Viewport } from './types'

const D = 4 // camera distance; the plane z = 0 is exactly two units tall
type Layer = ReturnType<typeof printLayer>

/** Letters are cut as an outline block, so they are printed and submerged like everything else. */
function lettering(text: string, detail: number) {
  const size = 420 * detail
  const probe = document.createElement('canvas').getContext('2d')!
  probe.font = `400 ${size}px Gloock`
  const m = probe.measureText(text)
  const pad = size * 0.06
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + pad * 2
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + pad * 2
  const texture = block(w, h, 1, (ctx) => {
    ctx.font = `400 ${size}px Gloock`
    ctx.fillStyle = SEPARATION.key
    ctx.fillText(text, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent)
  })
  return { texture, ratio: w / h, pad: pad / h }
}

const SKY = /* glsl */ `
precision highp float;
uniform sampler2D uPaper; uniform vec2 uRes, uSun; uniform float uTime, uSunR, uPrint, uSunPress, uAspect, uHorizon;
uniform vec3 cTop, cHigh, cMid, cLow, cSun, cSunEdge, cMist;
varying vec2 vUv;
${NOISE}
float bar(vec2 p, vec2 c, vec2 h){ vec2 d = abs(p - c) - h + h.y; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - h.y; }
void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1.);
  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;
  float y = p.y + (vnoise(px * vec2(3., 1.)) - .5) * .05;
  vec3 c = mix(cLow, cMid, smoothstep(uHorizon, uHorizon + .62, y));
  c = mix(c, cHigh, smoothstep(.35, .95, y) * .8);
  // The dark band wiped along the top edge of a print.
  c = mix(c, cTop, smoothstep(.68, .98, y) * .92);
  vec3 bare = cMist * (.965 + .07 * pap.r);
  float sweep = px.x * .5 + (1. - px.y) * .4 + (fbm(px * 4.) - .5) * .7;
  c = mix(bare, c * (.95 + .1 * pap.g) * (.955 + .09 * smoothstep(.3, .65, pap.b)), smoothstep(sweep, sweep + .3, uPrint * 2.));

  float d = length(p - uSun) - uSunR;
  float aa = fwidth(d);
  vec3 sun = mix(cSunEdge, cSun, smoothstep(-uSunR * 1.3, uSunR * .9, p.y - uSun.y));
  sun *= .93 + .14 * smoothstep(.28, .66, pap.b);
  float sunIn = (1. - smoothstep(-aa, aa, d)) * smoothstep(sweep, sweep + .3, uSunPress * 2.);
  c = mix(c, sun, sunIn);

  // Suyari-gasumi: flat bars of mist that let the painter skip the middle distance.
  float t = uTime * .006;
  float m = bar(p, vec2(uSun.x - .52 + sin(t) * .1, uSun.y - uSunR * .30), vec2(.62, .034));
  m = min(m, bar(p, vec2(uSun.x + .10 + sin(t) * .1, uSun.y - uSunR * .30 - .062), vec2(.72, .030)));
  m = min(m, bar(p, vec2(uSun.x + .62 - sin(t * 1.3) * .12, uSun.y + uSunR * .38), vec2(.46, .026)));
  m = min(m, bar(p, vec2(-uAspect * .62 - sin(t * .8) * .1, uHorizon + .30), vec2(.5, .026)));
  float ma = 1. - smoothstep(-fwidth(m), fwidth(m), m);
  c = mix(c, bare, ma * smoothstep(.2, .9, uPrint));
  gl_FragColor = vec4(c, 1.);
}`

export interface SeaPalette {
  sky: { top: Color; high: Color; mid: Color; low: Color; sun: Color; sunEdge: Color; mist: Color }
  water: PrintColours
  far: PrintColours
  land: PrintColours
  letters: Color
}

export const MORNING: SeaPalette = {
  sky: {
    top: inkOf('#8A3A26'), high: inkOf('#CE9A74'), mid: inkOf('#DDC29A'), low: ink.washi,
    sun: ink.terracotta, sunEdge: ink.coral, mist: inkOf('#EADFC5'),
  },
  water: { key: inkOf('#16292D'), deep: inkOf('#1C5058'), mid: inkOf('#7FA898'), paper: inkOf('#EFE5CC') },
  far: { key: inkOf('#5C6A62'), deep: inkOf('#5E8478'), mid: inkOf('#A9BBA2'), paper: inkOf('#E6DABD') },
  land: { key: inkOf('#2B3A36'), deep: ink.forest, mid: inkOf('#94A588'), paper: inkOf('#EADFC5') },
  letters: ink.sumi,
}

/** The same blocks inked for evening, used to close the page. */
export const DUSK: SeaPalette = {
  sky: {
    top: inkOf('#1B2E35'), high: inkOf('#6E4A44'), mid: inkOf('#B4603F'), low: inkOf('#E0A46C'),
    sun: inkOf('#F6DDA8'), sunEdge: inkOf('#EDB475'), mist: inkOf('#D98F62'),
  },
  water: { key: inkOf('#0C1C21'), deep: inkOf('#15363F'), mid: inkOf('#4C7F78'), paper: inkOf('#EBC493') },
  far: { key: inkOf('#5B3B36'), deep: inkOf('#7C4A40'), mid: inkOf('#A65F4B'), paper: inkOf('#D98F62') },
  land: { key: inkOf('#1E211F'), deep: inkOf('#33403A'), mid: inkOf('#4E4A40'), paper: inkOf('#EBC493') },
  letters: ink.sumi,
}

export class Sea implements StageScene {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera((2 * Math.atan(1 / D) * 180) / Math.PI, 1, 0.1, 40)
  readonly press: PressUniforms
  private readonly sky: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly layers: Record<string, Layer> = {}
  private readonly textures: Texture[] = []
  private readonly names?: { rayan: ReturnType<typeof lettering>; ahsan: ReturnType<typeof lettering> }
  private readonly koi: Koi
  private readonly petals: Petals
  private view: Viewport = { width: 1, height: 1, aspect: 1.6, dpr: 1, tall: false }
  /** Opening sequence, 0..1: the print is made one block at a time. */
  printing = 1
  private base: Record<string, { x: number; y: number; w: number; h: number; z: number }> = {}

  constructor({ paper, detail }: StageAssets, private readonly dusk = false) {
    const palette = dusk ? DUSK : MORNING
    this.press = {
      uTime: { value: 0 }, uPaper: { value: paper }, uPress: { value: new Vector3(1, 1, 1) }, uGround: { value: 1 },
      uRes: { value: new Vector2(1, 1) },
    }
    const c = palette.sky
    this.sky = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: SKY,
        uniforms: {
          uTime: this.press.uTime, uPaper: this.press.uPaper, uRes: this.press.uRes,
          uSun: { value: new Vector2() }, uSunR: { value: 0.5 }, uPrint: { value: 1 }, uSunPress: { value: 1 }, uAspect: { value: 1 }, uHorizon: { value: -0.3 },
          cTop: { value: c.top }, cHigh: { value: c.high }, cMid: { value: c.mid }, cLow: { value: c.low },
          cSun: { value: c.sun }, cSunEdge: { value: c.sunEdge }, cMist: { value: c.mist },
        },
      }),
    )
    this.sky.frustumCulled = false
    this.sky.renderOrder = 0
    this.scene.add(this.sky)

    const keep = (t: Texture) => (this.textures.push(t), t)
    const S = SEPARATION
    const mountains = keep(block(MOUNTAINS.w, MOUNTAINS.h, 0.85 * detail, (x) => drawMountains(x, S, separationFade)))
    const village = keep(block(VILLAGE.w, VILLAGE.h, 0.8 * detail, (x) => drawVillage(x, S)))
    const far = keep(block(2400, 420, 0.8 * detail, (x) => drawSwell(x, S, {
      seed: 8, w: 2400, h: 420, level: 120, foam: false, line: 3,
      crests: [{ x: 0.06, a: 52, w: 90 }, { x: 0.22, a: 70, w: 110 }, { x: 0.41, a: 44, w: 90 }, { x: 0.58, a: 74, w: 120 }, { x: 0.79, a: 60, w: 100 }, { x: 0.93, a: 40, w: 70 }],
    }), true))
    const mid = keep(block(2400, 620, 0.85 * detail, (x) => drawSwell(x, S, {
      seed: 21, w: 2400, h: 620, level: 210, foam: true, line: 3.6,
      crests: [{ x: 0.12, a: 120, w: 150 }, { x: 0.38, a: 78, w: 120 }, { x: 0.63, a: 142, w: 170 }, { x: 0.88, a: 86, w: 130 }],
    }), true))
    const near = keep(block(2400, 760, 0.95 * detail, (x) => drawSwell(x, S, {
      seed: 3, w: 2400, h: 760, level: 330, foam: true, line: 4.2,
      crests: [{ x: 0.17, a: 205, w: 210 }, { x: 0.55, a: 128, w: 170 }, { x: 0.83, a: 232, w: 240 }],
    }), true))

    const letters: PrintColours = { key: palette.letters, deep: palette.letters, mid: palette.letters, paper: palette.letters }
    const add = (name: string, tex: Texture, col: PrintColours, order: number) => {
      const l = printLayer(tex, col, this.press)
      l.renderOrder = order
      this.layers[name] = l
      this.scene.add(l)
      return l
    }
    add('mountains', mountains, palette.far, 1)
    add('village', village, palette.land, 2)
    add('far', far, palette.water, 4)
    if (!dusk) {
      const wave = keep(block(GREAT_WAVE.w, GREAT_WAVE.h, detail, (x) => drawGreatWave(x, S)))
      this.names = { rayan: lettering('RAYAN', detail), ahsan: lettering('AHSAN', detail) }
      add('rayan', keep(this.names.rayan.texture), letters, 3)
      add('ahsan', keep(this.names.ahsan.texture), letters, 5)
      add('wave', wave, palette.water, 6)
    }
    add('mid', mid, palette.water, 7)
    add('near', near, palette.water, 20)
    for (const k of ['far', 'mid', 'near']) {
      this.layers[k].material.uniforms.uFloor.value = 1
    }
    this.layers.mountains.material.uniforms.uHaze.value = 0.9
    this.layers.mountains.material.uniforms.cHaze.value = c.low

    this.koi = new Koi({ size: 0.8, seed: 4.2, outline: 0.0042, detail: 1, tail: -0.6 })
    this.koi.order = 10
    this.scene.add(this.koi.group)
    this.petals = new Petals(dusk ? 30 : 54, { light: inkOf('#F3E4D2'), dark: ink.coral, line: ink.brick }, 0.052)
    this.petals.mesh.renderOrder = 30
    this.scene.add(this.petals.mesh)
  }

  private put(name: string, x: number, y: number, w: number, h: number, z: number) {
    this.base[name] = { x, y, w, h, z }
    const k = (D - z) / D
    const l = this.layers[name]
    l.position.set(x * k, y * k, z)
    l.scale.set(w * k, h * k, 1)
  }

  resize(v: Viewport) {
    this.view = v
    this.camera.aspect = v.aspect
    this.camera.updateProjectionMatrix()
    this.press.uRes.value.set(v.width * v.dpr, v.height * v.dpr)
    const a = v.aspect
    const u = this.sky.material.uniforms
    u.uAspect.value = a

    const strip = (name: string, y: number, scale: number, h: number, z: number) => {
      // Strips repeat sideways, so their width only has to cover the screen with room for parallax.
      // Below the drawing the plane goes on as plain dark water, ready for the tide.
      const w = a * 2 + 1.6
      const full = h + 5
      this.put(name, 0, y - full / 2, w, full, z)
      const u = this.layers[name].material.uniforms
      u.uRepeat.value.set(w / scale, full / h)
      u.uOffset.value.y = 1 - full / h
    }

    if (!this.names) {
      this.arrangeDusk(v, strip)
      return
    }
    const { rayan, ahsan } = this.names
    if (v.tall) {
      const w = (a * 1.84 * rayan.ratio) / Math.max(rayan.ratio, ahsan.ratio)
      const h = w / rayan.ratio
      this.put('rayan', 0, 0.62, w, h, -0.5)
      this.put('ahsan', 0, 0.62 - h * 0.98, w * (ahsan.ratio / rayan.ratio), h, -0.25)
      u.uSun.value.set(a * 0.1, -0.02)
      u.uSunR.value = a * 0.62
      u.uHorizon.value = -0.42
      this.put('mountains', -a * 0.3, -0.33, 2.3, 0.73, -3)
      this.put('village', -a * 0.55, -0.47, 1.0, 0.35, -2)
      const gw = 1.75
      this.put('wave', a * 1.0 - gw * 0.28, -0.42, gw, gw * (GREAT_WAVE.h / GREAT_WAVE.w), -0.1)
      strip('far', -0.47, 1.5, 0.27, -1)
      strip('mid', -0.62, 1.7, 0.46, 0.15)
      strip('near', -0.62, 1.8, 0.62, 0.5)
      this.koi.size = 0.62
    } else {
      const w = Math.min(a * 1.06, 2.24)
      const h = w / rayan.ratio
      const left = -a * 0.94
      this.put('rayan', left + w / 2, 0.8 - h / 2, w, h, -0.5)
      const w2 = h * ahsan.ratio
      this.put('ahsan', left + w2 / 2, 0.8 - h * 1.47, w2, h, -0.25)
      const gw = Math.min(2.5, a * 1.41)
      const gh = gw * (GREAT_WAVE.h / GREAT_WAVE.w)
      this.put('wave', a - gw * 0.36, -0.1, gw, gh, -0.1)
      u.uSun.value.set(a - 1.62, 0.02)
      u.uSunR.value = 0.6
      u.uHorizon.value = -0.34
      this.put('mountains', -a + 1.5, -0.19, 2.7, 0.855, -3)
      this.put('village', -a + 0.62, -0.36, 1.25, 0.433, -2)
      strip('far', -0.36, 2.1, 0.37, -1)
      strip('mid', -0.5, 2.6, 0.67, 0.15)
      strip('near', -0.52, 2.9, 0.92, 0.5)
      this.koi.size = 0.98
    }
  }

  private arrangeDusk(v: Viewport, strip: (name: string, y: number, scale: number, h: number, z: number) => void) {
    const a = v.aspect
    const u = this.sky.material.uniforms
    const sunX = v.tall ? 0 : a * 0.64
    u.uSun.value.set(sunX, v.tall ? -0.36 : -0.3)
    u.uSunR.value = v.tall ? 0.3 : 0.42
    u.uHorizon.value = -0.5
    const range = v.tall ? 2.2 : Math.max(3.1, a * 2 + 0.3)
    this.put('mountains', v.tall ? 0.2 : 0, v.tall ? -0.3 : -0.27, range, range * 0.317, -3)
    this.put('village', -a + (v.tall ? 0.28 : 0.6), v.tall ? -0.47 : -0.45, v.tall ? 0.85 : 1.25, v.tall ? 0.295 : 0.433, -2)
    strip('far', v.tall ? -0.5 : -0.46, v.tall ? 1.5 : 2.2, v.tall ? 0.27 : 0.36, -1)
    strip('mid', v.tall ? -0.64 : -0.62, v.tall ? 1.7 : 2.6, v.tall ? 0.4 : 0.56, 0.15)
    strip('near', v.tall ? -0.74 : -0.72, v.tall ? 1.8 : 2.9, v.tall ? 0.55 : 0.8, 0.5)
  }

  private press01(from: number, to: number) {
    return clamp((this.printing - from) / (to - from))
  }

  update({ time, progress, pointer }: Frame) {
    if (this.dusk) return this.updateDusk(time, progress, pointer)
    const { tall, aspect: a } = this.view
    this.press.uTime.value = time
    // Order of the blocks: outline, paper tone, second colour, dark water, and the sun last.
    this.press.uGround.value = this.press01(0.02, 0.3)
    this.press.uPress.value.set(this.press01(0, 0.34), this.press01(0.46, 0.8), this.press01(0.3, 0.62))
    const sky = this.sky.material.uniforms
    sky.uPrint.value = this.press01(0.2, 0.55)
    sky.uSunPress.value = this.press01(0.62, 0.92)

    // Scrolling raises the tide: the name goes under, then the whole view does.
    const p = progress
    const tide = smooth(0.08, 1, p)
    this.camera.position.set(pointer.x * 0.09, pointer.y * 0.05 - p * 0.1, D - tide * 0.35)
    this.camera.lookAt(pointer.x * 0.03, -p * 0.12, 0)

    const L = this.layers
    const at = this.at
    const slide = this.slide
    at('mountains', 0, -tide * 0.12)
    at('village', 0, -tide * 0.1)
    at('rayan', 0, -tide * 0.34)
    at('ahsan', 0, -tide * 0.42 + Math.sin(time * 0.7) * 0.004)
    at('wave', -tide * 0.16 + Math.sin(time * 0.45) * 0.014, -tide * 0.06 + Math.sin(time * 0.6) * 0.016, Math.sin(time * 0.4) * 0.008 + tide * 0.06)
    L.wave.material.uniforms.uWarp.value.set(0.0036, 1)
    at('far', 0, tide * 0.5 + Math.sin(time * 0.8) * 0.007)
    at('mid', 0, tide * 0.95 + Math.sin(time * 0.72 + 1.4) * 0.016)
    at('near', 0, tide * 2.1 + Math.sin(time * 0.66 + 3) * 0.022)
    slide('far', time * 0.0035, 0.0012)
    slide('mid', time * 0.0062, 0.0022)
    slide('near', time * 0.0098, 0.0026)

    this.swim(time, p, tall, a, pointer)
    this.petals.mesh.material.uniforms.uBounds.value.set(a * 1.25, 1.25, 1)
    this.petals.mesh.material.uniforms.uAmount.value = this.press01(0.85, 1) * (1 - smooth(0.75, 0.95, p))
    this.petals.update(time)
  }

  private readonly at = (name: string, dx: number, dy: number, rot = 0) => {
    const b = this.base[name]
    const k = (D - b.z) / D
    this.layers[name].position.set((b.x + dx) * k, (b.y + dy) * k, b.z)
    this.layers[name].rotation.z = rot
  }

  private readonly slide = (name: string, offset: number, warp: number) => {
    const u = this.layers[name].material.uniforms
    u.uOffset.value.x = offset
    u.uWarp.value.set(warp, 0)
  }

  /** Evening: calmer water, a sinking sun, and the koi leaping away towards it. */
  private updateDusk(time: number, p: number, pointer: Vector2) {
    const { tall, aspect: a } = this.view
    this.press.uTime.value = time
    this.camera.position.set(pointer.x * 0.07, pointer.y * 0.04, D)
    this.camera.lookAt(pointer.x * 0.02, 0, 0)
    const sun = this.sky.material.uniforms.uSun.value as Vector2
    sun.y = (tall ? -0.3 : -0.24) - p * 0.14
    const swell = (1 - p) * 0.12
    this.at('mountains', 0, 0)
    this.at('village', 0, 0)
    this.at('far', 0, Math.sin(time * 0.6) * 0.005)
    this.at('mid', 0, Math.sin(time * 0.5 + 1.4) * 0.01 - swell)
    this.at('near', 0, Math.sin(time * 0.45 + 3) * 0.014 - swell * 2)
    this.slide('far', time * 0.0022, 0.001)
    this.slide('mid', time * 0.004, 0.0016)
    this.slide('near', time * 0.0062, 0.002)

    const cycle = 8.5
    const beat = (time % cycle) / cycle
    const away = smooth(0.15, 1, p)
    const k = this.koi
    k.size = lerp(tall ? 0.42 : 0.56, tall ? 0.17 : 0.2, away)
    const r = k.size * 0.62
    k.order = away > 0.72 ? 5 : 10
    const cx = lerp(a * (tall ? 0.5 : 0.62), sun.x + 0.02, away)
    const cy = lerp(tall ? -0.7 : -0.68, -0.5, away)
    this.pose(time, lerp(-0.7, 2.6, smooth(0, 0.62, beat) * 0.55 + (beat / 0.62) * 0.45), cx, cy, r)
    k.group.visible = beat < 0.7
    this.petals.mesh.material.uniforms.uBounds.value.set(a * 1.25, 1.25, 1)
    this.petals.update(time)
  }

  /** Bend the fish over a leap centred on (cx, cy). head = 0 leaves the water, 1 enters it again. */
  private pose(time: number, head: number, cx: number, cy: number, r: number, px = 0, py = 0) {
    const k = this.koi
    const S = k.size
    const arc = r * Math.PI * 1.32
    for (let i = 0; i < k.joints; i++) {
      const z = Koi.at(i)
      const s = head - (z * S) / arc
      const th = clamp(lerp(-0.42, Math.PI * 1.02, s), -0.3, Math.PI * 0.99)
      const wag = undulate(z, time, 0.85) * S * 0.75
      // Before and after the arc the fish travels straight up out of the water, and straight down.
      const below = Math.min(s, 0.034) - 0.034 + Math.min(1 - s, 0.02) - 0.02
      k.points[i].set(
        cx + Math.cos(th) * (r * 0.98 + wag * 0.35) + px,
        cy + Math.sin(th) * (r * 0.92 + wag * 0.35) + below * arc + py + Math.sin(time * 0.8) * 0.006,
        0.12 + wag * 0.9,
      )
    }
    _v.set(cx, cy, 0)
    k.frame((i, out) => out.subVectors(k.points[i], _v).normalize().multiplyScalar(0.72).add(_front).normalize(), time)
    k.uniforms.uLight.value.set(-0.3, 0.75, 0.7)
  }

  /** The koi hangs in the hollow of the wave, then arcs over and dives as the page scrolls. */
  private swim(time: number, p: number, tall: boolean, a: number, pointer: Vector2) {
    const k = this.koi
    const cx = tall ? a * 0.02 : a - 1.3
    const cy = tall ? -0.2 : -0.16
    const r = tall ? 0.34 : 0.56
    // Positions along a leap that comes out of the swell and turns back down into it.
    const enter = smooth(0.55, 1, this.printing)
    const dive = smooth(0.02, 0.62, p)
    const head = lerp(-0.35, 0.44, enter) + dive * 1.75 + Math.sin(time * 0.5) * 0.012
    this.pose(time, head, cx, cy, r, pointer.x * 0.02, pointer.y * 0.02)
    k.group.visible = enter > 0.01 && dive < 0.96
  }

  dispose() {
    this.textures.forEach((t) => t.dispose())
    Object.values(this.layers).forEach((l) => l.material.dispose())
    this.sky.material.dispose()
    this.koi.dispose()
    this.petals.dispose()
  }
}
const _v = new Vector3()
const _front = new Vector3(0, 0, 0.7)
