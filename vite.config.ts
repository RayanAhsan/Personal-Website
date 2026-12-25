import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { fileURLToPath, URL } from 'node:url'

// GitHub Pages serves this repository from /Personal-Website/.
// BASE_PATH lets the same build be hosted somewhere else (previews, a custom domain).
export default defineConfig(({ command, isSsrBuild, isPreview }) => ({
  base: process.env.BASE_PATH ?? (command === 'build' || isPreview ? '/Personal-Website/' : '/'),
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  ssr: { noExternal: true },
  build: {
    target: 'es2022',
    copyPublicDir: !isSsrBuild,
    rollupOptions: isSsrBuild ? {} : { output: { manualChunks: { three: ['three'], motion: ['gsap', 'gsap/ScrollTrigger', 'lenis'] } } },
  },
}))
