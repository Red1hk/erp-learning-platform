import {expect,test,type Page} from '@playwright/test'
async function open(page:Page,id:string){
 await page.goto('./#/salesforce')
 await page.getByTestId(id.startsWith('sf-soql')?'salesforce-coding-path':'salesforce-functional-path').click()
 const row=page.getByTestId('salesforce-open-'+id)
 if(!await row.isVisible())await row.locator('xpath=ancestor::details[1]').locator('summary').click()
 await row.click()
}
const click=(page:Page,id:string)=>page.getByTestId(id).click()
const stage=async(page:Page,n:number)=>{await click(page,'sf-stage-'+n);await click(page,'sf-mark-stage')}
const check=async(page:Page)=>{await click(page,'sf-check-mission');await expect(page.getByTestId('sf-mission-result')).toHaveText('Mission complete!')}
test.beforeEach(async({context})=>{await context.addInitScript(()=>{if(!localStorage.getItem('erp-lab-tour-v1'))localStorage.setItem('erp-lab-tour-v1',JSON.stringify({version:1,auto:false,seen:[]}))})})
test('follow-up creates and completes a task independently',async({page})=>{
 await open(page,'sf-followup');await click(page,'sf-open-record');await click(page,'sf-activity')
 await page.getByTestId('sf-task-day').fill('31');await click(page,'sf-create-task');await expect(page.getByTestId('sf-feedback')).toContainText('1 to 30')
 await page.getByTestId('sf-task-day').fill('15');await click(page,'sf-create-task');await expect(page.getByTestId('sf-task-status')).toContainText('Open');await click(page,'sf-complete-task');await expect(page.getByTestId('sf-task-status')).toContainText('Completed')
 await expect(page.getByTestId('sf-stage')).toHaveText('Proposal/Price Quote');await check(page)
 await page.getByRole('button',{name:'Reset scenario'}).click();await click(page,'sf-open-record');await click(page,'sf-activity');await expect(page.getByTestId('sf-create-task')).toBeVisible()
})
test('forecast review reflects close date and stage',async({page})=>{
 await open(page,'sf-forecast');await click(page,'sf-open-record');await click(page,'sf-review-forecast');await expect(page.getByTestId('sf-feedback')).toContainText('closing day')
 await page.getByTestId('sf-close-day').fill('25');await click(page,'sf-save-close-day');await stage(page,3)
 await expect(page.getByTestId('sf-forecast-category')).toHaveText('Commit');await click(page,'sf-review-forecast');await check(page)
 await page.getByTestId('sf-close-day').fill('24');await click(page,'sf-save-close-day');await expect(page.getByTestId('sf-forecast-status')).toHaveText('Not reviewed')
})
test('final assessment cannot close before the new activity and forecast checks',async({page})=>{
 await open(page,'sf-final-assessment');await click(page,'sf-open-record');await click(page,'sf-activity');await click(page,'sf-log-call');await click(page,'sf-qualify');await click(page,'sf-convert-open');await click(page,'sf-convert-confirm')
 await click(page,'sf-nav-opportunities');await click(page,'sf-open-record');await click(page,'sf-related');await page.getByTestId('sf-product-quantity').fill('12');await click(page,'sf-add-product');await click(page,'sf-add-role')
 await stage(page,1);await stage(page,2);await click(page,'sf-activity');await click(page,'sf-log-acceptance');await stage(page,3);await stage(page,4);await expect(page.getByTestId('sf-feedback')).toContainText('Finish the follow-up')
 await click(page,'sf-create-task');await click(page,'sf-complete-task');await click(page,'sf-details');await click(page,'sf-save-close-day');await click(page,'sf-review-forecast');await stage(page,4);await expect(page.getByTestId('sf-forecast-category')).toHaveText('Closed');await check(page)
 await expect(page.locator('.sf-criteria h3')).toHaveText('Success criteria · 9/9')
})
test('SOQL amount boundary returns the exact matching local records',async({page})=>{
 await open(page,'sf-soql-high-value');await click(page,'sf-run-code');await expect(page.getByTestId('sf-code-result')).toContainText('requirements are not met')
 await page.getByTestId('sf-code').fill('SELECT Name, Amount FROM Opportunity WHERE Amount >= 3000');await click(page,'sf-run-code')
 await expect(page.getByTestId('sf-code-rows')).toContainText('Atlas — Office chairs');await expect(page.getByTestId('sf-code-rows')).toContainText('Nord Workspace');await expect(page.getByTestId('sf-code-result')).toHaveText('All checks passed!')
})
