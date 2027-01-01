import { guideGroups } from '../../src/content/portal-guide'
import { revealMission } from './curriculum-helpers'
import { expect, test, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

type ProductionApp = 'manufacturing' | 'quality' | 'maintenance' | 'inventory'
type ProductionRole = 'manufacturer' | 'warehouse' | 'quality-inspector' | 'maintenance-technician'
const outside = new WeakMap<Page,string[]>()
const errors = new WeakMap<Page,string[]>()

test.beforeEach(async ({page,context,baseURL})=>{
  const blocked:string[]=[], uncaught:string[]=[]
  outside.set(page,blocked);errors.set(page,uncaught)
  const origin=new URL(baseURL!).origin
  page.on('pageerror',error=>uncaught.push(error.message))
  page.on('console',message=>{if(message.type()==='error'&&/content security policy|CSP violation/i.test(message.text()))uncaught.push(message.text())})
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin===origin||url.protocol==='blob:'||url.protocol==='data:')return route.continue()
    blocked.push(url.href);await route.abort('blockedbyclient')
  })
  // These are existing business workflows, not onboarding tests.
  // Disable only automatic onboarding in this isolated browser context.
  await context.addInitScript(() => {
    if (!localStorage.getItem('erp-lab-tour-v1')) {
      localStorage.setItem('erp-lab-tour-v1', JSON.stringify({version:1,auto:false,seen:[]}));
    }
  });
  await page.goto('./#/catalog')
})
test.afterEach(async ({page})=>{
  expect(outside.get(page),'no outside runtime requests').toEqual([])
  expect(errors.get(page),'no uncaught application or CSP errors').toEqual([])
})

