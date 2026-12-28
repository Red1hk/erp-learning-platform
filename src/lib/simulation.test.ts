import { describe, expect, it } from 'vitest'
import type { Action, BusinessState, Criterion, Lesson, Role } from './contracts'
import { dispatch, evaluate, quoteTotal, seedState } from './simulation'
import { ruleCases } from './pythonRule'

function base(overrides: Partial<BusinessState> = {}): BusinessState {
  return {
    role:'salesperson', customer:'Atlas Workspace', product:'Chair', quantity:50,
    unitPrice:120, discount:12, threshold:10,
    stock:30, reserved:0, delivered:0, replenished:0, quoteStatus:'draft',
    invoiceStatus:'none', invoiceQuantity:0, invoiceTotal:0, payment:0,
    currency:'MAD', notes:[], history:[], ...overrides,
  }
}

function apply(state: BusinessState, action: Action, lesson?: Lesson): BusinessState {
  const previous = JSON.stringify(state)
  const result = dispatch(state, action, lesson)
  expect(result.ok, result.message).toBe(true)
  expect(JSON.stringify(state)).toBe(previous)
  return result.state
}
function rejected(state: BusinessState, action: Action, message?: RegExp, lesson?: Lesson): void {
  const previous = JSON.stringify(state)
  const result = dispatch(state, action, lesson)
  expect(result.ok, result.message).toBe(false)
  expect(result.state).toBe(state)
  expect(JSON.stringify(state)).toBe(previous)
  if (message) expect(result.message).toMatch(message)
}
const role = (state: BusinessState, next: Role) => apply(state, {type:'role', role:next})

function lesson(seed: BusinessState, actions: Action['type'][] = []): Lesson {
  return {id:'test',revision:1,platform:'odoo',productVersion:'20.0',edition:'Community',
    title:'test',module:'Sales',level:'Beginner',minutes:10,role:seed.role,
    prerequisites:[],businessContext:'test',ticket:'test',objective:'test',seed,actions,
    criteria:[],hints:[],solution:[],sources:[],verification:'simulation',assumptions:[],
    recap:'test'}
}

function confirm(state: BusinessState): BusinessState {
  state = apply(state, {type:'sendQuote'})
  state = apply(state, {type:'confirmQuote'})
  if (state.quoteStatus === 'approval') {
    state = role(state, 'manager')
    state = apply(state, {type:'approveDiscount'})
    state = role(state, 'salesperson')
    state = apply(state, {type:'confirmQuote'})
  }
  return state
}

