import { revealMission } from './curriculum-helpers'
import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lessons, referenceActions } from '../../src/content/lessons';
import { localizedLessons } from '../../src/content/lessons-fr';
import { codingTickets } from '../../src/content/coding-tickets';
import type { Action, Role } from '../../src/lib/contracts';

const lesson = (id: string) => {
  const result = lessons.find(l => l.id === id);
  if (!result) throw new Error('Missing curriculum lesson: '+id);
  return result;
};

const external = new WeakMap<Page,string[]>();
const uncaught = new WeakMap<Page,string[]>();
test.beforeEach(async ({page,context})=>{
  const blocked: string[] = [];
  external.set(page,blocked);
  const errors:string[]=[];
  uncaught.set(page,errors);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{
    if(message.type()==='error' && /content security policy|CSP violation/i.test(message.text())) errors.push(message.text());
  });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.protocol === 'http:' && url.origin === 'http://127.0.0.1:4173') return route.continue();
    if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    blocked.push(route.request().url());
    await route.abort('blockedbyclient');
  });
  // No private or account data; every test starts with an independent browser context.
  // These are existing business workflows, not onboarding tests.
  // Disable only automatic onboarding in this isolated browser context.
  await context.addInitScript(() => {
    if (!localStorage.getItem('erp-lab-tour-v1')) {
      localStorage.setItem('erp-lab-tour-v1', JSON.stringify({version:1,auto:false,seen:[]}));
    }
  });
  await page.goto('./#/catalog');
});
test.afterEach(async ({page})=>{
  expect(external.get(page) ?? [],'the lab must not use a third-party service or CDN at runtime').toEqual([]);
  expect(uncaught.get(page) ?? [],'uncaught UI error').toEqual([]);
});

async function openLesson(page:Page,id:string){
  await (await revealMission(page,id)).click();
  await expect(page.getByRole('heading',{name:lesson(id).title,exact:true})).toBeVisible();
}
type ErpApp = 'crm'|'sales'|'purchase'|'inventory'|'accounting';
type ErpMenu = 'orders'|'operations'|'customers'|'purchase-orders';
type RecordName = 'opportunity'|'quotation'|'rfq'|'delivery'|'receipt'|'invoice';

async function openApp(page:Page,app:ErpApp){
  await page.getByTestId('nav-apps').click();
  await page.getByTestId('app-'+app).click();
}
async function openMenu(page:Page,menu:ErpMenu,section:string){
  await page.getByTestId('menu-'+menu).click();
  await page.getByTestId('nav-'+section).click();
}
async function openRecord(page:Page,app:ErpApp,menu:ErpMenu,section:string,name:RecordName){
  await openApp(page,app);
  await openMenu(page,menu,section);
  await page.getByTestId('record-'+name).click();
}
async function crmRecord(page:Page){
  if(await state(page,'crmStage').isVisible()) return;
  await openApp(page,'crm');
  await page.getByTestId('nav-pipeline').click();
  await page.getByTestId('record-opportunity').click();
}
async function purchaseRecord(page:Page){
  if(await state(page,'purchaseStatus').isVisible()) return;
  await openApp(page,'purchase');
  await openMenu(page,'purchase-orders','rfqs');
  const record = page.getByTestId('record-rfq');
  if(!await record.isVisible()) await openMenu(page,'purchase-orders','purchase-orders');
  await record.click();
}
async function salesRecord(page:Page){
  if(await state(page,'quoteStatus').isVisible()) return;
  await openApp(page,'sales');
  await openMenu(page,'orders','quotations');
  const quote=page.getByTestId('record-quotation');
  if(!await quote.isVisible()) await openMenu(page,'orders','orders');
  await quote.click();
}
async function deliveryRecord(page:Page){
  if(await state(page,'delivered').isVisible() && await page.getByTestId('field-delivery').isVisible()) return;
  await openRecord(page,'inventory','operations','deliveries','delivery');
}
async function receiptRecord(page:Page){
  if(await page.getByTestId('field-replenishment').isVisible()) return;
  await openRecord(page,'inventory','operations','receipts','receipt');
}
async function invoiceRecord(page:Page){
  if(await state(page,'invoiceStatus').isVisible() && await state(page,'invoiceTotal').isVisible()) return;
  await openRecord(page,'accounting','customers','invoices','invoice');
}
async function switchRole(page:Page,role:Role) {
  await page.getByTestId('role-select').selectOption(role);
}
async function action(page:Page, name:Action['type']) {
  // Each action is offered on the corresponding ERP document, not from a
  // universal checklist. Simulated email/invoice/payment wizards are explicit.
  switch(name){
    case 'qualifyOpportunity':
    case 'createQuotationFromOpportunity':
    case 'markOpportunityWon': await crmRecord(page); break;
    case 'editPurchase':
    case 'sendRfq':
    case 'confirmPurchase': await purchaseRecord(page); break;
    case 'editQuote':
    case 'sendQuote':
    case 'approveDiscount':
    case 'confirmQuote':
    case 'createInvoice': await salesRecord(page); break;
    case 'reserveStock':
    case 'deliverStock': await deliveryRecord(page); break;
    case 'replenish': await receiptRecord(page); break;
    case 'postInvoice':
    case 'registerPayment': await invoiceRecord(page); break;
  }
  if(name==='sendRfq') await page.getByTestId('open-send-rfq').click();
  if(name==='sendQuote') await page.getByTestId('open-send').click();
  if(name==='createInvoice') await page.getByTestId('open-create-invoice').click();
  await page.getByTestId('action-'+name).click();
}
async function fill(page:Page,name:string,value:number|string){
  await page.getByTestId('field-'+name).fill(String(value));
}
async function runAction(page:Page,step:Action){
  switch(step.type){
    case 'role': await switchRole(page,step.role); break;
    case 'editPurchase':
      await purchaseRecord(page);
      if(step.supplier!==undefined) await fill(page,'purchaseSupplier',step.supplier);
      if(step.quantity!==undefined) await fill(page,'purchaseQuantity',step.quantity);
      if(step.unitPrice!==undefined) await fill(page,'purchaseUnitPrice',step.unitPrice);
      await action(page,step.type); break;
    case 'editQuote':
      await salesRecord(page);
      if(step.customer!==undefined) await fill(page,'customer', step.customer);
      if(step.quantity!==undefined) await fill(page,'quantity',step.quantity);
      if(step.unitPrice!==undefined) await fill(page,'unitPrice',step.unitPrice);
      if(step.discount!==undefined) await fill(page,'discount',step.discount);
      await action(page,step.type); break;
    case 'deliverStock':
      await deliveryRecord(page);
      await fill(page,'delivery',step.quantity);
      await action(page,step.type); break;
    case 'replenish':
      await receiptRecord(page);
      await fill(page,'replenishment',step.quantity);
      await action(page,step.type); break;
    case 'registerPayment':
      await invoiceRecord(page);
      if(!await page.getByTestId('field-payment').isVisible()) await page.getByTestId('open-payment').click();
      await fill(page,'payment',step.amount);
      await action(page,step.type); break;
    default: await action(page,step.type);
  }
}
async function capture(page:Page,name:string){
  const dir=process.env.ERP_QA_SCREENSHOTS;
  if(dir){
    await mkdir(dir,{recursive:true});
    await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'});
  }
}
function state(page:Page,key:string){return page.getByTestId('state-'+key);}
function feedback(page:Page){return page.getByTestId('feedback');}
async function actionCheck(page:Page){
  await page.getByTestId('check-work').click();
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
}
async function navigateProgress(page:Page){
  await page.getByRole('button',{name:'My progress',exact:true}).first().click();
  await expect(page.getByRole('heading',{name:'My progress',exact:true})).toBeVisible();
}
async function enterFunctional(page:Page){
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  await expect(page).toHaveURL(/#\/odoo$/);
  await page.getByTestId('start-functional').click();
  await expect(page).toHaveURL(/#\/catalog$/);
}
async function navigateCatalog(page:Page){
  if(await page.getByTestId('nav-odoo-catalog').isVisible()){
    await page.getByTestId('nav-odoo-catalog').click();
  } else if(await page.getByTestId('portal-nav-home').isVisible()){
    await page.getByTestId('portal-nav-home').click();
    await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  } else {
    await page.getByRole('button',{name:'ERP Lab home',exact:true}).click();
  }
  // The general Odoo entry point now opens the two dedicated paths.
  await expect(page).toHaveURL(/#\/(odoo|catalog)$/);
  if (new URL(page.url()).hash==='#/odoo') await page.getByTestId('start-functional').click();
  await expect(page).toHaveURL(/#\/catalog$/);
  await expect(page.getByRole('heading',{name:'Learning paths',exact:true})).toBeVisible();
}

test('catalog, simulation trust, keyboard and guided quotation outcome', async ({page})=>{
  // A user can discover and launch the first lesson without a mouse.
  const first=await revealMission(page,'quotation');
  await expect(first).toBeVisible();
  const row=page.locator('article').filter({has:first});
  await expect(row.getByText(/Salesperson/i)).toBeVisible();
  // CRM is now listed as a recommended prerequisite; direct module practice is still possible.
  await expect(row.getByText(/After.*(?:CRM|opportunity)/i)).toBeVisible();
  await expect(row.getByText(/Documentation-checked.*20\.0/i)).toBeVisible();
  await first.focus();
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:lesson('quotation').title,exact:true})).toBeVisible();
  await expect(page.getByText(/simulation/i).first()).toBeVisible();
  await expect(page.getByText(lesson('quotation').ticket,{exact:true})).toBeVisible();
  await expect(page.getByText(/20\.0.*Revision 1.*Simulation.*Documentation-checked/)).toBeVisible();
  // The initial outcome is unfinished. Check actual domain state after normal sales flow.
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  for(const step of referenceActions.quotation) await runAction(page,step);
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  await actionCheck(page);
  await expect(page.getByText(/expected/i).first()).toBeVisible();
  await expect(page.getByText(/actual/i).first()).toBeVisible();
});

test('discount approval is not possible by salesperson and manager advances the order',async ({page})=>{
  await openLesson(page,'discount-approval');
  for(const step of referenceActions['discount-approval']){
    if(step.type==='role'&&step.role==='manager') break;
    await runAction(page, step);
  }
  await expect(state(page,'quoteStatus')).toContainText(/approval/i);
  const approve=page.getByTestId('action-approveDiscount');
  // A visibly disabled or rejected action are both legitimate; neither may self-approve.
  if (await approve.count() && await approve.isEnabled()) {
    await approve.click();
    await expect(feedback(page)).toContainText(/manager/i);
  }
  await expect(state(page,'quoteStatus')).toContainText(/approval/i);
  await switchRole(page,'manager');
  await action(page,'approveDiscount');
  await expect(state(page,'quoteStatus')).toContainText(/approved/i);
  await switchRole(page,'salesperson');
  await actionCheck(page);
});

test('integrated challenge performs sales, partial shipment, backorder and invoicing with actual checks',async ({page})=>{
  await openLesson(page,'independent-challenge');
  await page.getByRole('button',{name:'Independent challenge',exact:true}).click();
  let checkedPartial=false;
  for(const step of referenceActions['independent-challenge']){
    if(step.type==='deliverStock'&&!checkedPartial) {
      // Attempt an excessive shipment before the valid one; state must be unchanged.
      await deliveryRecord(page);
      await fill(page,'delivery',step.quantity+1);
      await action(page,'deliverStock');
      await expect(feedback(page)).toContainText(/reserved/i);
      await expect(state(page,'delivered')).toContainText(/^0/);
      await expect(state(page,'stock')).toHaveText('14');
    }
    if(step.type==='registerPayment') {
      await invoiceRecord(page);
      await page.getByTestId('open-payment').click();
      await fill(page,'payment',step.amount+1);
      await action(page,'registerPayment');
      await expect(feedback(page)).toContainText(/balance/i);
      await expect(state(page,'invoiceStatus')).toContainText(/posted/i);
    }
    await runAction(page,step);
    if(step.type==='confirmQuote') await expect(state(page,'quoteStatus')).toContainText(/confirmed/i);
    if(step.type==='deliverStock'&&!checkedPartial){
      checkedPartial=true;
      await expect(state(page,'delivered')).toContainText('14');
      await expect(state(page,'stock')).toContainText('0');
    }
  }
  expect(checkedPartial).toBe(true);
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/confirmed/i);
  // Return to Inventory and then Accounting from the app switcher. The
  // separate screens must reflect the shared, persisted transaction state.
  await deliveryRecord(page);
  await expect(state(page,'delivered')).toContainText('24');
  await invoiceRecord(page);
  await expect(state(page,'invoiceStatus')).toContainText(/paid/i);
  await expect(state(page,'invoiceTotal')).toContainText(/2[,.\s]?700/);
  await expect(state(page,'payment')).toContainText(/2[,.\s]?700/);
  await actionCheck(page);
});

