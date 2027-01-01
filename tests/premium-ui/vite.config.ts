import {defineConfig} from 'vite'
import {svelte} from '@sveltejs/vite-plugin-svelte'
import {fileURLToPath} from 'node:url'
export default defineConfig({
 base:'./',
 resolve:{alias:[{find:/^.*\/lib\/premiumAuth$/,replacement:fileURLToPath(new URL('./mock-auth.ts',import.meta.url))}]},
 plugins:[svelte()],
 worker:{format:'es'},
 build:{outDir:'dist-premium-ui-fixture'}
})
