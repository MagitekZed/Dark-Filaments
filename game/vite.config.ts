import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { shortShaders } from './vite.shaders.ts'

// Two builds. The normal one is the game as players get it: dist/, for the root of a site, without a
// trace of the dev panel. `--mode trial` is the same game with the dev panel, for trying it on a phone:
// dist-trial/, and it runs in any folder of a site. App.tsx and TierLayer.tsx ask for the mode.
// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === 'trial' ? './' : '/',
  plugins: [react(), shortShaders()],
  worker: {
    format: 'es',
  },
  build: {
    outDir: mode === 'trial' ? 'dist-trial' : 'dist',
    // Modern evergreen target — Three.js + R3F assume baseline modern browsers.
    // Bundle-size budget is enforced separately in CI (G7), not here.
    target: 'es2022',
  },
  // Allow Cloudflare quick-tunnel hosts so on-demand mobile device tests over a
  // *.trycloudflare.com URL aren't blocked by Vite's host check. Affects only the
  // local dev/preview servers — not the deployed build.
  server: {
    allowedHosts: ['.trycloudflare.com'],
    // The preview launcher hands out a free port through PORT when 5173 is taken
    // by another project. Without a fixed port Vite can bind [::1]:5173 beside a
    // server on 127.0.0.1:5173, and localhost then means either one. Saves are
    // per origin, so 5173 stays the default.
    ...(process.env.PORT ? { port: Number(process.env.PORT), strictPort: true } : {}),
  },
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
}))
