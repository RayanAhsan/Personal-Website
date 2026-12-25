import type { PrintMaker } from './kit'
import { cane } from './cane'
import { circuit } from './circuit'
import { cloth } from './cloth'
import { kura } from './kura'
import { ridge } from './ridge'
import { town } from './town'

export const prints = { cane, ridge, cloth, town, circuit, kura } satisfies Record<string, PrintMaker>
export type PrintName = keyof typeof prints
