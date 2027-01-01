/** Premium authorization is enforced by Firestore rules, not the client view. */
import type { FirebaseOptions } from 'firebase/app'
import type { Auth, User } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'
import type { Firestore as LiteFirestore } from 'firebase/firestore/lite'

export type PremiumUser = { uid:string; email:string; emailVerified:boolean }
export type PremiumAccess = {
  status:'disabled'|'loading'|'signed-out'|'pending'|'active'|'error'
  user?: PremiumUser
  error?: string
  expiresAt?: number
}
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
export const premiumContactEmail = import.meta.env.VITE_PREMIUM_CONTACT_EMAIL?.trim() ?? ''
const config:FirebaseOptions={
 apiKey:import.meta.env.VITE_FIREBASE_API_KEY?.trim(),
 authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim(),
 projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim(),
 appId:import.meta.env.VITE_FIREBASE_APP_ID?.trim(),
 messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim(),
}
export const premiumEnabled=import.meta.env.VITE_PREMIUM_ENABLED==='true' &&
 emailPattern.test(premiumContactEmail) &&
 Boolean(config.apiKey&&/^AIz[a-zA-Z0-9_-]{20,90}$/.test(config.apiKey)&&
 config.projectId&&/^[a-z][a-z0-9-]{4,29}$/.test(config.projectId)&&
 config.authDomain===config.projectId+'.firebaseapp.com'&&
 config.appId&&/^1:\d+:web:[a-zA-Z0-9]+$/.test(config.appId))

