import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, type Texture } from 'three'
import { clamp, lerp, seeded, smooth } from '@/lib/random'
import { brush, pile, type Inks } from '../art/foam'
import type { Pt } from '../art/curve'
import { NOISE } from '../glsl'
import { Koi, undulate } from '../koi/Koi'
import { ink, inkOf } from '../palette'
import { Petals } from '../petals'
import { block, printLayer, SEPARATION, type PressUniforms, type PrintColours } from '../print'
import { MORNING } from './Sea'
import type { Frame, StageAssets, StageScene, Viewport } from './types'

const D = 4
const RIPPLES = 10

const WATER = /* glsl */ `
precision highp float;
#define R ${RIPPLES}
uniform sampler2D uPaper; uniform vec2 uRes; uniform float uTime, uAspect, uGlow, uDepth, uSmall;
uniform vec4 uRipple[R];
uniform vec3 cDeep, cMid, cDark, cLine, cEmber, cGlow;
varying vec2 vUv;
${NOISE}

float lantern(vec2 p, vec2 at, float r, float t){
  // A reflection is the lantern cut into slices by the water.
  vec2 q = p - at;
  float row = floor(q.y * 30.) / 30.;
  float jag = (vnoise(vec2(row * 21. - floor(t * 3.) * .12, at.x * 3. + t * .25)) - .5);
  float far = smoothstep(r * .4, -r * 2.2, q.y);
  q.x += jag * (.05 + .2 * far) + sin(q.y * 20. - t * 1.2) * .012;
  q.y *= .62;
  return length(q * vec2(1.12, 1.)) - r;
}

void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1. - uDepth);
  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;

  // Rings from the pointer and from the fish.
  vec2 bend = vec2(0.); float rings = 0.;
  for (int i = 0; i < R; i++) {
    float age = uTime - uRipple[i].z;
    if (age < 0. || age > 4.5) continue;
    vec2 v = p - uRipple[i].xy; float d = length(v);
    float front = age * .34; float amp = uRipple[i].w * exp(-age * .95);
    float w = d - front;
    float env = exp(-w * w * 90.);
    bend += normalize(v + 1e-4) * sin(w * 60.) * env * amp * .03;
    for (int k = 0; k < 3; k++) {
      float rr = front - float(k) * (.045 + age * .012);
      if (rr < .008) continue;
      vec2 dir = v / max(d, 1e-4);
      float wob = (vnoise(dir * 1.7 + float(i) * 5. + float(k) * 3.) - .5) * .02;
      float th = (.0032 - float(k) * .0008) * amp + .0004;
      rings = max(rings, (1. - smoothstep(th, th + fwidth(d) * 1.2, abs(d + wob - rr))) * smoothstep(0., .25, amp) * smoothstep(.02, -.02, vnoise(dir * 2.1 + float(i) * 7. + age * .3) - .4 - amp * .5));
    }
  }
  vec2 q = p + bend;

  float n = fbm(q * vec2(1.1, 1.7) + vec2(uTime * .02, -uTime * .015));
  vec3 c = mix(cDeep, cMid, smoothstep(.42, .78, n + q.y * .06) * .55);
  c = mix(c, cDark, smoothstep(.35, 1.35, length(q * vec2(.62 / max(uAspect * .6, .6), .72))) * .75);

  // Broken contour lines, the printer's way of drawing still water.
  vec2 w = q * vec2(1.15, 3.1); w.x += uTime * .03;
  float f = fbm(w + fbm(w * .7 + uTime * .035) * 1.3) * 9.;
  float g = abs(fract(f) - .5);
  float thick = .035 + .075 * vnoise(q * vec2(2.3, 5.) + 9.);
  float gate = smoothstep(.5, .68, vnoise(q * vec2(1.6, 3.6) + vec2(uTime * .04, 4.)));
  float lines = (1. - smoothstep(thick, thick + fwidth(f) * 1.3, g)) * gate;
  c = mix(c, cLine, lines * .34);

  // Two lanterns somewhere above, out of the picture.
  float l1 = lantern(q, vec2(uAspect * .80, .26 + uSmall * .3), .20 - uSmall * .08, uTime), l2 = lantern(q, vec2(uAspect * .58, .56 + uSmall * .26), .115 - uSmall * .045, uTime + 7.);
  float l = min(l1, l2);
  float cut = fract(q.y * 30. + sin(q.x * 9. + uTime * .6) * .22);
  float slice = smoothstep(.0, .1, cut) * (1. - smoothstep(.62, .74, cut + .25 * vnoise(vec2(q.x * 6., floor(q.y * 30.)))));
  float body = (1. - smoothstep(0., fwidth(l) * 1.6, l)) * slice;
  c = mix(c, cEmber, exp(-max(l, 0.) * 5.5) * .34 * uGlow);
  c = mix(c, mix(cEmber, cGlow, smoothstep(.0, -.13, l)), body * uGlow * .93);

  c = mix(c, cLine, rings * .85);
  c *= (.94 + .12 * pap.g) * (.96 + .08 * smoothstep(.3, .65, pap.b));
  gl_FragColor = vec4(c, 1.);
}`

