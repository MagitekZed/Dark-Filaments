// vite.thread.config.ts — the page of the trial "one thread between two voids" (src/trial/, trial/index.html) into
// dist-thread/: `npm run build:thread`. The game's own builds (vite.config.ts) know nothing of it.
//
// One page, one script (the styles are in it) and the music, with relative paths: it runs in any folder, and in a frame that
// is cut off from its own site. There a script of the newer kind (type="module") is refused if the site does not allow it,
// so this one is of the older kind.

import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const onePage = (): Plugin => ({
  name: 'thread-one-page',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['trial/index.html']
    if (page?.type !== 'asset') throw new Error('trial/index.html is not in the bundle')
    page.source = String(page.source).replace(/<script type="module" crossorigin src="[./]*([^"]+)"><\/script>/, (_, file) => `<script defer src="${file}" onerror="document.getElementById('loading').textContent = 'The page could not be loaded.'"></script>`)
    page.fileName = 'index.html'
  },
})

/** What it never asks for: the music of the earlier tiers, and the ground with its tones and its Worker (src/trial/sound.ts). */
const without = (): Plugin => ({
  name: 'thread-without',
  enforce: 'pre',
  resolveId: (id) => (/weightless-space\.mp3|\/ground\/ground$/.test(id) ? '\0thread-nothing' : undefined),
  load: (id) => (id === '\0thread-nothing' ? 'export default ""; export const Ground = null' : undefined),
})

// https://vite.dev/config/
export default defineConfig({
  base: './',
  publicDir: false,
  // Not in node_modules, where the game's own server has its.
  cacheDir: '.vite/thread',
  plugins: [without(), react(), onePage()],
  build: {
    outDir: 'dist-thread',
    target: 'es2022',
    modulePreload: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: {
      input: 'trial/index.html',
      // Of a library that is not in it.
      checks: { emptyImportMeta: false },
      output: { format: 'iife', codeSplitting: false, entryFileNames: 'assets/thread-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' },
    },
  },
  // Beside the page, wherever that is.
  experimental: { renderBuiltUrl: (file, { hostType }) => (hostType === 'js' ? { runtime: `new URL(${JSON.stringify(file)}, document.baseURI).href` } : { relative: true }) },
  server: { port: 4311, strictPort: true },
  preview: { port: 4311, strictPort: true },
})