async function capture(page:Page,name:string){
  const dir=process.env.ERP_QA_SCREENSHOTS
  if(dir){await mkdir(dir,{recursive:true});await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'})}
}
const field=(page:Page,key:string)=>page.getByTestId('field-'+key)
const state=(page:Page,key:string)=>page.getByTestId('state-'+key)
const button=(page:Page,action:string)=>page.getByTestId('action-'+action)
async function role(page:Page,value:ProductionRole){await page.getByTestId('role-select').selectOption(value)}
async function openApp(page:Page,app:ProductionApp){
  await page.getByTestId('nav-apps').click()
  await page.getByTestId('app-'+app).click()
}
async function openDocument(page:Page,app:ProductionApp,nav:string,record:string){
  await openApp(page,app)
  await page.getByTestId('nav-'+nav).click()
  await page.getByTestId('record-'+record).click()
}
const order=(page:Page)=>openDocument(page,'manufacturing','mrp-orders','mrp-order')
const bom=(page:Page)=>openDocument(page,'manufacturing','mrp-bom','mrp-bom')
const work=(page:Page)=>openDocument(page,'manufacturing','mrp-work-orders','mrp-work-order')
const quality=(page:Page)=>openDocument(page,'quality','quality-checks','quality-check')
async function maintenance(page:Page){
  await openApp(page,'maintenance')
  await page.getByTestId('nav-maintenance-requests').click()
  const request=page.getByTestId('record-maintenance-request')
  if(await request.count()) await request.click()
}
async function inventory(page:Page){
  await openApp(page,'inventory')
  await page.getByTestId('nav-production-stock').click()
}
async function action(page:Page,name:string){await button(page,name).click()}
async function guardedAction(page:Page,name:string,reason:RegExp){
  const control=button(page,name)
  // An unavailable business action can be disabled or omitted. If offered,
  // the attempted command must produce actionable denial, not mutate state.
  if(await control.count()&&await control.isEnabled()){
    await control.click()
    await expect(page.getByTestId('feedback')).toContainText(reason)
  }
}
async function checkStock(page:Page,expected:Record<string,number>){
  await inventory(page)
  for(const [key,value] of Object.entries(expected))
    await expect(state(page,key)).toHaveText(String(value))
}
async function complete(page:Page,criterionCount:number,language:'en'|'fr'='en'){
  const progress=page.getByRole('progressbar',{name:language==='fr'?'Critères satisfaits':'Criteria met'})
  await expect(progress).toHaveAttribute('max',String(criterionCount))
  await expect(progress).toHaveAttribute('value',String(criterionCount))
  await page.getByTestId('check-work').click()
  await expect(page.getByTestId('lesson-completed')).toContainText(language==='fr'?'Mission terminée !':'Mission complete!')
  await expect(page.getByTestId('lesson-completed')).toBeVisible()
}
async function saveRecipe(page:Page){
  await bom(page)
  await field(page,'mrpBomPanels').fill('2')
  await field(page,'mrpBomHardware').fill('4')
  await action(page,'mrpSaveBom')
  await expect(field(page,'mrpBomPanels')).toHaveValue('2')
  await expect(field(page,'mrpBomHardware')).toHaveValue('4')
}
async function editOrder(page:Page,quantity:number){
  await field(page,'mrpOrderQuantity').fill(String(quantity))
  await action(page,'mrpEditOrder')
}
async function finishWork(page:Page){
  await work(page);await action(page,'mrpStartWork');await action(page,'mrpCompleteWork')
}
async function manufacture(page:Page,quantity:number){
  await saveRecipe(page);await order(page);await editOrder(page,quantity);await action(page,'mrpConfirmOrder')
  await role(page,'warehouse');await action(page,'mrpReserveComponents');await role(page,'manufacturer')
}

test('Manufacturing: validates recipe, rejects insufficient or unauthorized reservation, consumes components once and posts exactly three finished desks',async ({page})=>{
  await (await revealMission(page,'mrp-manufacture')).click()
  await order(page)
  await guardedAction(page,'mrpConfirmOrder',/bill of materials|BoM/i)
  await expect(state(page,'mrpOrderStatus')).toContainText(/draft/i)
  await bom(page)
  await field(page,'mrpBomPanels').fill('1')
  await field(page,'mrpBomHardware').fill('4')
  await guardedAction(page,'mrpSaveBom',/two panels|recipe|bill of materials/i)
  await field(page,'mrpBomPanels').fill('2')
  await action(page,'mrpSaveBom')
  await expect(field(page,'mrpBomPanels')).toHaveValue('2')
  await expect(field(page,'mrpBomHardware')).toHaveValue('4')
  await order(page)
  await editOrder(page,7)
  await expect(state(page,'mrpPanelsRequired')).toHaveText('14')
  await expect(state(page,'mrpHardwareRequired')).toHaveText('28')
  await action(page,'mrpConfirmOrder')
  await guardedAction(page,'mrpReserveComponents',/Warehouse operator/i)
  await role(page,'warehouse')
  await action(page,'mrpReserveComponents')
  await expect(page.getByTestId('feedback')).toContainText(/not enough components/i)
  await checkStock(page,{mrpPanelsStock:10,mrpHardwareStock:24,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:0,mrpHardwareConsumed:0,mrpFinishedStock:0})
  await role(page,'manufacturer')
  await order(page);await editOrder(page,3)
  await role(page,'warehouse');await action(page,'mrpReserveComponents')
  await guardedAction(page,'mrpReserveComponents',/confirm|reserved/i)
  await checkStock(page,{mrpPanelsStock:10,mrpHardwareStock:24,mrpPanelsReserved:6,mrpHardwareReserved:12,mrpPanelsConsumed:0,mrpHardwareConsumed:0,mrpFinishedStock:0})
  await role(page,'manufacturer');await finishWork(page)
  await guardedAction(page,'mrpCompleteWork',/start|completed/i)
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:12,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:6,mrpHardwareConsumed:12,mrpFinishedStock:0})
  await order(page)
  await action(page,'mrpMarkDone')
  await guardedAction(page,'mrpMarkDone',/complete|done/i)
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:12,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:6,mrpHardwareConsumed:12,mrpFinishedStock:3})
  await capture(page,'production-stock-three')
  await complete(page,11)
})

test('Quality: a defective batch cannot pass or post finished goods until failed inspection, rework and a successful recheck',async ({page})=>{
  await (await revealMission(page,'quality-rework')).click()
  await quality(page)
  await guardedAction(page,'mrpRecordQuality-pass',/loose fitting|fail/i)
  await expect(state(page,'mrpQualityStatus')).toContainText(/pending|to do|to check/i)
  await action(page,'mrpRecordQuality-fail')
  await expect(state(page,'mrpQualityStatus')).toContainText(/failed/i)
  await capture(page,'production-quality-failed')
  await role(page,'manufacturer');await order(page)
  await guardedAction(page,'mrpMarkDone',/quality|inspection/i)
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:12,mrpPanelsConsumed:4,mrpHardwareConsumed:8,mrpFinishedStock:0})
  await order(page);await action(page,'mrpRework')
  await role(page,'quality-inspector');await quality(page)
  await guardedAction(page,'mrpRecordQuality-fail',/secure|pass/i)
  await action(page,'mrpRecordQuality-pass')
  await expect(state(page,'mrpQualityStatus')).toContainText(/passed/i)
  await role(page,'manufacturer');await order(page);await action(page,'mrpMarkDone')
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:12,mrpPanelsConsumed:4,mrpHardwareConsumed:8,mrpFinishedStock:2})
  await complete(page,9)
})

