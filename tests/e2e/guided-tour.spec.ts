import { expect, test, type Page, type Locator } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const key = 'erp-lab-tour-v1';
const tour = (page:Page) => page.getByTestId('guided-tour');
const card = (page:Page) => tour(page).locator('[data-step]');
const next = (page:Page) => tour(page).getByTestId('tour-next');
const back = (page:Page) => tour(page).getByTestId('tour-back');
const done = (page:Page) => tour(page).getByTestId('tour-done');
const skip = (page:Page) => tour(page).getByTestId('tour-skip');
const replay = (page:Page) => page.getByTestId('replay-tour');
const spotlight = (page:Page) => tour(page).getByTestId('tour-highlight');
const outside = new WeakMap<Page,string[]>();
const errors = new WeakMap<Page,string[]>();

// Unlike the legacy workflow specifications, there is deliberately no
// initial preference or tour-state fixture here: every test is genuinely fresh.
test.beforeEach(async ({page,context,baseURL}) => {
  const blocked:string[]=[], uncaught:string[]=[];
  outside.set(page,blocked); errors.set(page,uncaught);
  const origin = new URL(baseURL!).origin;
  page.on('pageerror',error=>uncaught.push(error.message));
  page.on('console',message=>{
    if(message.type()==='error' && /content security policy|CSP violation/i.test(message.text())) uncaught.push(message.text());
  });
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin||url.protocol==='blob:'||url.protocol==='data:')return route.continue();
    blocked.push(url.href); await route.abort('blockedbyclient');
  });
});
test.afterEach(async ({page})=>{
  expect(outside.get(page),'onboarding must not load an external library or runtime service').toEqual([]);
  expect(errors.get(page),'no unhandled tour or CSP errors').toEqual([]);
});

async function assertStep(page:Page, step:number, count:number, fr=false) {
  await expect(tour(page)).toBeVisible();
  await expect(tour(page)).toHaveAttribute('aria-modal','true');
  await expect(tour(page)).toContainText(fr?`Étape ${step} sur ${count}`:`Step ${step} of ${count}`);
  await expect(tour(page).getByRole('heading')).toBeVisible();
}
async function finish(page:Page, count:number, fr=false) {
  for(let step=1;step<=count;step++){
    await assertStep(page,step,count,fr);
    await expect(tour(page).getByText(/element is unavailable|élément est indisponible/i), "every normal desktop step needs an existing anchor").toHaveCount(0);
    if(step<count) {
      await expect(next(page)).toBeEnabled();
      await next(page).click();
    } else {
      await expect(done(page)).toBeEnabled();
      await done(page).click();
    }
  }
  await expect(tour(page)).not.toBeVisible();
}
async function state(page:Page) {
  return page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key);
}
async function capture(page:Page,name:string) {
  const dir=process.env.ERP_QA_SCREENSHOTS;
  if(dir){await mkdir(dir,{recursive:true}); await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'});}
}
async function anchored(page:Page, target:Locator) {
  await expect(target).toBeVisible();
  await expect.poll(async()=>{
    const t=await target.boundingBox(), s=await spotlight(page).boundingBox();
    if(!t||!s)return false;
    // True spotlight follows the current real DOM control, not a mock image.
    return s.x<=t.x+1 && s.y<=t.y+1 && s.x+s.width>=t.x+t.width-1 && s.y+s.height>=t.y+t.height-1 &&
      Math.abs(s.x+s.width/2-(t.x+t.width/2))<10 && Math.abs(s.y+s.height/2-(t.y+t.height/2))<10;
  },{message:'spotlight must enclose the actual control'}).toBe(true);
  const s=(await spotlight(page).boundingBox())!, c=(await card(page).boundingBox())!;
  expect(s.x+s.width<=c.x || c.x+c.width<=s.x || s.y+s.height<=c.y || c.y+c.height<=s.y,'coachmark must not cover its own highlighted control').toBe(true);
}
async function withinViewport(page:Page, element:Locator) {
  await expect.poll(async()=>{
    const b=await element.boundingBox(); if(!b)return false;
    const v=page.viewportSize()!;
    return b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+1;
  }).toBe(true);
}
async function progressSnapshot(page:Page) {
  return page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const r=indexedDB.open('erp-learning-platform-progress',1);
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    try {
      const result=await new Promise<unknown>((resolve,reject)=>{
        const r=db.transaction('progress','readonly').objectStore('progress').get('current');
        r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
      });
      return result??null;
    }finally{db.close();}
  });
}

