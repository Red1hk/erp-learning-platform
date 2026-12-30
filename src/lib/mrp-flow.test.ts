import { describe, expect, it } from 'vitest'
import type { Action, BusinessState, ProgressData } from './contracts'
import { lessons } from '../content/lessons'
import { createMrpSeed, dispatch, evaluate, seedState, extendedStateProblem, MRP_KEYS } from './simulation'
import { mrpStateProblem } from './mrp'
import { exportProgress, importProgress, mrpMissionProgressProblem, validateProgress } from './progress'
import { translateMessage } from './i18n'

const oldSeed=()=>seedState(lessons[0])
const scenario=(options:Parameters<typeof createMrpSeed>[0]):BusinessState=>({
  ...oldSeed(),...createMrpSeed(options),role:'manufacturer',
})
function accept(state:BusinessState,action:Action) {
  const original=structuredClone(state)
  const result=dispatch(state,action)
  expect(result.ok,result.message).toBe(true)
  expect(result.state).not.toBe(state)
  expect(state).toEqual(original)
  expect(mrpStateProblem(result.state)).toBeUndefined()
  expect(result.state.history.at(-1)?.action).toBe(action.type)
  return result.state
}
function deny(state:BusinessState,action:Action,reason:RegExp) {
  const original=structuredClone(state)
  const result=dispatch(state,action)
  expect(result.ok).toBe(false)
  expect(result.state).toBe(state)
  expect(state).toEqual(original)
  expect(result.message).toMatch(reason)
  expect(translateMessage('fr',result.message)).not.toBe(result.message)
}
function as(state:BusinessState,role:BusinessState['role']) {
  return state.role===role?state:accept(state,{type:'role',role})
}
function progress(state:BusinessState):ProgressData {
  return {version:1,records:[{lessonId:'external-mrp-fixture',revision:1,mode:'guided',state,completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:1}]}
}
const saveBom:Action={type:'mrpSaveBom',panelsPerUnit:2,hardwarePerUnit:4}