test('Maintenance: a faulty work center blocks work, corrective repair has distinct request/repair/completion states, then production resumes',async ({page})=>{
  await (await revealMission(page,'maintenance-recovery')).click()
  await work(page)
  await guardedAction(page,'mrpStartWork',/unavailable|maintenance/i)
  await expect(state(page,'mrpEquipmentStatus')).toContainText(/fault|out of service/i)
  await maintenance(page);await action(page,'mrpRequestMaintenance')
  await expect(state(page,'mrpMaintenanceStatus')).toContainText(/requested|new/i)
  await guardedAction(page,'mrpStartMaintenance',/Maintenance technician/i)
  await role(page,'maintenance-technician')
  await guardedAction(page,'mrpCompleteMaintenance',/start|repair/i)
  await action(page,'mrpStartMaintenance')
  await expect(state(page,'mrpMaintenanceStatus')).toContainText(/progress/i)
  await capture(page,'production-maintenance-repair')
  await action(page,'mrpCompleteMaintenance')
  await expect(state(page,'mrpEquipmentStatus')).toContainText(/ready|available/i)
  await role(page,'manufacturer');await finishWork(page)
  await order(page);await action(page,'mrpMarkDone')
  await checkStock(page,{mrpPanelsStock:2,mrpHardwareStock:4,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:6,mrpHardwareConsumed:12,mrpFinishedStock:3})
  await complete(page,10)
})

test('Integrated production: independent challenge uses shared MRP, Quality, Maintenance and Inventory state, persists outcomes, and exports actual inventory after reload',async ({page})=>{
  await (await revealMission(page,'production-capstone')).click()
  await expect(page.getByTestId('guided-steps')).not.toBeVisible()
  await manufacture(page,4)
  await checkStock(page,{mrpPanelsStock:12,mrpHardwareStock:20,mrpPanelsReserved:8,mrpHardwareReserved:16,mrpPanelsConsumed:0,mrpHardwareConsumed:0,mrpFinishedStock:0})
  await maintenance(page);await action(page,'mrpRequestMaintenance')
  await role(page,'maintenance-technician');await action(page,'mrpStartMaintenance');await action(page,'mrpCompleteMaintenance')
  await role(page,'manufacturer');await finishWork(page)
  await role(page,'quality-inspector');await quality(page);await action(page,'mrpRecordQuality-fail')
  await role(page,'manufacturer');await order(page)
  await guardedAction(page,'mrpMarkDone',/quality|inspection/i)
  await capture(page,'production-capstone-hold')
  // Continue the actual business workflow on a narrow French/dark viewport,
  // not just a static mobile preview of an already-completed order.
  await page.getByTestId('workspace-language-select').selectOption('fr')
  await page.getByTestId('workspace-theme-select').selectOption('dark')
  await page.setViewportSize({width:390,height:844})
  await expect(page.locator('html')).toHaveAttribute('lang','fr')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
  await action(page,'mrpRework')
  await role(page,'quality-inspector');await quality(page)
  await expect(page.getByTestId('mrp-inspection-observation')).toContainText(/fixations.*solides/i)
  await capture(page,'production-capstone-mobile-recheck-fr-dark')
  await action(page,'mrpRecordQuality-pass')
  await role(page,'manufacturer');await order(page);await action(page,'mrpMarkDone')
  await guardedAction(page,'mrpMarkDone',/terminer|fabrication|clôtur/i)
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:4,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:8,mrpHardwareConsumed:16,mrpFinishedStock:4})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
  await capture(page,'production-capstone-mobile-fr-dark')
  await complete(page,16,'fr')
  await page.reload()
  await expect(page.getByTestId('lesson-completed')).toContainText('Mission terminée')
  await checkStock(page,{mrpPanelsStock:4,mrpHardwareStock:4,mrpFinishedStock:4})
  await page.getByRole('button',{name:'Ma progression',exact:true}).first().click()
  await expect(page).toHaveURL(/#\/progress$/)
  const downloading=page.waitForEvent('download')
  await page.getByTestId('export-progress').click()
  const path=await (await downloading).path()
  expect(path).toBeTruthy()
  const data=JSON.parse(await readFile(path!,'utf8'))
  const record=data.records.find((r:{lessonId:string;mode:string})=>r.lessonId==='production-capstone'&&r.mode==='challenge')
  expect(record).toMatchObject({completed:true,state:{mrpOrderQuantity:4,mrpBomPanels:2,mrpBomHardware:4,mrpOrderStatus:'done',mrpPanelsStock:4,mrpHardwareStock:4,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:8,mrpHardwareConsumed:16,mrpFinishedStock:4,mrpQualityStatus:'passed',mrpQualityFailures:1,mrpReworkCount:1,mrpEquipmentStatus:'ready',mrpMaintenanceStatus:'done'}})
  expect(data.records).toHaveLength(1) // This browser started with just the production case, not other simulated company histories.
})

