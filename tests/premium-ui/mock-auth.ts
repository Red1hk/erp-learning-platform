// Test-only adapter; normal vite.config.ts never imports it.
import type { PremiumAccess } from '../../src/lib/premiumAuth'
import {premiumCatalog} from '../../src/content/premium-catalog'
export const premiumEnabled=true
export const premiumContactEmail='fixture@example.invalid'
let state:PremiumAccess={status:'signed-out'}
const user={email:'learner@example.invalid',uid:'fixture-learner',emailVerified:true}
const listeners=new Set<(value:PremiumAccess)=>void>()
function emit(next:PremiumAccess){state=next;for(const listener of listeners)listener(next)}
window.addEventListener('erp-fixture-grant',()=>emit({status:'active',user}))
window.addEventListener('erp-fixture-revoke',()=>emit({status:'pending',user}))
export function observePremiumAccess(listener:(value:PremiumAccess)=>void){listeners.add(listener);listener(state);return ()=>listeners.delete(listener)}
export async function signInPremium(){emit({status:'pending',user})}
export async function signOutPremium(){emit({status:'signed-out'})}
export async function getPremiumLesson(id:string):Promise<unknown>{
 if(state.status!=='active')throw Error('fixture-denied')
 const entry=premiumCatalog.find(x=>x.id===id)
 if(!entry)throw Error('fixture-missing')
 const t=(x:string)=>({en:x,fr:x+' (FR)'})
 const step={title:t('Fixture step'),action:t('Synthetic protected action marker'),why:t('Fixture reason'),expected:t('Fixture expected outcome'),check:t('Fixture check')}
 return {...entry,scenario:t('Synthetic protected scenario'),prerequisites:[t('Fixture prerequisite')],steps:[step,{...step,title:t('Second fixture step')}],troubleshooting:[{question:t('Fixture question'),answer:t('Fixture answer')}],sources:[{title:'Fixture source',url:'https://example.invalid/',scope:t('Fixture scope')}],...(entry.kind==='advanced'?{practice:{title:t('Synthetic configuration lab'),description:t('Set the two controls'),outcome:t('Synthetic correct configuration outcome'),fields:[{id:'flag',label:t('Fixture flag'),type:'toggle',initial:false,expected:true,hint:t('Enable the flag')},{id:'mode',label:t('Fixture mode'),type:'select',initial:'a',expected:'b',options:[{value:'a',label:t('Option A')},{value:'b',label:t('Option B')}],hint:t('Choose B')}]}}:{})}
}
