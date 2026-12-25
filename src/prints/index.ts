import type { PrintMaker } from './kit'
import { cane } from './cane'
import { circuit } from './circuit'
import { cloth } from './cloth'
import { lens } from './lens'
import { ridge } from './ridge'
import { town } from './town'

export const prints = { cane, ridge, cloth, town, circuit, lens } satisfies Record<string, PrintMaker>
export type PrintName = keyof typeof prints
