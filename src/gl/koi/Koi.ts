import { BackSide, DoubleSide, Group, Mesh, ShaderMaterial, Vector3, type IUniform } from 'three'
import { ink } from '../palette'
import { NOISE } from '../glsl'
import { barbelGeometry, bodyGeometry, finGeometry } from './geometry'

const JOINTS = 24
const Z_FROM = -0.04
const Z_TO = 1.56

const VERT = /* glsl */ `
#define J ${JOINTS}
attribute float aPart, aFlex;
uniform vec3 uP[J], uS[J], uU[J];
uniform float uTime, uSize, uSwell, uFlap;
uniform vec3 uShift;
varying vec3 vCanon, vN, vView;
varying vec2 vUv;
varying float vPart;

void main(){
  vec3 c = position;
  // Fins trail behind the body: the further from the root, the later they move.
  float f = abs(aFlex);
  c.x += sin(uTime * 2.6 - c.z * 7. - f * 2.4) * .034 * f;
  c.y += sin(uTime * 1.7 - f * 2.2 + c.z * 3.) * .05 * f * f * uFlap;
  c += normal * uSwell;

  float t = clamp((c.z - (${Z_FROM.toFixed(3)})) / ${(Z_TO - Z_FROM).toFixed(3)}, 0., 1.) * float(J - 1);
  int i = int(min(floor(t), float(J - 2)));
  float k = t - float(i);
  vec3 P = mix(uP[i], uP[i+1], k), S = normalize(mix(uS[i], uS[i+1], k)), U = normalize(mix(uU[i], uU[i+1], k));
  vec3 T = normalize(cross(S, U));
  vec3 w = P + (S * c.x + U * c.y) * uSize + uShift;
  vec4 mv = modelViewMatrix * vec4(w, 1.);
  vCanon = position;
  vUv = uv;
  vPart = aPart;
  vN = normalize(normalMatrix * (S * normal.x + U * normal.y + T * normal.z));
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`