test('first visitor sees the real home target, advances only on explicit action, and returns to normal navigation',async ({page})=>{
  await page.goto('./');
  await assertStep(page,1,4);
  const target=page.getByTestId('portal-nav-odoo');
  await anchored(page,target);
  const before=await progressSnapshot(page);
  const initial=await card(page).getAttribute('data-step');
  const url=page.url();
  // The actual button is under a modal spotlight; forwarding its pointer click
  // must not accidentally navigate or do business work.
  const bounds=(await target.boundingBox())!;
  await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  await expect(card(page)).toHaveAttribute('data-step',initial!);
  await expect(page).toHaveURL(url);
  await page.waitForTimeout(1250);
  await expect(card(page)).toHaveAttribute('data-step',initial!);
  // Native modal semantics keep keyboard focus in the tour.
  for(const direction of ['Tab','Shift+Tab'])for(let i=0;i<6;i++){
    await page.keyboard.press(direction);
    expect(await tour(page).evaluate(el=>el.contains(document.activeElement)),'keyboard cannot escape modal').toBe(true);
  }
  await capture(page,'tour-home-desktop-en-light');
  await next(page).focus();
  await page.keyboard.press('Enter');
  await assertStep(page,2,4);
  const second=await card(page).getAttribute('data-step');
  expect(second).not.toBe(initial);
  await back(page).click();
  await assertStep(page,1,4);
  await expect(card(page)).toHaveAttribute('data-step',initial!);
  await finish(page,4);
  await expect(page).toHaveURL(url);
  expect(await progressSnapshot(page)).toEqual(before);
  expect(await state(page)).toEqual({version:1,auto:true,seen:['home']});
  await page.reload();
  await expect(page.getByTestId('portal-home')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
  await target.click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await assertStep(page,1,3);
  await finish(page,3);
  await page.getByTestId('choose-platform-odoo').click();
  await assertStep(page,1,4);
  await expect(page.getByTestId('odoo-path-selector')).toBeVisible();
  await finish(page,4);
  expect((await state(page)).seen).toEqual(['home','platforms','odoo']);
  await page.getByTestId('start-functional').click();
  await assertStep(page,1,4);
  await finish(page,4);
  await page.reload();
  await expect(page.getByTestId('functional-catalog')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
});

test('direct lesson tour and production tour explain live controls without mutating mission state',async({page})=>{
  await page.goto('./#/lesson/quotation/guided');
  await assertStep(page,1,5);
  await anchored(page,page.getByTestId('nav-apps'));
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','false');
  const before=await progressSnapshot(page);
  const url=page.url();
  await capture(page,'tour-functional-desktop-en-light');
  await finish(page,5);
  await expect(page).toHaveURL(url);
  expect(await progressSnapshot(page)).toEqual(before);
  expect((await state(page)).seen).toEqual(['functional']);
  await page.goto('./#/lesson/mrp-manufacture/guided');
  await assertStep(page,1,5);
  await anchored(page,page.getByTestId('nav-apps'));
  await expect(page.getByTestId('progress-save-status')).toHaveAttribute('data-saving','false');
  const production=await progressSnapshot(page);
  await capture(page,'tour-production-desktop-en-light');
  await finish(page,5);
  expect((await state(page)).seen).toEqual(['functional','production']);
  expect(await progressSnapshot(page)).toEqual(production);
});

test('coding catalogue, coding ticket and progress have independent tours and do not execute the exercise',async({page})=>{
  await page.goto('./#/odoo/coding');
  await assertStep(page,1,4);
  await finish(page,4);
  await page.goto('./#/odoo/coding/sales-discount');
  await assertStep(page,1,5);
  await expect(page.getByTestId('coding-stage')).toHaveAttribute('data-stage','reproduce');
  await expect(page.getByTestId('coding-workbench')).toHaveAttribute('data-running','false');
  await capture(page,'tour-coding-desktop-en-light');
  const code=await page.getByTestId('coding-editor').inputValue();
  await finish(page,5);
  await expect(page.getByTestId('coding-stage')).toHaveAttribute('data-stage','reproduce');
  await expect(page.getByTestId('coding-workbench')).toHaveAttribute('data-running','false');
  await expect(page.getByTestId('coding-workbench')).toHaveAttribute('data-deployed','false');
  await expect(page.getByTestId('coding-editor')).toHaveValue(code);
  await page.goto('./#/progress');
  await assertStep(page,1,3);
  await finish(page,3);
  expect((await state(page)).seen).toEqual(['coding','coding-ticket','progress']);
});

test('Skip and Escape suppress automatic tours but manual replay on the same page restores focus',async({page})=>{
  await page.goto('./');
  await assertStep(page,1,4);
  await skip(page).click();
  await expect(tour(page)).not.toBeVisible();
  expect((await state(page)).auto).toBe(false);
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  await expect(page.getByTestId('odoo-path-selector')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
  await page.reload();
  await expect(page.getByTestId('odoo-path-selector')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
  const url=page.url();
  await replay(page).click();
  await assertStep(page,1,4);
  await page.keyboard.press('Escape');
  await expect(tour(page)).not.toBeVisible();
  await expect(replay(page)).toBeFocused();
  await expect(page).toHaveURL(url);
  await replay(page).click();
  await finish(page,4);
  await expect(replay(page)).toBeFocused();
  await expect(page).toHaveURL(url);
  expect((await state(page)).auto).toBe(false);
});

test('v0.7 existing preferences are respected and the same illustrated guide is still available',async({page,context})=>{
  await context.addInitScript(()=>{
    if(!localStorage.getItem('erp-lab-preferences-v1'))localStorage.setItem('erp-lab-preferences-v1',JSON.stringify({language:'en',theme:'light'}));
  });
  await page.goto('./#/guide');
  await expect(page.getByTestId('portal-guide')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
  const topic=page.getByTestId('guide-current-topic');
  const original=await topic.innerText();
  await expect(page.getByTestId('guide-preview')).toBeVisible();
  await expect(page.getByTestId('guide-callout')).toBeVisible();
  await page.getByTestId('guide-replay-tour').click();
  await assertStep(page,1,3);
  await finish(page,3);
  await expect(topic).toHaveText(original);
  await expect(page.getByTestId('guide-preview')).toBeVisible();
  await page.getByTestId('guide-next').click();
  await expect(topic).not.toHaveText(original);
  expect((await state(page)).auto).toBe(false);
});

test('390px French dark visit keeps message and true target inside viewport with no horizontal overflow',async({page,context})=>{
  await context.addInitScript(()=>{
    localStorage.setItem('erp-lab-preferences-v1',JSON.stringify({language:'fr',theme:'dark'}));
    // Actual onboarding is enabled for a new locale/theme user, not the migrated visitor.
    if(!localStorage.getItem('erp-lab-tour-v1'))localStorage.setItem('erp-lab-tour-v1',JSON.stringify({version:1,auto:true,seen:[]}));
  });
  await page.setViewportSize({width:390,height:844});
  await page.goto('./');
  await assertStep(page,1,4,true);
  await expect(tour(page)).toHaveAttribute('data-theme','dark');
  await expect(next(page)).toContainText('Suivant');
  await anchored(page,page.getByTestId('portal-nav-odoo'));
  for(let i=1;i<=4;i++){
    await assertStep(page,i,4,true);
    await withinViewport(page,card(page));
    if(await spotlight(page).isVisible()) await withinViewport(page,spotlight(page));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
    if(i===1)await capture(page,'tour-home-mobile-fr-dark');
    await expect(tour(page).getByText(/élément est indisponible/i)).toHaveCount(0);
    if(i<4)await next(page).click();
    else await done(page).click();
  }
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await assertStep(page,1,3,true);
  await finish(page,3,true);
  await page.getByTestId('choose-platform-odoo').click();
  await assertStep(page,1,4,true);
  for(let i=1;i<=4;i++){
    await withinViewport(page,card(page));
    if(await spotlight(page).isVisible()) await withinViewport(page,spotlight(page));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
    if(i===2)await capture(page,'tour-odoo-mobile-fr-dark');
    await expect(tour(page).getByText(/élément est indisponible/i)).toHaveCount(0);
    if(i<4)await next(page).click();else await done(page).click();
  }
  await expect(tour(page)).not.toBeVisible();
});

test('missing anchor degrades to an actionable centered message rather than blocking the visit',async({page})=>{
  await page.goto('./');
  await assertStep(page,1,4);
  await finish(page,4);
  await page.addStyleTag({content:'[data-testid="portal-nav-odoo"] { display:none!important }'});
  await replay(page).click();
  await assertStep(page,1,4);
  await expect(spotlight(page)).not.toBeVisible();
  await expect(tour(page)).toContainText(/unavailable/i);
  await withinViewport(page,card(page));
  await next(page).click();
  await assertStep(page,2,4);
  await finishFromCurrent(page,2,4);
});

async function finishFromCurrent(page:Page,current:number,total:number) {
  for(let i=current;i<=total;i++){
    await assertStep(page,i,total);
    if(i<total)await next(page).click();else await done(page).click();
  }
  await expect(tour(page)).not.toBeVisible();
}

test('external route interruption restarts the new area, without marking the interrupted area seen',async({page})=>{
  await page.goto('./');
  await assertStep(page,1,4);
  await next(page).click();
  await assertStep(page,2,4);
  await page.evaluate(()=>{location.hash='#/progress'});
  await assertStep(page,1,3);
  await expect(page.getByTestId('portal-progress')).toBeVisible();
  await finish(page,3);
  expect((await state(page)).seen).toEqual(['progress']);
  await page.goto('./#/home');
  await assertStep(page,1,4);
  await finish(page,4);
  expect((await state(page)).seen).toEqual(['progress','home']);
});

test('denied tour storage is nonfatal and keeps the dismissal for the current visit',async({page,context})=>{
  await context.addInitScript(()=>{
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='erp-lab-tour-v1')throw new DOMException('Storage denied','QuotaExceededError');
      original.call(this,k,v);
    };
  });
  await page.goto('./');
  await assertStep(page,1,4);
  await skip(page).click();
  await expect(tour(page)).not.toBeVisible();
  await page.getByTestId('portal-nav-odoo').click();
  await expect(page.getByTestId('portal-platforms')).toBeVisible();
  await page.getByTestId('choose-platform-odoo').click();
  await expect(page.getByTestId('odoo-path-selector')).toBeVisible();
  await expect(tour(page)).not.toBeVisible();
  await replay(page).click();
  await finish(page,4);
});


test('SAP and Salesforce onboarding highlight their separate learning paths without changing completion',async({page})=>{
  await page.goto('./#/sap')
  await assertStep(page,1,2)
  await anchored(page,page.getByTestId('sap-functional-path'))
  await finish(page,2)
  await expect(page.getByTestId('sap-lab')).toBeVisible()
  await page.getByTestId('sap-functional-path').click()
  await page.getByRole('button',{name:'Replay tour',exact:true}).click()
  await assertStep(page,1,2)
  await finish(page,2)
  await page.goto('./#/salesforce')
  await assertStep(page,1,2)
  await anchored(page,page.getByTestId('salesforce-functional-path'))
  await finish(page,2)
  await expect(page.getByTestId('salesforce-lab')).toBeVisible()
  expect((await state(page)).seen).toEqual(['sap','salesforce'])
  expect(await page.evaluate(()=>localStorage.getItem('erp-lab-vendor-progress-v1'))).toBeNull()
})
