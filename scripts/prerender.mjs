// Runs after `vite build`: writes the rendered page into dist/index.html.
import { readFile, rm, writeFile } from 'node:fs/promises'

const page = new URL('../dist/index.html', import.meta.url)
const server = new URL('../.ssr/', import.meta.url)
const { render } = await import(new URL('prerender.js', server))
const html = await readFile(page, 'utf8')
const slot = '<div id="root"></div>'
if (!html.includes(slot)) throw new Error('dist/index.html has no empty #root to fill')
await writeFile(page, html.replace(slot, () => `<div id="root">${render()}</div>`))
await rm(server, { recursive: true })
console.log('prerendered dist/index.html')
