import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest'
import type {PremiumAccess} from './premiumAuth'
const fake=vi.hoisted(()=>({
 auth:{currentUser:null as null|{uid:string;email:string;emailVerified:boolean}},
 authListener:undefined as undefined|((u:unknown)=>void),
 grantListener:undefined as undefined|((s:unknown)=>void),
 unsubscribe:vi.fn(),
 getLesson:vi.fn(),
 memoryCache:vi.fn(()=>({kind:'memory'})),
 config:vi.fn(),
}))
vi.mock('firebase/app',()=>({getApps:()=>[],initializeApp:()=>({name:'erp-premium'})}))
vi.mock('firebase/auth',()=>({initializeAuth:()=>fake.auth,browserSessionPersistence:{},browserPopupRedirectResolver:{},onIdTokenChanged:(_a:unknown,fn:(u:unknown)=>void)=>{fake.authListener=fn;return fake.unsubscribe},signOut:async()=>{fake.auth.currentUser=null;fake.authListener?.(null)}}))
vi.mock('firebase/firestore',()=>({initializeFirestore:(_a:unknown,options:unknown)=>{fake.config(options);return {}},memoryLocalCache:fake.memoryCache,doc:(_db:unknown,col:string,id:string)=>({col,id}),onSnapshot:(_d:unknown,_opts:unknown,fn:(s:unknown)=>void)=>{fake.grantListener=fn;return fake.unsubscribe}}))
vi.mock('firebase/firestore/lite',()=>({getFirestore:()=>({}),doc:(_d:unknown,col:string,id:string)=>({col,id}),getDoc:fake.getLesson}))
const config={
 VITE_PREMIUM_ENABLED:'true',VITE_PREMIUM_CONTACT_EMAIL:'fixture@example.invalid',
 VITE_FIREBASE_API_KEY:'AI'+'za'+'x'.repeat(35) /* generated, intentionally invalid test fixture */,VITE_FIREBASE_AUTH_DOMAIN:'demo-erp.firebaseapp.com',
 VITE_FIREBASE_PROJECT_ID:'demo-erp',VITE_FIREBASE_APP_ID:'1:123456:web:aabb12345',
}
let online:{onLine:boolean}
const identity={uid:'fixture',email:'fixture@example.invalid',emailVerified:true}
const snapshot=(active:boolean,fromCache=false)=>({exists:()=>true,data:()=>({active,email:identity.email}),metadata:{fromCache,hasPendingWrites:false}})
async function activate(){
 const service=await import('./premiumAuth')
 let access:PremiumAccess={status:'disabled'}
 const stop=service.observePremiumAccess(s=>access=s)
 await vi.waitFor(()=>expect(fake.authListener).toBeTypeOf('function'))
 fake.auth.currentUser=identity;fake.authListener?.(identity)
 await vi.waitFor(()=>expect(fake.grantListener).toBeTypeOf('function'))
 fake.grantListener?.(snapshot(true))
 await vi.waitFor(()=>expect(access.status).toBe('active'))
 return {service,stop,get:()=>access}
}
beforeEach(()=>{vi.unstubAllEnvs();vi.resetModules();vi.clearAllMocks();for(const [k,v] of Object.entries(config))vi.stubEnv(k,v);fake.auth.currentUser=null;fake.authListener=undefined;fake.grantListener=undefined;fake.getLesson.mockReset();online={onLine:true};vi.stubGlobal('window',new EventTarget());vi.stubGlobal('navigator',online)})
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()})
describe('actual premium client state with isolated Firebase transport mocks',()=>{
 it('revocation after a successful read denies reopen and invalidates an in-flight document',async()=>{
   const {service,get,stop}=await activate()
   expect(fake.memoryCache).toHaveBeenCalledTimes(1)
   expect(fake.config).toHaveBeenCalledWith({localCache:{kind:'memory'}})
   fake.getLesson.mockResolvedValueOnce({exists:()=>true,data:()=>({synthetic:'read'})})
   expect(await service.getPremiumLesson('sap-solution-final')).toEqual({synthetic:'read'})
   let resolve!:(v:unknown)=>void
   fake.getLesson.mockReturnValueOnce(new Promise(r=>resolve=r))
   const pending=service.getPremiumLesson('sap-solution-final')
   const rejected=expect(pending).rejects.toThrow('premium-access-required')
   await vi.waitFor(()=>expect(fake.getLesson).toHaveBeenCalledTimes(2))
   fake.grantListener?.(snapshot(false))
   expect(get().status).toBe('pending')
   resolve({exists:()=>true,data:()=>({synthetic:'stale'})})
   await rejected
   await expect(service.getPremiumLesson('sap-solution-final')).rejects.toThrow('premium-access-required')
   expect(fake.getLesson).toHaveBeenCalledTimes(2)
   stop()
 })
 it('cached grant and offline status fail closed; old subscription callbacks do not restore access',async()=>{
   const {service,get,stop}=await activate()
   const previous=fake.grantListener
   previous?.(snapshot(true,true))
   expect(get().status).toBe('error')
   await expect(service.getPremiumLesson('sap-solution-final')).rejects.toThrow('premium-access-required')
   previous?.(snapshot(true))
   expect(get().status).toBe('active')
   online.onLine=false;window.dispatchEvent(new Event('offline'))
   expect(get().status).toBe('error')
   previous?.(snapshot(true))
   expect(get().status).toBe('error')
   await expect(service.getPremiumLesson('sap-solution-final')).rejects.toThrow('premium-access-required')
   expect(fake.getLesson).not.toHaveBeenCalled()
   stop()
 })
})
