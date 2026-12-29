import { describe, expect, it } from 'vitest'
import { guideGroups } from './portal-guide'

describe('learning guide registry', () => {
  it('uses unique stable section and brick keys', () => {
    const sectionIds = guideGroups.map(group => group.id)
    expect(new Set(sectionIds).size).toBe(sectionIds.length)
    const brickIds = guideGroups.flatMap(group => group.bricks.map(brick => brick.id))
    expect(new Set(brickIds).size).toBe(brickIds.length)
  })
  it('provides a complete English and French guide for every brick', () => {
    for (const group of guideGroups) {
      for (const lang of ['en','fr'] as const) {
        expect(group.title[lang].trim().length).toBeGreaterThan(0)
        expect(group.intro[lang].trim().length).toBeGreaterThan(0)
        expect(group.bricks.length).toBeGreaterThan(0)
        for (const brick of group.bricks) {
          expect(brick.title[lang].trim().length).toBeGreaterThan(0)
          expect(brick.description[lang].trim().length).toBeGreaterThan(0)
          expect(brick.steps.length).toBeGreaterThanOrEqual(2)
          expect(brick.steps.every(step => step[lang].trim().length > 0)).toBe(true)
          if (brick.destination) expect(['home','progress','guide','odoo']).toContain(brick.destination)
        }
      }
    }
  })
})
