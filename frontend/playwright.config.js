import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4189'

export default defineConfig({
  testDir: './smoke',
  fullyParallel: true,
  timeout: 60_000,
  use: {
    baseURL,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    channel: process.env.FROSTGUARD_BROWSER || undefined,
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'npm run build -- --outDir node_modules/.cache/frostguard-smoke && ' +
      'npm run preview -- --host 127.0.0.1 --port 4189 --strictPort --outDir node_modules/.cache/frostguard-smoke --bypass-lock',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
