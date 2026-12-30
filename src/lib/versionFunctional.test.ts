import {describe,expect,it} from 'vitest'
import {advanceValuation,functionalIds,packageOutcome,productOutcome,valuationOutcome} from '../content/version-functional'
import type {FunctionalVersion,ProductDraft} from '../content/version-functional'
const draft=(type:ProductDraft['type'],tracked=false,tracking:ProductDraft['tracking']='quantity'):ProductDraft=>({type,tracked,tracking})
describe('functional version differences',()=>{
  it('groups shared configurations rather than duplicating progress',()=>{
    expect(functionalIds('18').product).toBe(functionalIds('20').product)
    expect(functionalIds('17').product).not.toBe(functionalIds('18').product)
    expect(functionalIds('17').valuation).toBe(functionalIds('18').valuation)
    expect(functionalIds('19').valuation).toBe(functionalIds('20').valuation)
    expect(functionalIds('18').valuation).not.toBe(functionalIds('19').valuation)
  })
  it('v17 requires a storable product',()=>{
    expect(productOutcome('17',draft('storable'))).toMatchObject({correct:true,stockQuantity:5,replenishment:true})
    expect(productOutcome('17',draft('consumable'))).toMatchObject({correct:false,stockQuantity:null,replenishment:false})
  })
  it.each(['18','19','20'] as const)('v%s requires tracked goods by quantity',version=>{
    expect(productOutcome(version,draft('goods',true))).toMatchObject({correct:true,stockQuantity:5,replenishment:true})
    expect(productOutcome(version,draft('goods'))).toMatchObject({correct:false,stockQuantity:null,replenishment:false})
    expect(productOutcome(version,draft('goods',true,'lots')).correct).toBe(false)
    expect(productOutcome(version,draft('goods',true,'serial')).correct).toBe(false)
    expect(productOutcome(version,draft('service',true)).correct).toBe(false)
  })
  it.each(['17','18','19','20'] as FunctionalVersion[])('v%s inventory and accounting values converge on matching bill',version=>{
    expect(valuationOutcome(version,'draft')).toMatchObject({stockValue:0,accountingValue:0})
    expect(valuationOutcome(version,'received').stockValue).toBe(50)
    expect(valuationOutcome(version,'received').accountingValue).toBe(version==='17'||version==='18'?50:0)
    expect(valuationOutcome(version,'reviewed').difference).toBe(version==='17'||version==='18'?0:50)
    expect(valuationOutcome(version,'billed')).toMatchObject({stockValue:50,accountingValue:50,difference:0,correct:true})
  })
  it('requires receipt and inspection before posting and prevents duplicated transitions',()=>{
    expect(advanceValuation('draft','bill')).toBe('draft')
    expect(advanceValuation('draft','receive')).toBe('received')
    expect(advanceValuation('received','receive')).toBe('received')
    expect(advanceValuation('received','bill')).toBe('received')
    expect(advanceValuation('received','review')).toBe('reviewed')
    expect(advanceValuation('reviewed','bill')).toBe('billed')
    expect(advanceValuation('billed','bill')).toBe('billed')
  })
  it('only v20 automatically puts produced units in the selected package',()=>{
    for(const version of ['17','18','19'] as const)expect(packageOutcome(version,'PACK-010',true).correct).toBe(false)
    expect(packageOutcome('20','PACK-010',false)).toMatchObject({packageUnits:0,correct:false})
    expect(packageOutcome('20','',true)).toMatchObject({finishedUnits:4,packageUnits:0,correct:false})
    expect(packageOutcome('20','PACK-011',true)).toMatchObject({finishedUnits:4,packageUnits:4,correct:false})
    expect(packageOutcome('20','PACK-010',true)).toMatchObject({finishedUnits:4,packageUnits:4,correct:true})
  })
})
