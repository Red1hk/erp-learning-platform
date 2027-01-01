import { defineConfig,loadEnv } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_')
  const project=env.VITE_FIREBASE_PROJECT_ID?.trim()??''
  const authDomain=env.VITE_FIREBASE_AUTH_DOMAIN?.trim()??''
  const enabled=env.VITE_PREMIUM_ENABLED==='true'&&/^[a-z][a-z0-9-]{4,29}$/.test(project)&&authDomain===project+'.firebaseapp.com'
    && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(env.VITE_PREMIUM_CONTACT_EMAIL?.trim()??'')
    && /^AIz[a-zA-Z0-9_-]{20,90}$/.test(env.VITE_FIREBASE_API_KEY?.trim()??'')
    && /^1:\d+:web:[a-zA-Z0-9]+$/.test(env.VITE_FIREBASE_APP_ID?.trim()??'')
  return {
    base:'./',
    plugins:[
      svelte(),
      {
        name:'premium-csp',
        transformIndexHtml(html){
          // Keep GitHub Pages demo completely local. Only explicit enabling builds receive
          // the least set of Google/Firebase endpoints for OAuth and protected Firestore reads.
          if(!enabled)return html
          return html
            .replace("script-src 'self' 'wasm-unsafe-eval';","script-src 'self' 'wasm-unsafe-eval' https://apis.google.com https://www.gstatic.com;")
            .replace("connect-src 'self';","connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://apis.google.com https://"+authDomain+"; frame-src https://"+authDomain+" https://accounts.google.com;")
        }
      }
    ],
    worker:{format:'es'}
  }
})