describe('manufacturing order and component ledger',()=>{
  it('requires the fixed BOM, correct roles and a valid quantity; draft actions never create stock',()=>{
    let state=scenario({quantity:1,panels:10,hardware:24})
    deny(oldSeed(),saveBom,/no manufacturing/)
    deny(state,{type:'mrpConfirmOrder'},/Save the bill/)
    deny({...state,role:'warehouse'},saveBom,/Manufacturer/)
    for(const [panelsPerUnit,hardwarePerUnit] of [[0,4],[2,0],[2,3],[1,4],[2.5,4],[NaN,4],[-2,4]]) {
      deny(state,{type:'mrpSaveBom',panelsPerUnit,hardwarePerUnit},/requires two panels/)
    }
    for(const quantity of [0,-1,1.2,250001,Infinity,NaN,'3' as never]) {
      deny(state,{type:'mrpEditOrder',quantity},/positive whole/)
    }
    state=accept(state,saveBom)
    state=accept(state,{type:'mrpEditOrder',quantity:3})
    state=accept(state,{type:'mrpConfirmOrder'})
    expect(state).toMatchObject({mrpOrderStatus:'confirmed',mrpOrderQuantity:3,mrpPanelsStock:10,mrpHardwareStock:24,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpFinishedStock:0})
    deny(state,saveBom,/locked/)
    deny(state,{type:'mrpConfirmOrder'},/draft/)
    deny(state,{type:'mrpReserveComponents'},/Warehouse/)
    deny(state,{type:'mrpStartWork'},/Reserve/)
  })

  it('reserves all material, consumes exactly once and posts only finished output once',()=>{
    let state=scenario({quantity:3,panels:10,hardware:24,stage:'confirmed'})
    const old={stock:state.stock,reserved:state.reserved,delivered:state.delivered,quoteStatus:state.quoteStatus,invoiceStatus:state.invoiceStatus}
    state=as(state,'warehouse')
    state=accept(state,{type:'mrpReserveComponents'})
    expect(state).toMatchObject({mrpOrderStatus:'reserved',mrpPanelsStock:10,mrpHardwareStock:24,mrpPanelsReserved:6,mrpHardwareReserved:12,mrpFinishedStock:0})
    deny(state,{type:'mrpReserveComponents'},/Confirm the manufacturing/)
    deny(state,{type:'mrpStartWork'},/Manufacturer/)
    state=as(state,'manufacturer')
    deny(state,{type:'mrpEditOrder',quantity:4},/locked/)
    deny(state,{type:'mrpCompleteWork'},/Start the work/)
    deny(state,{type:'mrpMarkDone'},/Complete the manufacturing/)
    state=accept(state,{type:'mrpStartWork'})
    deny(state,{type:'mrpStartWork'},/Reserve the complete/)
    state=accept(state,{type:'mrpCompleteWork'})
    expect(state).toMatchObject({mrpOrderStatus:'produced',mrpPanelsStock:4,mrpHardwareStock:12,mrpPanelsReserved:0,mrpHardwareReserved:0,mrpPanelsConsumed:6,mrpHardwareConsumed:12,mrpFinishedStock:0})
    deny(state,{type:'mrpCompleteWork'},/Start the work/)
    state=accept(state,{type:'mrpMarkDone'})
    expect(state).toMatchObject({mrpOrderStatus:'done',mrpFinishedStock:3,...old})
    deny(state,{type:'mrpMarkDone'},/Complete the manufacturing/)
    expect(evaluate(state,[{id:'stock',label:'Posted desks',field:'mrpFinishedStock',op:'eq',value:3}])[0].passed).toBe(true)
  })
  it.each([{panels:10,hardware:7},{panels:3,hardware:20},{panels:0,hardware:0}])('rejects an undersupplied entire batch rather than fabricate stock: %j',({panels,hardware})=>{
    let state=scenario({quantity:2,panels,hardware,stage:'confirmed'})
    state=as(state,'warehouse')
    deny(state,{type:'mrpReserveComponents'},/Not enough components/)
    expect(state).toMatchObject({mrpOrderStatus:'confirmed',mrpPanelsStock:panels,mrpHardwareStock:hardware,mrpPanelsReserved:0,mrpHardwareReserved:0})
    if(panels>=2&&hardware>=4) {
      state=as(state,'manufacturer')
      state=accept(state,{type:'mrpEditOrder',quantity:1})
      state=as(state,'warehouse')
      state=accept(state,{type:'mrpReserveComponents'})
      expect(state).toMatchObject({mrpPanelsReserved:2,mrpHardwareReserved:4})
    }
  })
  it('conserves material at exact stock boundary for diverse batch quantities',()=>{
    for(const quantity of [1,4,7,20,99,250000]) {
      let state=scenario({quantity,panels:2*quantity,hardware:4*quantity,stage:'confirmed'})
      state=accept(as(state,'warehouse'),{type:'mrpReserveComponents'})
      state=accept(as(state,'manufacturer'),{type:'mrpStartWork'})
      state=accept(state,{type:'mrpCompleteWork'})
      state=accept(state,{type:'mrpMarkDone'})
      expect(state).toMatchObject({mrpPanelsStock:0,mrpHardwareStock:0,mrpPanelsConsumed:quantity*2,mrpHardwareConsumed:quantity*4,mrpFinishedStock:quantity})
    }
  })
  it('does not offer an action excluded by the lesson',()=>{
    const state=scenario({quantity:1,panels:2,hardware:4})
    const lesson={...lessons[0],actions:['role'] as Action['type'][]}
    const result=dispatch(state,saveBom,lesson)
    expect(result).toMatchObject({ok:false,state,message:'This action is not available in this mission.'})
  })
})