describe('quotation and approval', () => {
  it.each([0, 9.99, 10])('discount %s follows normal path (exact threshold allowed)', discount => {
    const sent = apply(base({discount}), {type:'sendQuote'})
    const confirmed = apply(sent, {type:'confirmQuote'})
    expect(confirmed.quoteStatus).toBe('confirmed')
    expect(confirmed.reserved).toBe(0)
    expect(confirmed.stock).toBe(30)
  })
  it.each([10.01, 12, 100])('discount %s requires real manager approval', discount => {
    let state = apply(base({discount}), {type:'sendQuote'})
    state = apply(state, {type:'confirmQuote'})
    expect(state.quoteStatus).toBe('approval')
    rejected(state, {type:'confirmQuote'}, /waiting/)
    rejected(state, {type:'approveDiscount'}, /Only a Manager/)
    state = role(state, 'manager')
    state = apply(state, {type:'approveDiscount'})
    expect(state.quoteStatus).toBe('approved')
    state = role(state, 'salesperson')
    expect(apply(state, {type:'confirmQuote'}).quoteStatus).toBe('confirmed')
  })
  it.each([10.01, 12, 100])('manager directly authorizes %s discount on a sent quotation without a second approval', discount => {
    const sent = apply(base({role:'manager', discount}), {type:'sendQuote'})
    const confirmed = apply(sent, {type:'confirmQuote'})
    expect(confirmed.quoteStatus).toBe('confirmed')
    expect(confirmed.history.at(-1)).toMatchObject({
      action:'confirmQuote', role:'manager',
      message:expect.stringContaining('Manager authorized'),
    })
    expect(confirmed.history.some(event => event.action === 'approveDiscount')).toBe(false)
  })
  it('manager cannot silently bypass an existing salesperson approval request', () => {
    const sent = apply(base(), {type:'sendQuote'})
    const requested = apply(sent, {type:'confirmQuote'})
    expect(requested.quoteStatus).toBe('approval')
    const pending = role(requested,'manager')
    rejected(pending,{type:'confirmQuote'},/Record approval/)
    const approved = apply(pending, {type:'approveDiscount'})
    expect(approved.quoteStatus).toBe('approved')
    const confirmed = apply(approved, {type:'confirmQuote'})
    expect(confirmed.quoteStatus).toBe('confirmed')
    expect(confirmed.history.some(event => event.action==='approveDiscount')).toBe(true)
  })
  it('manager confirming exactly at the threshold needs no additional authorization', () => {
    const sent = apply(base({role:'manager', discount:10}), {type:'sendQuote'})
    const confirmed = apply(sent, {type:'confirmQuote'})
    expect(confirmed.quoteStatus).toBe('confirmed')
    expect(confirmed.history.at(-1)?.message).not.toMatch(/Manager authorized/)
  })
  it.each(ruleCases)('matches the technical lab’s expected policy: $name', ({ discount, role, threshold, expected }) => {
    const sent = apply(base({role, discount, threshold}), {type:'sendQuote'})
    const next = apply(sent, {type:'confirmQuote'})
    expect(next.quoteStatus).toBe(expected ? 'approval' : 'confirmed')
  })
  it('changes after approval invalidate approval and reset to draft', () => {
    let state = apply(base(), {type:'sendQuote'})
    state = apply(state, {type:'confirmQuote'})
    state = role(state, 'manager')
    state = apply(state, {type:'approveDiscount'})
    const changed = apply(state, {type:'editQuote', quantity:51})
    expect(changed.quoteStatus).toBe('draft')
    rejected(changed, {type:'confirmQuote'}, /Send/)
    const backToSales = role(changed, 'salesperson')
    const pending = apply(apply(backToSales, {type:'sendQuote'}), {type:'confirmQuote'})
    expect(pending.quoteStatus).toBe('approval')
  })
  it('unchanged edit keeps status and history without duplicates', () => {
    const state = base({quoteStatus:'sent'})
    expect(apply(state, {type:'editQuote', customer:state.customer})).toBe(state)
  })
  it('normalizes names and exact cents', () => {
    const result = apply(base(), {type:'editQuote',customer:'  New Company  ',unitPrice:12.99,quantity:3,discount:10.5})
    expect(result.customer).toBe('New Company')
    expect(result.unitPrice).toBe(12.99)
    expect(quoteTotal(result)).toBe(34.88)
  })
  it.each([
    {type:'editQuote', quantity:0}, {type:'editQuote', quantity:1.1},
    {type:'editQuote', quantity:Infinity}, {type:'editQuote', quantity:1_000_001},
    {type:'editQuote', unitPrice:-1}, {type:'editQuote', unitPrice:0.001},
    {type:'editQuote', discount:100.01}, {type:'editQuote', discount:-0.1},
    {type:'editQuote', discount:NaN}, {type:'editQuote', discount:10.001},
    {type:'editQuote', customer:'  '},
  ] satisfies Action[])('rejects invalid quote input %j', action => rejected(base(), action))
  it('requires a send and rejects repeated confirmation or editing a confirmed order', () => {
    rejected(base(),{type:'confirmQuote'},/Send/)
    const sent = apply(base({discount:10}),{type:'sendQuote'})
    rejected(sent,{type:'sendQuote'},/draft/)
    const confirmed = apply(sent,{type:'confirmQuote'})
    rejected(confirmed,{type:'confirmQuote'},/already/)
    rejected(confirmed,{type:'editQuote',quantity:51},/confirmed/)
  })
  it('rejects irrelevant approval', () => rejected(base({role:'manager'}), {type:'approveDiscount'}, /no discount/))
  it('respects restricted lesson action lists and roles', () => {
    const state = base()
    const l = lesson(state,['sendQuote'])
    rejected(state,{type:'editQuote',quantity:21},/not available/,l)
    rejected(state,{type:'role',role:'manager'},/not available/,l)
    expect(apply(state,{type:'sendQuote'},l).quoteStatus).toBe('sent')
    const warehouse = base({role:'warehouse'})
    rejected(warehouse,{type:'sendQuote'},/Salesperson/)
    rejected(warehouse,{type:'editQuote',quantity:10},/Salesperson/)
    rejected(warehouse,{type:'confirmQuote'},/Salesperson/)
  })
})

