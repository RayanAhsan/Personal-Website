import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3 } from 'three'
import { clamp, lerp } from '@/lib/random'
import { NOISE } from '../glsl'
import { Koi, undulate } from '../koi/Koi'
import { inkOf } from '../palette'
import type { Frame, StageAssets, StageScene, Viewport } from './types'

const D = 4

const FALL = /* glsl */ `
precision highp float;
uniform sampler2D uPaper; uniform vec2 uRes, uFish; uniform float uTime, uAspect, uTravel, uLeft, uRight, uRock, uWander;
uniform vec3 cPaper, cWater, cMid, cDeep, cKey, cStone, cMoss;
varying vec2 vUv;
${NOISE}

float edge(float y, float seed){
  // Cliffs: long runs with sudden ledges.
  float a = vnoise(vec2(y * .9, seed)) - .5, b = vnoise(vec2(y * 3.1, seed + 9.)) - .5;
  float s = floor(y * 1.7 + seed); float l = hash(vec2(s, seed)) - .5;
  float k = fract(y * 1.7 + seed);
  return (a * .16 + b * .05 + l * .07 * smoothstep(0., .12, k) * smoothstep(1., .9, k)) * uWander;
}

// Ribbons of water. Each strand swells and thins to a point as it falls.
float strands(float u, float y, float n, float speed, float seed, float keep, out float d){
  float x = u * n + (vnoise(vec2(u * 4. + seed, y * .55)) - .5) * .9;
  float id = floor(x), f = fract(x) - .5;
  float r = hash(vec2(id, seed));
  float len = mix(.5, 1.1, hash(vec2(id, seed + 3.)));
  float w = vnoise(vec2(id * 13.7 + seed, (y + uTime * speed * mix(.75, 1.3, r)) * len));
  float half_ = (w - keep) * 1.25;
  d = abs(f + (r - .5) * .3) - clamp(half_, 0., .46);
  float a = fwidth(x) * .9;
  return (1. - smoothstep(-a, a, d)) * step(0.002, half_);
}

void main(){
  vec2 s = gl_FragCoord.xy / uRes;
  vec2 p = vec2((s.x * 2. - 1.) * uAspect, s.y * 2. - 1.);
  vec2 px = gl_FragCoord.xy / uRes.y;
  float wy = p.y - uTravel;
  vec2 pw = vec2(px.x, px.y - uTravel * .5);
  vec3 pap = texture2D(uPaper, pw * 2.1).rgb;
  vec3 c = cPaper * (.965 + .07 * pap.r) * (.985 + .03 * pap.b);

  float xl = uLeft + edge(wy, 3.), xr = uRight + edge(wy, 17.);
  float rl = xl - uRock * (1. + .8 * (vnoise(vec2(wy * 1.3, 40.)) - .4)), rr = xr + uRock * (1. + .8 * (vnoise(vec2(wy * 1.1, 60.)) - .4));
  float aa = fwidth(p.x) * 1.2;

  // Water parts around the fish.
  vec2 fd = (p - uFish) * vec2(1., .42);
  float part_ = exp(-dot(fd, fd) * 42.);
  float x = p.x + sign(p.x - uFish.x) * part_ * -.045;

  // Rock face on both banks
  float rock = step(rl, p.x) * step(p.x, rr);
  if (rock > .5) {
    float side = p.x < xl ? 1. : -1.;
    float inward = side > 0. ? (p.x - rl) / max(xl - rl, .001) : (rr - p.x) / max(rr - xr, .001);
    vec3 stone = mix(cStone, cMoss, smoothstep(.35, .7, vnoise(vec2(p.x * 3., wy * 2.1)) + (1. - inward) * .2));
    float crack = fbm(vec2(p.x * 7. + wy * 2., wy * 4.)) * 8.;
    float cl = abs(fract(crack) - .5);
    float ct = .02 + .07 * vnoise(vec2(p.x * 9., wy * 9.));
    float cg = smoothstep(.4, .6, vnoise(vec2(p.x * 5. + 3., wy * 5.)));
    stone = mix(stone, cKey, (1. - smoothstep(ct, ct + fwidth(crack) * 1.2, cl)) * cg * .85);
    stone = mix(stone, cKey, 1. - smoothstep(.006, .006 + aa, min(p.x - rl, rr - p.x)));
    c = stone * (.94 + .12 * pap.g);
  }

  float u = (x - xl) / (xr - xl);
  if (u > 0. && u < 1.) {
    vec3 w = cDeep;
    float d;
    float m = strands(u, wy, 11., .55, 2., .34, d);
    w = mix(w, cMid, m);
    float t = strands(u + .03, wy * 1.1, 15., .8, 31., .5, d);
    w = mix(w, cWater, t);
    float t2 = strands(u, wy, 27., 1.15, 57., .56, d);
    w = mix(w, cWater, t2);
    float k = strands(u + .01, wy * 1.4, 21., .7, 77., .64, d);
    w = mix(w, cKey, k * .55);
    float bank = min(p.x - xl, xr - p.x);
    // White water where the fall drags on the rock.
    float froth = vnoise(vec2(bank * 40., wy * 7. + uTime * 2.4)) * .05 + .008;
    w = mix(w, cWater, 1. - smoothstep(froth, froth + aa, bank));
    w = mix(w, cKey, 1. - smoothstep(.004, .004 + aa, bank));
    // Bow wave around the koi's head.
    vec2 q = p - uFish - vec2(0., .02);
    float bow = length(q * vec2(1., .78)) - .13 - .012 * vnoise(vec2(q.x * 20., uTime * 3.));
    float bowMask = smoothstep(-.02, .07, q.y);
    w = mix(w, cWater, (1. - smoothstep(.008, .008 + aa, abs(bow))) * bowMask);
    w = mix(w, cWater, (1. - smoothstep(.004, .004 + aa, abs(bow - .035))) * bowMask * step(.4, vnoise(vec2(q.x * 14., 3. + uTime))));
    c = w * (.94 + .12 * pap.g) * (.97 + .06 * smoothstep(.3, .65, pap.b));
  }
  gl_FragColor = vec4(c, 1.);
}`

