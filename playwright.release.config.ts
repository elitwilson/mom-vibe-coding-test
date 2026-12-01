import { defineConfig, devices } from '@playwright/test';

// Capture and print only, against an existing dist/. `pnpm release` runs this after the build.
export default defineConfig({
  testDir: 'e2e/release',
  testMatch: '**/*.release.ts',
  workers: 1,
  forbidOnly: true,
  reporter: 'list',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], headless: true } }],
});
