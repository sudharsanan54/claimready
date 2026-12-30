import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ command, mode }) => {
  const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_CONVEX_URL
  if (command === 'build' && !url)
    throw new Error('Set VITE_CONVEX_URL. See .env.example.')
  return {
    server: { port: 4173, strictPort: true },
    plugins: [
      tanstackStart({
        // Every page becomes a plain file. There is no web server of ours, so
        // health data can only travel between the browser and Convex.
        prerender: {
          enabled: true,
          autoSubfolderIndex: false,
          autoStaticPathsDiscovery: false,
          failOnError: true,
        },
        pages: [
          { path: '/' },
          // Also serves everything below /claims. See public/_redirects.
          { path: '/claims' },
          { path: '/404', prerender: { outputPath: '/404.html' } },
        ],
      }),
      viteReact(),
    ],
  }
})
