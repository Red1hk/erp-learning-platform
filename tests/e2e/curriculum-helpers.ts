import { expect, type Page } from '@playwright/test'

export async function revealMission(page: Page, id: string) {
  const mission=page.getByTestId('lesson-'+id)
  await expect(mission).toHaveCount(1)
  if(!await mission.isVisible()){
    const toggle=mission.locator('xpath=ancestor::section[starts-with(@data-testid,"module-section-")][1]').getByTestId(/^module-toggle-/)
    await expect(toggle).toHaveAttribute('aria-expanded','false')
    await toggle.click()
  }
  await expect(mission).toBeVisible()
  return mission
}
