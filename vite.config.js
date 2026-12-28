import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// While developing, the words and stills are rendered into the HTML the same way as in the finished page, so both show the same first frame before any script runs.
const prerender = () => ({
  name: 'skjaer-prerender',
  apply: 'serve',
  transformIndexHtml: {
    order: 'pre',
    async handler(html, { server, path }) {
      if (path !== '/index.html') return html
      const { render, head } = await server.ssrLoadModule('/src/entry-server.jsx')
      return html.replace('<!--head-->', () => head()).replace('<!--app-->', () => render())
    },
  },
})

// The pictures, films and fonts exist once, in docs/. While developing they are served from there.
const media = () => ({
  name: 'skjaer-media',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/(pic|menu|fonts)\/|^\/favicon\.svg/.test(req.url)) req.url = '/docs' + req.url
      next()
    })
  },
})

export default defineConfig({
  plugins: [react(), prerender(), media()],
  publicDir: false,
  server: { port: 5104, strictPort: true },
  build: { target: 'es2022', assetsInlineLimit: 0 },
})
