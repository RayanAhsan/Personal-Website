import {
  DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, type Color,
} from 'three'
import { seeded } from '@/lib/random'

/** Sakura petals on a steady wind. All the movement happens in the vertex shader. */
export class Petals {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>

  constructor(count: number, colours: { light: Color; dark: Color; line: Color }, size = 0.05, near = 1.2) {
    const plane = new PlaneGeometry(1, 1, 4, 4)
    const g = new InstancedBufferGeometry()
    g.index = plane.index
    g.setAttribute('position', plane.getAttribute('position'))
    g.setAttribute('uv', plane.getAttribute('uv'))
    const rnd = seeded(404)
    g.setAttribute('aSeed', new InstancedBufferAttribute(new Float32Array(Array.from({ length: count * 4 }, rnd)), 4))
    g.instanceCount = count
    const m = new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 }, uSize: { value: size }, uBounds: { value: new Vector3(2, 1.2, near) },
        uWind: { value: new Vector2(-0.085, -0.055) }, uGust: { value: 0 }, uAmount: { value: 1 },
        cLight: { value: colours.light }, cDark: { value: colours.dark }, cLine: { value: colours.line },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        uniform float uTime, uSize, uGust; uniform vec3 uBounds; uniform vec2 uWind;
        varying vec2 vUv; varying float vTurn, vPick;
        mat3 turn(vec3 a, float t){ a = normalize(a); float s = sin(t), c = cos(t), o = 1. - c;
          return mat3(o*a.x*a.x+c, o*a.x*a.y-a.z*s, o*a.z*a.x+a.y*s, o*a.x*a.y+a.z*s, o*a.y*a.y+c, o*a.y*a.z-a.x*s, o*a.z*a.x-a.y*s, o*a.y*a.z+a.x*s, o*a.z*a.z+c); }
        void main(){
          vUv = uv; vPick = aSeed.w;
          float speed = mix(.6, 1.5, aSeed.z);
          vec2 drift = uWind * uTime * speed;
          drift.x -= uGust * mix(.4, 1., aSeed.w);
          vec3 p;
          p.x = (fract(aSeed.x + drift.x / (uBounds.x * 2.)) * 2. - 1.) * uBounds.x;
          p.y = (fract(aSeed.y + drift.y / (uBounds.y * 2.)) * 2. - 1.) * uBounds.y;
          p.z = (aSeed.z * 2. - 1.) * uBounds.z;
          p.x += sin(uTime * .9 * speed + aSeed.w * 20.) * .05;
          p.y += cos(uTime * .7 * speed + aSeed.x * 20.) * .035;
          vec3 l = position;
          l.z += (.18 - dot(l.xy, l.xy)) * .5;
          mat3 r = turn(vec3(aSeed.y - .5, aSeed.x - .5, aSeed.w - .3), uTime * mix(.5, 1.7, aSeed.x) + aSeed.z * 9.);
          vTurn = (r * vec3(0., 0., 1.)).z;
          p += r * l * uSize * mix(.55, 1.25, aSeed.w);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 cLight, cDark, cLine; uniform float uAmount;
        varying vec2 vUv; varying float vTurn, vPick;
        void main(){
          vec2 p = vUv * 2. - 1.;
          // One petal: narrow at the base, notched at the tip.
          float w = .56 * pow(max(1. - pow(abs(p.y * .98 + .06), 2.2), 0.), .62) * mix(.62, 1.12, vUv.y);
          float notch = .22 * smoothstep(.2, 0., abs(p.x));
          float d = max(abs(p.x) - w, p.y - .96 + notch);
          float a = fwidth(d);
          float body = 1. - smoothstep(-a, a, d);
          if (body < .02) discard;
          vec3 c = mix(cDark, cLight, smoothstep(-.7, .5, p.y + (vPick - .5) * .7));
          c = mix(c * .8, c, step(0., vTurn));
          c = mix(c, cLine, smoothstep(-.09 - a, -.05, d) * .75);
          gl_FragColor = vec4(c, body * uAmount);
        }`,
    })
    this.mesh = new Mesh(g, m)
    this.mesh.frustumCulled = false
  }

  update(time: number, gust = 0) {
    this.mesh.material.uniforms.uTime.value = time
    this.mesh.material.uniforms.uGust.value = gust
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
