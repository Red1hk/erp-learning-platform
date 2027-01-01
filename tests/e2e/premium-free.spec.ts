import {test,expect} from '@playwright/test'
test('free GitHub Pages build has no login or commercial controls and rejects premium deep links',async({page,context,baseURL})=>{
 await context.addInitScript(()=>localStorage.setItem('erp-lab-tour-v1',JSON.stringify({version:1,auto:false,seen:[]})))
 const external:string[]=[]
 const origin=new URL(baseURL!).origin
 page.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==origin)external.push(r.url())})
 await page.goto('./')
 await expect(page.getByTestId('portal-nav-odoo')).toBeVisible()
 await expect(page.getByTestId('portal-nav-premium')).toHaveCount(0)
 await page.goto('./#/premium/sap-solution-final-assessment')
 await expect(page.getByTestId('portal-platforms')).toBeVisible()
 await expect(page.getByTestId('premium-workspace')).toHaveCount(0)
 expect(external).toEqual([])
})