let state:PremiumAccess={status:premiumEnabled?'loading':'disabled'}
const listeners=new Set<(value:PremiumAccess)=>void>()
let epoch=0, userGeneration=0
let expiryTimer:ReturnType<typeof setTimeout>|undefined
let unsubscribeEntitlement:(()=>void)|undefined
let unsubscribeAuth:(()=>void)|undefined
let session:Promise<{auth:Auth;db:Firestore;lessons:LiteFirestore}>|undefined
let started=false
function emit(next:PremiumAccess){
  // Epoch invalidates in-flight content reads, even if the same UID signs in again.
  if(state.status!==next.status || state.user?.uid!==next.user?.uid || state.expiresAt!==next.expiresAt)epoch++
  state=next
  for(const listener of listeners)listener({...next})
}
function stopEntitlement(){
  userGeneration++
  unsubscribeEntitlement?.()
  unsubscribeEntitlement=undefined
  if(expiryTimer!==undefined)clearTimeout(expiryTimer)
  expiryTimer=undefined
}
function safeUser(u:User):PremiumUser{return {uid:u.uid,email:u.email??'',emailVerified:u.emailVerified}}
async function initialize(){
  if(!premiumEnabled)throw new Error('premium-disabled')
  if(!session)session=(async()=>{
    const [appMod,authMod,firestoreMod,liteMod]=await Promise.all([
      import('firebase/app'),import('firebase/auth'),import('firebase/firestore'),import('firebase/firestore/lite')
    ])
    const app=appMod.getApps().find(item=>item.name==='erp-premium')??appMod.initializeApp(config,'erp-premium')
    const auth=authMod.initializeAuth(app,{
      persistence:authMod.browserSessionPersistence,
      popupRedirectResolver:authMod.browserPopupRedirectResolver
    })
    // Local memory only for entitlement snapshots. Private lessons use Lite, whose reads
    // contact the server and cannot return a cached document.
    return {auth,db:firestoreMod.initializeFirestore(app,{localCache:firestoreMod.memoryLocalCache()}),lessons:liteMod.getFirestore(app)}
  })().catch(e=>{session=undefined;throw e})
  return session
}
function scheduleExpiry(user:PremiumUser,expiresAt:number,generation:number){
  if(expiryTimer!==undefined)clearTimeout(expiryTimer)
  const left=expiresAt-Date.now()
  if(left<=0){if(generation===userGeneration)emit({status:'pending',user});return}
  expiryTimer=setTimeout(()=>{
    if(generation===userGeneration)scheduleExpiry(user,expiresAt,generation)
  },Math.min(left,2147483647))
}
async function watchUser(u:User|null){
  stopEntitlement()
  const generation=userGeneration
  if(!u){emit({status:'signed-out'});return}
  const user=safeUser(u)
  if(!user.emailVerified||!emailPattern.test(user.email)){emit({status:'pending',user});return}
  emit({status:'loading',user})
  try{
    const {db}=await initialize()
    const {doc,onSnapshot}=await import('firebase/firestore')
    if(generation!==userGeneration)return
    unsubscribeEntitlement=onSnapshot(doc(db,'entitlements',user.uid),{includeMetadataChanges:true},snapshot=>{
      if(generation!==userGeneration)return
      if(expiryTimer!==undefined)clearTimeout(expiryTimer)
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites || (typeof navigator!=='undefined'&&!navigator.onLine)){
        emit({status:'error',user,error:'authorization-unavailable'});return
      }
      const d=snapshot.data()
      const raw=d?.expiresAt
      const expiresAt=raw==null?undefined:typeof raw?.toMillis==='function'?raw.toMillis():NaN
      if(!snapshot.exists()||d?.active!==true||d.email!==user.email||(expiresAt!==undefined&&(!Number.isFinite(expiresAt)||expiresAt<=Date.now()))){
        emit({status:'pending',user});return
      }
      emit({status:'active',user,...(expiresAt!==undefined?{expiresAt}:{})})
      if(expiresAt!==undefined)scheduleExpiry(user,expiresAt,generation)
    },()=>{
      if(generation===userGeneration)emit({status:'error',user,error:'authorization-unavailable'})
    })
  }catch{if(generation===userGeneration)emit({status:'error',user,error:'authorization-unavailable'})}
}
async function start(){
  if(!premiumEnabled||started)return
  started=true
  try{
    const {auth}=await initialize()
    const {onIdTokenChanged}=await import('firebase/auth')
    unsubscribeAuth=onIdTokenChanged(auth,u=>void watchUser(u),()=>emit({status:'error',error:'authorization-unavailable'}))
    window.addEventListener('offline',()=>{
      stopEntitlement()
      if(auth.currentUser)emit({status:'error',user:safeUser(auth.currentUser),error:'authorization-unavailable'})
    })
    window.addEventListener('online',()=>void watchUser(auth.currentUser))
  }catch{started=false;emit({status:'error',error:'authorization-unavailable'})}
}
export function observePremiumAccess(listener:(value:PremiumAccess)=>void):()=>void{
  listeners.add(listener);listener({...state})
  void start()
  return ()=>listeners.delete(listener)
}
export async function signInPremium():Promise<void>{
  const {auth}=await initialize()
  const {GoogleAuthProvider,signInWithPopup}=await import('firebase/auth')
  const provider=new GoogleAuthProvider()
  provider.setCustomParameters({prompt:'select_account'})
  await signInWithPopup(auth,provider)
  await start()
}
export async function signOutPremium():Promise<void>{
  if(!premiumEnabled)return
  stopEntitlement()
  emit({status:'signed-out'})
  try{const {auth}=await initialize();const {signOut}=await import('firebase/auth');await signOut(auth)}
  catch{emit({status:'error',error:'authorization-unavailable'});throw new Error('sign-out-failed')}
}
export async function getPremiumLesson(id:string):Promise<unknown>{
  if(!premiumEnabled||!/^[a-z][a-z0-9-]{0,79}$/.test(id))throw new Error('premium-disabled')
  const current=state.user
  const generation=epoch
  if(state.status!=='active'||!current||state.expiresAt!==undefined&&state.expiresAt<=Date.now())throw new Error('premium-access-required')
  const {auth,lessons}=await initialize()
  const {doc,getDoc}=await import('firebase/firestore/lite')
  if(auth.currentUser?.uid!==current.uid)throw new Error('premium-access-required')
  let snapshot
  try{snapshot=await getDoc(doc(lessons,'premiumLessons',id))}
  catch{throw new Error('premium-lesson-unavailable')}
  if(epoch!==generation||state.status!=='active'||auth.currentUser?.uid!==current.uid||
    (state.expiresAt!==undefined&&state.expiresAt<=Date.now())||
    (typeof navigator!=='undefined'&&!navigator.onLine))throw new Error('premium-access-required')
  if(!snapshot.exists())throw new Error('premium-lesson-unavailable')
  return snapshot.data()
}
