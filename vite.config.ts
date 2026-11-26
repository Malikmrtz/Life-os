import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * GitHub Pages serves project sites from a sub-path (https://USER.github.io/REPO/).
 *
 * - The GitHub Actions workflow passes VITE_BASE="/REPO/" (taken from the official
 *   `actions/configure-pages` output, so it also works for custom domains and
 *   "USER.github.io" repositories, where the base is just "/").
 * - Without VITE_BASE the build uses a relative base ("./"), which works from any
 *   sub-path or from the domain root. Together with hash routing (#/tasks) that means
 *   refreshing or deep-linking never produces a 404.
 */
const base = normalizeBase(process.env.VITE_BASE)

function normalizeBase(value: string | undefined): string {
  if (!value || value === './') return './'
  let b = value.trim()
  if (!b.startsWith('/')) b = '/' + b
  if (!b.endsWith('/')) b += '/'
  return b
}

/**
 * Safety net: if somebody opens a non-hash URL such as /life-os/tasks, GitHub Pages
 * serves 404.html. This sends them to the app's hash route instead of a dead end.
 */
function notFoundRedirect(): Plugin {
  return {
    name: 'life-os-404-redirect',
    apply: 'build',
    generateBundle() {
      if (!base.startsWith('/')) return
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>LIFE OS</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#111816">
<script>location.replace(${JSON.stringify(base)} + '#/');</script></head>
<body style="background:#111816;color:#F2F4EE;font-family:system-ui,sans-serif;padding:2rem">
<p>Redirecting to <a style="color:#A3E6B2" href=${JSON.stringify(base)}>LIFE OS</a>…</p></body></html>`
      this.emitFile({ type: 'asset', fileName: '404.html', source: html })
    },
  }
}

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'LIFE OS',
        short_name: 'LIFE OS',
        description: 'Your personal command center for tasks, habits, goals, calendar and notes.',
        lang: 'en',
        theme_color: '#111816',
        background_color: '#111816',
        display: 'standalone',
        orientation: 'any',
        categories: ['productivity', 'lifestyle'],
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
    notFoundRedirect(),
  ],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
  // Vitest picks this up too (see `npm test`).
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
} as Parameters<typeof defineConfig>[0])
