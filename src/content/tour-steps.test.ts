import { describe, expect, it } from 'vitest'
import { tourAreaFor, tourSteps } from './tour-steps'
import { guideGroups } from './portal-guide'

describe('contextual guided tour registry', () => {
  it('has short clearly bilingual tours for all supported page areas', () => {
    const expectedCounts = {home:4,platforms:3,sap:2,salesforce:2,odoo:4,catalog:4,functional:5,production:5,coding:4,'coding-ticket':5,progress:3,guide:3}
    expect(Object.keys(tourSteps).sort()).toEqual(Object.keys(expectedCounts).sort())
    for(const [area, steps] of Object.entries(tourSteps)) {
      expect(steps).toHaveLength(expectedCounts[area as keyof typeof expectedCounts])
      expect(new Set(steps.map(step=>step.id)).size).toBe(steps.length)
      for(const step of steps) {
        expect(step.title.en.trim()).not.toBe('')
        expect(step.title.fr.trim()).not.toBe('')
        expect(step.body.en.trim()).not.toBe('')
        expect(step.body.fr.trim()).not.toBe('')
        expect(step.body.en).not.toBe(step.body.fr)
        for(const target of typeof step.target==='string'?[step.target]:step.target) {
          expect(target.trim()).not.toBe('')
        }
      }
    }
  })
  it('distinguishes the two functional workspaces and coding from legacy technical preview', () => {
    expect(tourAreaFor('lesson', 'functional')).toBe('functional')
    expect(tourAreaFor('lesson', 'production')).toBe('production')
    expect(tourAreaFor('lesson', 'technical')).toBeNull()
    expect(tourAreaFor('lesson')).toBeNull()
    expect(tourAreaFor('coding-ticket')).toBe('coding-ticket')
    for(const page of ['home','platforms','sap','salesforce','odoo','catalog','coding','progress','guide'] as const) expect(tourAreaFor(page)).toBe(page)
  })
  it('uses shared actual ERP workspace controls but distinguishes production record navigation', () => {
    const functional = tourSteps.functional
    const production = tourSteps.production
    expect(functional[0]!.target).toBe(production[0]!.target)
    expect(functional[1]!.target).toBe(production[1]!.target)
    expect(functional[2]!.target).not.toEqual(production[2]!.target)
    expect(functional[3]!.target).toEqual(production[3]!.target)
    expect(functional[4]!.target).toBe(production[4]!.target)
  })
  it('does not replace or alter the existing illustrated guide topics', () => {
    expect(guideGroups.flatMap(group=>group.bricks)).toHaveLength(29)
  })
})