/** Lily pads with one lotus, seen from straight above. */
function drawPads(ctx: CanvasRenderingContext2D, k: Inks, seed: number, flower: boolean) {
  const rnd = seeded(seed)
  const pad = (x: number, y: number, r: number, open: number) => {
    const pts: Pt[] = []
    const cut = 0.2
    for (let i = 0; i <= 90; i++) {
      const a = open + cut + ((Math.PI * 2 - cut * 2) * i) / 90
      const rr = r * (1 + 0.022 * Math.sin(a * 7 + seed) + 0.014 * Math.sin(a * 13))
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr])
    }
    const p = new Path2D()
    p.moveTo(x + Math.cos(open) * r * 0.1, y + Math.sin(open) * r * 0.1)
    pts.forEach((q) => p.lineTo(q[0], q[1]))
    p.closePath()
    pile(ctx, [p], k.deep, k.key, 4)
    ctx.save()
    ctx.clip(p)
    for (let i = 0; i < 17; i++) {
      const a = open + 0.35 + ((Math.PI * 2 - 0.7) * i) / 16
      const b = a + lerp(-0.08, 0.08, rnd())
      ctx.fillStyle = k.mid
      ctx.fill(brush(Array.from({ length: 12 }, (_, j) => {
        const t = 0.08 + (j / 11) * 0.86
        return [x + Math.cos(lerp(a, b, t)) * r * t, y + Math.sin(lerp(a, b, t)) * r * t] as Pt
      }), r * 0.026, 0.75))
    }
    ctx.restore()
  }
  pad(330, 360, 230, 0.6)
  pad(700, 250, 160, 2.7)
  pad(610, 560, 190, -1.2)
  pad(250, 720, 120, 3.6)
  pad(900, 470, 96, 1.9)
  if (!flower) return
  const petal = (x: number, y: number, a: number, len: number, w: number) => {
    const p = new Path2D()
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    p.moveTo(x, y)
    p.bezierCurveTo(x + dx * len * 0.3 - dy * w, y + dy * len * 0.3 + dx * w, x + dx * len * 0.8 - dy * w * 0.7, y + dy * len * 0.8 + dx * w * 0.7, x + dx * len, y + dy * len)
    p.bezierCurveTo(x + dx * len * 0.8 + dy * w * 0.7, y + dy * len * 0.8 - dx * w * 0.7, x + dx * len * 0.3 + dy * w, y + dy * len * 0.3 - dx * w, x, y)
    pile(ctx, [p], k.paper, k.key, 3)
    ctx.fillStyle = k.key
    ctx.globalAlpha = 0.5
    ctx.fill(brush([[x + dx * len * 0.35, y + dy * len * 0.35], [x + dx * len * 0.6, y + dy * len * 0.6], [x + dx * len * 0.9, y + dy * len * 0.9]], 3, 0.6))
    ctx.globalAlpha = 1
  }
  for (const [n, len, w, off] of [[11, 128, 34, 0], [9, 98, 30, 0.3], [6, 62, 24, 0.1]] as const)
    for (let i = 0; i < n; i++) petal(560, 420, off + (i / n) * Math.PI * 2, len, w)
  const heart = new Path2D()
  heart.arc(560, 420, 20, 0, 7)
  pile(ctx, [heart], k.mid, k.key, 3)
}

