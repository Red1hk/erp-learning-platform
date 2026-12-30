import {describe,it,expect} from 'vitest'
import {seedSap,createSapPo,receiveSap,invoiceSap,sapChecks,runSapAbap} from './sap-engine'
import {sapMissions,sapTickets,sapExerciseIds} from '../content/sap-learning'
describe('SAP training records',()=>{
 it('rejects missing PO and invalid order fields without mutating stock',()=>{
  const state=seedSap('sap-integrated')
  expect(receiveSap(state,40,'1000','0001').ok).toBe(false)
  for(const [supplier,q,p] of [['unknown',40,25],['Northline',-1,25],['Northline',40,25.123],['Northline',NaN,25]] as const)
   expect(createSapPo(state,supplier,q,p).state).toEqual(state)
  expect(state.stock).toBe(12)
 })
 it('creates a PO with real quantity and unit price; incorrect choices fail criterion',()=>{
  const state=seedSap('sap-purchase')
  const wrong=createSapPo(state,'Atlas Components',40,25)
  expect(wrong.ok).toBe(true);expect(sapChecks(wrong.state,'sap-purchase')).toEqual([false])
  const right=createSapPo(state,'Northline',40,25)
  expect(right.ok).toBe(true);expect(right.state.quantity*right.state.priceCents).toBe(100000)
  expect(sapChecks(right.state,'sap-purchase')).toEqual([true])
  expect(createSapPo(right.state,'Northline',40,25).ok).toBe(false)
 })
 it('allows partial receipts, prevents overreceipts and wrong destinations, updates stock once',()=>{
  const state=seedSap('sap-receipt')
  expect(receiveSap(state,40,'2000','0001').ok).toBe(false)
  expect(receiveSap(state,40,'1000','0002').ok).toBe(false)
  expect(receiveSap(state,41,'1000','0001').ok).toBe(false)
  const half=receiveSap(state,20,'1000','0001').state
  expect(half.stock).toBe(32);expect(sapChecks(half,'sap-receipt')).toEqual([false])
  const full=receiveSap(half,20,'1000','0001').state
  expect(full.stock).toBe(52);expect(sapChecks(full,'sap-receipt')).toEqual([true])
  expect(receiveSap(full,40,'1000','0001').state).toEqual(full)
 })
 it('invoice validation requires configured full receipt and net quantity/value match, simulation is nonmutating',()=>{
  const po=seedSap('sap-receipt')
  expect(invoiceSap(po,40,1000,true).ok).toBe(false)
  const state=seedSap('sap-invoice')
  expect(invoiceSap(state,40,1001,true).ok).toBe(false)
  expect(invoiceSap(state,39,1000,true).ok).toBe(false)
  expect(invoiceSap(state,40,1000,false)).toMatchObject({ok:true,state})
  const posted=invoiceSap(state,40,1000,true).state
  expect(posted.invoiceCents).toBe(100000);expect(posted.stock).toBe(52)
  expect(sapChecks(posted,'sap-invoice')).toEqual([true])
  expect(invoiceSap(posted,40,1000,true).ok).toBe(false)
 })
 it('integrated mission only succeeds after linked order receipt and invoice',()=>{
  const start=seedSap('sap-integrated')
  expect(sapChecks(start,'sap-integrated')).toEqual([false,false,false])
  const po=createSapPo(start,'Northline',40,25).state
  expect(sapChecks(po,'sap-integrated')).toEqual([true,false,false])
  const gr=receiveSap(po,40,'1000','0001').state
  expect(sapChecks(gr,'sap-integrated')).toEqual([true,true,false])
  expect(sapChecks(invoiceSap(gr,40,1000,true).state,'sap-integrated')).toEqual([true,true,true])
 })
})
describe('bounded ABAP conditional interpreter',()=>{
 for(const t of sapTickets){
  it(t.id+' fails starter boundary and passes correct condition',()=>{
   const first=runSapAbap(t.starter,t)
   expect(first.error).toBe(false);expect(first.results.filter(r=>r.expected!==r.actual)).toHaveLength(1)
   const fixed=t.starter.replace(t.id==='sap-abap-approval'?'>=':'<=',t.id==='sap-abap-approval'?'>':'<')
   const checked=runSapAbap(fixed,t)
   expect(checked.error).toBe(false);expect(checked.results.every(r=>r.expected===r.actual)).toBe(true)
   expect(runSapAbap(fixed+'\nCALL FUNCTION evil.',t).error).toBe(true)
   expect(runSapAbap(fixed.replace(t.result,'wrong'),t).error).toBe(true)
   expect(runSapAbap(fixed.replace(t.variable,'wrong'),t).error).toBe(true)
   expect(runSapAbap(fixed.toLowerCase(),t).results).toEqual(checked.results)
  })
 }
 it('keeps stable unique progress IDs',()=>expect(new Set(sapExerciseIds).size).toBe(sapMissions.length+sapTickets.length))
})
