import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { loadPyodide, type PyodideInterface } from 'pyodide'
import { codingTickets, getCodingTicket, codingCases, odooAddonExample, type CodingTicket } from '../content/coding-tickets'
import { allCodingTestsPassed, applyCodingOutput, initialCodingRecord, runCodingRule, type CodingReport } from './codingEngine'
import { CODING_HARNESS } from './codingHarness'

let py:PyodideInterface
beforeAll(async()=>{py=await loadPyodide()},60_000)
function run(ticket:CodingTicket,source:string,caseIds?:string[]):CodingReport {
  const selected=codingCases(ticket.id,caseIds)!
  py.globals.set('__coding_request_json',JSON.stringify({code:source,cases:selected.cases,functionName:ticket.functionName,parameters:ticket.parameters}))
  try{return JSON.parse(py.runPython(CODING_HARNESS))}
  finally{py.globals.delete('__coding_request_json')}
}
describe('independent bilingual coding track',()=>{
  it('provides five distinct modules, complete localized instructions and actual Odoo references',()=>{
    expect(codingTickets).toHaveLength(5)
    expect(new Set(codingTickets.map(t=>t.id)).size).toBe(5)
    expect(new Set(codingTickets.map(t=>t.module)).size).toBe(5)
    for(const t of codingTickets){
      for(const x of [t.title,t.brief,t.description,t.hint,t.explanation,t.action,t.initialStatus,t.recordTitle,t.moduleLabel,t.odooExampleNote,...t.steps,...t.parameterLabels,...t.cases.map(c=>c.label)]){
        expect(x.en).not.toBe('')
        expect(x.fr).not.toBe('')
      }
      expect(t.parameterLabels).toHaveLength(t.parameters.length)
      expect(t.odooModelSource).toMatch(/^https:\/\/github\.com\/odoo\/odoo\/blob\/20\.0\/addons\//)
      expect(t.odooExample).toContain('class Training')
      expect(t.reference.url).toMatch(/^https:\/\/www\.odoo\.com\/documentation\/20\.0\/developer\//)
      expect(t.cases.find(c=>c.id===t.reproduceCaseId)).toBeDefined()
      expect(t.cases.filter(c=>c.expected===true).length).toBeGreaterThan(0)
      expect(t.cases.filter(c=>c.expected===false).length).toBeGreaterThan(0)
      expect(t.cases.every(c=>c.inputs.length===t.parameters.length)).toBe(true)
    }
  })
  it('provides read-only Odoo examples with syntactically valid Python; never executes those imports or classes',()=>{
    for(const t of codingTickets){
      py.globals.set('__read_only_excerpt',t.odooExample)
      try {
        expect(py.runPython('import ast\nast.parse(__read_only_excerpt); True')).toBe(true)
      } finally {
        py.globals.delete('__read_only_excerpt')
      }
    }
    expect(odooAddonExample.tree).toContain('__manifest__.py')
    expect(odooAddonExample.rootInit).toBe('from . import models')
    expect(odooAddonExample.modelsInit).toBe('from . import sale_order')
    expect(odooAddonExample.manifest).toContain('sale_stock')
  })
  it.each(codingTickets)('$id executes actual Python and its solution passes every distinct case',(ticket)=>{
    const wrong=run(ticket,ticket.starterCode)
    expect(wrong.kind).toBe('results')
    if(wrong.kind==='results'){
      expect(wrong.results.find(r=>r.id===ticket.reproduceCaseId)?.passed).toBe(false)
      expect(wrong.results.some(r=>r.passed)).toBe(true)
    }
    expect(allCodingTestsPassed(ticket,wrong)).toBe(false)
    const right=run(ticket,ticket.solutionCode)
    expect(allCodingTestsPassed(ticket,right)).toBe(true)
    if(right.kind==='results'){
      expect(right.results.map(r=>r.value)).toEqual(ticket.cases.map(c=>c.expected))
      expect(right.results.every(r=>r.actual==='True'||r.actual==='False')).toBe(true)
    }
  })
  it.each(codingTickets)('$id applies real faulty/fixed output to visible independent business records',(t)=>{
    const caseId=t.reproduceCaseId
    const initial=initialCodingRecord(t.id,caseId)
    const wrong=run(t,t.starterCode,[caseId]),right=run(t,t.solutionCode,[caseId])
    expect(wrong.kind).toBe('results');expect(right.kind).toBe('results')
    if(wrong.kind==='results'&&right.kind==='results'){
      expect(wrong.results[0].value).not.toBe(right.results[0].value)
      const before=applyCodingOutput(t.id,caseId,wrong.results[0].value!)
      const after=applyCodingOutput(t.id,caseId,right.results[0].value!)
      expect(before).not.toEqual(after)
      expect(initialCodingRecord(t.id,caseId)).toEqual(initial)
      expect(initial.confirmed).toBe(false)
      expect(initial.deliveryCount).toBe(0)
    }
  })
  it('enforces the ORIGINAL 20%-inclusive policy and creates exactly one ten-unit demand only on confirmation',()=>{
    const t=getCodingTicket('sales-discount')!
    const r=run(t,t.solutionCode)
    expect(r.kind).toBe('results')
    if(r.kind!=='results')return
    for(const caseId of ['standard','boundary','manager-exception']){
      const result=r.results.find(r=>r.id===caseId)!
      expect(result.value).toBe(true)
      const doc=applyCodingOutput(t.id,caseId,result.value!)
      expect(doc.confirmed).toBe(true)
      expect(doc.deliveryDemand).toBe(10)
      expect(doc.deliveryCount).toBe(1)
      expect(applyCodingOutput(t.id,caseId,result.value!,doc)).toEqual(doc)
    }
    const result=r.results.find(r=>r.id==='excess-salesperson')!
    expect(result.value).toBe(false)
    const doc=applyCodingOutput(t.id,'excess-salesperson',result.value!)
    expect(doc.status).toEqual(t.initialStatus)
    expect(doc.confirmed).toBe(false)
    expect(doc.deliveryDemand).toBe(0)
    expect(doc.deliveryCount).toBe(0)
  })
  it('preserves confirmed purchase receipts but blocks undersized orders in the RFQ state',()=>{
    const t=getCodingTicket('purchase-minimum')!
    const bad=applyCodingOutput(t.id,'undersized',false)
    expect(bad.status).toEqual(t.initialStatus)
    expect(bad.fields.at(-1)?.value).toBe(0)
    const doc=applyCodingOutput(t.id,'boundary',true)
    expect(doc.confirmed).toBe(true)
    expect(doc.fields.at(-1)?.value).toBe(10)
    expect(applyCodingOutput(t.id,'boundary',true,doc)).toEqual(doc)
  })
  it('validates CRM missing fields; inventory warning; paid invoice flag without changing payment',()=>{
    const crm=applyCodingOutput('crm-required','missing-email',false)
    expect(crm.fields.at(-1)?.value).toBe(0)
    expect(crm.status.en).toBe('Draft opportunity')
    const inventory=applyCodingOutput('inventory-low-stock','reserved-low',true)
    expect(inventory.fields.find(f=>f.label.en==='Free stock')?.value).toBe(6)
    expect(inventory.fields.at(-1)?.value).toBe(true)
    const paid=applyCodingOutput('accounting-overdue','paid-past',false)
    expect(paid.fields.find(f=>f.label.en==='Paid')?.value).toBe(true)
    expect(paid.fields.find(f=>f.label.en==='Outstanding balance (EUR)')?.value).toBe(0)
    expect(paid.fields.at(-1)?.value).toBe(false)
  })
  it('rejects deploy when only selected test passed or metadata is tampered with',()=>{
    const t=getCodingTicket('sales-discount')!
    expect(allCodingTestsPassed(t,run(t,t.solutionCode,['standard']))).toBe(false)
    const report=run(t,t.solutionCode)
    if(report.kind==='results'){
      report.results[0].value=false
      expect(allCodingTestsPassed(t,report)).toBe(false)
      report.results[0].value=true
      report.results[0].inputs[0]=99
      expect(allCodingTestsPassed(t,report)).toBe(false)
    }
    expect(allCodingTestsPassed(t,null)).toBe(false)
  })
  it('rejects malformed fixture requests before interpreter execution',()=>{
    for(const ids of [['standard','standard'],['missing'],[],null,{},['standard',1]])expect(codingCases('sales-discount',ids)).toBeUndefined()
    expect(codingCases('unknown')).toBeUndefined()
    expect(()=>applyCodingOutput('sales-discount','fake',false)).toThrow()
    expect(()=>applyCodingOutput('sales-discount','standard',null as never)).toThrow()
  })
  it('accepts equivalent if/else logic and actual subtraction, rejects invalid return types',()=>{
    const t=getCodingTicket('sales-discount')!
    const equivalent='def can_confirm(discount, role, threshold):\n    if role == "manager":\n        return True\n    return discount <= threshold'
    expect(allCodingTestsPassed(t,run(t,equivalent))).toBe(true)
    const report=run(t,'def can_confirm(discount, role, threshold):\n    return 1')
    expect(report.kind).toBe('results')
    if(report.kind==='results')expect(report.results.every(r=>r.value===null&&!r.passed&&r.actual.includes('Expected bool'))).toBe(true)
  })
  it.each([
    'import js\ndef can_confirm(discount, role, threshold):\n    return True',
    'def can_confirm(discount, role, threshold):\n    return role.__class__',
    'def can_confirm(discount, role, threshold):\n    return __import__("js")',
    'def can_confirm(discount, role, threshold):\n    while True:\n        pass',
    '@print\ndef can_confirm(discount, role, threshold):\n    return False',
    'def can_confirm(discount, role, threshold=print("side effect")):\n    return False',
    'def can_confirm(discount, role, threshold):\n    return "x" * 10000000',
    'def can_confirm(discount, role, threshold):\n    return role + role',
    'def can_confirm(discount, role, threshold):\n    return [discount]',
    'def different(discount, role, threshold):\n    return False',
    'def can_confirm(discount, role):\n    return False',
    'def can_confirm(discount, role, threshold):\n    return __builtins__',
    'def can_confirm(discount, role, threshold):\n    def other():\n        return True\n    return False'
  ])('rejects unsupported code: %s',source=>expect(run(getCodingTicket('sales-discount')!,source).kind).toBe('unsupported'))
  it('reports syntax and name errors without changing records',()=>{
    const t=getCodingTicket('sales-discount')!
    expect(run(t,'def can_confirm(discount,role,threshold)\n    return True').kind).toBe('syntax')
    const r=run(t,'def can_confirm(discount,role,threshold):\n    return missing')
    expect(r.kind).toBe('results')
    if(r.kind==='results')expect(r.results.every(r=>r.value===null&&r.actual.includes('NameError'))).toBe(true)
  })
})
class FakeWorker {
  static instances:FakeWorker[]=[]
  onmessage:((event:{data:CodingReport})=>void)|null=null
  onerror:(()=>void)|null=null
  onmessageerror:(()=>void)|null=null
  terminate=vi.fn()
  postMessage=vi.fn()
  constructor(){FakeWorker.instances.push(this)}
}
function stub(){
  FakeWorker.instances=[]
  vi.stubGlobal('Worker',FakeWorker)
  vi.stubGlobal('document',{baseURI:'https://example.github.io/erp-learning-platform/#/odoo/code'})
}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()})
describe('coding worker lifecycle',()=>{
  it('uses bundled same-origin runtime, fixed ticket and case; terminates on result',async()=>{
    stub();const task=runCodingRule('sales-discount','code',['standard'])
    const worker=FakeWorker.instances[0]
    expect(worker.postMessage).toHaveBeenCalledWith({ticketId:'sales-discount',code:'code',caseIds:['standard'],runtimeUrl:'https://example.github.io/erp-learning-platform/python/'})
    worker.onmessage!({data:{kind:'results',results:[]}})
    expect((await task.result).kind).toBe('results')
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  })
  it('terminates on timeout/cancellation and never launches for invalid fixture',async()=>{
    stub();vi.useFakeTimers()
    expect((await runCodingRule('invalid','code').result).kind).toBe('unsupported')
    expect(FakeWorker.instances).toHaveLength(0)
    const task=runCodingRule('sales-discount','code',undefined,50)
    await vi.advanceTimersByTimeAsync(50)
    expect((await task.result).kind).toBe('timeout')
    expect(FakeWorker.instances[0].terminate).toHaveBeenCalledTimes(1)
    const cancel=runCodingRule('sales-discount','code')
    cancel.cancel()
    expect((await cancel.result).kind).toBe('cancelled')
    expect(FakeWorker.instances[1].terminate).toHaveBeenCalledTimes(1)
  })
})