/** The sharpest fold the body allows between two neighbouring joints, in radians. */
const BEND = 0.13
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * One fish with somewhere to be. It leans into a turn, never turns tighter than its own body can
 * bend, and glides on past its goal rather than pivoting around it.
 */
class Swimmer {
  readonly head = new Vector2()
  private readonly goal = new Vector2()
  private readonly trail: Vector2[]
  /** How fast the heading is changing, and how fast the fish is moving. Both only ever ease. */
  private turn = 0
  private speed: number
  /** Where the tail is in its stroke. Added up frame by frame, so a change of pace never makes it skip. */
  private beat = 0

  constructor(readonly koi: Koi, x: number, y: number, private heading: number, private readonly pace: number) {
    this.head.set(x, y)
    this.goal.set(x, y)
    this.speed = pace
    this.trail = Array.from({ length: koi.joints }, (_, i) => new Vector2(x - Math.cos(heading) * Koi.at(i) * koi.size, y - Math.sin(heading) * Koi.at(i) * koi.size))
  }

  swim(tx: number, ty: number, dt: number, hurry = 1) {
    const { head, goal, koi } = this
    goal.x += (tx - goal.x) * (1 - Math.exp(-dt * 1.1))
    goal.y += (ty - goal.y) * (1 - Math.exp(-dt * 1.1))
    const far = Math.hypot(goal.x - head.x, goal.y - head.y)
    let off = wrap(Math.atan2(goal.y - head.y, goal.x - head.x) - this.heading)
    // With the goal behind it, either way round will do: keep to the one already begun.
    if (Math.abs(off) > 2.3 && Math.abs(this.turn) > 0.02) off = Math.abs(off) * Math.sign(this.turn)
    const tightest = this.speed / (koi.size * 0.78)
    const want = clamp(off * 0.8, -1, 1) * tightest * smooth(0.06, 0.6, far)
    this.turn += (want - this.turn) * (1 - Math.exp(-dt * 1.5))
    this.speed += (this.pace * hurry - this.speed) * (1 - Math.exp(-dt * 0.7))
    this.heading += this.turn * dt
    head.x += Math.cos(this.heading) * this.speed * dt
    head.y += Math.sin(this.heading) * this.speed * dt
    this.beat += dt * (0.62 + 0.42 * (this.speed / this.pace))
    this.pose()
  }

  private pose() {
    const { koi, trail, beat } = this
    trail[0].copy(this.head)
    const gap = (Koi.at(1) - Koi.at(0)) * koi.size
    let along = this.heading + Math.PI
    for (let i = 1; i < trail.length; i++) {
      // Each joint is towed by the one before it, and may only fold so far.
      const pull = Math.atan2(trail[i].y - trail[i - 1].y, trail[i].x - trail[i - 1].x)
      along += clamp(wrap(pull - along), -BEND, BEND)
      trail[i].set(trail[i - 1].x + Math.cos(along) * gap, trail[i - 1].y + Math.sin(along) * gap)
    }
    for (let i = 0; i < trail.length; i++) {
      const a = trail[Math.max(i - 1, 0)]
      const b = trail[Math.min(i + 1, trail.length - 1)]
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const z = Koi.at(i)
      const wag = undulate(z, beat) * koi.size * (z > 1 ? lerp(0.8, 0.55, (z - 1) / 0.56) : 0.8)
      koi.points[i].set(trail[i].x - ((b.y - a.y) / l) * wag, trail[i].y + ((b.x - a.x) / l) * wag, koi.group.userData.depth ?? 0)
    }
    koi.frame(UP, beat)
  }
}
const UP = new Vector3(0, -0.1, 1).normalize()