test('Polished learning shell: module filter and guide navigation work, and functional backup is before mission history',async ({page})=>{
  await page.setViewportSize({width:1280,height:720})
  const catalog=page.getByTestId('functional-catalog')
  const filter=page.getByTestId('module-filter')
  await expect(catalog).toContainText(/10 modules/)
  await expect(catalog.locator('[data-testid^="lesson-"]')).toHaveCount(16)
  await filter.focus()
  await expect(filter).toBeFocused()
  await filter.selectOption('manufacturing')
  await expect(page.getByTestId('module-section-manufacturing')).toBeVisible()
  await expect(page.getByTestId('module-section-crm')).toHaveCount(0)
  await expect(catalog.locator('[data-testid^="lesson-"]')).toHaveCount(1)
  await expect(page.getByTestId('catalog-results')).toContainText('1/16')
  await expect(page.getByTestId('lesson-mrp-manufacture')).toBeVisible()
  const qualityFilter=page.getByTestId('module-nav-quality')
  await qualityFilter.focus()
  await expect(qualityFilter).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(filter).toHaveValue('quality')
  await expect(page.getByTestId('lesson-quality-rework')).toBeVisible()
  await expect(page.getByTestId('lesson-mrp-manufacture')).toHaveCount(0)
  await page.getByTestId('catalog-clear').click()
  await expect(catalog.locator('[data-testid^="lesson-"]')).toHaveCount(16)
  await capture(page,'production-catalog-polished')
  await page.goto('./#/progress')
  await expect(page.getByRole('heading',{name:'Mission history'})).toBeVisible()
  await expect(page.getByTestId('export-progress')).toBeVisible()
  await expect(page.getByRole('button',{name:'Import progress',exact:true})).toBeVisible()
  await expect(page.getByRole('progressbar',{name:'Overall progress'})).toHaveAttribute('max','16')
  const exportPosition=await page.getByTestId('export-progress').evaluate(node=>node.getBoundingClientRect().top)
  const historyPosition=await page.getByRole('heading',{name:'Mission history'}).evaluate(node=>node.getBoundingClientRect().top)
  expect(exportPosition).toBeLessThan(historyPosition)
  expect(exportPosition).toBeLessThan(720)
  await capture(page,'production-progress-polished')
  await page.getByTestId('portal-nav-guide').click()
  await expect(page.getByRole('progressbar',{name:'Guide position'})).toHaveAttribute('max',String(guideGroups.flatMap(group=>group.bricks).length))
  for(const [id,control] of [['manufacturing','Check Availability'],['quality','Fail'],['maintenance','Mark Repaired'],['production-capstone','Assessment criteria']]){
    const target=page.getByTestId('guide-brick-'+id)
    await expect(target).toHaveCount(1)
    await target.focus();await page.keyboard.press('Enter')
    await expect(target).toHaveAttribute('aria-current','step')
    await expect(page.getByTestId('guide-callout')).toBeVisible()
    await expect(page.getByTestId('guide-highlight')).toContainText(control)
    await expect(page.getByTestId('guide-callout')).toHaveCount(1)
    await expect(page.getByTestId('guide-highlight')).toHaveCount(1)
  }
  await capture(page,'production-guide-polished')
  await page.setViewportSize({width:390,height:844})
  const topic=page.getByRole('combobox',{name:'Guide topic'})
  await topic.selectOption('quality')
  await expect(page.getByTestId('guide-brick-quality')).toHaveAttribute('aria-current','step')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
  await capture(page,'production-guide-mobile')
})
