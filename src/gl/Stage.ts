import { ColorManagement, LinearSRGBColorSpace, Mesh, ShaderMaterial, Texture, Vector2, WebGLRenderer } from 'three'
import { clamp } from '@/lib/random'
import { paperTile } from './print'
import { Falls } from './scenes/Falls'
import { Pond } from './scenes/Pond'
import { Sea } from './scenes/Sea'
import type { Frame, StageAssets, StageScene, Viewport } from './scenes/types'

export type SceneName = 'sea' | 'pond' | 'falls' | 'dusk'
interface Room {
  name: SceneName
  el: HTMLElement
  top: number
  height: number
}

/**
 * One canvas sits behind the page and shows one scene at a time: whichever section
 * marked `data-scene` is on screen. When solid sections cover the canvas nothing is drawn.
 */
export class Stage {
  private readonly renderer: WebGLRenderer
  private readonly assets: StageAssets
  private readonly scenes = new Map<SceneName, StageScene>()
  private rooms: Room[] = []
  private view: Viewport = { width: 1, height: 1, aspect: 1, dpr: 1, tall: false }
  private readonly pointer = new Vector2()
  private readonly target = new Vector2()
  private stir = 0
  private last = 0
  private clock = 0
  private lowest = 1
  /** Average frame time over the current stretch, and what it was before the last cut in resolution. */
  private slow = 0
  private seen = 0
  private before = 0
  private settled = false
  private maxDpr: number
  private disposed = false
  current: SceneName | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
    ColorManagement.enabled = false
    const small = Math.min(window.innerWidth, window.innerHeight) < 720
    this.renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, powerPreference: 'high-performance', alpha: false, preserveDrawingBuffer: false })
    this.renderer.outputColorSpace = LinearSRGBColorSpace
    this.renderer.setClearColor(0xe6dabd, 1)
    this.maxDpr = small ? 1.6 : 1.75
    this.assets = { paper: paperTile(), renderer: this.renderer, detail: small ? 0.72 : 1 }
    this.build('sea')
    this.measure()
  }

  get sea() {
    return this.scenes.get('sea') as Sea | undefined
  }

  /** Draw the scenes that come later while the visitor is still looking at the first one. */
  async prepare() {
    const idle = () => new Promise<void>((done) => ('requestIdleCallback' in window ? window.requestIdleCallback(() => done(), { timeout: 1200 }) : setTimeout(done, 200)))
    for (const name of ['pond', 'falls', 'dusk'] as const) {
      await idle()
      if (this.disposed) return
      if (this.scenes.has(name)) continue
      const s = this.build(name)
      s.resize(this.view)
      await this.renderer.compileAsync(s.scene, s.camera).catch(() => undefined)
      for (const t of texturesOf(s)) {
        await idle()
        if (this.disposed) return
        this.renderer.initTexture(t)
      }
    }
  }

  private build(name: SceneName) {
    const s = name === 'sea' ? new Sea(this.assets) : name === 'dusk' ? new Sea(this.assets, true) : name === 'pond' ? new Pond(this.assets) : new Falls(this.assets)
    this.scenes.set(name, s)
    return s
  }

  /** Read the layout once per resize so that scrolling never has to. */
  measure() {
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio, this.maxDpr) * this.lowest
    const aspect = width / height
    this.view = { width, height, aspect, dpr, tall: aspect < 0.9 }
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(width, height, false)
    this.scenes.forEach((s) => s.resize(this.view))
    this.rooms = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => {
      const r = el.getBoundingClientRect()
      return { el, name: el.dataset.scene as SceneName, top: r.top + window.scrollY, height: r.height }
    })
  }

  point(x: number, y: number) {
    this.target.set((x / this.view.width) * 2 - 1, 1 - (y / this.view.height) * 2)
  }

  tap(x: number, y: number) {
    if (!this.current) return
    this.scenes.get(this.current)?.tap?.((x / this.view.width) * 2 - 1, 1 - (y / this.view.height) * 2)
  }

  private room(scroll: number, vh: number) {
    // The later section wins where two overlap: the pond takes over once the tide has filled the screen.
    for (let i = this.rooms.length - 1; i >= 0; i--) {
      const r = this.rooms[i]
      if (r.top < scroll + vh - 1 && r.top + r.height > scroll) return r
    }
    return null
  }

  private frame(name: SceneName, room: Room, scroll: number, vh: number, dt: number): Frame {
    const into = scroll - room.top
    const progress = name === 'sea' ? into / Math.max(room.height - vh, 1) : (into + vh) / (name === 'dusk' ? room.height : room.height + vh)
    return { time: this.clock, dt, progress: clamp(progress), travel: into / (this.view.height / 2), pointer: this.pointer, stir: this.stir }
  }

  /** Called every animation frame. */
  tick(now: number) {
    const dt = this.last ? clamp(now - this.last, 0, 0.05) : 0.016
    const raw = now - this.last
    this.last = now
    const scroll = window.scrollY
    const vh = window.innerHeight
    const room = this.room(scroll, vh)
    this.current = room?.name ?? null
    if (!room) return
    this.clock += dt
    const k = 1 - Math.exp(-dt * 4.5)
    const px = this.pointer.x
    const py = this.pointer.y
    this.pointer.lerp(this.target, k)
    this.stir += (clamp(Math.hypot(this.pointer.x - px, this.pointer.y - py) / Math.max(dt, 0.001) / 2.2) - this.stir) * k
    let s = this.scenes.get(room.name)
    if (!s) {
      s = this.build(room.name)
      s.resize(this.view)
    }
    s.update(this.frame(room.name, room, scroll, vh, dt))
    this.renderer.render(s.scene, s.camera)
    this.watch(raw)
  }

  /**
   * If this machine cannot keep up, give up resolution rather than smoothness. When a cut buys nothing,
   * the frame rate is held back by something else, such as a battery saver, so sharpness is restored.
   */
  private watch(raw: number) {
    if (this.settled || raw > 0.25 || document.hidden) return
    this.seen++
    if (this.seen <= 30) return
    this.slow += raw
    if (this.seen < 100) return
    const mean = this.slow / (this.seen - 30)
    this.seen = 0
    this.slow = 0
    if (this.before && mean > this.before * 0.9) {
      this.lowest = Math.min(1, this.lowest / 0.8)
      this.settled = true
    } else if (mean > 0.024 && this.lowest > 0.6) {
      this.before = mean
      this.lowest *= 0.8
    } else {
      this.before = 0
      return
    }
    this.measure()
  }

  /** A single composed picture of a scene, for visitors who asked for less motion. */
  still(name: SceneName, aspect: number, height: number, travel = 0): HTMLCanvasElement {
    let s = this.scenes.get(name)
    if (!s) s = this.build(name)
    const view: Viewport = { width: aspect * height, height, aspect, dpr: 1, tall: aspect < 0.9 }
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(view.width, view.height, false)
    s.resize(view)
    const zero = new Vector2()
    // Let the fish settle into a natural curve before taking the picture, and take it while the koi is in view.
    const from = name === 'pond' ? (view.tall ? 100 : 24) : name === 'dusk' ? 3.2 : 4
    const frames = name === 'pond' && view.tall ? 130 : 240
    for (let i = 0; i < frames; i++) s.update({ time: from + (name === 'pond' ? i / 20 : 0), dt: 1 / 20, progress: name === 'sea' ? 0 : 0.45, travel, pointer: zero, stir: 0 })
    this.renderer.render(s.scene, s.camera)
    const out = document.createElement('canvas')
    out.width = view.width
    out.height = view.height
    out.getContext('2d')!.drawImage(this.canvas, 0, 0)
    return out
  }

  dispose() {
    this.disposed = true
    this.scenes.forEach((s) => s.dispose())
    this.renderer.dispose()
  }
}

function texturesOf(s: StageScene) {
  const found = new Set<Texture>()
  s.scene.traverse((o) => {
    const m = (o as Mesh).material
    if (m instanceof ShaderMaterial) for (const u of Object.values(m.uniforms)) if (u.value instanceof Texture) found.add(u.value)
  })
  return found
}
