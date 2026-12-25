import { Color } from 'three'

/**
 * Colour sampled from the reference prints and the brief.
 * Shaders work directly in display space, so colour management is bypassed on purpose:
 * a printed ink should land on screen as exactly the hex written here.
 */
export const HEX = {
  washi: '#E6DABD',
  ivory: '#CEC5A8',
  sand: '#D2B48C',
  terracotta: '#B95132',
  vermilion: '#BC5548',
  coral: '#CA8769',
  clay: '#AC6854',
  brick: '#A65F52',
  teal: '#40847B',
  forest: '#4C655B',
  charcoal: '#514E43',
  prussian: '#143C46',
  sumi: '#1F211E',
} as const

const raw = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return new Color((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

export const ink = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, raw(v)])) as Record<keyof typeof HEX, Color>
export const inkOf = raw