test('technical lab reports incorrect rule, syntax failure, valid thresholds and resets the editor',async ({page})=>{
  // Each case starts an isolated WebAssembly worker; permit four bounded runs on slow CI.
  test.setTimeout(90000);
  await page.goto('./#/odoo/coding');
  await page.getByTestId('legacy-python-preview').click();
  await expect(page).toHaveURL(/#\/lesson\/discount-approval\/technical$/);
  const editor=page.getByRole('textbox',{name:'Python rule editor'});
  await expect(editor).toBeVisible();
  const starter=await editor.inputValue();
  await page.getByRole('button',{name:'Run tests',exact:true}).click();
  await expect(page.getByText(/4 of 6 tests passed|[0-5] of 6 tests passed/i).first()).toBeVisible({timeout:30000});
  await editor.fill('def requires_approval(discount, role, threshold)\n    return False\n');
  await page.getByRole('button',{name:'Run tests',exact:true}).click();
  await expect(page.getByText(/syntax error/i).first()).toBeVisible({timeout:30000});
  await editor.fill('import sys\ndef requires_approval(discount, role, threshold):\n    return False\n');
  await page.getByRole('button',{name:'Run tests',exact:true}).click();
  await expect(page.getByText(/unsupported code/i).first()).toBeVisible({timeout:30000});
  await editor.fill('def requires_approval(discount, role, threshold):\n    return discount > threshold and role != "manager"\n');
  await page.getByRole('button',{name:'Run tests',exact:true}).click();
  await expect(page.getByText('All 6 tests passed.',{exact:true})).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Reset code',exact:true}).click();
  await expect(editor).toHaveValue(starter);
});

test('custom Python policy previews actual outcomes without grading or modifying the mission record',async ({page})=>{
  // Each case starts an isolated WebAssembly worker; permit four bounded runs on slow CI.
  test.setTimeout(90000);
  await page.goto('./#/odoo/coding');
  await page.getByTestId('legacy-python-preview').click();
  await expect(page).toHaveURL(/#\/lesson\/discount-approval\/technical$/);
  const editor=page.getByRole('textbox',{name:'Python rule editor'});
  const preview=page.getByRole('button',{name:'Preview policy',exact:true});
  // Deliberately wrong starter demonstrates that expected and actual are independently computed.
  await expect(page.getByTestId('policy-expected')).toHaveText('Approval required');
  await preview.click();
  await expect(page.getByTestId('policy-actual')).toHaveText('Allowed to confirm',{timeout:30000});
  await expect(page.getByText(/Your rule changes the intended business outcome/)).toBeVisible();
  await editor.fill('def requires_approval(discount, role, threshold):\n    return discount > threshold and role != "manager"\n');
  await page.getByLabel('Quotation discount (%)',{exact:true}).fill('21');
  await page.getByLabel('Approval threshold (%)',{exact:true}).fill('20');
  await page.getByRole('combobox',{name:'Quotation role',exact:true}).selectOption('salesperson');
  await preview.click();
  await expect(page.getByTestId('policy-expected')).toHaveText('Approval required');
  await expect(page.getByTestId('policy-actual')).toHaveText('Approval required',{timeout:30000});
  await expect(page.getByText('Your rule matches the company policy.',{exact:true})).toBeVisible();
  await page.getByRole('combobox',{name:'Quotation role',exact:true}).selectOption('manager');
  await expect(page.getByTestId('policy-actual')).toHaveText('Not evaluated');
  await preview.click();
  await expect(page.getByTestId('policy-expected')).toHaveText('Allowed to confirm');
  await expect(page.getByTestId('policy-actual')).toHaveText('Allowed to confirm',{timeout:30000});
  await page.getByRole('combobox',{name:'Quotation role',exact:true}).selectOption('salesperson');
  await page.getByLabel('Quotation discount (%)',{exact:true}).fill('20');
  await preview.click();
  await expect(page.getByTestId('policy-expected')).toHaveText('Allowed to confirm');
  await expect(page.getByTestId('policy-actual')).toHaveText('Allowed to confirm',{timeout:30000});
  // Preview never runs the six graded cases. Exporting the record proves the
  // completion flag and functional seed are still untouched.
  await expect(page.getByText('0/6 passed',{exact:true})).toBeVisible();
  await navigateProgress(page);
  const downloadPromise=page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const filePath=await (await downloadPromise).path();
  expect(filePath).toBeTruthy();
  const progress=JSON.parse(await readFile(filePath!,'utf8'));
  const record=progress.records.find((r:{lessonId:string,mode:string})=>r.lessonId==='discount-approval'&&r.mode==='technical');
  expect(record).toBeTruthy();
  expect(record.completed).toBe(false);
  expect(record.state).toEqual(lesson('discount-approval').seed);
});

test('hints and solution reveal are optional and completion records assistance',async ({page})=>{
  await openLesson(page,'quotation');
  await page.getByTestId('check-work').click();
  await expect(feedback(page)).toContainText(/outcomes met/i);
  await expect(page.getByText(lesson('quotation').hints[0],{exact:true})).toHaveCount(0);
  await page.getByTestId('hint').click();
  await expect(page.getByText(lesson('quotation').hints[0],{exact:true})).toBeVisible();
  await expect(page.getByText(lesson('quotation').hints[1],{exact:true})).toHaveCount(0);
  await page.getByTestId('hint').click();
  await expect(page.getByText(lesson('quotation').hints[1],{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Reveal reference solution',exact:true}).click();
  await expect(page.getByText(lesson('quotation').solution[0],{exact:true})).toBeVisible();
  for(const step of referenceActions.quotation) await runAction(page,step);
  await actionCheck(page);
  await expect(page.getByText('Completed with assistance.',{exact:true})).toBeVisible();
});

test('progress resumes, exports, validates imports and restores a backup with explicit confirmation',async ({page})=>{
  await openLesson(page,'quotation');
  for(const step of referenceActions.quotation) await runAction(page, step);
  await actionCheck(page);
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  await page.reload();
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  // Seed a second mission before a scoped reset.
  await navigateCatalog(page);
  await openLesson(page,'partial-delivery');
  for(const step of referenceActions['partial-delivery']) await runAction(page,step);
  await actionCheck(page);
  await navigateProgress(page);
  const downloadPromise=page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const download=await downloadPromise;
  const filePath=await download.path();
  expect(filePath).toBeTruthy();
  const bytes=await readFile(filePath!);
  const progress=JSON.parse(bytes.toString('utf8'));
  expect(progress.version).toBe(1);
  expect(progress.records.some((r: {lessonId:string, state:{quoteStatus:string}})=>r.lessonId==='quotation'&&r.state.quoteStatus==='sent')).toBe(true);
  expect(progress.records.some((r: {lessonId:string, state:{delivered:number}})=>r.lessonId==='partial-delivery'&&r.state.delivered===30)).toBe(true);
  await navigateCatalog(page);
  await openLesson(page,'quotation');
  await page.getByTestId('reset').click();
  await page.getByRole('button',{name:'Confirm reset',exact:true}).click();
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  await navigateCatalog(page);
  await openLesson(page,'partial-delivery');
  await deliveryRecord(page);
  await expect(state(page,'delivered')).toContainText('30');
  await navigateProgress(page);
  const invalid=Buffer.from('{"version":2,"records":[]}');
  await page.getByTestId('import-progress').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:invalid});
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByTestId('import-progress').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:bytes});
  await expect(page.getByRole('heading',{name:'Import preview: backup.json',exact:true})).toBeVisible();
  // Existing records must not be replaced without a visible explicit choice.
  await page.getByRole('button',{name:'Replace local progress',exact:true}).click();
  await navigateCatalog(page);
  await openLesson(page,'quotation');
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
});

test('mobile layout does not overflow and can perform an action',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await openLesson(page,'quotation');
  await expect(page.getByRole('heading',{name:lesson('quotation').title,exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  // Hide the lesson panel to use the actual document area, and reopen it
  // once the quotation is sent; no mobile-only shortcut to an ERP action.
  await page.getByTestId('coach-toggle').click();
  await expect(page.getByTestId('checks')).not.toBeVisible();
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  const shortcuts=page.getByRole('navigation',{name:'Mission shortcuts'});
  await expect(shortcuts).toBeVisible();
  await shortcuts.getByRole('button',{name:'Business record',exact:true}).click();
  await expect(page.locator('#business-record')).toBeFocused();
  await expect(state(page,'quoteStatus')).toBeInViewport();
  for(const step of referenceActions.quotation) await runAction(page,step);
  await shortcuts.getByRole('button',{name:'Check results',exact:true}).click();
  await expect(page.getByTestId('checks')).toBeVisible();
  await expect(page.locator('#criteria-panel')).toBeFocused();
  await expect(page.getByRole('heading',{name:'Success criteria',exact:true})).toBeInViewport();
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
});

test('Odoo app launcher, menu list and Kanban views, status transitions and smart document links', async ({page})=>{
  await openLesson(page,'independent-challenge');
  await page.getByRole('button',{name:'Independent challenge',exact:true}).click();
  // Navigation is deliberate. A list view and a card view open the same
  // record; a coach toggle never alters transaction state.
  await openApp(page,'sales');
  await openMenu(page,'orders','quotations');
  await page.getByTestId('view-list').click();
  await expect(page.getByTestId('view-list')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('table').filter({has:page.getByTestId('record-quotation')})).toBeVisible();
  await expect(page.getByTestId('record-quotation')).toBeVisible();
  await expect(page.getByTestId('action-reserveStock')).toHaveCount(0);
  const search=page.getByRole('textbox',{name:'Search records'});
  await search.fill('Nonexistent training customer');
  await expect(page.getByTestId('record-quotation')).toHaveCount(0);
  await expect(page.getByText('No matching records',{exact:true})).toBeVisible();
  await search.fill('');
  await expect(page.getByTestId('record-quotation')).toBeVisible();
  await page.getByTestId('view-kanban').click();
  await expect(page.getByTestId('view-kanban')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('table').filter({has:page.getByTestId('record-quotation')})).toHaveCount(0);
  await expect(page.getByTestId('record-quotation')).toBeVisible();
  await page.getByTestId('record-quotation').click();
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  await page.getByTestId('coach-toggle').click();
  await expect(page.getByTestId('checks')).not.toBeVisible();
  for(const step of referenceActions['independent-challenge']){
    if(step.type==='role' && step.role==='warehouse'){
      // Delivery exists after sales order confirmation, not as a universal
      // action on the quotation. Follow the normal Odoo smart link.
      await expect(page.getByTestId('smart-delivery')).toBeVisible();
      await page.getByTestId('smart-delivery').click();
      await expect(state(page,'delivered')).toContainText(/^0/);
      await switchRole(page,step.role);
      break;
    }
    await runAction(page,step);
  }
  await action(page,'reserveStock');
  await expect(state(page,'reserved')).toContainText('14');
  await page.getByTestId('coach-toggle').click();
  await expect(page.getByTestId('checks')).toBeVisible();
  // Open Sales > Orders to see the confirmed record through another route.
  await openRecord(page,'sales','orders','orders','quotation');
  await expect(state(page,'quoteStatus')).toContainText(/confirmed/i);
  await page.getByTestId('smart-delivery').click();
  await expect(state(page,'reserved')).toContainText('14');
});

for(const id of ['reservation','backorder','invoice-payment']){
  test('remaining guided mission '+id+' is achievable entirely in Odoo documents',async ({page})=>{
    await openLesson(page,id);
    for(const step of referenceActions[id]){
      await runAction(page,step);
      if(step.type==='createInvoice'){
        // A customer invoice is reached from the sale's smart button as
        // well as Accounting > Customers > Invoices.
        await salesRecord(page);
        await expect(page.getByTestId('smart-invoice')).toBeVisible();
        await page.getByTestId('smart-invoice').click();
        await expect(state(page,'invoiceStatus')).toContainText(/draft/i);
      }
      if(id==='invoice-payment' && step.type==='registerPayment' && step.amount===3000){
        await expect(state(page,'payment')).toContainText(/3[,.\s]?000/);
        await expect(state(page,'invoiceStatus')).toContainText(/posted/i);
      }
    }
    // Completion evaluates the unchanged rubric, not the chosen UI path.
    await actionCheck(page);
    await expect(page.getByText('Completed in guided practice.',{exact:true})).toBeVisible();
  });
}

test('quotation edits require saving or explicit discard; cancel email leaves draft untouched',async ({page})=>{
  await openLesson(page,'quotation');
  await salesRecord(page);
  await fill(page,'quantity',50);
  await expect(page.getByTestId('open-send')).toBeDisabled();
  page.once('dialog',dialog=>dialog.dismiss());
  await page.getByTestId('nav-apps').click();
  await expect(page.getByTestId('field-quantity')).toHaveValue('50');
  // Navigation with a deliberate discard restores only saved business data.
  page.once('dialog',dialog=>dialog.accept());
  await page.getByTestId('nav-apps').click();
  await page.getByTestId('app-sales').click();
  await page.getByTestId('record-quotation').click();
  await expect(page.getByTestId('field-quantity')).toHaveValue('1');
  await runAction(page,{type:'editQuote',quantity:50,unitPrice:120,discount:8});
  await expect(state(page,'quoteTotal')).toContainText(/5[,.\s]?520/);
  await page.getByTestId('open-send').click();
  await expect(page.getByRole('dialog',{name:'Compose Email'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog',{name:'Compose Email'})).not.toBeVisible();
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  await action(page,'sendQuote');
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  await actionCheck(page);
});

test('module sections organize the curriculum and a bold business request precedes numbered guidance',async ({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await capture(page,'module-catalog');
  await page.getByTestId('expand-modules').click();
  const sections = ['crm','sales','purchase','inventory','accounting','contacts','project','manufacturing','quality','maintenance','capstone'];
  for(const section of sections){
    await expect(page.getByTestId('module-section-'+section)).toBeVisible();
  }
  const sectionsInOrder=await page.locator('[data-testid^="module-section-"]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-testid')));
  expect(sectionsInOrder).toEqual(sections.map(section=>'module-section-'+section));
  await expect(page.getByTestId('module-section-crm').getByTestId('lesson-crm-opportunity')).toBeVisible();
  await expect(page.getByTestId('module-section-sales').getByTestId('lesson-quotation')).toBeVisible();
  await expect(page.getByTestId('module-section-purchase').getByTestId('lesson-purchase-rfq')).toBeVisible();
  await expect(page.getByTestId('module-section-inventory').getByTestId('lesson-partial-delivery')).toBeVisible();
  await expect(page.getByTestId('module-section-accounting').getByTestId('lesson-invoice-payment')).toBeVisible();
  await expect(page.getByTestId('module-section-contacts').getByTestId('lesson-contacts-related-contact')).toBeVisible();
  await expect(page.getByTestId('module-section-project').getByTestId('lesson-project-task-dependency')).toBeVisible();
  await expect(page.getByTestId('module-section-capstone').getByTestId('lesson-full-erp-capstone')).toBeVisible();
  await expect(page.getByTestId('module-section-manufacturing').getByTestId('lesson-mrp-manufacture')).toBeVisible();
  await expect(page.getByTestId('module-section-quality').getByTestId('lesson-quality-rework')).toBeVisible();
  await expect(page.getByTestId('module-section-maintenance').getByTestId('lesson-maintenance-recovery')).toBeVisible();
  await expect(page.getByTestId('module-section-capstone').getByTestId('lesson-production-capstone')).toBeVisible();
  expect(await page.locator('[data-testid^="lesson-"]').count()).toBe(lessons.length);
  const search=page.getByRole('searchbox',{name:'Search missions'});
  await search.fill('Request and confirm a supplier quotation');
  await expect(page.getByTestId('lesson-purchase-rfq')).toBeVisible();
  await expect(page.getByTestId('module-section-crm')).toHaveCount(0);
  await search.fill('');
  await expect(page.getByTestId('module-section-crm')).toBeVisible();
  await openLesson(page,'crm-opportunity');
  const statement=page.getByTestId('mission-statement');
  const guidance=page.getByTestId('guided-steps');
  await expect(statement).toContainText(lesson('crm-opportunity').ticket);
  await expect(statement.getByText(lesson('crm-opportunity').businessContext,{exact:true})).toBeVisible();
  await expect(guidance).toBeVisible();
  expect(await statement.evaluate(node=>{
    const weight=getComputedStyle(node).fontWeight;
    return weight==='bold' || Number(weight)>=600 ||
      Array.from(node.querySelectorAll('strong,b')).some(el=>Number(getComputedStyle(el).fontWeight)>=600);
  }),'problem statement is visibly emphasized').toBeTruthy();
  expect(await statement.evaluate((node,selector)=>Boolean(node.compareDocumentPosition(document.querySelector(selector)!) & Node.DOCUMENT_POSITION_FOLLOWING),'[data-testid="guided-steps"]')).toBeTruthy();
  const numberedList=await guidance.evaluate(el=>el.matches('ol') || Boolean(el.querySelector('ol')));
  expect(numberedList,'guidance is presented as ordered steps').toBeTruthy();
  expect(await guidance.locator('li').count()).toBeGreaterThanOrEqual(3);
  expect(await guidance.locator('li').count()).toBeLessThanOrEqual(6);
  await page.getByRole('button',{name:'Independent challenge',exact:true}).click();
  await expect(statement).toBeVisible();
  await expect(guidance).not.toBeVisible();
  await expect(page.getByTestId('checks')).toBeVisible();
  await expect(page.getByText(lesson('crm-opportunity').hints[0],{exact:true})).toHaveCount(0);
});

test('CRM pipeline qualification creates the linked sales quotation and persists after reload',async ({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await openLesson(page,'crm-opportunity');
  await expect(page.getByTestId('crm-column-new').getByTestId('record-opportunity')).toBeVisible();
  await capture(page,'crm-pipeline-coach');
  // No sale can be opened from Sales before creation of the linked quotation.
  await openApp(page,'sales');
  await openMenu(page,'orders','quotations');
  await expect(page.getByTestId('record-quotation')).toHaveCount(0);
  await crmRecord(page);
  await expect(state(page,'crmStage')).toContainText(/new/i);
  await action(page,'qualifyOpportunity');
  await expect(state(page,'crmStage')).toContainText(/qualified/i);
  await capture(page,'crm-qualified-form');
  await page.getByTestId('nav-pipeline').click();
  await expect(page.getByTestId('crm-column-qualified').getByTestId('record-opportunity')).toBeVisible();
  await expect(page.getByTestId('crm-column-new').getByTestId('record-opportunity')).toHaveCount(0);
  await action(page,'createQuotationFromOpportunity');
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  await expect(page.getByTestId('smart-opportunity')).toBeVisible();
  await page.getByTestId('smart-opportunity').click();
  await expect(state(page,'crmStage')).toContainText(/qualified/i);
  await expect(page.getByTestId('smart-quotation')).toBeVisible();
  await actionCheck(page);
  // The completion must reflect a completed storage transaction, not only
  // optimistic in-memory state. Reload immediately after visible success.
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','false');
  await page.reload();
  await crmRecord(page);
  await expect(state(page,'crmStage')).toContainText(/qualified/i);
  await expect(page.getByTestId('smart-quotation')).toBeVisible();
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
});

test('Purchase RFQ authoring, email, order confirmation and receipt document workflow',async ({page})=>{
  await page.setViewportSize({width:1440,height:1000});
  await openLesson(page,'purchase-rfq');
  await capture(page,'purchase-rfq-list-coach');
  await purchaseRecord(page);
  await expect(state(page,'purchaseStatus')).toContainText(/draft|rfq/i);
  await fill(page,'purchaseSupplier','Cedar Components');
  await fill(page,'purchaseQuantity',20);
  await fill(page,'purchaseUnitPrice',80);
  await action(page,'editPurchase');
  await expect(state(page,'purchaseTotal')).toContainText(/1[,.\s]?600/);
  await capture(page,'purchase-rfq-form');
  await page.getByTestId('open-send-rfq').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(state(page,'purchaseStatus')).toContainText(/draft|rfq/i);
  await action(page,'sendRfq');
  await expect(state(page,'purchaseStatus')).toContainText(/sent/i);
  await action(page,'confirmPurchase');
  await expect(state(page,'purchaseStatus')).toContainText(/confirmed|purchase order/i);
  await openApp(page,'purchase');
  await openMenu(page,'purchase-orders','purchase-orders');
  await expect(page.getByTestId('record-rfq')).toBeVisible();
  await page.getByTestId('record-rfq').click();
  await expect(state(page,'purchaseTotal')).toContainText(/1[,.\s]?600/);
  await expect(page.getByTestId('smart-receipt')).toBeVisible();
  await page.getByTestId('smart-receipt').click();
  await expect(page.getByTestId('smart-purchase')).toBeVisible();
  await expect(page.getByTestId('action-replenish')).toHaveCount(0);
  await page.getByTestId('smart-purchase').click();
  await actionCheck(page);
  await page.reload();
  await purchaseRecord(page);
  await expect(state(page,'purchaseStatus')).toContainText(/confirmed|purchase order/i);
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
});

test('final full ERP assessment uses CRM, Sales, Inventory, Purchase, receipts and Accounting with strict guards',async ({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:1440,height:1000});
  await openLesson(page,'full-erp-capstone');
  await capture(page,'capstone-start');
  await expect(page.getByTestId('mission-statement').getByText(lesson('full-erp-capstone').businessContext,{exact:true})).toBeVisible();
  await expect(page.getByTestId('guided-steps')).not.toBeVisible();
  const rubricGroups=['crm','sales','purchase','inventory','accounting'];
  const groupNodes=page.locator('[data-testid^="criteria-module-"]');
  await expect(groupNodes).toHaveCount(rubricGroups.length);
  expect(await groupNodes.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-testid')))).toEqual(rubricGroups.map(id=>'criteria-module-'+id));
  await expect(page.locator('[data-testid^="criterion-"]')).toHaveCount(lesson('full-erp-capstone').criteria.length);
  // The default capstone is independent, not a guided exercise.
  await expect(page.getByRole('button',{name:'Independent challenge',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('button',{name:'Guided practice',exact:true})).toHaveCount(0);
  await crmRecord(page);
  await expect(state(page,'crmStage')).toContainText(/new/i);
  await action(page,'qualifyOpportunity');
  await expect(state(page,'crmStage')).toContainText(/qualified/i);
  await action(page,'createQuotationFromOpportunity');
  await runAction(page,{type:'editQuote',customer:'Riverside Labs',quantity:30,unitPrice:150,discount:12});
  await expect(state(page,'quoteTotal')).toContainText(/3[,.\s]?960/);
  await action(page,'sendQuote');
  await action(page,'confirmQuote');
  await expect(state(page,'quoteStatus')).toContainText(/approval/i);
  await switchRole(page,'manager');
  await action(page,'approveDiscount');
  await expect(state(page,'quoteStatus')).toContainText(/approved/i);
  await switchRole(page,'salesperson');
  await action(page,'confirmQuote');
  await expect(state(page,'quoteStatus')).toContainText(/confirmed/i);
  await page.getByTestId('smart-opportunity').click();
  await action(page,'markOpportunityWon');
  await expect(state(page,'crmStage')).toContainText(/won/i);
  await switchRole(page,'warehouse');
  await deliveryRecord(page);
  await expect(state(page,'stock')).toHaveText('12');
  // An incoming receipt is unavailable or rejected until a purchase order is confirmed.
  await openApp(page,'inventory');
  await openMenu(page,'operations','receipts');
  await expect(page.getByTestId('record-receipt')).toHaveCount(0);
  await deliveryRecord(page);
  await expect(state(page,'stock')).toHaveText('12');
  await action(page,'reserveStock');
  await runAction(page,{type:'deliverStock',quantity:12});
  await expect(state(page,'delivered')).toHaveText('12');
  await expect(state(page,'stock')).toHaveText('0');
  // Buyer is distinct from the warehouse role; no purchase may be confirmed here.
  await switchRole(page,'buyer');
  await runAction(page,{type:'editPurchase',supplier:'Cedar Components',quantity:18,unitPrice:80});
  await expect(state(page,'purchaseTotal')).toContainText(/1[,.\s]?440/);
  await action(page,'sendRfq');
  await expect(state(page,'purchaseStatus')).toContainText(/sent/i);
  await switchRole(page,'salesperson');
  const confirm=page.getByTestId('action-confirmPurchase');
  if(await confirm.count() && await confirm.isEnabled()){
    await confirm.click();
    await expect(feedback(page)).toContainText(/buyer|purchase|permission/i);
  }
  await expect(state(page,'purchaseStatus')).toContainText(/sent/i);
  await switchRole(page,'buyer');
  await action(page,'confirmPurchase');
  await expect(state(page,'purchaseStatus')).toContainText(/confirmed|purchase order/i);
  await switchRole(page,'warehouse');
  await expect(page.getByTestId('smart-receipt')).toBeVisible();
  await page.getByTestId('smart-receipt').click();
  // Quantity beyond the ordered amount must not create fictitious stock.
  await fill(page,'replenishment',19);
  await action(page,'replenish');
  await expect(feedback(page)).toContainText(/purchase|ordered|remaining|quantity/i);
  await expect(state(page,'stock')).toHaveText('0');
  await runAction(page,{type:'replenish',quantity:18});
  await expect(state(page,'stock')).toHaveText('18');
  await deliveryRecord(page);
  await action(page,'reserveStock');
  await runAction(page,{type:'deliverStock',quantity:18});
  await expect(state(page,'delivered')).toHaveText('30');
  await expect(state(page,'stock')).toHaveText('0');
  await switchRole(page,'accountant');
  await action(page,'createInvoice');
  await invoiceRecord(page);
  await expect(state(page,'invoiceTotal')).toContainText(/3[,.\s]?960/);
  await action(page,'postInvoice');
  await runAction(page,{type:'registerPayment',amount:3960});
  await expect(state(page,'invoiceStatus')).toContainText(/paid/i);
  await expect(state(page,'payment')).toContainText(/3[,.\s]?960/);
  await actionCheck(page);
  for(const group of rubricGroups){
    const section=page.getByTestId('criteria-module-'+group);
    const count=await section.locator('[data-testid^="criterion-"]').count();
    expect(count).toBeGreaterThan(0);
    await expect(section.getByRole('heading')).toContainText(count+'/'+count);
  }
  await capture(page,'capstone-invoice-completed');
  await navigateProgress(page);
  const downloadPromise=page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const filename=await (await downloadPromise).path();
  expect(filename).toBeTruthy();
  const exported=JSON.parse(await readFile(filename!,'utf8'));
  const record=exported.records.find((r:{lessonId:string,mode:string})=>r.lessonId==='full-erp-capstone'&&r.mode==='challenge');
  expect(record).toBeTruthy();
  expect(record.completed).toBe(true);
  expect(record.state).toMatchObject({crmStage:'won',crmQuotationCreated:true,quoteStatus:'confirmed',purchaseStatus:'confirmed',purchaseSupplier:'Cedar Components',purchaseQuantity:18,purchaseUnitPrice:80,delivered:30,stock:0,reserved:0,replenished:18,deliveredBeforeReceipt:12,invoiceStatus:'paid',invoiceTotal:3960,payment:3960});
});

test('mobile CRM and Purchase remain usable without page overflow',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openLesson(page,'crm-opportunity');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await capture(page,'mobile-crm-pipeline');
  await page.getByTestId('coach-toggle').click();
  await expect(page.getByTestId('coach-panel')).not.toBeVisible();
  await expect(page.getByTestId('instructions-shortcut')).toBeVisible();
  await page.getByTestId('instructions-shortcut').click();
  await expect(page.getByTestId('mission-statement')).toBeFocused();
  await expect(page.getByTestId('mission-statement')).toBeInViewport();
  await expect(page.getByTestId('guided-steps')).toBeVisible();
  await page.getByTestId('coach-toggle').click();
  await crmRecord(page);
  await action(page,'qualifyOpportunity');
  await expect(state(page,'crmStage')).toContainText(/qualified/i);
  await page.getByTestId('nav-pipeline').click();
  await expect(page.getByTestId('crm-column-qualified').getByTestId('record-opportunity')).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await navigateCatalog(page);
  await openLesson(page,'purchase-rfq');
  await purchaseRecord(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await runAction(page,{type:'editPurchase',supplier:'Cedar Components',quantity:20,unitPrice:80});
  await expect(state(page,'purchaseTotal')).toContainText(/1[,.\s]?600/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await capture(page,'mobile-purchase-form');
});


// The main portal is account-free and independent of the Odoo simulator.
// These tests start at the real Pages root instead of a preselected workspace.
async function openPortalHome(page:Page){
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('./');
  await expect(page.getByTestId('portal-home')).toBeVisible();
}


async function verifyHeroCards(page:Page,lang:'en'|'fr'='en'){
  const cards=['odoo','sap','salesforce'].map(id=>page.getByTestId('platform-card-'+id));
  for(const [index,brand] of ['Odoo','SAP','Salesforce'].entries()){
    const card=cards[index];
    await expect(card).toBeVisible();
    const name=card.getByRole('heading',{name:brand,exact:true});
    const status=card.getByText((lang==='en'?/^Available$/i:/^Disponible$/i),{exact:true});
    await expect(name).toBeVisible();
    await expect(status).toBeVisible();
    await expect(card.getByRole('button')).toHaveCount(0);
    await expect(card.getByRole('link')).toHaveCount(0);
    await expect(card).not.toContainText(/\b0?[123]\s*\/\s*(?:ERP|CRM)\b/i);
    // isVisible alone ignores overlap by a neighboring tilted card. Test the
    // rendered text bounds of each label against the actual owning card.
    for(const label of [name,status]){
      await label.scrollIntoViewIfNeeded();
      expect(await label.evaluate(node=>{
        const range=document.createRange();
        range.selectNodeContents(node);
        const boxes=[...range.getClientRects()].filter(box=>box.width>2&&box.height>2);
        const owner=node.closest('[data-testid^="platform-card-"]');
        return boxes.length>0 && boxes.every(box=>[.15,.5,.85].every(fraction=>{
          const hit=document.elementFromPoint(box.x+box.width*fraction,box.y+box.height/2);
          return Boolean(hit && hit.closest('[data-testid^="platform-card-"]')===owner);
        }));
      }),brand+' name/status must not be hidden beneath neighboring cards').toBe(true);
    }
  }
  const controls=page.locator('.portal-carousel');
  await expect(controls).not.toContainText(/\b0?[123]\s*\/\s*0?[123]\b|Ⅱ|\bII\b|▶/);
  await expect(controls.locator('.portal-carousel-index')).toHaveCount(0);
  await expect(controls.getByRole('button',{name:/play|pause|lancer|pause/i})).toHaveCount(0);
  await expect(page.locator('.portal-hero-actions button')).toHaveCount(1);
  await expect(page.locator('main > section')).toHaveCount(1);
}

test('welcome carousel is manual by default and cards remain legible at compact desktop width',async ({page})=>{
  await page.setViewportSize({width:1280,height:720});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.clock.install();
  await page.goto('./');
  await expect(page.getByTestId('portal-home')).toBeVisible();
  const slide=page.getByTestId('carousel-active-platform');
  const first=(await slide.textContent()??'').trim();
  await page.clock.fastForward(20000); // More than twice the former 9-second autoplay interval.
  await expect(slide).toHaveText(first);
  await verifyHeroCards(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1282);
  await capture(page,'portal-home-compact-en');
  await page.getByTestId('language-select').selectOption('fr');
  await page.getByTestId('theme-toggle').click();
  await verifyHeroCards(page,'fr');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1282);
  await capture(page,'portal-home-compact-fr-dark');
  const firstFrench=(await slide.textContent()??'').trim();
  const next=page.getByTestId('carousel-next');
  await next.focus();
  await page.keyboard.press('Enter');
  const second=(await slide.textContent()??'').trim();
  expect(second).not.toBe(firstFrench);
  await expect(page.locator('.portal-carousel-dots button').nth(1)).toHaveAttribute('aria-pressed','true');
  await page.clock.fastForward(20000);
  await expect(slide).toHaveText(second);
});

test('welcome portal presents three distinct platform cards and keyboard-accessible carousel',async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await openPortalHome(page);
  const cards=['odoo','sap','salesforce'].map(id=>page.getByTestId('platform-card-'+id));
  for (const card of cards) await expect(card).toBeVisible();
  await verifyHeroCards(page);
  // Each card uses its own rendered dimensional surface and original ERP motif,
  // not merely another solid panel or repeated color on the same gray sticker.
  const surfaces=await Promise.all(cards.map(card=>card.evaluate(node=>{
    const styles=[getComputedStyle(node),getComputedStyle(node,'::before'),getComputedStyle(node,'::after')];
    return {gradient:styles.map(style=>style.backgroundImage).filter(image=>image.includes('gradient')).join('; '),shadow:styles.map(style=>style.boxShadow).join('; ')};
  })));
  expect(surfaces.every(surface=>surface.gradient.length>0),'all three products have actual gradient surfaces').toBe(true);
  expect(new Set(surfaces.map(surface=>surface.gradient)).size,'platform-specific color treatment').toBe(3);
  expect(surfaces.every(surface=>!/^none; none; none$/.test(surface.shadow)),'all cards have visible dimensional shadow treatment').toBe(true);
  const motifs=[];
  for(const id of ['odoo','sap','salesforce']){
    const artifact=page.getByTestId(id+'-hero-artifact');
    await expect(artifact).toBeVisible();
    const svg=artifact.locator('svg');
    await expect(svg).toHaveCount(1);
    const signature=await svg.evaluate(node=>[...node.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon')].map(shape=>[shape.tagName,...['d','x','y','cx','cy','points','width','height'].map(key=>shape.getAttribute(key))].join(':')).join('|'));
    expect(signature.split('|').length,'motif contains composed artwork, not one flat rectangle').toBeGreaterThan(3);
    motifs.push(signature);
  }
  expect(new Set(motifs).size,'each product has different artwork geometry').toBe(3);
  const artifact=cards[0].getByTestId('odoo-hero-artifact');
  await expect(artifact).toContainText(/sales/i);
  await expect(artifact).toContainText(/crm/i);
  // The visual cards also form a three-card stack to the right of the welcome.
  const stack=page.locator('.portal-stack-card');
  await expect(stack).toHaveCount(3);
  const positions=await Promise.all((await stack.all()).map(card=>card.boundingBox()));
  const textArea=await page.locator('.portal-hero-copy').boundingBox();
  const stackArea=await page.locator('.portal-card-stage').boundingBox();
  expect(stackArea!.x).toBeGreaterThan(textArea!.x);
  expect(positions.every(Boolean)).toBe(true);
  expect(new Set(positions.map(p=>p!.x+':'+p!.y)).size).toBe(3);
  const slide=page.getByTestId('carousel-active-platform');
  const first=(await slide.textContent()??'').trim();
  expect(first).not.toBe('');
  const next=page.getByTestId('carousel-next');
  await next.focus();
  await expect(next).toBeFocused();
  expect(await next.evaluate(node=>node.matches(':focus-visible')&&getComputedStyle(node).outlineStyle!=='none'&&parseFloat(getComputedStyle(node).outlineWidth)>=2)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(slide).not.toHaveText(first);
  const previous=page.getByTestId('carousel-prev');
  await previous.focus();
  await expect(previous).toBeFocused();
  await page.keyboard.press('Space');
  await expect(slide).toHaveText(first);
  const dots=page.locator('.portal-carousel-dots button');
  await expect(dots).toHaveCount(3);
  await expect(dots.nth(0)).toHaveAttribute('aria-pressed','true');
  for(const dot of await dots.all()){
    await expect(dot).toHaveAccessibleName(/\S/);
    const hit=await dot.boundingBox();
    expect(hit!.width).toBeGreaterThanOrEqual(24);
    expect(hit!.height).toBeGreaterThanOrEqual(24);
  }
  // The visual order and keyboard tab order match: previous → dots → next.
  await previous.focus();
  for(const dot of await dots.all()){
    await page.keyboard.press('Tab');
    await expect(dot).toBeFocused();
    expect(await dot.evaluate(node=>node.matches(':focus-visible')&&getComputedStyle(node).outlineStyle!=='none'&&parseFloat(getComputedStyle(node).outlineWidth)>=2)).toBe(true);
  }
  await page.keyboard.press('Space');
  await expect(dots.nth(2)).toHaveAttribute('aria-pressed','true');
  await expect(slide).not.toHaveText(first);
  await expect(page.locator('.portal-carousel-dots button[aria-pressed="true"]')).toHaveCount(1);
  await next.focus();
  await page.keyboard.press('Enter'); // Wrap from the final slide to the welcome.
  await expect(slide).toHaveText(first);
  await expect(dots.nth(0)).toHaveAttribute('aria-pressed','true');
  await capture(page,'portal-home-light');
  // Exactly one primary start action and no duplicate platform library or learning-loop content.
  await expect(page.getByTestId('portal-nav-odoo')).toContainText('Start learning');
  await expect(page.locator('.portal-hero-actions button')).toHaveCount(1);
  await expect(page.locator('main > section')).toHaveCount(1);
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  await expect(page).toHaveURL(/#\/odoo$/);
  const functional=page.getByTestId('start-functional');
  const coding=page.getByTestId('start-coding');
  await expect(functional).toBeVisible();
  await expect(coding).toBeVisible();
  await expect(page.getByTestId('functional-path')).toContainText(/functional/i);
  await expect(page.getByTestId('coding-path')).toContainText(/coding/i);
  await expect(page.getByTestId('functional-path-preview')).toBeVisible();
  await expect(page.getByTestId('coding-path-preview')).toBeVisible();
  const size=[await page.getByTestId('functional-path').boundingBox(),await page.getByTestId('coding-path').boundingBox()];
  expect(size.every(box=>box && box.width>200 && box.height>125),'both modes are substantial distinct choices').toBe(true);
  await capture(page,'odoo-learning-paths');
  await coding.click();
  await expect(page).toHaveURL(/#\/odoo\/coding$/);
  await expect(page.locator('[data-testid^="coding-ticket-"]')).toHaveCount(codingTickets.length);
  await expect(page.getByTestId('lesson-crm-opportunity')).toHaveCount(0);
  await page.goto('./#/odoo');
  await functional.click();
  await expect(page).toHaveURL(/#\/catalog$/);
  await expect(page.getByTestId('lesson-crm-opportunity')).toBeVisible();
  await expect(page.locator('[data-testid^="coding-ticket-"]')).toHaveCount(0);
  await expect(page.getByTestId('portal-home')).toHaveCount(0);
  await expect(page.getByTestId('platform-card-sap')).toHaveCount(0);
});

test('French and dark preferences persist across reload and apply to the Odoo workspace',async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await openPortalHome(page);
  const root=page.getByTestId('portal-home');
  const pick=page.getByTestId('language-select');
  await pick.selectOption('fr');
  await expect(pick).toHaveValue('fr');
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await expect(root.getByTestId('portal-nav-guide')).toContainText(/Guide/i);
  const light=await root.evaluate(node=>getComputedStyle(node).backgroundColor);
  await page.getByTestId('theme-toggle').click();
  await expect.poll(()=>root.evaluate(node=>Boolean(node.closest('[data-theme="dark"]'))||node.querySelector('[data-theme="dark"]')!==null)).toBe(true);
  // Verify the visible interface changes, not merely the persisted preference.
  const dark=await root.evaluate(node=>getComputedStyle(node).backgroundColor);
  if (light!=='rgba(0, 0, 0, 0)') expect(dark).not.toBe(light);
  await page.reload();
  await expect(page.getByTestId('language-select')).toHaveValue('fr');
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await expect.poll(()=>root.evaluate(node=>Boolean(node.closest('[data-theme="dark"]'))||node.querySelector('[data-theme="dark"]')!==null)).toBe(true);
  await capture(page,'portal-home-dark-fr');
  await enterFunctional(page);
  const fr=localizedLessons('fr').find(item=>item.id==='quotation')!;
  const en=lesson('quotation');
  expect(fr.title).not.toBe(en.title);
  expect(fr.ticket).not.toBe(en.ticket);
  await (await revealMission(page,'quotation')).click();
  await expect(page.getByRole('heading',{name:fr.title,exact:true})).toBeVisible();
  await expect(page.getByTestId('mission-statement')).toContainText(fr.ticket);
  await expect(page.getByTestId('guided-steps').locator('li')).toHaveText(fr.steps!);
  await expect(page.getByTestId('checks')).toContainText(fr.criteria[0].label);
  await expect(page.locator('.odoo-learning')).toBeVisible();
  await expect.poll(()=>page.locator('.odoo-learning').evaluate(node=>Boolean(node.closest('[data-theme="dark"]')))).toBe(true);
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/brouillon/i);
  await runAction(page,{type:'editQuote',quantity:50,unitPrice:120,discount:8});
  await expect(state(page,'quoteTotal')).toContainText(/5[,.\s\u202f]?520/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await salesRecord(page);
  await expect(state(page,'quoteTotal')).toContainText(/5[,.\s\u202f]?520/);
  await expect(page.getByTestId('mission-statement')).toContainText(fr.ticket);
  await capture(page,'odoo-sales-dark-fr');
  const surface=page.locator('.erp-surface');
  const darkSurface=await surface.evaluate(node=>getComputedStyle(node).backgroundColor);
  await page.getByTestId('workspace-language-select').selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.getByRole('heading',{name:en.title,exact:true})).toBeVisible();
  await expect(state(page,'quoteStatus')).toContainText(/draft/i);
  await expect(state(page,'quoteTotal')).toContainText(/5[,.\s]?520/);
  await page.getByTestId('workspace-theme-select').selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await expect.poll(()=>surface.evaluate(node=>getComputedStyle(node).backgroundColor)).not.toBe(darkSurface);
  await expect(state(page,'quoteTotal')).toContainText(/5[,.\s]?520/);
});

test('a confirmed edit survives an immediate reload while IndexedDB is still opening',async ({page})=>{
  await openLesson(page,'quotation');
  await salesRecord(page);
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','false');
  await expect(state(page,'quoteTotal')).toHaveText(/120/);

  // Simulate a slow storage connection in this document only. The delay is
  // before the actual write transaction exists, not just a delayed UI event:
  // reloading cancels the old document's work, as on a slow browser/CI runner.
  // The next document has unmodified IndexedDB and must recover the accepted edit.
  await page.evaluate(()=>{
    const open=IDBFactory.prototype.open;
    const success=Object.getOwnPropertyDescriptor(IDBRequest.prototype,'onsuccess')!;
    IDBFactory.prototype.open=function(name,version){
      const request=version===undefined?open.call(this,name):open.call(this,name,version);
      if(name==='erp-learning-platform-progress'){
        const descriptor:PropertyDescriptor={
          configurable:true,
          get(){return success.get!.call(request);},
          set(handler:(event:Event)=>void){
            success.set!.call(request,(event:Event)=>{
              document.documentElement.dataset.delayedProgressOpen='true';
              setTimeout(()=>handler.call(request,event),10_000);
            });
          }
        };
        Object.defineProperty(request,'onsuccess',descriptor);
      }
      return request;
    };
  });
  await runAction(page,{type:'editQuote',quantity:50,unitPrice:120,discount:8});
  await expect(state(page,'quoteTotal')).toContainText(/5[,. \s ]?520/);
  await expect(page.locator('.erp-unsaved')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-delayed-progress-open','true');
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','true');

  // Never wait for the old document's storage operation. Recovery must work
  // even when the browser interrupts it between accepting the edit and commit.
  await page.reload();
  await salesRecord(page);
  await expect(state(page,'quoteTotal')).toContainText(/5[,. \s ]?520/);
  await expect(page.getByTestId('field-quantity')).toHaveValue('50');
  await expect(page.getByTestId('field-discount')).toHaveValue('8');
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','false');
  // A second reload verifies durable recovery, not a one-time visual fallback.
  await page.reload();
  await salesRecord(page);
  await expect(state(page,'quoteTotal')).toContainText(/5[,. \s ]?520/);
});

// WCAG relative luminance for computed CSS rgb()/rgba() colors.
function luminance(color:string){
  const rgb=color.match(/[\d.]+/g)?.slice(0,3).map(Number);
  if(!rgb || rgb.length!==3) throw new Error('Unrecognised color: '+color);
  const [r,g,b]=rgb.map(n=>{const x=n/255;return x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4});
  return 0.2126*r+0.7152*g+0.0722*b;
}
test('portal guide presents annotated control-focused callouts, topic navigation and legacy help route',async ({page})=>{
  await openPortalHome(page);
  await page.getByTestId('portal-nav-guide').click();
  await expect(page).toHaveURL(/#\/guide$/);
  const guide=page.getByTestId('portal-guide');
  await expect(guide).toBeVisible();
  await expect(page.getByTestId('portal-home')).toHaveCount(0);
  for(const section of ['getting-started','practice','odoo-modules','production','coding']){
    await expect(page.getByTestId('guide-section-'+section)).toBeVisible();
  }
  for(const brick of ['choose-platform','preferences','progress-data','request','workspace','evaluate','technical','crm','sales','purchase','inventory','accounting','contacts','project','capstone','manufacturing','quality','maintenance','production-capstone','code-reproduce','code-test','code-deploy']){
    await expect(page.getByTestId('guide-brick-'+brick)).toHaveCount(1);
  }
  const topic=page.getByTestId('guide-current-topic');
  const callout=page.getByTestId('guide-callout');
  const highlight=page.getByTestId('guide-highlight');
  const gettingStarted=page.getByTestId('guide-brick-choose-platform');
  await gettingStarted.focus();
  await page.keyboard.press('Enter');
  await expect(topic).toContainText(/choose/i);
  await expect(callout).toBeVisible();
  await expect(callout).toHaveCount(1);
  await expect(highlight).toBeVisible();
  await expect(highlight).toHaveCount(1);
  // Remove decorative browser chrome; show one readable adjacent teaching cue.
  await expect(page.locator('.guide-browser-dots')).toHaveCount(0);
  await expect(highlight).toContainText('Start learning');
  const focusColor=await highlight.evaluate(node=>getComputedStyle(node).outlineColor);
  const [fr,fg,fb]=focusColor.match(/[\d.]+/g)!.slice(0,3).map(Number);
  expect(fr).toBeGreaterThan(fg);
  expect(fr).toBeGreaterThan(fb);
  const explanation=(await callout.textContent()??'').trim();
  expect(explanation.length).toBeGreaterThan(15);
  expect(explanation.length).toBeLessThan(420);
  const colors=await callout.evaluate(node=>({ink:getComputedStyle(node).color,background:getComputedStyle(node).backgroundColor}));
  const [r,g,b]=colors.background.match(/[\d.]+/g)!.slice(0,3).map(Number);
  expect(g).toBeGreaterThan(r);
  expect(b).toBeGreaterThan(r);
  expect(luminance(colors.ink)).toBeLessThan(0.15);
  const l1=luminance(colors.ink),l2=luminance(colors.background);
  expect((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)).toBeGreaterThanOrEqual(4.5);
  const first=await topic.textContent();
  await page.getByTestId('guide-next').click();
  await expect(topic).not.toHaveText(first!);
  await expect(callout).not.toHaveText(explanation);
  await expect(highlight).toContainText(/language.*theme/i);
  await page.getByTestId('guide-prev').click();
  await expect(topic).toHaveText(first!);
  await page.getByTestId('guide-brick-crm').click();
  await expect(topic).toContainText(/crm/i);
  await expect(highlight).toBeVisible();
  await expect(page.getByTestId('guide-odoo-bar')).toBeVisible();
  await expect(page.getByTestId('guide-record-fields')).toBeVisible();
  await expect(page.getByTestId('guide-record-table')).toHaveCount(0);
  // The guide must show different business context for actual module-specific
  // documents rather than the same chair table regardless of module.
  const crmFields=await page.getByTestId('guide-record-fields').innerText();
  await page.getByTestId('guide-brick-sales').click();
  await expect(page.getByTestId('guide-record-table')).toBeVisible();
  await expect(page.getByTestId('guide-record-fields')).not.toHaveText(crmFields);
  await page.getByTestId('guide-brick-accounting').click();
  await expect(page.getByTestId('guide-record-fields')).toBeVisible();
  await expect(page.getByTestId('guide-record-table')).toHaveCount(0);
  for (const id of ['contacts','project']) {
    await page.getByTestId('guide-brick-'+id).click();
    await expect(topic).toContainText(new RegExp(id,'i'));
    await expect(page.getByTestId('guide-record-fields')).toBeVisible();
    await expect(highlight).toHaveCount(1);
    await expect(callout).toHaveCount(1);
    const marker=await highlight.boundingBox(), note=await callout.boundingBox();
    expect(marker&&note).toBeTruthy();
    const horizontalGap=Math.max(0,marker!.x-note!.x-note!.width,note!.x-marker!.x-marker!.width);
    const verticalGap=Math.max(0,marker!.y-note!.y-note!.height,note!.y-marker!.y-marker!.height);
    expect(Math.hypot(horizontalGap,verticalGap),'contextual note should sit beside the highlighted control').toBeLessThanOrEqual(100);
  }
  await page.getByTestId('guide-brick-code-deploy').click();
  await expect(highlight).toContainText(/deploy/i);
  await expect(callout).toContainText(/deploy|rule/i);
  await page.goto('./#/about');
  await expect(guide).toBeVisible();
  await capture(page,'portal-guide');
});

test('progress is a distinct portal destination and still exports functional business history',async ({page})=>{
  await openPortalHome(page);
  await enterFunctional(page);
  await openLesson(page,'quotation');
  for (const step of referenceActions.quotation) await runAction(page,step);
  await actionCheck(page);
  await navigateProgress(page);
  await expect(page).toHaveURL(/#\/progress$/);
  await expect(page.getByTestId('portal-progress')).toBeVisible();
  await expect(page.getByTestId('platform-card-odoo')).toHaveCount(0);
  await expect(page.locator('.odoo-learning')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Mission history'})).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'Overall progress'})).toHaveAttribute('value','1');
  await expect(page.getByTestId('portal-coding-progress')).toBeVisible();
  const downloadPromise=page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const path=await (await downloadPromise).path();
  expect(path).toBeTruthy();
  const backup=JSON.parse(await readFile(path!,'utf8'));
  expect(backup.records.find((r:{lessonId:string})=>r.lessonId==='quotation')).toMatchObject({completed:true,state:{quoteStatus:'sent'}});
  await capture(page,'portal-progress');
  await page.getByTestId('portal-nav-home').click();
  await expect(page.getByTestId('portal-home')).toBeVisible();
  await enterFunctional(page);
  await revealMission(page,'quotation');
  await openLesson(page,'quotation');
  await expect(page.getByText('Mission complete!',{exact:true})).toBeVisible();
});

test('mobile portal home, guide and Odoo catalog stay within the viewport',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openPortalHome(page);
  const width=()=>page.evaluate(()=>document.documentElement.scrollWidth);
  expect(await width()).toBeLessThanOrEqual(392);
  await verifyHeroCards(page);
  await page.evaluate(()=>window.scrollTo(0,0));
  await capture(page,'portal-mobile-home');
  await page.getByTestId('language-select').selectOption('fr');
  await page.getByTestId('theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  expect(await width()).toBeLessThanOrEqual(392);
  await verifyHeroCards(page,'fr');
  await page.evaluate(()=>window.scrollTo(0,0));
  await capture(page,'portal-mobile-home-fr-dark');
  await page.getByTestId('portal-nav-guide').click();
  await expect(page.getByTestId('portal-guide')).toBeVisible();
  expect(await width()).toBeLessThanOrEqual(392);
  const topics=page.getByRole('combobox',{name:'Sujet du guide'});
  await expect(topics).toBeVisible();
  await topics.selectOption('sales');
  await expect(page.getByTestId('guide-brick-sales')).toHaveAttribute('aria-current','step');
  await expect(page.getByTestId('guide-highlight')).toBeVisible();
  await expect(page.getByTestId('guide-callout')).toBeVisible();
  expect(await width()).toBeLessThanOrEqual(392);
  await capture(page,'portal-mobile-guide');
  await page.getByTestId('portal-nav-home').click();
  await enterFunctional(page);
  await expect(page.getByTestId('lesson-crm-opportunity')).toBeVisible();
  expect(await width()).toBeLessThanOrEqual(392);
});

// The new technical lessons must execute actual learner code in local Pyodide,
// not simply show a success badge or alter any functional mission record.
// Bounded startup (90s) is separate from the 30s rule-execution budget.
const codingWait=125000;
type CodingTicket = (typeof codingTickets)[number];
function codingTicket(id:string):CodingTicket{
  const item=codingTickets.find(ticket=>ticket.id===id);
  if(!item) throw new Error('Missing coding ticket '+id);
  return item;
}
async function openCoding(page:Page,id:string){
  await page.goto('./#/odoo/coding');
  await expect(page.getByTestId('coding-catalog')).toBeVisible();
  await page.getByTestId('coding-ticket-'+id).getByRole('button',{name:'Open ticket',exact:true}).click();
  await expect(page.getByTestId('coding-workbench')).toBeVisible();
  await expect(page).toHaveURL(new RegExp('#/odoo/coding/'+id+'$'));
}
function codingControl(page:Page,name:string){return page.getByTestId('coding-'+name);}
async function codingRecordMatches(page:Page,ticket:CodingTicket,id:string,output:boolean){
  const record=codingControl(page,'record');
  await expect(codingControl(page,'workbench')).toHaveAttribute('data-running','false',{timeout:codingWait});
  await expect(record).toHaveAttribute('data-case-id',id);
  await expect(codingControl(page,'action-result')).toBeVisible();
  await expect(record).toHaveAttribute('data-allowed',String(output),{timeout:codingWait});
  // A denied transactional action leaves the original document in draft. A
  // blocked action is the actual result, not a fabricated new business status.
  const transactional=['sales-discount','crm-required','purchase-minimum'].includes(ticket.id);
  await expect(codingControl(page,'record-status')).toHaveText(!output&&transactional?ticket.initialStatus.en:ticket.outcomeLabels[output?'true':'false'].en,{timeout:codingWait});
  await expect(codingControl(page,'action-result')).toContainText('Actual · '+ticket.outcomeLabels[output?'true':'false'].en);

  if(ticket.id==='sales-discount'){
    await expect(record).toHaveAttribute('data-confirmed',String(output));
    await expect(record).toHaveAttribute('data-delivery-demand',output?'10':'0');
    await expect(record).toHaveAttribute('data-delivery-count',output?'1':'0');
    await expect(record.locator('dl > div').filter({has:page.getByText('Delivery demand (units)',{exact:true})}).locator('dd')).toHaveText(output?'10':'0');
    await expect(record.locator('dl > div').filter({has:page.getByText('Delivery documents',{exact:true})}).locator('dd')).toHaveText(output?'1':'0');
  }
}
async function reproduceAndReset(page:Page,ticket:CodingTicket){
  const failing=ticket.cases.find(c=>c.id===ticket.reproduceCaseId)!;
  await expect(codingControl(page,'deploy')).toBeDisabled();
  await expect(codingControl(page,'case')).toHaveValue(ticket.reproduceCaseId);
  await codingControl(page,'reproduce').click();
  // The starter demonstrably produces the opposite of the expected business outcome.
  await codingRecordMatches(page,ticket,failing.id,!failing.expected);
  await codingControl(page,'reset').click();
  await expect(codingControl(page,'record-status')).toHaveText(ticket.initialStatus.en);
  if(ticket.id==='sales-discount'){
    await expect(codingControl(page,'record')).toHaveAttribute('data-delivery-demand','0');
    await expect(codingControl(page,'record')).toHaveAttribute('data-delivery-count','0');
  }
}
async function guideRoundTrip(page:Page,ticket:CodingTicket){
  await page.getByRole('button',{name:'Help and about',exact:true}).click();
  await expect(page).toHaveURL(/#\/guide$/);
  await expect(page.getByTestId('portal-guide')).toBeVisible();
  await page.getByTestId('guide-brick-code-test').click();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp('#/odoo/coding/'+ticket.id+'$'));
  await expect(codingControl(page,'workbench')).toBeVisible();
}
async function solveCoding(page:Page,ticket:CodingTicket,beforeDeploy?:()=>Promise<void>){
  await codingControl(page,'editor').fill(ticket.solutionCode);
  await codingControl(page,'run-tests').click();
  await expect(codingControl(page,'workbench')).toHaveAttribute('data-running','false',{timeout:codingWait});
  await expect(codingControl(page,'test-result')).toBeVisible({timeout:codingWait});
  for(const c of ticket.cases){
    const row=codingControl(page,'test-case-'+c.id);
    await expect(row).toBeVisible({timeout:codingWait});
    await expect(row).toHaveAttribute('data-passed','true',{timeout:codingWait});
    await expect(row).toContainText(c.label.en);
    await expect(row.locator('td').nth(0)).toContainText(c.expected?'True':'False');
    await expect(row.locator('td').nth(1)).toContainText(c.expected?'True':'False');
  }
  await expect(codingControl(page,'deploy')).toBeEnabled({timeout:codingWait});
  if(beforeDeploy) await beforeDeploy();
  await codingControl(page,'deploy').click();
  await expect(codingControl(page,'retest')).toBeEnabled();
  await expect(page.locator('.coding-verified-count strong')).toHaveText('0/2');
}
async function cancelStartingCoding(page:Page,ticket:CodingTicket){
  // Hold the real local module Worker request. This makes cancellation
  // deterministic even on a very fast browser, without mocking Python output.
  const pattern='**/assets/coding.worker-*.js';
  let requested=false;
  let release:(()=>void)|undefined;
  const handler=async(route:import('@playwright/test').Route)=>{
    requested=true;
    await new Promise<void>(resolve=>{release=resolve});
    await route.continue().catch(()=>{});
  };
  await page.route(pattern,handler);
  try{
    await codingControl(page,'editor').fill(ticket.solutionCode);
    await codingControl(page,'run-tests').click();
    await expect.poll(()=>requested,{timeout:10000}).toBe(true);
    await expect(codingControl(page,'workbench')).toHaveAttribute('data-running','true');
    await expect(codingControl(page,'workbench')).toHaveAttribute('data-runtime-phase','starting');
    await codingControl(page,'cancel').click();
    await expect(codingControl(page,'workbench')).toHaveAttribute('data-running','false');
    await expect(codingControl(page,'workbench')).toHaveAttribute('data-runtime-phase','idle');
    await expect(codingControl(page,'editor')).toHaveValue(ticket.solutionCode);
    await expect(codingControl(page,'error')).toContainText(/cancelled/i);
    await expect(codingControl(page,'deploy')).toBeDisabled();
  }finally{
    release?.();
    await page.unroute(pattern,handler);
  }
  // Releasing the interrupted request must not change the editor or result.
  await expect(codingControl(page,'editor')).toHaveValue(ticket.solutionCode);
  await expect(codingControl(page,'deploy')).toBeDisabled();
}
async function replayCoding(page:Page,ticket:CodingTicket,id:string){
  const c=ticket.cases.find(c=>c.id===id)!;
  await codingControl(page,'case').selectOption(id);
  await codingControl(page,'retest').click();
  await codingRecordMatches(page,ticket,id,c.expected);
}

test('Sales coding ticket reproduces, rejects a bad fix, deploys real Python and retests actual quotation outcomes',async ({page})=>{
  // Each Pyodide evaluation initializes a fresh isolated local worker; multiple
  // sequential evaluations need a cumulative allowance, not a looser worker bound.
  test.setTimeout(420000);
  await openLesson(page,'quotation');
  for (const step of referenceActions.quotation) await runAction(page,step);
  await actionCheck(page);
  await openCoding(page,'sales-discount');
  const ticket=codingTicket('sales-discount');
  await expect(page.getByRole('heading',{name:ticket.title.en,exact:true})).toBeVisible();
  await expect(page.getByText(ticket.brief.en,{exact:true})).toBeVisible();
  await expect(codingControl(page,'editor')).toHaveValue(ticket.starterCode);
  await expect(codingControl(page,'document-sheet')).toBeVisible();
  // Read-only Odoo file context is inspectable while the executable patch is
  // kept clearly separate; browsing files cannot overwrite the learner code.
  for (const file of ['manifest','model','tests','patch']) await expect(codingControl(page,'file-'+file)).toBeVisible();
  await codingControl(page,'file-model').click();
  await expect(codingControl(page,'file-preview')).toContainText('from odoo');
  await expect(codingControl(page,'file-preview').locator('textarea,input,[contenteditable=true]')).toHaveCount(0);
  await codingControl(page,'file-patch').click();
  await expect(codingControl(page,'editor')).toHaveValue(ticket.starterCode);
  // Real model examples are optional read-only educational references and
  // must not masquerade as runnable server/ORM code in this static site.
  await page.getByText('Real Odoo module pattern · read-only reference',{exact:true}).click();
  await expect(codingControl(page,'odoo-example')).toContainText('from odoo');
  await expect(page.getByText(/not executed here and not install-tested/i)).toBeVisible();
  await expect(codingControl(page,'editor')).toHaveValue(ticket.starterCode);
  await reproduceAndReset(page,ticket);
  // The new coding worker also enforces its restricted Python sandbox, not
  // only the legacy preview. An import cannot be deployed or run.
  await codingControl(page,'editor').fill('import os\ndef can_confirm(discount, role, threshold):\n    return True\n');
  await codingControl(page,'run-tests').click();
  await expect(codingControl(page,'error')).toContainText(/unsupported code/i,{timeout:codingWait});
  await expect(codingControl(page,'deploy')).toBeDisabled();
  // A blanket prohibition is not a fix and must never deploy.
  await codingControl(page,'editor').fill('def can_confirm(discount, role, threshold):\n    return False\n');
  await codingControl(page,'run-tests').click();
  await expect(codingControl(page,'test-case-standard')).toHaveAttribute('data-passed','false',{timeout:codingWait});
  await expect(codingControl(page,'test-case-excess-salesperson')).toHaveAttribute('data-passed','true');
  await expect(codingControl(page,'deploy')).toBeDisabled();
  // Opening the actual global guide and returning must preserve both the draft
  // and its failed test evidence, and may not mark the ticket complete.
  await guideRoundTrip(page,ticket);
  await expect(codingControl(page,'editor')).toHaveValue('def can_confirm(discount, role, threshold):\n    return False\n');
  await expect(codingControl(page,'stage')).toHaveAttribute('data-stage','edit');
  await expect(codingControl(page,'test-case-standard')).toHaveAttribute('data-passed','false');
  await expect(codingControl(page,'deploy')).toBeDisabled();
  // Test success alone is still insufficient. Visit help in that intermediate
  // stage as well, preserving the exact source and deployment readiness.
  await solveCoding(page,ticket,async()=>{
    await guideRoundTrip(page,ticket);
    await expect(codingControl(page,'editor')).toHaveValue(ticket.solutionCode);
    await expect(codingControl(page,'stage')).toHaveAttribute('data-stage','deploy');
    await expect(codingControl(page,'test-case-standard')).toHaveAttribute('data-passed','true');
    await expect(codingControl(page,'deploy')).toBeEnabled();
    await expect(codingControl(page,'complete')).not.toBeVisible();
  });
  // Failed reproduction is actually fixed in the same document view.
  await replayCoding(page,ticket,'excess-salesperson');
  await expect(codingControl(page,'complete')).not.toBeVisible();
  // Compare real outcomes from the original reproduction and same-case retest,
  // not a hard-coded success message: before allowed, after blocked.
  await expect(codingControl(page,'change-review')).toBeVisible();
  await expect(codingControl(page,'before')).toContainText(ticket.outcomeLabels.true.en);
  await expect(codingControl(page,'before')).toContainText('1 delivery document');
  await expect(codingControl(page,'after')).toContainText(ticket.outcomeLabels.false.en);
  await expect(codingControl(page,'after')).toContainText('0 delivery documents');
  await expect(page.locator('.coding-verified-count strong')).toHaveText('1/2');
  await expect(codingControl(page,'smart-document')).toBeDisabled();
  await guideRoundTrip(page,ticket);
  await expect(codingControl(page,'stage')).toHaveAttribute('data-stage','retest');
  await codingRecordMatches(page,ticket,'excess-salesperson',false);
  await expect(codingControl(page,'change-review')).toBeVisible();
  // Both accepted and rejected samples are essential; 20% is inclusive and the
  // manager exception produces precisely one delivery demand for the ten chairs.
  await replayCoding(page,ticket,'standard');
  await expect(codingControl(page,'complete')).toBeVisible();
  await expect(page.locator('.coding-verified-count strong')).toHaveText('2/2');
  // The linked delivery preview opens only when actual code-created business
  // consequences exist. It is a simulated related record, not an empty badge.
  await expect(codingControl(page,'smart-document')).toBeEnabled();
  await codingControl(page,'smart-document').click();
  await expect(codingControl(page,'related-record')).toBeVisible();
  await expect(codingControl(page,'related-record')).toContainText(/delivery/i);
  await expect(codingControl(page,'related-record')).toContainText('10');
  await replayCoding(page,ticket,'boundary');
  await replayCoding(page,ticket,'manager-exception');
  await codingControl(page,'retest').click();
  await codingRecordMatches(page,ticket,'manager-exception',true);
  await capture(page,'coding-sales-deployed');
  // An unsaved code edit cannot use the approval for the previous source.
  await codingControl(page,'editor').fill(ticket.starterCode);
  await expect(codingControl(page,'deploy')).toBeDisabled();
  await expect(codingControl(page,'workbench')).toHaveAttribute('data-deployed','false');
  await expect(codingControl(page,'stage')).toHaveAttribute('data-stage','edit');
  await expect(codingControl(page,'retest')).toHaveCount(0);
  await page.goto('./#/progress');
  await expect(page.getByTestId('portal-coding-progress')).toBeVisible();
  await expect(page.getByRole('progressbar',{name:'Coding progress',exact:true})).toHaveAttribute('value','1');
  await expect(page.getByRole('progressbar',{name:'Coding progress',exact:true})).toHaveAttribute('max','5');
  await expect(page.getByRole('progressbar',{name:'Overall progress'})).toHaveAttribute('value','1');
  const dl=page.waitForEvent('download');
  await page.getByTestId('export-progress').click();
  const exported=JSON.parse(await readFile((await (await dl).path())!,'utf8'));
  // The previous functional quotation remains completed, with its original
  // state; technical case runs have created no functional progress records.
  expect(exported.records).toHaveLength(1);
  expect(exported.records[0]).toMatchObject({lessonId:'quotation',completed:true,state:{quoteStatus:'sent'}});
  await page.reload();
  await expect(page.getByRole('progressbar',{name:'Coding progress',exact:true})).toHaveAttribute('value','1');
  await expect(page.getByRole('progressbar',{name:'Coding progress',exact:true})).toHaveAttribute('max','5');
  await page.goto('./#/catalog');
  await openLesson(page,'quotation');
  await salesRecord(page);
  await expect(state(page,'quoteStatus')).toContainText(/sent/i);
  await expect(page.getByTestId('lesson-completed')).toBeVisible();
});

for(const id of ['crm-required','purchase-minimum','inventory-low-stock','accounting-overdue']){
  test('Coding '+id+' reproduces the bug, tests actual code, deploys and retests opposite business outcomes',async ({page})=>{
    test.setTimeout(300000);
    const ticket=codingTicket(id);
    await openCoding(page,id);
    await reproduceAndReset(page,ticket);
    if(id==='crm-required') await cancelStartingCoding(page,ticket);
    await solveCoding(page,ticket);
    const failing=ticket.cases.find(c=>c.id===ticket.reproduceCaseId)!;
    await replayCoding(page,ticket,failing.id);
    await expect(codingControl(page,'complete')).not.toBeVisible();
    const opposite=ticket.cases.find(c=>c.expected!==failing.expected)!;
    await replayCoding(page,ticket,opposite.id);
    await expect(codingControl(page,'complete')).toBeVisible();
    await capture(page,'coding-'+id);
  });
}

test('coding catalogue and workbench keep language, dark theme and responsive layout distinct from functional training',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await openPortalHome(page);
  await page.getByTestId('language-select').selectOption('fr');
  await page.getByTestId('theme-toggle').click();
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  await expect(page.getByTestId('odoo-path-selector')).toBeVisible();
  await expect(page.getByTestId('functional-path')).toContainText(/fonctionnel/i);
  await page.getByTestId('start-coding').click();
  await expect(page.getByTestId('coding-catalog')).toBeVisible();
  const ticket=codingTicket('sales-discount');
  const card=page.getByTestId('coding-ticket-'+ticket.id);
  await expect(card).toContainText(ticket.title.fr);
  await card.getByRole('button').click();
  await expect(page.getByTestId('coding-workbench')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang','fr');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.getByText(ticket.brief.fr,{exact:true})).toBeVisible();
  await expect(codingControl(page,'editor')).toHaveValue(ticket.starterCode);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(392);
  await capture(page,'coding-mobile-dark-fr');
});
