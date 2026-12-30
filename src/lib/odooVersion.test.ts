import { describe,expect,it } from 'vitest'
import { odooVersions,parseOdooVersion,reservationLabel,versionInfo,parseVersionCompletions,saveVersionCompletion,loadVersionCompletions } from './odooVersion'
describe('version context and isolated exercise completion',()=>{
 it('recognizes all supported major versions and migrates old or corrupt preferences',()=>{
   expect(odooVersions).toEqual(['17','18','19','20'])
   for(const version of odooVersions){expect(parseOdooVersion(version)).toBe(version);expect(versionInfo[version].en).not.toEqual(versionInfo[version].fr)}
   for(const v of [null,undefined,19,'20.1','21','__proto__',{}])expect(parseOdooVersion(v)).toBe('20')
 })
 it('changes only the documented manual reservation display name',()=>{
   for(const v of ['17','18','19'] as const){expect(reservationLabel(v,'en')).toBe('Check Availability');expect(reservationLabel(v,'fr')).toBe('Vérifier la disponibilité')}
   expect(reservationLabel('20','en')).toBe('Reserve')
   expect(reservationLabel('20','fr')).toBe('Réserver')
 })
 it('validates ids, keeps unique variant completions, tolerates unavailable browser storage',()=>{
   const known=['product-17','product-18plus','xml-17']
   expect(parseVersionCompletions('{"version":1,"completed":["product-17","product-17","bad",3,"xml-17"]}',known)).toEqual(['product-17','xml-17'])
   expect(parseVersionCompletions('{"version":2,"completed":["product-17"]}',known)).toEqual([])
   expect(parseVersionCompletions('none',known)).toEqual([])
   let data=new Map<string,string>()
   const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}
   expect(saveVersionCompletion('product-17',[],known,storage).durable).toBe(true)
   expect(saveVersionCompletion('product-18plus',['product-17'],known,storage).completed).toEqual(['product-17','product-18plus'])
   expect(loadVersionCompletions(known,storage)).toEqual(['product-17','product-18plus'])
   expect(saveVersionCompletion('unknown',[],known,storage).durable).toBe(false)
   const blocked={getItem:()=>{throw Error('unavailable')},setItem:()=>{throw Error('unavailable')}}
   expect(saveVersionCompletion('xml-17',['product-17'],known,blocked)).toEqual({completed:['product-17','xml-17'],durable:false})
 })
})
