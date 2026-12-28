// npm run build: writes the page to dist/, with its words and stills already in the HTML before any script runs.
// The page lives at /skjaer/ (GitHub Pages). For another address: BASE=/somewhere/ npm run build, or BASE=/ for a domain of its own.
// The pictures, films and fonts are not copied: they stand in docs/ next to the published page.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, createServer } from 'vite'

process.env.NODE_ENV = 'production'
process.env.VITE_DAY ??= '1' // keeps the measuring marks and the trial switches in the address, as in the published page
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = join(root, 'dist'), base = process.env.BASE ?? '/skjaer/'

await build({ root, build: { outDir: dist, emptyOutDir: true } })

const server = await createServer({ root, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
const { render, head } = await server.ssrLoadModule('/src/entry-server.jsx'), page = join(dist, 'index.html')
writeFileSync(page, readFileSync(page, 'utf8').replace('<!--head-->', () => head()).replace('<!--app-->', () => render()))
await server.close()

// every address inside the page moves to the folder it is published in
for (const file of [page, ...readdirSync(join(dist, 'assets')).map((f) => join(dist, 'assets', f))]) {
  if (!/\.(html|js|css)$/.test(file)) continue
  const text = readFileSync(file, 'utf8')
    .replace(/(?<=["'`(=,\s])\/(?=(pic|menu|fonts|assets)\/|favicon\.svg)/g, () => base)
    .replace(/(function\(e\)\{return`)\/(`\+e\})/, (_, a, b) => a + base + b)
  writeFileSync(file, text)
}
console.log(`dist/ is ready for ${base}`)
process.exit(0)
