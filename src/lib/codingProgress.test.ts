import { describe, expect, it } from 'vitest'
import { loadCodingProgress, saveCodingCompletion } from './codingProgress'

function memory() {
  const map = new Map<string,string>([['erp-learning-progress','functional-example']])
  return {map, getItem:(key:string)=>map.get(key)??null, setItem:(key:string,value:string)=>{map.set(key,value)}}
}
describe('isolated coding progress',()=>{
  it('keeps previous ticket completions, deduplicates and does not mutate functional progress',()=>{
    const store=memory()
    expect(saveCodingCompletion('sales-discount',store)).toEqual({completed:['sales-discount'],durable:true})
    expect(saveCodingCompletion('crm-required',store)).toEqual({completed:['sales-discount','crm-required'],durable:true})
    saveCodingCompletion('sales-discount',store)
    expect(loadCodingProgress(store)).toEqual(['sales-discount','crm-required'])
    expect(store.map.get('erp-learning-progress')).toBe('functional-example')
  })
  it('handles bad JSON, unsupported snapshots and storage errors',()=>{
    const store=memory()
    store.setItem('erp-lab-coding-progress-v1','{')
    expect(loadCodingProgress(store)).toEqual([])
    store.setItem('erp-lab-coding-progress-v1','{"version":1,"completed":["sales-discount","__proto__","sales-discount",4]}')
    expect(loadCodingProgress(store)).toEqual(['sales-discount'])
    const blocked={getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')}}
    expect(loadCodingProgress(blocked)).toEqual([])
    expect(saveCodingCompletion('purchase-minimum',blocked)).toEqual({completed:['purchase-minimum'],durable:false})
  })
})
