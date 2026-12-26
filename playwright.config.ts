import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:4327' },
  projects: [{ name: 'handy', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run preview -- --port 4327 --strictPort',
    url: 'http://localhost:4327',
    reuseExistingServer: false,
  },
});
