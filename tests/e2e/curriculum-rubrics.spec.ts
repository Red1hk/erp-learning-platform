import { expect, test } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

test.beforeEach(async ({context,page})=>{
  await context.addInitScript(()=>localStorage.setItem('erp-lab-tour-v1',JSON.stringify({version:1,auto:false,seen:[]})))
  await page.goto('./#/catalog')
})
test('module headings collapse independently and bulk controls preserve the curriculum',async({page})=>{
  const crm=page.getByTestId('module-toggle-crm')
  const sales=page.getByTestId('module-toggle-sales')
  const quotation=page.getByTestId('lesson-quotation')
  await expect(page.getByTestId('functional-catalog').getByTestId(/^module-toggle-/)).toHaveCount(11)
  await expect(crm).toHaveAttribute('aria-expanded','true')
  await expect(sales).toHaveAttribute('aria-expanded','false')
  await expect(quotation).toBeHidden()
  await sales.focus()
  await page.keyboard.press('Enter')
  await expect(sales).toHaveAttribute('aria-expanded','true')
  await expect(quotation).toBeVisible()
  await expect(crm).toHaveAttribute('aria-expanded','true')
  await page.getByTestId('collapse-modules').click()
  await expect(crm).toHaveAttribute('aria-expanded','false')
  await expect(quotation).toBeHidden()
  await expect(page.locator('.module-toggle[aria-expanded="true"]')).toHaveCount(0)
  await page.getByTestId('expand-modules').click()
  await expect(page.locator('.module-toggle[aria-expanded="true"]')).toHaveCount(11)
  await expect(page.locator('.mission-row:visible')).toHaveCount(16)
  await page.getByTestId('collapse-modules').click()
  await page.getByRole('searchbox',{name:'Search missions'}).fill('Request and confirm a supplier quotation')
  await expect(page.getByTestId('lesson-purchase-rfq')).toBeVisible()
  await expect(page.getByTestId('module-toggle-purchase')).toHaveAttribute('aria-expanded','true')
  await page.getByTestId('module-toggle-purchase').click()
  await expect(page.getByTestId('lesson-purchase-rfq')).toBeHidden()
  await page.getByRole('searchbox',{name:'Search missions'}).fill('')
  await expect(page.locator('.module-toggle[aria-expanded="true"]')).toHaveCount(0)
  await page.getByTestId('module-filter').selectOption('manufacturing')
  await expect(page.getByTestId('lesson-mrp-manufacture')).toBeVisible()
  await expect(page.getByTestId('module-section-crm')).toHaveCount(0)
  await page.getByTestId('catalog-clear').click()
  await expect(page.locator('.module-toggle')).toHaveCount(11)
  await expect(page.locator('.module-toggle[aria-expanded="true"]')).toHaveCount(0)
})
test('French dark mobile rubric maintains readable hierarchy and opens a mission',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('fr')
  await page.getByRole('button',{name:/thème sombre/i}).click()
  const header=page.getByTestId('module-toggle-sales')
  await expect(header).toContainText('Ventes')
  await header.click()
  await expect(page.getByTestId('lesson-quotation')).toBeVisible()
  const sizes=await header.evaluate(el=>{
    const title=el.querySelector('.module-title')!
    const section=el.closest('section')!
    return [parseFloat(getComputedStyle(title).fontSize),parseFloat(getComputedStyle(section.querySelector('.mission-name h4')!).fontSize)]
  })
  expect(sizes[0]).toBeGreaterThan(sizes[1])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
  const dir=process.env.ERP_QA_SCREENSHOTS
  if(dir){await mkdir(dir,{recursive:true});await header.scrollIntoViewIfNeeded();await page.screenshot({path:join(dir,'rubrics-fr-dark-mobile.png')})}
  await page.getByTestId('lesson-quotation').click()
  await expect(page).toHaveURL(/#\/lesson\/quotation\/guided/)
})