export class Pond implements StageScene {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera((2 * Math.atan(1 / D) * 180) / Math.PI, 1, 0.1, 40)
  private readonly press: PressUniforms
  private readonly water: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly pads: ReturnType<typeof printLayer>[] = []
  private readonly textures: Texture[] = []
  private readonly petals: Petals
  /** The tide of the first scene, still printed over this one while it clears. */
  private readonly veil: ReturnType<typeof printLayer>
  private readonly lead: Swimmer
  private readonly school: Swimmer[]
  private readonly ripples = Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -99, 0))
  private next = 0
  private lastWake = 0
  private lastTouch = -99
  private readonly lastPointer = new Vector2(9, 9)
  private view!: Viewport
  private time = 0

  constructor({ paper, detail }: StageAssets) {
    this.press = {
      uTime: { value: 0 }, uPaper: { value: paper }, uPress: { value: new Vector3(1, 1, 1) }, uGround: { value: 1 }, uRes: { value: new Vector2(1, 1) },
    }
    this.water = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: WATER,
        uniforms: {
          uTime: this.press.uTime, uPaper: this.press.uPaper, uRes: this.press.uRes, uAspect: { value: 1 }, uGlow: { value: 1 }, uDepth: { value: 0 }, uSmall: { value: 0 },
          uRipple: { value: this.ripples },
          cDeep: { value: inkOf('#1C5058') }, cMid: { value: inkOf('#2F746E') }, cDark: { value: inkOf('#0F3039') }, cLine: { value: inkOf('#A7C3AE') },
          cEmber: { value: inkOf('#C2582F') }, cGlow: { value: inkOf('#F0C98A') },
        },
      }),
    )
    this.water.frustumCulled = false
    this.scene.add(this.water)

    const lily: PrintColours = { key: inkOf('#10242A'), deep: inkOf('#3F6A55'), mid: inkOf('#7E9C74'), paper: inkOf('#EBC9B4') }
    for (const [seed, flower] of [[5, true], [12, false]] as const) {
      const t = block(1060, 880, 0.8 * detail, (x) => drawPads(x, SEPARATION, seed, flower))
      this.textures.push(t)
      const l = printLayer(t, lily, this.press)
      l.renderOrder = 12
      this.pads.push(l)
      this.scene.add(l)
    }

    const shadow = { opacity: 0.4, shift: [0.09, -0.14, -0.3] as [number, number, number] }
    this.lead = new Swimmer(new Koi({ size: 0.78, seed: 4.2, outline: 0.0042, shadow }), -0.3, 1.3, -1.35, 0.25)
    this.school = [
      new Swimmer(new Koi({ size: 0.36, seed: 9.1, outline: 0.006, shadow, detail: 0.6 }), 1.3, -0.5, 2.0, 0.13),
      new Swimmer(new Koi({ size: 0.28, seed: 15.4, outline: 0.007, shadow, detail: 0.6 }), 1.5, 0.1, -1.9, 0.11),
    ]
    this.lead.koi.order = 8
    this.lead.koi.uniforms.uTint.value = inkOf('#1C5058')
    this.scene.add(this.lead.koi.group)
    this.school.forEach((f, i) => {
      f.koi.order = 5 + i
      f.koi.group.userData.depth = -0.25
      f.koi.uniforms.uTint.value = inkOf('#1C5058')
      f.koi.uniforms.uTintAmount.value = 0.34
      this.scene.add(f.koi.group)
    })
    this.petals = new Petals(26, { light: inkOf('#F3E4D2'), dark: ink.coral, line: ink.brick }, 0.045, 0.05)
    this.petals.mesh.material.uniforms.uWind.value.set(-0.012, -0.007)
    this.petals.mesh.renderOrder = 10
    this.scene.add(this.petals.mesh)

    const flat = block(8, 8, 1, (x) => {
      x.fillStyle = SEPARATION.deep
      x.fillRect(0, 0, 8, 8)
    })
    this.textures.push(flat)
    this.veil = printLayer(flat, MORNING.water, this.press)
    this.veil.renderOrder = 99
    this.scene.add(this.veil)
  }

  resize(v: Viewport) {
    this.view = v
    this.camera.aspect = v.aspect
    this.camera.position.set(0, 0, D)
    this.camera.updateProjectionMatrix()
    this.press.uRes.value.set(v.width * v.dpr, v.height * v.dpr)
    this.water.material.uniforms.uAspect.value = v.aspect
    this.water.material.uniforms.uSmall.value = v.tall ? 1 : 0
    this.veil.scale.set(v.aspect * 2.4, 2.4, 1)
    const s = v.tall ? 0.72 : 1
    this.pads[0].scale.set(1.0 * s, 0.83 * s, 1)
    this.pads[1].scale.set(0.8 * s, -0.66 * s, 1)
    this.lead.koi.size = v.tall ? 0.48 : 0.78
  }

  ripple(x: number, y: number, strength: number) {
    this.ripples[this.next].set(x, y, this.time, strength)
    this.next = (this.next + 1) % RIPPLES
  }

  tap(x: number, y: number) {
    const wx = x * this.view.aspect
    this.ripple(wx, y, 1.5)
    this.lastTouch = this.time
  }

  update({ time, dt, progress, pointer, stir }: Frame) {
    this.time = time
    this.press.uTime.value = time
    const a = this.view.aspect
    // The scene drifts upward a little slower than the page.
    const drift = lerp(-0.12, 0.22, progress)
    this.water.material.uniforms.uDepth.value = drift
    this.pads[0].position.set(a * 0.93, (this.view.tall ? -1.02 : -0.66) + drift * 1.4 + Math.sin(time * 0.3) * 0.01, 0.2)
    this.pads[1].position.set(-a * 1.0, -0.98 + drift * 1.7 + Math.sin(time * 0.27 + 2) * 0.01, 0.2)
    this.pads[0].rotation.z = 2.5 + Math.sin(time * 0.17) * 0.03
    this.pads[1].rotation.z = 0.5 + Math.sin(time * 0.15 + 1) * 0.03

    const px = pointer.x * a
    const py = pointer.y
    if (this.lastPointer.distanceTo(pointer) > 0.05) {
      this.lastPointer.copy(pointer)
      this.lastTouch = time
      if (stir > 0.15 && time - this.lastWake > 0.16) {
        this.lastWake = time
        this.ripple(px, py, clamp(stir * 0.9, 0.3, 1))
      }
    }

    // Left alone the koi keeps a slow figure of eight on the open side of the water; it comes when called.
    // The words begin on the left and end on the right, so it changes sides once to stay out from under them.
    // A phone has no second side. There it swims a long loop, and dives deeper while there is something to read.
    const tall = this.view.tall
    const cross = tall ? 0 : smooth(0.48, 0.6, progress)
    const follow = smooth(3.4, 0.4, time - this.lastTouch)
    const wx = tall ? Math.cos(time * 0.3) * a * 0.8 : a * lerp(0.42, -0.56, cross) + Math.sin(time * 0.21) * a * lerp(0.38, 0.24, cross)
    const wy = tall ? Math.sin(time * 0.3) * 0.78 : Math.sin(time * 0.42) * 0.46 - cross * 0.2
    const tx = lerp(wx, px, follow * 0.85)
    const ty = lerp(wy + drift, py, follow * 0.85)
    this.lead.koi.uniforms.uTintAmount.value = tall ? 0.5 * smooth(0.3, 0.42, progress) * smooth(0.95, 0.85, progress) : 0
    const far = Math.hypot(tx - this.lead.head.x, ty - this.lead.head.y)
    this.lead.swim(tx, ty, dt, 0.9 + follow * 0.75 * smooth(0.2, 1.3, far))
    this.school.forEach((f, i) => {
      const q = i * 1.9 + 1
      const [lane, reach] = tall ? [0.45, 0.62] : [0.88, 0.2]
      f.swim(a * lane + Math.sin(time * 0.13 + q) * a * reach, Math.cos(time * 0.17 + q) * 0.75 + drift, dt)
    })
    this.petals.mesh.material.uniforms.uBounds.value.set(a * 1.1, 1.15, 0.03)
    this.petals.update(time)
    this.veil.material.uniforms.uFade.value = 1 - smooth(0.0, 0.17, progress)
    this.veil.visible = progress < 0.18
  }

  dispose() {
    this.textures.forEach((t) => t.dispose())
    this.pads.forEach((p) => p.material.dispose())
    this.water.material.dispose()
    this.veil.material.dispose()
    this.lead.koi.dispose()
    this.school.forEach((f) => f.koi.dispose())
    this.petals.dispose()
  }
}
