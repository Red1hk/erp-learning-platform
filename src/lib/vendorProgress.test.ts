import { describe,expect,it } from 'vitest'
import { VENDOR_PROGRESS_KEY,parseVendorProgress,loadVendorProgress,completeVendorExercise,vendorCounts } from './vendorProgress'
const ids=['sap-a','sap-b','sf-a','sf-b']
function storageFixture(){
  const items=new Map<string,string>([['erp-lab-preferences-v1','existing'],['erp-lab-coding-progress-v1','odoo']])
  return {items,getItem:(key:string)=>items.get(key)??null,setItem:(key:string,value:string)=>{items.set(key,value)}}
}
describe('supplemental vendor completions',()=>{
  it('filters invalid, duplicated and outdated IDs',()=>{
    expect(parseVendorProgress(JSON.stringify({version:1,completed:['sap-a','sap-a','sf-b','odoo',1]}),ids)).toEqual(['sap-a','sf-b'])
    for(const bad of [null,'bad','[]','{"version":2,"completed":["sap-a"]}','{"version":1,"completed":"sap-a"}'])expect(parseVendorProgress(bad,ids)).toEqual([])
  })
  it('merges persisted and current completions without touching Odoo progress',()=>{
    const storage=storageFixture()
    expect(completeVendorExercise('sap-a',[],ids,storage)).toEqual({completed:['sap-a'],durable:true})
    expect(completeVendorExercise('sf-b',['sap-b'],ids,storage)).toEqual({completed:['sap-a','sap-b','sf-b'],durable:true})
    expect(completeVendorExercise('sf-b',[],ids,storage).completed).toHaveLength(3)
    expect(loadVendorProgress(ids,storage)).toEqual(['sap-a','sap-b','sf-b'])
    expect(storage.items.get('erp-lab-preferences-v1')).toBe('existing')
    expect(storage.items.get('erp-lab-coding-progress-v1')).toBe('odoo')
    expect([...storage.items.keys()]).toHaveLength(3)
  })
  it('does not count unknown exercises and reports failed storage without losing in-memory progress',()=>{
    const storage={getItem:()=>null,setItem:()=>{throw Error('denied')}}
    expect(completeVendorExercise('fake',['sap-a'],ids,storage)).toEqual({completed:['sap-a'],durable:false})
    expect(completeVendorExercise('sf-a',['sap-a'],ids,storage)).toEqual({completed:['sap-a','sf-a'],durable:false})
  })
  it('does not overcount between vendors or independent pathways',()=>{
    expect(vendorCounts(['sap-a','sap-a','sf-a'],['sap-a'],['sap-b'])).toEqual({functional:{completed:1,total:1},coding:{completed:0,total:1}})
    expect(vendorCounts(['sap-a','sf-b'],['sf-a'],['sf-b'])).toEqual({functional:{completed:0,total:1},coding:{completed:1,total:1}})
  })
  it('ignores corrupted storage and retains saved items on subsequent completion',()=>{
    const storage=storageFixture()
    storage.setItem(VENDOR_PROGRESS_KEY,'broken')
    expect(loadVendorProgress(ids,storage)).toEqual([])
    expect(completeVendorExercise('sap-b',[],ids,storage)).toEqual({completed:['sap-b'],durable:true})
  })
})
