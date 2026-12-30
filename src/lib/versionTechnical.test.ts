import {describe,it,expect} from 'vitest'
import {versionExercises,checkVersionExercise,type TechnicalVersion} from '../content/version-technical'
const versions:TechnicalVersion[]=['17','18','19','20']
describe('version-specific technical labs',()=>{
  for (const version of versions) {
    for(const exercise of versionExercises(version)){
      it(version+' '+exercise.id+' rejects starter and accepts corrected source',()=>{
        expect(checkVersionExercise(version,exercise.kind,exercise.starter).passed).toBe(false)
        expect(checkVersionExercise(version,exercise.kind,exercise.solution).passed).toBe(true)
      })
    }
  }
  it('checks both XML root and window action and rejects malformed XML',()=>{
    const exercise=versionExercises('18')[0]
    expect(checkVersionExercise('18','xml',exercise.solution.replace('list,form','tree,form')).passed).toBe(false)
    expect(checkVersionExercise('18','xml',exercise.solution.replace('</list>','</tree>')).passed).toBe(false)
    expect(checkVersionExercise('18','xml',exercise.solution.replace('<field name="price_unit"/>','<field name="name"/>')).passed).toBe(false)
    expect(checkVersionExercise('18','xml','<!DOCTYPE odoo>'+exercise.solution).passed).toBe(false)
  })
  it('checks the strict quantity boundary and accepts neither arbitrary code nor wrong declarations',()=>{
    const exercise=versionExercises('19')[1]
    expect(checkVersionExercise('19','constraint',exercise.solution.replace('> 0','>= 0')).passed).toBe(false)
    expect(checkVersionExercise('19','constraint',exercise.solution+'\nprint(123)').passed).toBe(false)
  })
  it('rejects credentials and external addresses in the mocked request',()=>{
    const exercise=versionExercises('20')[2]
    const req=JSON.parse(exercise.solution)
    expect(checkVersionExercise('20','rpc',JSON.stringify({...req, apiKey:'dummy'})).passed).toBe(false)
    expect(checkVersionExercise('20','rpc',JSON.stringify({...req,path:'https://example.com'+req.path})).passed).toBe(false)
    expect(checkVersionExercise('19','rpc',exercise.solution).passed).toBe(false)
  })
  it('uses shared stable completion identifiers for unchanged curriculum',()=>{
    expect(versionExercises('17').map(e=>e.id)).toEqual(['xml-17','constraint-17-18'])
    expect(versionExercises('18').map(e=>e.id)).toEqual(['xml-18plus','constraint-17-18'])
    expect(versionExercises('19').map(e=>e.id)).toEqual(['xml-18plus','constraint-19plus'])
    expect(versionExercises('20').map(e=>e.id)).toEqual(['xml-18plus','constraint-19plus','rpc-db-20'])
  })
})
