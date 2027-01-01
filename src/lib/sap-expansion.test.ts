import {describe,it,expect} from 'vitest'
import {seedSap,createSapPo,receiveSap,returnSap,invoiceSap,reviewSapInvoice,sapChecks} from './sap-engine'
const gr=(s:ReturnType<typeof seedSap>,q:number)=>receiveSap(s,q,'1000','0001').state
describe('SAP exception practice',()=>{
 it('checks exact partial delivery and open quantity',()=>{
  const s=seedSap('sap-partial-receipt')
  const half=gr(s,25)
  expect([half.stock,half.quantity-half.received]).toEqual([37,15])
  expect(sapChecks(half,'sap-partial-receipt')).toEqual([true,true])
  expect(sapChecks(gr(s,40),'sap-partial-receipt')).toEqual([false,false])
 })
 it('rejects invalid returns, wrong reasons and receipts after invoice',()=>{
  const s=seedSap('sap-supplier-return')
  for(const [q,reason] of [[0,'defective'],[41,'defective'],[5,''],[5,'unknown']] as const){
   expect(returnSap(s,q,reason)).toMatchObject({state:s,ok:false})
  }
  const inv=invoiceSap(s,40,1000,true).state
  expect(returnSap(inv,5,'defective')).toMatchObject({state:inv,ok:false})
  const returned=returnSap(s,5,'defective').state
  expect([returned.stock,returned.received,returned.quantity-returned.received]).toEqual([47,35,5])
  expect(returned.movements).toEqual([{type:101,quantity:40},{type:122,quantity:5,reason:'defective'}])
  expect(receiveSap(returned,6,'1000','0001').state).toEqual(returned)
  expect(sapChecks(gr(returned,5),'sap-supplier-return')).toEqual([true,true])
  const wrong=returnSap(s,5,'wrong-material').state
  expect(sapChecks(gr(wrong,5),'sap-supplier-return')).toEqual([false,true])
 })
 it('records a specific mismatch on simulation, never posts unverifiable invoice',()=>{
  const s=seedSap('sap-invoice-discrepancy')
  expect(reviewSapInvoice(s,40,1010).state).toEqual(s)
  const variance=reviewSapInvoice(s,40,1050)
  expect(variance.ok).toBe(false)
  expect(variance.state.varianceReviewed).toBe(true)
  expect(variance.state.invoiced).toBe(false)
  expect(variance.state.invoiceCents).toBe(0)
  expect(invoiceSap(variance.state,40,1050,true).state).toEqual(variance.state)
  const final=invoiceSap(variance.state,40,1000,true).state
  expect(sapChecks(final,'sap-invoice-discrepancy')).toEqual([true,true])
  expect(invoiceSap(s,40,1000,true,'sap-invoice-discrepancy')).toMatchObject({ok:false,state:s,message:'varianceNotReviewed'})
  expect(invoiceSap(variance.state,40,1000,true,'sap-invoice-discrepancy').ok).toBe(true)
  expect(invoiceSap(seedSap('sap-invoice'),40,1000,true,'sap-invoice').ok).toBe(true)
 })
 it('requires all exceptions in order in final capstone and disallows shortcuts',()=>{
  const s=seedSap('sap-final-assessment')
  const po=createSapPo(s,'Northline',40,25).state
  const shortcut=gr(po,40)
  expect(invoiceSap(shortcut,40,1000,true,'sap-final-assessment')).toMatchObject({ok:false,state:shortcut,message:'varianceNotReviewed'})
  const badHistory=reviewSapInvoice(shortcut,40,1050).state
  expect(invoiceSap(badHistory,40,1000,true,'sap-final-assessment')).toMatchObject({ok:false,state:badHistory,message:'assessmentPrerequisites'})
  const first=gr(po,25)
  expect(reviewSapInvoice(first,25,625).ok).toBe(false)
  const both=gr(first,15)
  const returned=returnSap(both,5,'defective').state
  expect(invoiceSap(returned,35,875,true).ok).toBe(false)
  const replace=gr(returned,5)
  const variance=reviewSapInvoice(replace,40,1050).state
  const final=invoiceSap(variance,40,1000,true,'sap-final-assessment').state
  expect(sapChecks(final,'sap-final-assessment')).toEqual([true,true,true,true,true,true])
  expect(final.stock).toBe(52)
  expect(final.invoiceCents).toBe(100000)
  expect(seedSap('sap-final-assessment')).toEqual(s)
 })
})
