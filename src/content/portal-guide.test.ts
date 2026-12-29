import { describe, expect, it } from 'vitest'
import { guideGroups } from './portal-guide'

describe('learning guide registry', () => {
  it('uses unique stable section and brick keys', () => {
    const sectionIds = guideGroups.map(group => group.id)
    expect(new Set(sectionIds).size).toBe(sectionIds.length)
    const brickIds = guideGroups.flatMap(group => group.bricks.map(brick => brick.id))
    expect(new Set(brickIds).size).toBe(brickIds.length)
  })
  it('keeps prior topics and adds a visible coding walkthrough', () => {
    const topics=guideGroups.flatMap(group=>group.bricks)
    expect(topics.length).toBe(16)
    expect(topics.map(topic=>topic.id)).toEqual(expect.arrayContaining(['choose-platform','preferences','progress-data','request','workspace','evaluate','technical','crm','sales','purchase','inventory','accounting','capstone','code-reproduce','code-test','code-deploy']))
    expect(topics.filter(topic=>topic.scene.layout==='coding').length).toBe(3)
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
          expect(brick.scene.area[lang].trim().length).toBeGreaterThan(0)
          expect(brick.scene.target[lang].trim().length).toBeGreaterThan(0)
          expect(brick.scene.message[lang].trim().length).toBeGreaterThan(0)
          expect(brick.scene.message[lang].length).toBeLessThanOrEqual(180)
          expect(['home','preferences','progress','tracks','workspace','record','coding']).toContain(brick.scene.layout)
          if (brick.scene.fields) expect(brick.scene.fields.every(field=>field.every(value=>value[lang].trim().length>0))).toBe(true)
          if (brick.destination) expect(['home','progress','guide','odoo']).toContain(brick.destination)
        }
      }
    }
  })
})
