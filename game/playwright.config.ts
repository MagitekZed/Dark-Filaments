import { defineConfig, devices } from '@playwright/test'

// Playwright config (scaffold plan §7 G7 / §9).
//
// The smoke validates the REAL PRODUCTION BUNDLE, not dev mode: webServer runs
// `npm run preview`, which serves the built dist/ artifact via `vite preview`.
// So the dev route (import.meta.env.DEV-gated) is tree-shaken out — the smoke
// drives the engine deterministically via a SEEDED localStorage save instead of
// any dev tooling (TIME_SKIP / tier-skip), which do not exist in the prod build.
//
// Port: vite preview defaults to 4173; we pin it explicitly so the webServer URL
// and the baseURL agree. Windows sometimes reserves it for itself: then PLAYWRIGHT_PORT,
// an environment variable, names another one. reuseExistingServer locally (fast
// iteration); CI always boots a fresh preview server.
const port = Number(process.env.PLAYWRIGHT_PORT) || 4173, site = `http://localhost:${port}`

export default defineConfig({
  testDir: './src/test/ui',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // GitHub's machine has no graphics card: it draws every frame on a few processor
  // cores, and clicks wait for frames. So one test at a time there, and time to finish.
  workers: process.env.CI ? 1 : undefined,
  timeout: 90_000,
  reporter: 'list',
  use: {
    baseURL: site,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      // The size of a phone: what the game is made for, and few pixels to draw.
      use: { ...devices['Desktop Chrome'], viewport: { width: 412, height: 732 } },
    },
  ],
  webServer: {
    // Serve the built artifact (dist/) — the production bundle, not dev mode.
    // CI runs `npm run build` immediately before `playwright test`, so dist/ is
    // fresh. `--port` matches baseURL; `--strictPort` fails fast if the
    // port is taken rather than silently picking another.
    command: `npm run preview -- --port ${port} --strictPort`,
    url: site,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
