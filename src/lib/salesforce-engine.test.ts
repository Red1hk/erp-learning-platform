import {describe,it,expect} from 'vitest'
import {sfSeed,sfApply,sfCriteria,sfRunCode} from './salesforce-engine'
import {salesforceCoding,salesforceExerciseIds} from '../content/salesforce-learning'
describe('Sales Cloud local simulation',()=>{
 it('requires discovery, qualification and descriptive name before linking records',()=>{
  const s=sfSeed('sf-lead-conversion')
  expect(sfApply(s,{type:'qualify'})).toMatchObject({ok:false,error:'discovery'})
  expect(sfApply(s,{type:'convert',name:'Atlas'})).toMatchObject({ok:false,error:'qualified'})
  const qualified=sfApply(sfApply(s,{type:'discover'}).state,{type:'qualify'}).state
  expect(sfApply(qualified,{type:'convert',name:' '})).toMatchObject({ok:false,error:'name'})
  const done=sfApply(qualified,{type:'convert',name:'Atlas chairs'}).state
  expect(done).toMatchObject({lead:'Converted',account:'Atlas Workspaces',contact:'Nadia Amrani',opportunity:'Atlas chairs',stage:'Qualification'})
  expect(sfCriteria(done,'sf-lead-conversion')).toEqual([true,true,true])
  expect(sfApply(done,{type:'convert',name:'Again'})).toMatchObject({ok:false,error:'converted'})
  expect(s.lead).toBe('Open')
 })
 it('requires sequential stage progression and product lines',()=>{
  const s=sfSeed('sf-opportunity-proposal')
  expect(sfApply(s,{type:'stage',stage:'Proposal/Price Quote'})).toMatchObject({ok:false,error:'stage'})
  const analysis=sfApply(s,{type:'stage',stage:'Needs Analysis'}).state
  expect(sfApply(analysis,{type:'stage',stage:'Proposal/Price Quote'})).toMatchObject({ok:false,error:'products'})
  for(const quantity of [0,-1,12.5,1001,NaN])expect(sfApply(analysis,{type:'products',quantity})).toMatchObject({ok:false,error:'quantity'})
  const proposal=sfApply(sfApply(analysis,{type:'products',quantity:12}).state,{type:'stage',stage:'Proposal/Price Quote'}).state
  expect(sfCriteria(proposal,'sf-opportunity-proposal')).toEqual([true,true,true])
  expect(sfCriteria({...proposal,quantity:11},'sf-opportunity-proposal')).toEqual([false,false,true])
 })
 it('requires decision maker and acceptance to win and prevents editing closed opportunities',()=>{
  const s=sfSeed('sf-close-won')
  const neg=sfApply(s,{type:'stage',stage:'Negotiation/Review'}).state
  expect(sfApply(neg,{type:'stage',stage:'Closed Won'})).toMatchObject({ok:false,error:'approval'})
  const ready=sfApply(sfApply(neg,{type:'role'}).state,{type:'accept'}).state
  const won=sfApply(ready,{type:'stage',stage:'Closed Won'}).state
  expect(sfCriteria(won,'sf-close-won')).toEqual([true,true,true])
  expect(sfApply(won,{type:'products',quantity:10})).toMatchObject({ok:false,error:'closed'})
 })
 it('invalidates acceptance on price-affecting quantity edits and requires acceptance of the final proposal',()=>{
  const proposed=sfApply(sfSeed('sf-close-won'),{type:'role'}).state
  const accepted=sfApply(proposed,{type:'accept'}).state
  expect(sfApply(accepted,{type:'products',quantity:12}).state.accepted).toBe(true)
  const changed=sfApply(accepted,{type:'products',quantity:9}).state
  expect(changed.accepted).toBe(false)
  const newAccepted=sfApply(changed,{type:'accept'}).state
  const restored=sfApply(newAccepted,{type:'products',quantity:12}).state
  expect(restored.accepted).toBe(false)
  const negotiation=sfApply(restored,{type:'stage',stage:'Negotiation/Review'}).state
  expect(sfApply(negotiation,{type:'stage',stage:'Closed Won'})).toMatchObject({ok:false,error:'approval'})
  const confirmed=sfApply(negotiation,{type:'accept'}).state
  expect(sfCriteria(sfApply(confirmed,{type:'stage',stage:'Closed Won'}).state,'sf-close-won')).toEqual([true,true,true])
 })
 it('integrated assessment starts from a clean lead and checks the complete connected pipeline',()=>{
  let s=sfSeed('sf-integrated')
  expect(sfCriteria(s,'sf-integrated')).toEqual([false,false,false,false,false,false])
  for(const action of [{type:'discover'},{type:'qualify'},{type:'convert',name:'Atlas chairs'},{type:'products',quantity:12},{type:'stage',stage:'Needs Analysis'},{type:'stage',stage:'Proposal/Price Quote'},{type:'role'},{type:'accept'},{type:'stage',stage:'Negotiation/Review'},{type:'stage',stage:'Closed Won'}] as const){
   const outcome=sfApply(s,action);expect(outcome.ok).toBe(true);s=outcome.state
  }
  expect(sfCriteria(s,'sf-integrated')).toEqual([true,true,true,true,true,true])
  expect(sfSeed('sf-integrated').opportunity).toBe('')
 })
 it('SOQL evaluates a supported SELECT against independent fixtures',()=>{
  const c=salesforceCoding[0]
  expect(sfRunCode(c.id,c.starter)).toMatchObject({valid:true,passed:false})
  const result=sfRunCode(c.id,c.solution)
  expect(result.passed).toBe(true)
  expect(result.rows).toEqual([{Name:'Atlas — Office chairs',Amount:3000},{Name:'Nord Workspace',Amount:4800}])
  expect(sfRunCode(c.id,"SELECT Name, Amount FROM Opportunity WHERE StageName = 'Qualification'")).toMatchObject({valid:true,passed:false,rows:[{Name:'Bay Labs — Desks',Amount:2400}]})
  expect(sfRunCode(c.id,'DELETE FROM Opportunity')).toMatchObject({valid:false,passed:false})
  expect(sfRunCode(c.id,'SELECT Name,Name FROM Opportunity')).toMatchObject({valid:false})
 })
 it('Apex evaluates all boundary cases but rejects arbitrary code',()=>{
  const c=salesforceCoding[1]
  expect(sfRunCode(c.id,c.starter).passed).toBe(false)
  const result=sfRunCode(c.id,c.solution)
  expect(result.passed).toBe(true)
  expect(result.rows.find(r=>r.Discount===15)?.NeedsReview).toBe(false)
  expect(result.rows.find(r=>r.Discount===15.01)?.NeedsReview).toBe(true)
  expect(sfRunCode(c.id,c.solution.replace('> 15','>= 15')).passed).toBe(false)
  expect(sfRunCode(c.id,'while (true) {}').valid).toBe(false)
  expect(new Set(salesforceExerciseIds).size).toBe(10)
 })
})

