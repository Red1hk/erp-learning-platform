import { describe, expect, it } from 'vitest'
import type { Action, BusinessState, ProgressData, Role } from './contracts'
import { dispatch, evaluate, purchaseTotal, quoteTotal } from './simulation'
import { exportProgress, importProgress, validateProgress } from './progress'

function base(overrides: Partial<BusinessState> = {}): BusinessState {
  return {
    role:'salesperson', customer:'Riverside Labs', product:'Atlas Task Chair', quantity:30,
    unitPrice:150, discount:12, threshold:10, stock:12, reserved:0, delivered:0, replenished:0,
    quoteStatus:'draft', invoiceStatus:'none', invoiceQuantity:0, invoiceTotal:0,
    payment:0, currency:'EUR', notes:[], history:[], ...overrides,
  }
}
const crm = {crmStage:'new', crmQuotationCreated:false} as const
const purchasing = {purchaseStatus:'draft', purchaseSupplier:'Cedar Components', purchaseQuantity:1, purchaseUnitPrice:0} as const

function accepted(state: BusinessState, action: Action): BusinessState {
  const copy = structuredClone(state)
  const result = dispatch(state, action)
  expect(result.ok, result.message).toBe(true)
  expect(state, 'dispatch should never change an input snapshot').toEqual(copy)
  return result.state
}
function rejected(state: BusinessState, action: Action, pattern: RegExp) {
  const copy = structuredClone(state)
  const result = dispatch(state,action)
  expect(result.ok, result.message).toBe(false)
  expect(result.state).toBe(state)
  expect(state).toEqual(copy)
  expect(result.message).toMatch(pattern)
}
function role(state:BusinessState, role:Role) { return accepted(state,{type:'role',role}) }
function progress(state:BusinessState):ProgressData {
  return {version:1,records:[{lessonId:'capstone',revision:1,mode:'challenge',state,
    completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:1}]}
}

describe('CRM opportunity to linked quotation', () => {
  it('requires qualification and a linked quotation before any sales transaction, with useful feedback', () => {
    let state=base(crm)
    rejected(state,{type:'createQuotationFromOpportunity'},/Qualify/)
    rejected(state,{type:'editQuote',quantity:10},/linked quotation/)
    rejected(state,{type:'sendQuote'},/linked quotation/)
    rejected(state,{type:'confirmQuote'},/linked quotation/)
    rejected(state,{type:'markOpportunityWon'},/Qualify/)
    state=accepted(state,{type:'qualifyOpportunity'})
    expect(state.crmStage).toBe('qualified')
    expect(state.crmQuotationCreated).toBe(false)
    rejected(state,{type:'qualifyOpportunity'},/already qualified/)
    state=accepted(state,{type:'createQuotationFromOpportunity'})
    expect(state.crmQuotationCreated).toBe(true)
    expect(state.quoteStatus).toBe('draft')
    rejected(state,{type:'createQuotationFromOpportunity'},/already has a linked quotation/)
    rejected(state,{type:'markOpportunityWon'},/Confirm the linked sales order/)
    state=accepted(state,{type:'sendQuote'})
    state=accepted(state,{type:'confirmQuote'})
    expect(state.quoteStatus).toBe('approval')
    rejected(state,{type:'markOpportunityWon'},/Confirm the linked sales order/)
    state=role(state,'manager')
    state=accepted(state,{type:'approveDiscount'})
    state=accepted(state,{type:'confirmQuote'})
    expect(state.quoteStatus).toBe('confirmed')
    state=accepted(state,{type:'markOpportunityWon'})
    expect(state.crmStage).toBe('won')
    rejected(state,{type:'markOpportunityWon'},/already won/)
  })
  it.each(['warehouse','accountant','buyer'] as const)('does not give CRM permissions to %s', unauthorized=>{
    const state=base({...crm,role:unauthorized})
    rejected(state,{type:'qualifyOpportunity'},/Switch to Salesperson or Manager/)
    rejected({...state,crmStage:'qualified'},{type:'createQuotationFromOpportunity'},/Switch to Salesperson or Manager/)
    rejected({...state,crmStage:'qualified',crmQuotationCreated:true,quoteStatus:'confirmed'},{type:'markOpportunityWon'},/Switch to Salesperson or Manager/)
  })
  it('the CRM flow is unavailable on legacy seeds and does not add missing fields',()=>{
    const original=base()
    rejected(original,{type:'qualifyOpportunity'},/no CRM/)
    const sent=accepted(original,{type:'sendQuote'})
    expect(sent).not.toHaveProperty('crmStage')
    expect(sent).not.toHaveProperty('crmQuotationCreated')
  })
})