const FRAG = /* glsl */ `
precision highp float;
uniform vec3 uRed, uRedDeep, uWhite, uWhiteDeep, uInk, uLight, uTint;
uniform float uSeed, uTintAmount, uOpacity;
varying vec3 vCanon, vN, vView;
varying vec2 vUv;
varying float vPart;
${NOISE}

float line(float d, float w){ float a = fwidth(d) * 1.1; return 1. - smoothstep(w - a, w + a, abs(d)); }

// Kohaku markings: red laid over white, with the hard edge breeders look for.
float markings(vec3 p){
  vec3 q = vec3(p.x * 1.1 + .02, p.y * .8, p.z);
  float n = vnoise3(q * vec3(9., 7., 8.5) + uSeed) * .62 + vnoise3(q * vec3(21., 18., 19.) + uSeed * 1.7) * .27 + vnoise3(q * 46. + 3.) * .11;
  float m = n + smoothstep(-.05, .07, p.y) * .15 - .112;
  // A crown on the head, and a clean break before the shoulder and the tail.
  m += .34 * exp(-pow((p.z - .115) / .052, 2.)) * smoothstep(.072, .02, abs(p.x));
  m -= .22 * exp(-pow((p.z - .225) / .022, 2.));
  m -= .3 * smoothstep(.05, .0, p.z) + .16 * smoothstep(.9, .99, p.z);
  return smoothstep(.5, .5 + fwidth(m) * 1.4 + .004, m);
}

void main(){
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  vec3 V = normalize(vView);
  float light = dot(N, normalize(uLight));
  vec3 col; float alpha = 1.;

  if (vPart < .5) {
    vec3 p = vCanon;
    float red = markings(p);
    vec3 lit = mix(uWhite, uRed, red), dark = mix(uWhiteDeep, uRedDeep, red);
    // Two flat tones with a soft wiped edge, like a block inked by hand.
    float tone = smoothstep(-.12, .3, light);
    col = mix(dark, lit, tone);

    // Scales: rows of overlapping arcs, the same figure as a seigaiha cloth.
    float body = smoothstep(.235, .27, p.z) * (1. - smoothstep(.9, .97, p.z));
    vec2 g = vec2(vUv.x * 26., p.z * 33.);
    float r = floor(g.y);
    vec2 cell = vec2(fract(g.x + mod(r, 2.) * .5) - .5, fract(g.y));
    float d = length(vec2(cell.x * 1.05, cell.y)) - .62;
    float scale = line(d, .045) * body;
    vec3 cut = mix(uWhiteDeep * .86, uRedDeep * .82, red);
    col = mix(col, cut, scale * .75);
    col = mix(col, mix(uWhiteDeep, uRedDeep, red), body * .28 * smoothstep(-.02, -.5, d));

    // Head: gill plate, cheek, mouth and nostril, drawn with the outline block.
    float gill = p.z - (.205 - .55 * p.y * p.y * 12. - .02 * smoothstep(.0, .08, p.y));
    float g1 = line(gill, .0022) * smoothstep(.078, .05, p.y) ;
    float g2 = line(p.z - (.155 - p.y * p.y * 5.), .0014) * smoothstep(.03, .0, p.y);
    float mouth = line(length(p.xz * vec2(1., 1.25)) - .021, .0018) * step(p.z, .02) ;
    float nose = 1. - smoothstep(.003, .0046, length(vec2(abs(p.x) - .021, p.z - .046)) + step(p.y, 0.));
    float ridge = line(p.x, .0011) * smoothstep(.05, .08, p.z) * (1. - smoothstep(.17, .2, p.z)) * step(0., p.y) * .5;
    float marks = max(max(g1, g2 * .8), max(mouth, max(nose, ridge)));
    col = mix(col, uInk, marks * .92);

    // Eye
    vec3 e = vec3(abs(p.x) - .0525, (p.y - .016), p.z - .082);
    float ed = length(e * vec3(.8, 1., 1.)) * .86;
    float ew = fwidth(ed);
    col = mix(col, uInk, 1. - smoothstep(.0172 - ew, .0172 + ew, ed));
    col = mix(col, uWhite, 1. - smoothstep(.0142 - ew, .0142 + ew, ed));
    col = mix(col, uInk, 1. - smoothstep(.0098 - ew, .0098 + ew, ed));
    float glint = length(e - vec3(.004, .006, -.004));
    col = mix(col, uWhite, (1. - smoothstep(.0028, .0042, glint)) * step(ed, .0098));
  } else if (vPart < 1.5) {
    float u = vUv.x, v = vUv.y;
    float rays = 17.;
    float scallop = 1. - .075 * (1. - abs(sin(u * rays * 3.14159)));
    if (v > scallop) discard;
    float ray = abs(fract(u * rays) - .5);
    float rw = fwidth(u * rays);
    float lines = 1. - smoothstep(.05, .05 + rw * 1.3, .5 - ray);
    float fork = 1. - smoothstep(.04, .04 + rw * 1.3, ray);
    vec3 root = mix(uWhite, uRed, .85);
    float n = vnoise(vec2(u * 5. + uSeed, v * 2.));
    col = mix(root, uWhite, smoothstep(.05, .55, v + (n - .5) * .35));
    col = mix(col, uWhiteDeep, smoothstep(.2, -.4, light) * .5);
    col = mix(col, uWhiteDeep * .72, max(lines, fork * smoothstep(.35, .6, v)) * .62);
    // Outline kept to about the same weight on screen however the fin is turned.
    float ev = clamp(fwidth(v) * 2.1, .012, .07), eu = clamp(fwidth(u) * 2.1, .004, .05);
    float edge = smoothstep(scallop - ev * 1.5, scallop - ev * .9, v);
    edge = max(edge, 1. - smoothstep(eu * .8, eu * 1.4, min(u, 1. - u)));
    col = mix(col, uInk, edge * .95);
    alpha = mix(1., .9, smoothstep(.2, 1., v));
  } else {
    col = mix(uWhite, uRed, .55);
    col = mix(uInk, col, smoothstep(.12, .42, abs(dot(N, V))));
  }
  float grain = vnoise(gl_FragCoord.xy * .55) * .5 + vnoise(gl_FragCoord.xy * .16) * .5;
  col *= .955 + .09 * grain;
  col = mix(col, uTint, uTintAmount);
  gl_FragColor = vec4(col, alpha * uOpacity);
}`

const FLAT = /* glsl */ `
precision highp float;
uniform vec3 uInk; uniform float uOpacity;
varying vec2 vUv; varying float vPart;
void main(){
  if (vPart > .5 && vPart < 1.5 && vUv.y > 1. - .075 * (1. - abs(sin(vUv.x * 17. * 3.14159)))) discard;
  gl_FragColor = vec4(uInk, uOpacity);
}`

const vectors = () => Array.from({ length: JOINTS }, () => new Vector3())

export interface KoiOptions {
  size: number
  seed?: number
  outline?: number
  shadow?: { opacity: number; shift: [number, number, number] }
  detail?: number
  /** Which way, and how far, the tail opens. */
  tail?: number
}

