import { expect, test, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const outside = new WeakMap<Page,string[]>()
const errors = new WeakMap<Page,string[]>()
test.beforeEach(async ({page,context,baseURL})=>{
  const blocked:string[]=[], uncaught:string[]=[]
  outside.set(page,blocked);errors.set(page,uncaught)
  const origin=new URL(baseURL!).origin
  page.on('pageerror',error=>uncaught.push(error.message))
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
  expect(outside.get(page),'no outside network runtime dependency').toEqual([])
  expect(errors.get(page),'no unhandled UI errors').toEqual([])
})
async function capture(page:Page,name:string){
  const dir=process.env.ERP_QA_SCREENSHOTS
  if(dir){await mkdir(dir,{recursive:true});await page.screenshot({path:join(dir,name+'.png'),animations:'disabled'})}
}

test('Contacts uses a parent-company form and related record, rejects bad input and survives a reload',async ({page})=>{
  await page.getByTestId('module-section-contacts').getByTestId('lesson-contacts-related-contact').click()
  await page.getByTestId('nav-apps').click()
  await page.getByTestId('app-contacts').click()
  await page.getByTestId('record-company').click()
  await page.getByTestId('contact-add').click()
  await expect(page.getByTestId('state-contactCompany')).toHaveText('Mosaic Offices')
  await page.getByTestId('field-contactName').fill('Lina Torres')
  await page.getByTestId('field-contactPosition').fill('Facilities Coordinator')
  await page.getByTestId('field-contactEmail').fill('not-valid-email')
  await page.getByTestId('action-saveContact').click()
  await expect(page.getByTestId('feedback')).toContainText('Enter a valid contact')
  await page.getByTestId('field-contactEmail').fill('lina.torres@example.org')
  await page.getByTestId('field-contactKind').selectOption('invoice')
  await page.getByTestId('action-saveContact').click()
  await expect(page.getByTestId('related-contacts-list')).toContainText('Invoice Address')
  await expect(page.getByTestId('criterion-contact-kind')).toContainText('Not yet met')
  await page.getByTestId('record-related-contact').click()
  await page.getByTestId('field-contactKind').selectOption('contact')
  await page.getByTestId('action-saveContact').click()
  await expect(page.getByTestId('related-contacts-list')).toContainText('Lina Torres')
  await capture(page,'expansion-contacts-company')
  await page.getByTestId('nav-contacts').click()
  await page.getByTestId('record-related-contact').click()
  await expect(page.getByTestId('field-contactEmail')).toHaveValue('lina.torres@example.org')
  await expect(page.getByTestId('field-contactKind')).toHaveValue('contact')
  await capture(page,'expansion-contacts-form')
  await page.getByTestId('check-work').click()
  await expect(page.getByTestId('lesson-completed')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('lesson-completed')).toBeVisible()
  await page.getByTestId('record-company').click()
  await expect(page.getByTestId('related-contacts-list')).toContainText('Lina Torres')
})

test('Project dependency blocks premature work, releases on predecessor completion and shows the real updated board in French',async ({page})=>{
  await page.getByTestId('module-section-project').getByTestId('lesson-project-task-dependency').click()
  await page.getByTestId('workspace-language-select').selectOption('fr')
  await page.getByTestId('workspace-theme-select').selectOption('dark')
  await page.getByTestId('nav-apps').click()
  await expect(page.getByTestId('app-project')).toContainText('Projet')
  await page.getByTestId('app-project').click()
  await page.getByTestId('record-project').click()
  await page.getByTestId('task-new').click()
  await page.getByTestId('field-projectTaskName').fill('Install workstations')
  await page.getByTestId('field-projectAssignee').selectOption('Omar Idrissi')
  await page.getByTestId('task-dependency').selectOption('survey')
  await page.getByTestId('action-saveProjectTask').click()
  await expect(page.getByTestId('state-projectTaskStatus')).toHaveText('En attente')
  await page.getByTestId('task-stage-inProgress').click()
  await expect(page.getByTestId('feedback')).toContainText('Terminez Site survey')
  await expect(page.getByTestId('task-stage-todo')).toHaveAttribute('aria-pressed','true')
  await capture(page,'expansion-project-blocked-fr')
  await page.getByRole('button',{name:'Tâches',exact:true}).click()
  await expect(page.getByTestId('project-column-todo').getByTestId('record-project-task')).toContainText('En attente')
  await page.getByTestId('record-survey').click()
  await page.getByTestId('action-completeSurvey').click()
  await expect(page.getByTestId('state-surveyDone')).toHaveText('Terminé')
  await page.getByRole('button',{name:'Tâches',exact:true}).click()
  await page.getByTestId('record-project-task').click()
  await expect(page.getByTestId('state-projectTaskStatus')).toHaveText('En cours')
  await page.getByTestId('task-stage-inProgress').click()
  await page.getByTestId('task-stage-review').click()
  await page.getByTestId('action-completeProjectTask').click()
  await expect(page.getByTestId('state-projectTaskStatus')).toHaveText('Terminé')
  await page.getByRole('button',{name:'Tâches',exact:true}).click()
  await expect(page.getByTestId('project-column-review').getByTestId('record-project-task')).toContainText('Terminé')
  await capture(page,'expansion-project-done-fr')
  await page.setViewportSize({width:390,height:844})
  await expect(page.getByTestId('project-board')).toBeVisible()
  expect((await page.getByTestId('project-column-todo').boundingBox())?.height).toBeLessThan(100)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)
  await capture(page,'expansion-project-mobile-fr')
  await page.getByTestId('check-work').click()
  await expect(page.getByTestId('lesson-completed')).toBeVisible()
  await expect(page.getByTestId('lesson-completed')).toContainText('Mission terminée')
})