describe('inventory and delivery', () => {
  it('reserves only physical stock and leaves on-hand unaffected', () => {
    const state = role(confirm(base()),'warehouse')
    const reserved = apply(state,{type:'reserveStock'})
    expect(reserved.stock).toBe(30)
    expect(reserved.reserved).toBe(30)
    expect(reserved.delivered).toBe(0)
    rejected(reserved,{type:'reserveStock'},/No unreserved stock/)
  })
  it('partial deliveries use reserved stock, and backorder can be received and fulfilled', () => {
    let state = role(confirm(base()),'warehouse')
    state = apply(state,{type:'reserveStock'})
    state = apply(state,{type:'deliverStock',quantity:25})
    expect(state).toMatchObject({stock:5,reserved:5,delivered:25})
    state = apply(state,{type:'replenish',quantity:20})
    expect(state).toMatchObject({stock:25,reserved:5,replenished:20})
    state = apply(state,{type:'reserveStock'})
    expect(state).toMatchObject({stock:25,reserved:25,delivered:25})
    state = apply(state,{type:'deliverStock',quantity:25})
    expect(state).toMatchObject({stock:0,reserved:0,delivered:50})
    rejected(state,{type:'reserveStock'},/already/)
    rejected(state,{type:'deliverStock',quantity:1},/Only 0/)
  })
  it('reserves only required order qty even when surplus stock exists', () => {
    let state = role(confirm(base({stock:100})), 'warehouse')
    state = apply(state, {type:'reserveStock'})
    expect(state).toMatchObject({stock:100,reserved:50})
    state = apply(state,{type:'deliverStock',quantity:50})
    expect(state).toMatchObject({stock:50,reserved:0,delivered:50})
  })
  it('captures all shipped units before the first receipt, not a prescribed shipment action', () => {
    let state = role(confirm(base({stock:14, quantity:24, discount:10})), 'warehouse')
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock', quantity:4})
    state = apply(state, {type:'deliverStock', quantity:10})
    expect(state.deliveredBeforeReceipt).toBeUndefined()
    state = apply(state, {type:'replenish', quantity:3})
    expect(state.deliveredBeforeReceipt).toBe(14)
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock', quantity:3})
    state = apply(state, {type:'replenish', quantity:7})
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock', quantity:7})
    expect(state).toMatchObject({deliveredBeforeReceipt:14, replenished:10, delivered:24})
  })
  it('cannot rewrite the first receipt checkpoint by performing later deliveries and receipts', () => {
    let state = role(confirm(base({stock:14, quantity:24, discount:10})), 'warehouse')
    state = apply(state, {type:'replenish', quantity:1})
    expect(state.deliveredBeforeReceipt).toBe(0)
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock', quantity:14})
    state = apply(state, {type:'replenish', quantity:9})
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock', quantity:10})
    expect(state).toMatchObject({deliveredBeforeReceipt:0, replenished:10, delivered:24})
    const criterion:Criterion = {id:'first',label:'14 shipped before receipt',field:'deliveredBeforeReceipt',op:'eq',value:14}
    expect(evaluate(state,[criterion])[0]).toMatchObject({passed:false,actual:'0'})
  })
  it('retains the receipt checkpoint when old history entries are rolled off, and permits legacy receipts without a checkpoint', () => {
    let state = role(confirm(base({stock:14, quantity:24, discount:10})), 'warehouse')
    state = apply(state, {type:'reserveStock'})
    state = apply(state, {type:'deliverStock',quantity:14})
    state = apply(state, {type:'replenish',quantity:10})
    const checkpoint = state.deliveredBeforeReceipt
    for (let i=0;i<501;i++) state=role(state,i%2 ? 'warehouse':'manager')
    expect(state.history).toHaveLength(500)
    expect(state.history.some(event=>event.action==='replenish')).toBe(false)
    expect(state.deliveredBeforeReceipt).toBe(checkpoint)
    const old=base({role:'warehouse', stock:10, replenished:5})
    expect(apply(old,{type:'replenish',quantity:5}).deliveredBeforeReceipt).toBeUndefined()
  })
  it('prevents fulfillment before confirmation or by wrong role', () => {
    const state = base({role:'warehouse'})
    rejected(state,{type:'reserveStock'},/Confirm/)
    rejected(state,{type:'deliverStock',quantity:1},/Confirm/)
    const sales = confirm(base())
    rejected(sales,{type:'reserveStock'},/Warehouse/)
    rejected(sales,{type:'replenish',quantity:20},/Warehouse/)
    rejected(sales,{type:'deliverStock',quantity:1},/Warehouse/)
  })
  it.each([0,-1,1.5,Infinity,31,50])('rejects invalid delivery quantity %s', qty => {
    const state = apply(role(confirm(base()),'warehouse'),{type:'reserveStock'})
    rejected(state,{type:'deliverStock',quantity:qty})
  })
  it.each([0,-1,1.5,NaN,1_000_000])('rejects invalid receipt quantity %s', qty => {
    rejected(base({role:'warehouse'}),{type:'replenish',quantity:qty})
  })
  it('reports no stock without mutating a confirmed order', () => {
    const state = role(confirm(base({stock:0})), 'warehouse')
    rejected(state,{type:'reserveStock'},/No unreserved stock/)
  })
})