/** A koi whose body follows whatever spine it is given. */
export class Koi {
  readonly group = new Group()
  readonly joints = JOINTS
  readonly points = vectors()
  private readonly sides = vectors()
  private readonly ups = vectors()
  private readonly own: Record<string, IUniform>
  private readonly materials: ShaderMaterial[] = []
  private readonly geometries
  size: number

  constructor({ size, seed = 4.2, outline = 0.0038, shadow, detail = 1, tail }: KoiOptions) {
    this.size = size
    this.own = {
      uP: { value: this.points }, uS: { value: this.sides }, uU: { value: this.ups },
      uTime: { value: 0 }, uSize: { value: size }, uFlap: { value: 1 },
      uRed: { value: ink.terracotta.clone().lerp(ink.vermilion, 0.2).offsetHSL(0, 0.12, 0.02) },
      uRedDeep: { value: ink.terracotta.clone().multiplyScalar(0.68) },
      uWhite: { value: ink.washi.clone().lerp(ink.washi.clone().setRGB(1, 1, 1), 0.28) },
      uWhiteDeep: { value: ink.sand.clone() },
      uInk: { value: ink.sumi.clone() }, uTint: { value: ink.teal.clone() }, uTintAmount: { value: 0 },
      uLight: { value: new Vector3(-0.35, 0.8, 0.6) }, uSeed: { value: seed }, uOpacity: { value: 1 },
    }
    const body = bodyGeometry(Math.round(40 * detail), Math.round(84 * detail))
    const fins = finGeometry(tail)
    const barbels = barbelGeometry()
    this.geometries = [body, fins, barbels]

    const make = (fragmentShader: string, over: Record<string, IUniform>, params: object = {}) => {
      const m = new ShaderMaterial({
        // Marked transparent so the fish sorts with the printed layers around it.
        vertexShader: VERT, fragmentShader, side: DoubleSide, transparent: true,
        uniforms: { ...this.own, uSwell: { value: 0 }, uShift: { value: new Vector3() }, ...over }, ...params,
      })
      this.materials.push(m)
      return m
    }
    const add = (g: (typeof this.geometries)[number], m: ShaderMaterial, order: number) => {
      const mesh = new Mesh(g, m)
      mesh.frustumCulled = false
      mesh.renderOrder = order
      this.group.add(mesh)
      return mesh
    }
    const skin = make(FRAG, {}, {})
    const finSkin = make(FRAG, {}, {})
    const line = make(FLAT, { uSwell: { value: outline }, uOpacity: { value: 1 } }, { side: BackSide })
    if (shadow) {
      const s = make(
        FLAT,
        { uShift: { value: new Vector3(...shadow.shift) }, uOpacity: { value: shadow.opacity }, uInk: { value: ink.prussian.clone().multiplyScalar(0.55) } },
        { depthWrite: false },
      )
      add(body, s, 1)
    }
    add(body, line, 2)
    add(body, skin, 2)
    add(barbels, skin, 3)
    add(fins, finSkin, 3)
  }

  set order(n: number) {
    this.group.children.forEach((c) => (c.renderOrder = n))
  }
  get uniforms() {
    return this.own
  }
  dispose() {
    this.geometries.forEach((g) => g.dispose())
    this.materials.forEach((m) => m.dispose())
  }

  /** Distance behind the snout, in body lengths, of joint i. */
  static at(i: number) {
    return Z_FROM + ((Z_TO - Z_FROM) * i) / (JOINTS - 1)
  }

  /**
   * Rebuild the frame along the spine after `points` has been set.
   * `up` is the direction of the fish's back.
   */
  frame(up: Vector3 | ((i: number, out: Vector3) => Vector3), time: number) {
    const T = _t
    const U = _u
    for (let i = 0; i < JOINTS; i++) {
      const a = this.points[Math.max(i - 1, 0)]
      const b = this.points[Math.min(i + 1, JOINTS - 1)]
      T.subVectors(b, a).normalize()
      if (typeof up === 'function') up(i, U)
      else U.copy(up)
      // S x U = T, with T pointing from the snout towards the tail.
      this.sides[i].crossVectors(U, T).normalize()
      this.ups[i].crossVectors(T, this.sides[i]).normalize()
    }
    this.own.uTime.value = time
    this.own.uSize.value = this.size
  }
}
const _t = new Vector3()
const _u = new Vector3()

/** Sideways travel of the body at a distance z behind the snout. Small at the head, wide at the tail. */
export const undulate = (z: number, time: number, speed = 1) =>
  Math.sin(z * 5.4 - time * 3.1 * speed) * (0.012 + 0.085 * Math.max(z, 0) * Math.max(z, 0))