describe('request for quotation and purchase order',()=>{
  it('only the buyer edits, sends and confirms; revising sent terms requires re-sending',()=>{
    let state=base({...purchasing,role:'buyer'})
    rejected(state,{type:'confirmPurchase'},/Send the request/)
    state=accepted(state,{type:'editPurchase',supplier:'  Cedar Components  ',quantity:20,unitPrice:80})
    expect(state).toMatchObject({purchaseStatus:'draft',purchaseSupplier:'Cedar Components',purchaseQuantity:20,purchaseUnitPrice:80})
    expect(purchaseTotal(state)).toBe(1600)
    expect(quoteTotal(state)).toBe(3960)
    expect(state.stock).toBe(12)
    state=accepted(state,{type:'sendRfq'})
    expect(state.purchaseStatus).toBe('sent')
    rejected(state,{type:'sendRfq'},/Only a draft/)
    state=accepted(state,{type:'editPurchase',quantity:18})
    expect(state.purchaseStatus).toBe('draft')
    rejected(state,{type:'confirmPurchase'},/Send the request/)
    state=accepted(state,{type:'sendRfq'})
    state=accepted(state,{type:'confirmPurchase'})
    expect(state.purchaseStatus).toBe('confirmed')
    expect(purchaseTotal(state)).toBe(1440)
    rejected(state,{type:'confirmPurchase'},/already confirmed/)
    rejected(state,{type:'editPurchase',quantity:19},/cannot be edited/)
    expect(state.stock).toBe(12)
  })
  it.each(['salesperson','manager','warehouse','accountant'] as const)('requires buyer role, not %s', unauthorized=>{
    const state=base({...purchasing,role:unauthorized})
    rejected(state,{type:'editPurchase',quantity:18},/Switch to Buyer/)
    rejected(state,{type:'sendRfq'},/Switch to Buyer/)
    rejected({...state,purchaseStatus:'sent'},{type:'confirmPurchase'},/Switch to Buyer/)
  })
  it.each([{supplier:''},{supplier:'x'.repeat(161)},{supplier:'x\u0000y'},{quantity:0},{quantity:0.5},{quantity:1_000_001},{unitPrice:-1},{unitPrice:0.001},{unitPrice:Infinity}])('rejects invalid RFQ edit %o', fields=>{
    rejected(base({...purchasing,role:'buyer'}),{type:'editPurchase',...fields},/Enter a valid vendor|Purchase quantity|Purchase unit price/)
  })
  it('calculates exact decimal procurement totals and leaves customer invoice pricing separate',()=>{
    let state=base({...purchasing,role:'buyer'})
    state=accepted(state,{type:'editPurchase',quantity:3,unitPrice:0.1})
    expect(purchaseTotal(state)).toBe(0.3)
    state=accepted(state,{type:'editPurchase',quantity:1_000_000,unitPrice:999_999.99})
    expect(purchaseTotal(state)).toBe(999_999_990_000)
    expect(quoteTotal(state)).toBe(3960)
    expect(purchaseTotal(base())).toBe(0)
  })
  it('gates stock receipts by confirmed PO and remaining cumulative quantity, keeping legacy direct receipts valid',()=>{
    let state=base({...purchasing,role:'warehouse',purchaseQuantity:18})
    rejected(state,{type:'replenish',quantity:18},/Confirm the purchase order/)
    rejected({...state,purchaseStatus:'sent'},{type:'replenish',quantity:18},/Confirm the purchase order/)
    state={...state,purchaseStatus:'confirmed'}
    rejected(state,{type:'replenish',quantity:19},/18 unit/)
    state=accepted(state,{type:'replenish',quantity:7})
    expect(state).toMatchObject({stock:19,replenished:7,deliveredBeforeReceipt:0})
    rejected(state,{type:'replenish',quantity:12},/11 unit/)
    state=accepted(state,{type:'replenish',quantity:11})
    expect(state).toMatchObject({stock:30,replenished:18,deliveredBeforeReceipt:0})
    rejected(state,{type:'replenish',quantity:1},/0 unit/)
    rejected(role(state,'buyer'),{type:'replenish',quantity:1},/Warehouse or Manager/)
    expect(accepted(base({role:'warehouse'}),{type:'replenish',quantity:20}).stock).toBe(32)
  })
})

