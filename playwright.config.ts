import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir:'./tests/browser',
  use:{ baseURL:'http://localhost:4173', viewport:{width:360,height:640}, isMobile:true, hasTouch:true, deviceScaleFactor:2, ...(process.env.PLAYWRIGHT_BROWSER_CHANNEL ? { channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL } : {}) },
  webServer:{ command:'npm run build && npm run preview -- --strictPort', url:'http://localhost:4173', reuseExistingServer:false },
})


