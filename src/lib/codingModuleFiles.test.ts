import { describe, expect, it } from 'vitest'
import { codingTickets } from '../content/coding-tickets'
import { codingModuleFiles } from './codingModuleFiles'

describe('Odoo-inspired coding file explorer',()=>{
  it.each(codingTickets)('provides module-specific reference files and a single editable patch: $id',ticket=>{
    const {folder,files}=codingModuleFiles(ticket)
    expect(folder).toMatch(/^training_/)
    expect(files.map(f=>f.kind)).toEqual(['manifest','model','patch','tests'])
    const patch=files.find(f=>f.kind==='patch')
    expect(patch).toEqual({path:'rules.py',kind:'patch'})
    const model=files.find(f=>f.kind==='model')
    expect(model?.path).toMatch(/^models\/.+\.py$/)
    expect(model?.content).toBe(ticket.odooExample)
    const manifest=files.find(f=>f.kind==='manifest')
    expect(manifest?.content).toContain('"depends"')
    expect(manifest?.content).toContain('"installable": True')
    expect(files.find(f=>f.kind==='tests')?.content?.split('\n')).toHaveLength(ticket.cases.length)
    for (const line of files.find(f=>f.kind==='tests')!.content!.split('\n')) {
      expect(line).toContain('assert '+ticket.functionName+'(')
      expect(line).toMatch(/ is (True|False)$/)
    }
  })
  it('shows dependency names appropriate to each model',()=>{
    const actual=Object.fromEntries(codingTickets.map(t=>[t.module,codingModuleFiles(t).files[0].content]))
    expect(actual.Sales).toContain('"sale_stock"')
    expect(actual.CRM).toContain('"crm"')
    expect(actual.Purchase).toContain('"purchase_stock"')
    expect(actual.Inventory).toContain('"stock"')
    expect(actual.Accounting).toContain('"account"')
  })
})