describe('CRM through sales, purchase, inventory and accounting',()=>{
  it('executes a complete linked five-module pipeline without shortcutting delivery or settlement',()=>{
    let state=base({...crm,...purchasing})
    const transact = (action:Action)=>{ state=accepted(state,action); expect(importProgress(exportProgress(progress(state))).records[0]?.state).toEqual(state) }
    transact({type:'qualifyOpportunity'}); transact({type:'createQuotationFromOpportunity'})
    transact({type:'editQuote',quantity:30,unitPrice:150,discount:12}); transact({type:'sendQuote'}); transact({type:'confirmQuote'})
    expect(state.quoteStatus).toBe('approval')
    transact({type:'role',role:'manager'}); transact({type:'approveDiscount'}); transact({type:'role',role:'salesperson'})
    transact({type:'confirmQuote'}); transact({type:'markOpportunityWon'}); transact({type:'role',role:'warehouse'})
    transact({type:'reserveStock'}); transact({type:'deliverStock',quantity:12})
    rejected(state,{type:'replenish',quantity:18},/Confirm the purchase order/)
    transact({type:'role',role:'buyer'}); transact({type:'editPurchase',quantity:18,unitPrice:80})
    transact({type:'sendRfq'}); transact({type:'confirmPurchase'})
    transact({type:'role',role:'warehouse'}); transact({type:'replenish',quantity:18}); transact({type:'reserveStock'})
    transact({type:'deliverStock',quantity:18}); transact({type:'role',role:'accountant'}); transact({type:'createInvoice'})
    transact({type:'postInvoice'}); transact({type:'registerPayment',amount:3960})
    expect(state).toMatchObject({crmStage:'won',crmQuotationCreated:true,quoteStatus:'confirmed',purchaseStatus:'confirmed',purchaseQuantity:18,
      stock:0,reserved:0,replenished:18,deliveredBeforeReceipt:12,delivered:30,invoiceQuantity:30,invoiceTotal:3960,invoiceStatus:'paid',payment:3960})
    expect(evaluate(state,[{id:'a',label:'Won',field:'crmStage',op:'eq',value:'won'},{id:'b',label:'linked',field:'crmQuotationCreated',op:'eq',value:true},{id:'c',label:'Received',field:'replenished',op:'eq',value:18}]).every(c=>c.passed)).toBe(true)
    expect(purchaseTotal(state)).toBe(1440)
  })
})

describe('version-1 import, legacy compatibility and cross-module invariants',()=>{
  it('round-trips buyer, extended fields, and original version-1 records without filling optional fields',()=>{
    const newer=base({...crm,...purchasing,role:'buyer',history:[{action:'editPurchase',role:'buyer',message:'RFQ updated'}]})
    expect(importProgress(exportProgress(progress(newer)))).toEqual(progress(newer))
    const legacy=base()
    expect(importProgress(exportProgress(progress(legacy)))).toEqual(progress(legacy))
    expect(importProgress(exportProgress(progress(legacy))).records[0]!.state).not.toHaveProperty('purchaseStatus')
  })
  it.each([
    {crmStage:'new'}, {crmQuotationCreated:false}, {crmStage:'proposition',crmQuotationCreated:false},
    {crmStage:'new',crmQuotationCreated:true}, {crmStage:'qualified',crmQuotationCreated:'no'},
    {crmStage:'won',crmQuotationCreated:true}, {crmStage:'won',crmQuotationCreated:false,quoteStatus:'confirmed'},
    {crmStage:'new',crmQuotationCreated:false,quoteStatus:'sent'},
    {purchaseStatus:'draft'}, {purchaseQuantity:1}, {...purchasing,purchaseStatus:'cancelled'},
    {...purchasing,purchaseSupplier:'x\u0000y'}, {...purchasing,purchaseQuantity:0}, {...purchasing,purchaseQuantity:1.5},
    {...purchasing,purchaseQuantity:1_000_001}, {...purchasing,purchaseUnitPrice:0.001}, {...purchasing,purchaseUnitPrice:1_000_001},
    {...purchasing,replenished:1}, {...purchasing,purchaseStatus:'confirmed',replenished:2},
  ])('rejects a malformed extended snapshot %o in import or direct dispatch',fields=>{
    const state={...base(),...fields}
    expect(()=>validateProgress({version:1,records:[{...progress(base()).records[0]!,state}]})).toThrow('Invalid progress')
    rejected(state as BusinessState,{type:'role',role:'buyer'},/CRM|opportunity|Opportunity|purchase|Purchase|Received/)
  })
})