describe('invoice and payment', () => {
  function partialDelivery(): BusinessState {
    let state = role(confirm(base()),'warehouse')
    state = apply(state,{type:'reserveStock'})
    state = apply(state,{type:'deliverStock',quantity:30})
    return state
  }
  function finishDelivery(state: BusinessState): BusinessState {
    state = role(state,'warehouse')
    state = apply(state,{type:'replenish',quantity:20})
    state = apply(state,{type:'reserveStock'})
    return apply(state,{type:'deliverStock',quantity:20})
  }
  it('draft invoices use delivered quantity, refresh, and post once fully delivered', () => {
    const partial = role(partialDelivery(),'accountant')
    const draft = apply(partial,{type:'createInvoice'})
    expect(draft).toMatchObject({invoiceStatus:'draft',invoiceQuantity:30,invoiceTotal:3168,payment:0})
    rejected(draft,{type:'postInvoice'},/full delivery/)
    rejected(draft,{type:'registerPayment',amount:100},/Post/)
    const fullyDelivered = role(finishDelivery(draft),'accountant')
    rejected(fullyDelivered,{type:'postInvoice'},/Refresh/)
    const refreshed = apply(fullyDelivered,{type:'createInvoice'})
    expect(refreshed).toMatchObject({invoiceStatus:'draft',invoiceQuantity:50,invoiceTotal:5280})
    expect(apply(refreshed,{type:'createInvoice'})).toBe(refreshed)
    const posted = apply(refreshed,{type:'postInvoice'})
    expect(posted.invoiceStatus).toBe('posted')
    rejected(posted,{type:'createInvoice'},/cannot/)
    rejected(posted,{type:'postInvoice'},/draft/)
  })
  it('handles partial payments, rejects overpayment, settles exact cents', () => {
    let state = role(finishDelivery(partialDelivery()),'accountant')
    state = apply(state,{type:'createInvoice'})
    state = apply(state,{type:'postInvoice'})
    rejected(state,{type:'registerPayment',amount:5280.01},/exceed/)
    rejected(state,{type:'registerPayment',amount:0},/positive/)
    rejected(state,{type:'registerPayment',amount:1.005},/decimal/)
    state = apply(state,{type:'registerPayment',amount:1234.56})
    expect(state).toMatchObject({payment:1234.56,invoiceStatus:'posted'})
    state = apply(state,{type:'registerPayment',amount:4045.44})
    expect(state).toMatchObject({payment:5280,invoiceStatus:'paid'})
    rejected(state,{type:'registerPayment',amount:1},/already fully paid/)
  })
  it('cannot invoice nothing or invoice as salesperson', () => {
    const order = confirm(base())
    rejected(order,{type:'createInvoice'},/Accountant/)
    rejected(role(order,'accountant'),{type:'createInvoice'},/Nothing/)
    rejected(base({role:'accountant'}),{type:'createInvoice'},/Confirm/)
  })
  it('handles free orders without requiring an impossible positive payment', () => {
    let state = role(confirm(base({discount:100,stock:50})),'warehouse')
    state = apply(state,{type:'reserveStock'})
    state = apply(state,{type:'deliverStock',quantity:50})
    state = role(state,'accountant')
    state = apply(state,{type:'createInvoice'})
    state = apply(state,{type:'postInvoice'})
    expect(state).toMatchObject({invoiceStatus:'paid',invoiceTotal:0,payment:0})
  })
  it('uses deterministic decimal rounding, including a half-cent line total', () => {
    expect(quoteTotal(base({quantity:1,unitPrice:0.05,discount:10}))).toBe(0.05)
    expect(quoteTotal(base({quantity:3,unitPrice:0.05,discount:10}))).toBe(0.14)
    expect(quoteTotal(base({quantity:1_000_000,unitPrice:1_000_000,discount:10.01}))).toBe(899_900_000_000)
  })
})

