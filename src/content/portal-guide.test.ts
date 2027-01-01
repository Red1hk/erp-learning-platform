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
    expect(topics.length).toBe(35)
    expect(topics.map(topic=>topic.id)).toEqual(expect.arrayContaining(['choose-platform','preferences','progress-data','request','workspace','evaluate','technical','crm','sales','purchase','inventory','accounting','contacts','project','capstone','manufacturing','quality','maintenance','production-capstone','code-reproduce','code-test','code-deploy','version-selection','sap-purchase-receipt','sap-invoice','sap-code','sf-convert','sf-opportunity','sf-code','sap-delivery-exceptions','sap-discrepancy','sap-final','sf-follow-up','sf-forecast-guide','sf-final']))
    expect(topics.filter(topic=>topic.scene.layout==='coding').length).toBe(3)
  })
  it('uses task-specific record data and exact focus controls', () => {
    const topics=guideGroups.flatMap(group=>group.bricks)
    const scene = (id:string) => topics.find(x=>x.id===id)!.scene
    expect(scene('crm').table).toBeUndefined()
    expect(scene('crm').target.en).toBe('New Quotation')
    expect(scene('crm').fields?.some(([,v])=>v.en==='Mosaic Offices')).toBe(true)
    expect(scene('purchase').table?.rows[0]?.map(v=>v.en)).toEqual(['Atlas Task Chair','20','€80'])
    expect(scene('accounting').target.en).toBe('Pay')
    expect(scene('accounting').table).toBeUndefined()
    expect(scene('contacts').fields?.some(([k])=>k.en==='Contact Type')).toBe(true)
    expect(scene('project').fields?.some(([k,v])=>k.en==='Blocked by'&&v.en==='Site survey')).toBe(true)
    for(const {scene:s} of topics) {
      if(s.table) {
        expect(s.table.rows.every(row=>row.length===s.table!.columns.length)).toBe(true)
        for (const lang of ['en','fr'] as const) expect([...s.table.columns,...s.table.rows.flat()].every(v=>v[lang].trim())).toBe(true)
      }
      if(s.stages) expect(s.activeStage).toBeLessThan(s.stages.length)
    }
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
          expect(['home','preferences','progress','tracks','workspace','record','coding','versions','vendor']).toContain(brick.scene.layout)
          if (brick.scene.fields) expect(brick.scene.fields.every(field=>field.every(value=>value[lang].trim().length>0))).toBe(true)
          if (brick.destination) expect(['home','platforms','sap','salesforce','progress','guide','odoo']).toContain(brick.destination)
        }
      }
    }
  })
})
