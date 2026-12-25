import {
  CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, RepeatWrapping, ShaderMaterial,
  Vector2, Vector3, type IUniform, type Texture,
} from 'three'
import type { Inks } from './art/foam'
import { NOISE } from './glsl'
import { lerp, seeded } from '@/lib/random'

/**
 * Woodblock printing, for real: each drawing is stored as separations rather than as a picture.
 * Red channel = outline block, green = dark block, blue = second colour, black = bare paper.
 * The shader inks each block with whatever colour it is given, so the same blocks
 * can be printed for morning or for dusk, one block at a time, in or out of register.
 */
export const SEPARATION: Inks = { key: '#ff0000', deep: '#00ff00', mid: '#0000ff', paper: '#000000' }
export const separationFade = (tone: 'deep' | 'mid'): [string, string] =>
  tone === 'deep' ? ['#00ff00', '#00ff0000'] : ['#0000ff', '#0000ff00']

export function block(w: number, h: number, scale: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d')!
  ctx.scale(canvas.width / w, canvas.height / h)
  draw(ctx)
  const t = new CanvasTexture(canvas)
  t.premultiplyAlpha = true
  t.generateMipmaps = true
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.anisotropy = 4
  if (repeat) t.wrapS = RepeatWrapping
  return t
}

/** Handmade paper: long fibres, a laid grain and a slow blotch, in one tile. */
export function paperTile(size = 512) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const rnd = seeded(77)
  const noise = new Float32Array(size * size)
  const lattice = (n: number) => {
    const g = Array.from({ length: n * n }, () => rnd())
    return (x: number, y: number) => {
      const fx = (x / size) * n
      const fy = (y / size) * n
      const ix = Math.floor(fx)
      const iy = Math.floor(fy)
      const u = fx - ix
      const v = fy - iy
      const s = (t: number) => t * t * (3 - 2 * t)
      const at = (a: number, b: number) => g[(((b % n) + n) % n) * n + (((a % n) + n) % n)]
      return lerp(lerp(at(ix, iy), at(ix + 1, iy), s(u)), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), s(u)), s(v))
    }
  }
  const l1 = lattice(4)
  const l2 = lattice(9)
  const l3 = lattice(23)
  const wx = lattice(7)
  const wy = lattice(6)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      // Bending the lattice first keeps the blotches from lining up in squares.
      const u = x + (wx(x, y) - 0.5) * 130
      const v = y + (wy(x, y) - 0.5) * 130
      noise[y * size + x] = l1(u, v) * 0.52 + l2(v, u) * 0.32 + l3(u + v, v - u) * 0.16
    }
  for (let i = 0; i < size * size; i++) {
    const y = (i / size) | 0
    img.data[i * 4] = 128 + (rnd() - 0.5) * 70
    img.data[i * 4 + 1] = 128 + Math.sin(y * 0.785) * 18 + (rnd() - 0.5) * 26
    img.data[i * 4 + 2] = noise[i] * 255
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  // Fibres
  for (let i = 0; i < 260; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const a = rnd() * 6.28
    const l = lerp(8, 42, rnd())
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(255,128,128,${lerp(0.1, 0.4, rnd())})` : `rgba(0,128,128,${lerp(0.08, 0.3, rnd())})`
    ctx.lineWidth = lerp(0.4, 1.1, rnd())
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        ctx.beginPath()
        ctx.moveTo(x + ox, y + oy)
        ctx.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + 6, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a + 0.5) * l, y + oy + Math.sin(a + 0.5) * l)
        ctx.stroke()
      }
  }
  const t = new CanvasTexture(canvas)
  t.wrapS = t.wrapT = RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = LinearMipmapLinearFilter
  return t
}

export interface PrintColours {
  key: Color
  deep: Color
  mid: Color
  paper: Color
}

/** Uniforms every printed layer shares. */
export interface PressUniforms {
  [name: string]: IUniform
  uTime: IUniform<number>
  uPaper: IUniform<Texture | null>
  /** How far each block has been pressed: outline, dark, second colour, paper. */
  uPress: IUniform<Vector3>
  uGround: IUniform<number>
  uRes: IUniform<Vector2>
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex, uPaper;
uniform vec3 cKey, cDeep, cMid, cPaper, uPress;
uniform vec2 uRes, uRepeat, uOffset, uWarp;
uniform float uTime, uGround, uFade, uHaze, uFloor;
uniform vec3 cHaze;
varying vec2 vUv;
${NOISE}

void main(){
  vec2 uv = vUv;
  // The drawing breathes: a slow travelling bend, strongest away from the base.
  float lift = mix(1., smoothstep(0., .75, uv.y), uWarp.y);
  uv.x += (sin(uv.y * 6.3 + uTime * .83) * .6 + sin(uv.y * 13. - uTime * 1.21 + uv.x * 5.) * .28) * uWarp.x * lift;
  uv.y += (sin(uv.x * 8.1 - uTime * .94) * .6 + sin(uv.x * 17. + uTime * 1.37) * .22) * uWarp.x * lift;
  uv = uv * uRepeat + uOffset;
  if (uv.y > .996) discard;
  if (uv.y < .002) { if (uFloor < .5) discard; uv.y = .002; }

  vec2 px = gl_FragCoord.xy / uRes.y;
  vec3 pap = texture2D(uPaper, px * 2.1).rgb;
  // Two scales of blotch, so the tile never shows on large flats.
  pap.b = pap.b * .45 + texture2D(uPaper, mat2(.8, .6, -.6, .8) * px * .61 + .37).b * .55;

  // Out of register until each block has settled.
  vec2 o1 = vec2(.010, -.006) * (1. - uPress.y), o2 = vec2(-.012, .008) * (1. - uPress.z);
  vec4 k = texture2D(uTex, uv);
  float g = texture2D(uTex, uv + o1).g, b = texture2D(uTex, uv + o2).b;

  // A block is rubbed down from one side, and the ink takes unevenly on the way.
  float sweep = px.x * .55 + (1. - px.y) * .45 + (fbm(px * 5.) - .5) * .7;
  vec3 take = smoothstep(vec3(sweep), vec3(sweep + .28), uPress * 2.1);
  float ground = smoothstep(sweep, sweep + .28, uGround * 2.1);

  float rk = k.r * take.x;
  float gk = g * take.y;
  float bk = b * take.z;
  float mott = .5 * pap.r + .5 * pap.b;
  gk *= .93 + .1 * smoothstep(.3, .68, mott);
  bk *= .88 + .17 * smoothstep(.3, .66, mott);
  float inks = rk + gk + bk;
  float bare = max(k.a - inks, 0.) * ground;

  vec3 paperCol = cPaper * (.965 + .07 * pap.r);
  vec3 deepCol = cDeep * (.93 + .14 * pap.g);
  vec3 col = paperCol * bare + cKey * rk + deepCol * gk + cMid * (.95 + .1 * pap.g) * bk;
  float a = clamp(bare + inks, 0., 1.);
  col = mix(col, cHaze * a, uHaze * smoothstep(.75, .0, vUv.y));
  gl_FragColor = vec4(col, a) * uFade;
}`

const quad = new PlaneGeometry(1, 1)

export function printLayer(tex: Texture, colours: PrintColours, press: PressUniforms, over: Record<string, IUniform> = {}) {
  const m = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      ...press,
      uTex: { value: tex },
      cKey: { value: colours.key }, cDeep: { value: colours.deep }, cMid: { value: colours.mid }, cPaper: { value: colours.paper },
      uRepeat: { value: new Vector2(1, 1) }, uOffset: { value: new Vector2(0, 0) }, uWarp: { value: new Vector2(0, 0) },
      uFade: { value: 1 }, uHaze: { value: 0 }, cHaze: { value: colours.paper }, uFloor: { value: 0 },
      ...over,
    },
  })
  const mesh = new Mesh(quad, m)
  mesh.frustumCulled = false
  return mesh as Mesh<PlaneGeometry, ShaderMaterial>
}
