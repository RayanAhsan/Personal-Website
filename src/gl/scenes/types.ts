import type { Camera, Scene, Texture, Vector2, WebGLRenderer } from 'three'

export interface Frame {
  /** Seconds since the stage started. Frozen when motion is reduced. */
  time: number
  dt: number
  /** Scroll progress of the section that owns the scene, 0..1. */
  progress: number
  /** Distance scrolled through the section, in half screen heights. */
  travel: number
  /** Smoothed pointer, -1..1 on both axes, y up. */
  pointer: Vector2
  /** How hard the pointer is moving. */
  stir: number
}

export interface Viewport {
  width: number
  height: number
  aspect: number
  dpr: number
  /** True for portrait, touch-sized screens, which get their own composition. */
  tall: boolean
}

export interface StageScene {
  readonly scene: Scene
  readonly camera: Camera
  resize(v: Viewport): void
  update(f: Frame): void
  tap?(x: number, y: number): void
  dispose(): void
}

export interface StageAssets {
  paper: Texture
  renderer: WebGLRenderer
  /** Texture detail for this device. */
  detail: number
}
