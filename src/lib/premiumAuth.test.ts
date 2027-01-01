import { beforeEach,describe,expect,it,vi } from 'vitest'
const config={
 VITE_PREMIUM_ENABLED:'true',
 VITE_PREMIUM_CONTACT_EMAIL:'info@example.org',
 VITE_FIREBASE_API_KEY:'AI'+'za'+'x'.repeat(35) /* generated, intentionally invalid test fixture */,
 VITE_FIREBASE_AUTH_DOMAIN:'demo-erp.firebaseapp.com',
 VITE_FIREBASE_PROJECT_ID:'demo-erp',
 VITE_FIREBASE_APP_ID:'1:123456:web:aabb12345',
}
beforeEach(()=>{vi.unstubAllEnvs();vi.resetModules();for(const [key,value] of Object.entries(config))vi.stubEnv(key,value)})
describe('premium build configuration',()=>{
 it('is disabled unless explicitly enabled and emits no active state',async()=>{
   vi.stubEnv('VITE_PREMIUM_ENABLED','false')
   const m=await import('./premiumAuth')
   expect(m.premiumEnabled).toBe(false)
   const listener=vi.fn()
   const stop=m.observePremiumAccess(listener)
   expect(listener).toHaveBeenCalledExactlyOnceWith({status:'disabled'})
   await expect(m.signInPremium()).rejects.toThrow('premium-disabled')
   await expect(m.getPremiumLesson('sap-solution-final')).rejects.toThrow('premium-disabled')
   await m.signOutPremium()
   stop()
 })
 it('requires a configured contact address and exact Firebase auth domain',async()=>{
   vi.stubEnv('VITE_PREMIUM_CONTACT_EMAIL','')
   expect((await import('./premiumAuth')).premiumEnabled).toBe(false)
   vi.resetModules();vi.stubEnv('VITE_PREMIUM_CONTACT_EMAIL',config.VITE_PREMIUM_CONTACT_EMAIL)
   vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN','other-project.firebaseapp.com')
   expect((await import('./premiumAuth')).premiumEnabled).toBe(false)
 })
 it('refuses to load a protected lesson before server authorization',async()=>{
   const m=await import('./premiumAuth')
   expect(m.premiumEnabled).toBe(true)
   await expect(m.getPremiumLesson('sap-solution-final')).rejects.toThrow('premium-access-required')
   await expect(m.getPremiumLesson('../entitlements/active')).rejects.toThrow('premium-disabled')
 })
})