describe('expanded sales activities and forecasting',()=>{
 it('creates one task, validates day and stage, and preserves completed status',()=>{
  const s=sfSeed('sf-followup')
  expect(sfApply(s,{type:'complete-followup'})).toMatchObject({ok:false,error:'task-missing',state:s})
  expect(sfApply(s,{type:'create-followup',day:31})).toMatchObject({ok:false,error:'day',state:s})
  const task=sfApply(s,{type:'create-followup',day:15}).state
  expect(sfApply(task,{type:'create-followup',day:20})).toMatchObject({ok:false,error:'task-exists',state:task})
  const completed=sfApply(task,{type:'complete-followup'}).state
  expect(sfCriteria(completed,'sf-followup')).toEqual([true,true,true])
  expect(sfApply(completed,{type:'complete-followup'})).toMatchObject({ok:false,error:'task-missing'})
  expect(sfSeed('sf-followup').followup).toBe('none')
 })
 it('reviews a forecast only once close day, negotiation and product are present, invalidates changed forecast',()=>{
  const s=sfSeed('sf-forecast')
  expect(sfApply(s,{type:'review-forecast'}).ok).toBe(false)
  const dated=sfApply(s,{type:'close-date',day:25}).state
  expect(sfApply(dated,{type:'review-forecast'}).ok).toBe(false)
  const negotiation=sfApply(dated,{type:'stage',stage:'Negotiation/Review'}).state
  const reviewed=sfApply(negotiation,{type:'review-forecast'}).state
  expect(sfCriteria(reviewed,'sf-forecast')).toEqual([true,true,true])
  expect(sfApply(reviewed,{type:'close-date',day:24}).state.forecastReviewed).toBe(false)
  expect(sfApply(reviewed,{type:'products',quantity:11}).state.forecastReviewed).toBe(false)
 })
 it('requires all new and old criteria before final assessment can close',()=>{
  let s=sfSeed('sf-final-assessment')
  expect(sfCriteria(s,'sf-final-assessment')).toEqual(Array(9).fill(false))
  const apply=(action:Parameters<typeof sfApply>[1])=>{const r=sfApply(s,action);expect(r.ok).toBe(true);s=r.state}
  for(const a of [{type:'discover'},{type:'qualify'},{type:'convert',name:'Atlas chairs'},{type:'products',quantity:12},{type:'stage',stage:'Needs Analysis'},{type:'stage',stage:'Proposal/Price Quote'},{type:'role'},{type:'accept'},{type:'stage',stage:'Negotiation/Review'}] as const)apply(a)
  expect(sfApply(s,{type:'stage',stage:'Closed Won'})).toMatchObject({ok:false,error:'extended'})
  apply({type:'create-followup',day:15});apply({type:'complete-followup'});apply({type:'close-date',day:25});apply({type:'review-forecast'});apply({type:'stage',stage:'Closed Won'})
  expect(sfCriteria(s,'sf-final-assessment')).toEqual(Array(9).fill(true))
  expect(sfApply(s,{type:'close-date',day:26})).toMatchObject({ok:false,error:'closed'})
 })
 it('evaluates a numeric SOQL comparison without accepting a boundary error or arbitrary syntax',()=>{
  const c=salesforceCoding[2]
  expect(sfRunCode(c.id,c.starter)).toMatchObject({valid:true,passed:false,rows:[{Name:'Nord Workspace',Amount:4800}]})
  expect(sfRunCode(c.id,c.solution)).toMatchObject({valid:true,passed:true,rows:[{Name:'Atlas — Office chairs',Amount:3000},{Name:'Nord Workspace',Amount:4800}]})
  expect(sfRunCode(c.id,"SELECT Name, Amount FROM Opportunity WHERE Amount >= '3000'").valid).toBe(false)
 })
})
