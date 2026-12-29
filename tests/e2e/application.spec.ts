import { expect, test, type Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lessons, referenceActions } from '../../src/content/lessons';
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
  await page.goto('./#/catalog');
});
test.afterEach(async ({page})=>{
  expect(external.get(page) ?? [],'the lab must not use a third-party service or CDN at runtime').toEqual([]);
  expect(uncaught.get(page) ?? [],'uncaught UI error').toEqual([]);
});

async function openLesson(page:Page,id:string){
  await page.getByTestId('lesson-'+id).click();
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
async function navigateCatalog(page:Page){
  await page.getByRole('button',{name:'ERP Lab home',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Learning paths',exact:true})).toBeVisible();
}

test('catalog, simulation trust, keyboard and guided quotation outcome', async ({page})=>{
  // A user can discover and launch the first lesson without a mouse.
  const first=page.getByTestId('lesson-quotation');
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
  await openLesson(page,'discount-approval');
  await page.getByRole('button',{name:'Technical lab',exact:true}).click();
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
  await openLesson(page,'discount-approval');
  await page.getByRole('button',{name:'Technical lab',exact:true}).click();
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
  const sections = ['crm','sales','purchase','inventory','accounting','capstone'];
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
  await expect(page.getByTestId('module-section-capstone').getByTestId('lesson-full-erp-capstone')).toBeVisible();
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
