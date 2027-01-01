import {defineConfig,devices} from '@playwright/test'
export default defineConfig({testDir:'.',testMatch:'*.spec.ts',workers:1,timeout:30000,expect:{timeout:7500},outputDir:'../../test-results/premium-ui-fixture',reporter:'list',
 use:{baseURL:'http://127.0.0.1:4180/',...devices['Desktop Chrome'],locale:'en-US',...(process.env.CHROMIUM_PATH?{launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}}:{})},
 webServer:{command:'node scripts/copy-python-runtime.mjs && vite build --config tests/premium-ui/vite.config.ts && vite preview --config tests/premium-ui/vite.config.ts --host 127.0.0.1 --port 4180 --strictPort',cwd:process.cwd(),url:'http://127.0.0.1:4180/',reuseExistingServer:false,timeout:180000}})