describe('quality and maintenance are actual gates on the same order',()=>{
  it('requires observed defect failure, rework and passing recheck before output posting',()=>{
    let state=scenario({quantity:2,panels:8,hardware:20,qualityRequired:true,stage:'produced'})
    deny(state,{type:'mrpMarkDone'},/blocked until/)
    deny(state,{type:'mrpRecordQuality',passed:false},/Quality inspector/)
    deny(state,{type:'mrpRework'},/Record the failed/)
    state=as(state,'quality-inspector')
    deny(state,{type:'mrpRecordQuality',passed:true},/loose fitting was observed/)
    deny(state,{type:'mrpRecordQuality',passed:1 as never},/Choose Pass or Fail/)
    const beforeFail=structuredClone(state)
    state=accept(state,{type:'mrpRecordQuality',passed:false})
    expect(state).toMatchObject({mrpQualityStatus:'failed',mrpQualityFailures:1,mrpReworkCount:0,mrpFinishedStock:0})
    deny(state,{type:'mrpRecordQuality',passed:false},/pending quality check/)
    state=as(state,'manufacturer')
    deny(state,{type:'mrpMarkDone'},/blocked until/)
    state=accept(state,{type:'mrpRework'})
    deny(state,{type:'mrpRework'},/Record the failed/)
    expect(state).toMatchObject({mrpPanelsStock:beforeFail.mrpPanelsStock,mrpHardwareStock:beforeFail.mrpHardwareStock,mrpPanelsConsumed:4,mrpHardwareConsumed:8,mrpQualityStatus:'pending',mrpQualityFailures:1,mrpReworkCount:1})
    deny(state,{type:'mrpMarkDone'},/blocked until/)
    state=as(state,'quality-inspector')
    deny(state,{type:'mrpRecordQuality',passed:false},/secure after rework/)
    state=accept(state,{type:'mrpRecordQuality',passed:true})
    deny(state,{type:'mrpRecordQuality',passed:true},/pending quality check/)
    state=accept(as(state,'manufacturer'),{type:'mrpMarkDone'})
    expect(state).toMatchObject({mrpOrderStatus:'done',mrpFinishedStock:2,mrpQualityStatus:'passed',mrpPanelsStock:4,mrpHardwareStock:12})
  })
  it('forces related corrective ticket to complete before work, prevents repeats and never alters stock during repair',()=>{
    let state=scenario({quantity:3,panels:8,hardware:16,maintenanceRequired:true,stage:'reserved'})
    deny(state,{type:'mrpStartWork'},/Work center unavailable/)
    deny(state,{type:'mrpStartMaintenance'},/Maintenance technician/)
    deny({...state,role:'warehouse'},{type:'mrpRequestMaintenance'},/Manufacturer or Maintenance/)
    state=as(state,'maintenance-technician')
    deny(state,{type:'mrpCompleteMaintenance'},/Start the corrective/)
    deny(state,{type:'mrpStartMaintenance'},/Create the corrective/)
    state=accept(state,{type:'mrpRequestMaintenance'})
    deny(state,{type:'mrpRequestMaintenance'},/No unresolved/)
    state=accept(state,{type:'mrpStartMaintenance'})
    deny(state,{type:'mrpStartMaintenance'},/Create the corrective/)
    deny({...state,role:'manufacturer'},{type:'mrpStartWork'},/Work center unavailable/)
    state=accept(state,{type:'mrpCompleteMaintenance'})
    deny(state,{type:'mrpCompleteMaintenance'},/Start the corrective/)
    expect(state).toMatchObject({mrpOrderStatus:'reserved',mrpEquipmentStatus:'ready',mrpMaintenanceStatus:'done',mrpPanelsStock:8,mrpHardwareStock:16,mrpPanelsReserved:6,mrpHardwareReserved:12,mrpFinishedStock:0})
    state=accept(as(state,'manufacturer'),{type:'mrpStartWork'})
    state=accept(state,{type:'mrpCompleteWork'})
    state=accept(state,{type:'mrpMarkDone'})
    expect(state).toMatchObject({mrpPanelsStock:2,mrpHardwareStock:4,mrpFinishedStock:3})
  })
  it('runs a complete combined production flow with valid history and no bypass',()=>{
    let state=scenario({quantity:1,panels:12,hardware:20,qualityRequired:true,maintenanceRequired:true})
    deny({...state,role:'quality-inspector'},{type:'mrpRecordQuality',passed:false},/Complete production/)
    state=accept(state,saveBom)
    state=accept(state,{type:'mrpEditOrder',quantity:4})
    state=accept(state,{type:'mrpConfirmOrder'})
    state=accept(as(state,'warehouse'),{type:'mrpReserveComponents'})
    state=as(state,'manufacturer')
    deny(state,{type:'mrpStartWork'},/Work center unavailable/)
    state=accept(state,{type:'mrpRequestMaintenance'})
    state=accept(as(state,'maintenance-technician'),{type:'mrpStartMaintenance'})
    state=accept(state,{type:'mrpCompleteMaintenance'})
    state=accept(as(state,'manufacturer'),{type:'mrpStartWork'})
    state=accept(state,{type:'mrpCompleteWork'})
    state=accept(as(state,'quality-inspector'),{type:'mrpRecordQuality',passed:false})
    state=accept(as(state,'manufacturer'),{type:'mrpRework'})
    state=accept(as(state,'quality-inspector'),{type:'mrpRecordQuality',passed:true})
    state=accept(as(state,'manufacturer'),{type:'mrpMarkDone'})
    expect(state).toMatchObject({mrpPanelsStock:4,mrpHardwareStock:4,mrpPanelsConsumed:8,mrpHardwareConsumed:16,mrpFinishedStock:4,mrpEquipmentStatus:'ready',mrpMaintenanceStatus:'done',mrpQualityStatus:'passed',mrpQualityFailures:1,mrpReworkCount:1})
    expect(importProgress(exportProgress(progress(state)))).toEqual(progress(state))
  })
})

