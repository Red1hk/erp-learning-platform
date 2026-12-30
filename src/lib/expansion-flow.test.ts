import { describe, expect, it } from 'vitest'
import type { Action, BusinessState, Lesson, ProgressData } from './contracts'
import { lessons, referenceActions } from '../content/lessons'
import { dispatch, evaluate, seedState } from './simulation'
import { exportProgress, importProgress, resetProgress, validateProgress } from './progress'

const contacts=lessons.find(x=>x.id==='contacts-related-contact')!
const project=lessons.find(x=>x.id==='project-task-dependency')!
const correctContact=referenceActions[contacts.id][0]
const correctTask=referenceActions[project.id][0]
function accept(state:BusinessState, action:Action, lesson?:Lesson){
  const original=structuredClone(state);const result=dispatch(state,action,lesson)
  expect(result.ok,result.message).toBe(true);expect(state).toEqual(original)
  return result.state
}
function reject(state:BusinessState,action:Action,pattern:RegExp,lesson?:Lesson){
  const original=structuredClone(state);const result=dispatch(state,action,lesson)
  expect(result.ok).toBe(false);expect(result.state).toBe(state);expect(state).toEqual(original);expect(result.message).toMatch(pattern)
}
function progress(state:BusinessState,lesson:Lesson):ProgressData{
  return {version:1,records:[{lessonId:lesson.id,revision:lesson.revision,mode:'guided',state,completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:1}]}
}

describe('Related contact is a saved child of an existing company',()=>{
  it('rejects invalid details, role, nonexistent module and forbidden mission actions without mutating',()=>{
    const state=seedState(contacts)
    reject(state,{type:'saveContact',kind:'contact',name:'Lina',email:'not an email',position:'Coordinator'},/valid contact/,contacts)
    reject(state,{type:'saveContact',kind:'contact',name:4 as never,email:'lina@example.org',position:'Coordinator'},/valid contact/,contacts)
    reject({...state,role:'warehouse'},correctContact,/Salesperson/,contacts)
    reject(seedState(lessons[0]),correctContact,/no Contacts/)
    reject(state,{type:'sendQuote'},/not available/,contacts)
  })
  it('distinguishes address kind and validates actual saved person, preserving quote and physical inventory',()=>{
    let state=seedState(contacts)
    state=accept(state,{type:'saveContact',kind:'invoice',name:'Lina Torres',email:'lina.torres@example.org',position:'Facilities Coordinator'},contacts)
    expect(evaluate(state,contacts.criteria).filter(x=>!x.passed).map(x=>x.id)).toEqual(['contact-kind'])
    state=accept(state,correctContact,contacts)
    expect(evaluate(state,contacts.criteria).every(x=>x.passed)).toBe(true)
    expect(state).toMatchObject({contactCompany:'Mosaic Offices',contactSaved:true,quoteStatus:'draft',stock:30,delivered:0,invoiceStatus:'none'})
  })
  it('round-trips the complete module, rejects partial or impossible snapshots, and keeps compatible legacy records',()=>{
    const state=accept(seedState(contacts),correctContact,contacts)
    const data=progress(state,contacts)
    expect(importProgress(exportProgress(data))).toEqual(data)
    expect(()=>validateProgress(progress({...state,contactEmail:undefined},contacts))).toThrow()
    expect(()=>validateProgress(progress({...state,contactSaved:false},contacts))).toThrow()
    expect(()=>validateProgress(progress({...state,contactKind:'global' as never},contacts))).toThrow()
    const old=progress(seedState(lessons[0]),lessons[0])
    const combined={...data,records:[...old.records,...data.records]}
    expect(resetProgress(combined,contacts.id,'guided')).toEqual(old)
    expect(importProgress(exportProgress(old))).toEqual(old)
  })
})

describe('Project task remains Waiting until its actual predecessor completes',()=>{
  it('blocks premature stage moves and completion, releases the dependency and reaches Done only after Review',()=>{
    let state=seedState(project)
    reject(state,{type:'moveProjectTask',stage:'inProgress'},/Create the installation/,project)
    state=accept(state,correctTask,project)
    expect(state).toMatchObject({projectTaskStatus:'waiting',projectTaskStage:'todo',taskBlockedBySurvey:true,surveyDone:false})
    reject(state,{type:'moveProjectTask',stage:'inProgress'},/Complete Site survey/,project)
    reject(state,{type:'completeProjectTask'},/Complete Site survey/,project)
    state=accept(state,{type:'completeSurvey'},project)
    expect(state).toMatchObject({projectTaskStatus:'inProgress',projectTaskStage:'todo',surveyDone:true})
    reject(state,{type:'moveProjectTask',stage:'review'},/Move through In Progress/,project)
    reject(state,{type:'completeProjectTask'},/Move the task to Review/,project)
    state=accept(state,{type:'moveProjectTask',stage:'inProgress'},project)
    state=accept(state,{type:'moveProjectTask',stage:'review'},project)
    state=accept(state,{type:'completeProjectTask'},project)
    expect(state.projectTaskStatus).toBe('done')
    expect(evaluate(state,project.criteria).every(x=>x.passed)).toBe(true)
    reject(state,{type:'completeProjectTask'},/already marked Done/,project)
  })
  it('accepts a different order that satisfies outcomes, but wrong names or missing dependencies cannot pass',()=>{
    let state=seedState(project)
    state=accept(state,{type:'completeSurvey'},project)
    state=accept(state,{type:'saveProjectTask',name:'Install workstations',assignee:'Maya Chen',dependsOnSurvey:false},project)
    expect(state.projectTaskStatus).toBe('inProgress')
    expect(evaluate(state,project.criteria).filter(x=>!x.passed).map(x=>x.id)).toEqual(['assignee','dependency','review','done'])
    state=accept(state,correctTask,project)
    for(const a of referenceActions[project.id].slice(2)) state=accept(state,a,project)
    expect(evaluate(state,project.criteria).every(x=>x.passed)).toBe(true)
  })
  it('rejects incorrect role and forged status, preserving the complete project bundle on JSON export',()=>{
    const seed=seedState(project)
    reject({...seed,role:'salesperson'},correctTask,/Project manager/,project)
    reject(seed,{type:'saveProjectTask',name:'Site survey',assignee:'Omar Idrissi',dependsOnSurvey:true},/valid task title/,project)
    reject(seed,{type:'saveProjectTask',name:'Install workstations',assignee:'Unknown',dependsOnSurvey:true},/valid task title/,project)
    const waiting=accept(seed,correctTask,project)
    expect(importProgress(exportProgress(progress(waiting,project)))).toEqual(progress(waiting,project))
    for(const malformed of [
      {...waiting,surveyDone:undefined}, {...waiting,projectTaskStage:'inProgress' as const}, {...waiting,projectTaskStatus:'done' as const},
      {...waiting,projectTaskStatus:'inProgress' as const}, {...waiting,projectAssignee:'Wrong'},
    ]) expect(()=>validateProgress(progress(malformed,project))).toThrow()
    const active=accept(waiting,{type:'completeSurvey'},project)
    expect(()=>validateProgress(progress({...active,projectTaskStatus:'done'},project))).toThrow(/Review/)
  })
})
