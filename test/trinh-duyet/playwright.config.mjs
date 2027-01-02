// Thử các trang bằng Chromium thật trên máy GitHub. Chạy: npx playwright test -c test/trinh-duyet
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.mjs/,
  timeout: 300_000,
  expect: { timeout: 15_000 },
  workers: 2,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: '../../bao-cao-trinh-duyet' }]],
  outputDir: '../../ket-qua-trinh-duyet',
  use: {
    baseURL: 'http://127.0.0.1:8123',
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
    launchOptions: {
      // WebGL chạy bằng phần mềm (SwiftShader) vì máy GitHub không có card đồ họa
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    },
  },
  webServer: {
    command: 'node serve.mjs',
    url: 'http://127.0.0.1:8123/index.html',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