describe('atomic manufacturing state validation and version-1 progress compatibility',()=>{
  it('rejects incomplete bundles and every malformed relationship rather than silently dropping fields',()=>{
    const draft=scenario({quantity:2,panels:8,hardware:16})
    const reserved=scenario({quantity:2,panels:8,hardware:16,stage:'reserved',maintenanceRequired:true})
    const produced=scenario({quantity:2,panels:8,hardware:16,stage:'produced',qualityRequired:true})
    const invalid:BusinessState[]=[
      {...draft,mrpProduct:'Other product'},
      {...draft,mrpOrderQuantity:0},
      {...draft,mrpBomPanels:2},
      {...draft,mrpOrderStatus:'confirmed'},
      {...draft,mrpInitialPanels:NaN},
      {...draft,mrpPanelsStock:9},
      {...draft,mrpFinishedStock:1},
      {...reserved,mrpPanelsReserved:1},
      {...reserved,mrpHardwareReserved:17},
      {...reserved,mrpMaintenanceRequired:false},
      {...reserved,mrpEquipmentStatus:'ready'},
      {...reserved,mrpMaintenanceStatus:'inProgress'},
      {...reserved,mrpOrderStatus:'inProgress'},
      {...produced,mrpPanelsConsumed:3},
      {...produced,mrpHardwareStock:9},
      {...produced,mrpQualityStatus:'passed'},
      {...produced,mrpQualityStatus:'failed',mrpQualityFailures:1,mrpReworkCount:1},
      {...produced,mrpOrderStatus:'done',mrpFinishedStock:2},
      {...produced,mrpQualityFailures:2},
      {...produced,mrpQualityStatus:'notRequired',mrpReworkCount:1},
    ]
    for(const key of MRP_KEYS) {
      const partial={...produced};delete partial[key]
      invalid.push(partial)
    }
    for(const state of invalid) {
      expect(extendedStateProblem(state),JSON.stringify(state)).toBeTruthy()
      expect(()=>validateProgress(progress(state))).toThrow(/Invalid progress/)
      const result=dispatch(state,{type:'role',role:'manufacturer'})
      expect(result.ok).toBe(false)
      expect(result.state).toBe(state)
    }
    expect(()=>validateProgress(progress({...draft,mrpInventedField:1} as never))).toThrow(/unexpected field/)
    expect(()=>createMrpSeed({quantity:3,panels:5,hardware:12,stage:'reserved'})).toThrow()
    expect(()=>createMrpSeed({quantity:3,panels:6,hardware:12,stage:'produced',maintenanceRequired:true})).toThrow()
    expect(()=>createMrpSeed({quantity:0,panels:0,hardware:0})).toThrow()
  })
  it('rejects a current lesson snapshot with absent/substituted production bundle or opening stock/gates',()=>{
    const legacy=lessons[0]
    const seeded=scenario({quantity:2,panels:8,hardware:20,qualityRequired:true,stage:'produced'})
    const current={...legacy,id:'synthetic-mrp',seed:seeded,criteria:[{id:'output',label:'Posted stock',field:'mrpFinishedStock' as const,op:'eq' as const,value:2}]}
    expect(mrpMissionProgressProblem(oldSeed(),current,false)).toMatch(/missing/)
    expect(mrpMissionProgressProblem(seeded,legacy,false)).toMatch(/does not belong/)
    expect(mrpMissionProgressProblem(scenario({quantity:2,panels:9,hardware:20,qualityRequired:true,stage:'produced'}),current,false)).toMatch(/fixed product/)
    expect(mrpMissionProgressProblem(scenario({quantity:2,panels:8,hardware:20,stage:'produced'}),current,false)).toMatch(/required gates/)
    expect(mrpMissionProgressProblem(scenario({quantity:3,panels:8,hardware:20,qualityRequired:true,stage:'produced'}),current,false)).toMatch(/reserved batch/)
    expect(mrpMissionProgressProblem(scenario({quantity:2,panels:8,hardware:20,qualityRequired:true,stage:'draft'}),current,false)).toMatch(/regress/)
    expect(mrpMissionProgressProblem(seeded,current,true)).toMatch(/completion/)
    expect(mrpMissionProgressProblem(seeded,current,false)).toBeUndefined()
    // A structurally sound MRP state cannot be imported as an existing Sales lesson.
    const forged=progress(seeded)
    forged.records[0].lessonId=legacy.id;forged.records[0].revision=legacy.revision
    expect(()=>validateProgress(forged)).toThrow(/does not belong/)
    // Older/unknown revisions remain structurally importable but will not resume as current.
    forged.records[0].revision=legacy.revision+100
    expect(()=>validateProgress(forged)).not.toThrow()
  })
  it('validates known current MRP mission IDs through actual progress imports when merged with curriculum',()=>{
    for(const lesson of lessons.filter(lesson=>lesson.seed.mrpProduct)) {
      const data=progress(seedState(lesson))
      data.records[0].lessonId=lesson.id;data.records[0].revision=lesson.revision
      expect(()=>validateProgress(data)).not.toThrow()
      data.records[0].completed=true
      expect(()=>validateProgress(data)).toThrow(/completion/)
      data.records[0].completed=false
      const without={...data.records[0].state};for(const key of MRP_KEYS) delete without[key]
      data.records[0].state=without
      expect(()=>validateProgress(data)).toThrow(/missing/)
      const forged=seedState(lesson)
      forged.mrpInitialPanels!+=1;forged.mrpPanelsStock!+=1
      expect(extendedStateProblem(forged)).toBeUndefined()
      data.records[0].state=forged
      expect(()=>validateProgress(data)).toThrow(/opening stock/)
    }
  })
  it('round-trips every valid seed and all prior mission seeds without migration',()=>{
    const oldStates=lessons.map(seedState)
    for(const state of [...oldStates,
      scenario({quantity:1,panels:2,hardware:4}),
      scenario({quantity:1,panels:2,hardware:4,stage:'confirmed'}),
      scenario({quantity:1,panels:2,hardware:4,stage:'reserved',maintenanceRequired:true}),
      scenario({quantity:1,panels:2,hardware:4,stage:'produced',qualityRequired:true})
    ]) expect(importProgress(exportProgress(progress(state)))).toEqual(progress(state))
  })
})