describe('end-to-end acceptance checks and immutability', () => {
  it('completes the challenge: 24 × 125, 10% discount, 14 initial + 10 received', () => {
    let state = confirm(base({quantity:24,unitPrice:125,discount:10,stock:14}))
    expect(state.quoteStatus).toBe('confirmed')
    expect(state.history.some(event => event.action === 'approveDiscount')).toBe(false)
    state = role(state,'warehouse')
    state = apply(state,{type:'reserveStock'})
    state = apply(state,{type:'deliverStock',quantity:14})
    state = apply(state,{type:'replenish',quantity:10})
    state = apply(state,{type:'reserveStock'})
    state = apply(state,{type:'deliverStock',quantity:10})
    state = role(state,'accountant')
    state = apply(state,{type:'createInvoice'})
    state = apply(state,{type:'postInvoice'})
    state = apply(state,{type:'registerPayment',amount:2700})
    const criteria:Criterion[] = [
      {id:'confirmed',label:'Confirmed',field:'quoteStatus',op:'eq',value:'confirmed'},
      {id:'delivered',label:'All units',field:'delivered',op:'gte',value:24},
      {id:'stock',label:'Physical stock used',field:'stock',op:'lte',value:0},
      {id:'paid',label:'Paid',field:'invoiceStatus',op:'eq',value:'paid'},
      {id:'balance',label:'Discounted invoice total',field:'invoiceTotal',op:'eq',value:2700},
      {id:'receipt',label:'10 received',field:'replenished',op:'eq',value:10},
      {id:'reservation',label:'Reserve occurred',field:'history',op:'includes',value:'reserveStock'},
    ]
    expect(evaluate(state,criteria).every(check => check.passed)).toBe(true)
    expect(state).toMatchObject({reserved:0,delivered:24,stock:0,payment:2700})
  })
  it('does not coerce numeric or text criteria', () => {
    const state = base({notes:['custom approval rule']})
    const results = evaluate(state,[
      {id:'n1',label:'Wrong type',field:'quantity',op:'eq',value:'50'},
      {id:'n2',label:'Wrong type',field:'quoteStatus',op:'gte',value:0},
      {id:'n3',label:'Wrong numeric threshold',field:'stock',op:'gte',value:31},
      {id:'str',label:'Substring',field:'customer',op:'includes',value:'Atlas'},
      {id:'notes',label:'Exact note',field:'notes',op:'includes',value:'custom approval rule'},
    ])
    expect(results.map(result => result.passed)).toEqual([false,false,false,true,true])
    expect(results[0]).toMatchObject({expected:'= 50',actual:'50'})
  })
  it('isolates mutable seed, failed transactions and history', () => {
    const original = base({notes:['seed'],history:[{action:'seed',role:'salesperson',message:'initial'}]})
    const l = lesson(original,['role'])
    const clone = seedState(l)
    clone.notes.push('new')
    clone.history[0].message = 'updated'
    expect(original.notes).toEqual(['seed'])
    expect(original.history[0].message).toBe('initial')
    const next = apply(clone,{type:'role',role:'manager'},l)
    next.history[0].message = 'second edit'
    expect(clone.history[0].message).toBe('updated')
    expect(next.history[1]).toMatchObject({action:'role',role:'salesperson'})
    rejected(next,{type:'role',role:'unknown' as Role},/valid/)
  })
  it('bounds transaction history to preserve local persistence limits', () => {
    const state = base({history:Array.from({length:500},(_,i)=>({action:'role',role:'salesperson',message:`event ${i}`}))})
    const next = role(state,'manager')
    expect(state.history).toHaveLength(500)
    expect(next.history).toHaveLength(500)
    expect(next.history[0].message).toBe('event 1')
    expect(next.history[499].message).toMatch(/manager/)
  })
  it.each([
    {stock:-1}, {stock:10,reserved:11,quoteStatus:'confirmed'},
    {reserved:1,quoteStatus:'draft'}, {discount:101}, {delivered:51,quoteStatus:'confirmed'},
    {invoiceTotal:2}, {quoteStatus:'confirmed',delivered:10,invoiceStatus:'draft',invoiceQuantity:11},
    {deliveredBeforeReceipt:0}, {deliveredBeforeReceipt:1,replenished:1}, {deliveredBeforeReceipt:0.5,replenished:1},
  ] satisfies Partial<BusinessState>[])('rejects an inconsistent saved state %j', overrides => {
    rejected(base(overrides),{type:'role',role:'manager'},/Restart/)
  })
})