/** Koi climbing a waterfall, behind the experience section. The fall scrolls exactly with the page. */
export class Falls implements StageScene {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera((2 * Math.atan(1 / D) * 180) / Math.PI, 1, 0.1, 40)
  private readonly fall: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly koi: Koi
  private readonly fish = new Vector2()
  private slip = 0
  private lastTravel = 0
  private lane = 0
  private swim = 0

  constructor({ paper }: StageAssets) {
    this.fall = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: FALL,
        uniforms: {
          uPaper: { value: paper }, uRes: { value: new Vector2(1, 1) }, uFish: { value: this.fish }, uTime: { value: 0 }, uAspect: { value: 1 },
          uTravel: { value: 0 }, uLeft: { value: -1 }, uRight: { value: 0 }, uRock: { value: 0.1 }, uWander: { value: 1 },
          cPaper: { value: inkOf('#E6DABD') }, cWater: { value: inkOf('#EFE5CC') }, cMid: { value: inkOf('#7FA898') }, cDeep: { value: inkOf('#2B6A6B') },
          cKey: { value: inkOf('#16292D') }, cStone: { value: inkOf('#514E43') }, cMoss: { value: inkOf('#4C655B') },
        },
      }),
    )
    this.fall.frustumCulled = false
    this.scene.add(this.fall)
    this.koi = new Koi({ size: 0.62, seed: 4.2, outline: 0.005, shadow: { opacity: 0.35, shift: [0.05, -0.07, -0.2] } })
    this.koi.order = 5
    this.scene.add(this.koi.group)
  }

  resize(v: Viewport) {
    this.camera.aspect = v.aspect
    this.camera.position.set(0, 0, D)
    this.camera.updateProjectionMatrix()
    const u = this.fall.material.uniforms
    const a = v.aspect
    u.uRes.value.set(v.width * v.dpr, v.height * v.dpr)
    u.uAspect.value = a
    if (v.tall) {
      // On a phone the fall is a ribbon down the left margin.
      u.uLeft.value = -a - 0.02
      u.uRight.value = -a + 0.085
      u.uRock.value = 0.016
      u.uWander.value = 0.22
      this.koi.size = 0.19
    } else {
      u.uLeft.value = -a * 0.86
      u.uRight.value = -a * 0.86 + clamp(a * 0.42, 0.42, 0.8)
      u.uRock.value = 0.1
      u.uWander.value = 1
      this.koi.size = 0.66
    }
    this.lane = (u.uLeft.value + u.uRight.value) / 2
  }

  update({ time, dt, travel, pointer }: Frame) {
    const u = this.fall.material.uniforms
    u.uTime.value = time
    u.uTravel.value = travel
    // Scrolling down washes the fish back a little; it always recovers its place.
    const v = dt > 0 ? (travel - this.lastTravel) / dt : 0
    this.lastTravel = travel
    this.slip = lerp(this.slip, clamp(v * 0.12, -0.4, 0.4), 1 - Math.exp(-dt * 3))
    this.swim += dt * (1.35 + Math.abs(this.slip) * 2.5)
    const k = this.koi
    const width = u.uRight.value - u.uLeft.value
    const hx = this.lane + Math.sin(time * 0.37) * width * 0.12 + pointer.x * width * 0.06
    const hy = 0.12 - this.slip * 0.8 + Math.sin(time * 0.6) * 0.03 + pointer.y * 0.05
    this.fish.set(hx, hy)
    for (let i = 0; i < k.joints; i++) {
      const z = Koi.at(i)
      const wag = undulate(z, this.swim, 1.25) * k.size * 1.15
      k.points[i].set(hx + wag + Math.sin(time * 0.37 - z) * 0.03 * z, hy - z * k.size, 0)
    }
    k.frame(UP, this.swim * 1.2)
  }

  dispose() {
    this.fall.geometry.dispose()
    this.fall.material.dispose()
    this.koi.dispose()
  }
}
const UP = new Vector3(0.12, 0.1, 1).normalize()
