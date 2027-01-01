import { readFile } from 'node:fs/promises'
import { initializeTestEnvironment,assertSucceeds,assertFails } from '@firebase/rules-unit-testing'
import { doc,collection,getDoc,getDocs,setDoc,deleteDoc,updateDoc,Timestamp } from 'firebase/firestore'

if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('Local Firestore emulator required')
const projectId='demo-erp-premium-rules'
const env=await initializeTestEnvironment({projectId,firestore:{rules:await readFile('firestore.rules','utf8')}})
const identity=(uid,email,verified=true,provider='google.com')=>env.authenticatedContext(uid,{email,email_verified:verified,firebase:{sign_in_provider:provider,identities:{[provider]:[email]}}}).firestore()
const lesson=db=>doc(db,'premiumLessons','fake-lesson')
const grant=(db,uid)=>doc(db,'entitlements',uid)
let count=0
async function allowed(label,task){await assertSucceeds(task);console.log('PASS allowed:',label);count++}
async function denied(label,task){await assertFails(task);console.log('PASS denied:',label);count++}
try{
 await env.clearFirestore()
 await env.withSecurityRulesDisabled(async c=>{
   const db=c.firestore()
   await setDoc(lesson(db),{content:'synthetic fixture, not a paid lesson'})
   await setDoc(grant(db,'active'),{active:true,email:'active@example.com',expiresAt:null})
   await setDoc(grant(db,'future'),{active:true,email:'future@example.com',expiresAt:Timestamp.fromMillis(Date.now()+60_000)})
   await setDoc(grant(db,'expired'),{active:true,email:'expired@example.com',expiresAt:Timestamp.fromMillis(Date.now()-60_000)})
   await setDoc(grant(db,'revoked'),{active:false,email:'revoked@example.com'})
   await setDoc(grant(db,'mismatch'),{active:true,email:'wrong@example.com'})
   await setDoc(grant(db,'malformed'),{active:true,email:'malformed@example.com',expiresAt:'tomorrow'})
   await setDoc(doc(db,'misc','unlisted'),{data:'deny this'})
 })
 const anon=env.unauthenticatedContext().firestore()
 const active=identity('active','active@example.com')
 const pending=identity('pending','pending@example.com')
 await denied('anonymous lesson read',getDoc(lesson(anon)))
 await denied('pending lesson read',getDoc(lesson(pending)))
 await allowed('pending own entitlement status (missing doc)',getDoc(grant(pending,'pending')))
 await denied('pending other entitlement',getDoc(grant(pending,'active')))
 await allowed('active, verified Google UID-email matching',getDoc(lesson(active)))
 await allowed('active own entitlement',getDoc(grant(active,'active')))
 await allowed('future expiration',getDoc(lesson(identity('future','future@example.com'))))
 await denied('expired entitlement',getDoc(lesson(identity('expired','expired@example.com'))))
 await denied('revoked entitlement',getDoc(lesson(identity('revoked','revoked@example.com'))))
 await denied('wrong grant email',getDoc(lesson(identity('mismatch','mismatch@example.com'))))
 await denied('malformed expiry',getDoc(lesson(identity('malformed','malformed@example.com'))))
 await denied('unverified Google',getDoc(lesson(identity('active','active@example.com',false))))
 await denied('verified wrong provider',getDoc(lesson(identity('active','active@example.com',true,'password'))))
 await denied('active reads other entitlement',getDoc(grant(active,'future')))
 await denied('active lists grants',getDocs(collection(active,'entitlements')))
 await denied('active lists protected lessons',getDocs(collection(active,'premiumLessons')))
 await denied('active cannot write protected lessons',setDoc(lesson(active),{content:'tampered'}))
 await denied('active cannot delete protected lesson',deleteDoc(lesson(active)))
 await denied('pending cannot grant itself',setDoc(grant(pending,'pending'),{active:true,email:'pending@example.com'}))
 await denied('active cannot change own grant',updateDoc(grant(active,'active'),{expiresAt:null}))
 await denied('active cannot delete own grant',deleteDoc(grant(active,'active')))
 await denied('default deny',getDoc(doc(active,'misc','unlisted')))
 await env.withSecurityRulesDisabled(async c=>updateDoc(grant(c.firestore(),'active'),{active:false}))
 await denied('revocation affects subsequent read',getDoc(lesson(active)))
 console.log(`All ${count} real Firestore rules checks passed.`)
} finally {await env.cleanup()}
