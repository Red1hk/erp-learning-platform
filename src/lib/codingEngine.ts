import { codingCases, type CodingCase, type CodingTicket, type CodingTicketId, type CodingPrimitive, type LocalText } from '../content/coding-tickets'
import { MAX_SOURCE } from './pythonRule'
import { PYTHON_TIMEOUT_MS } from './pythonRunner'
export { codingCases } from '../content/coding-tickets'

export interface CodingResult extends CodingCase {
  actual:string
  value:boolean|null
  passed:boolean
}
export type CodingReport =
 | {kind:'results';results:CodingResult[]}
 | {kind:'syntax'|'unsupported'|'runtime'|'timeout'|'cancelled';message:string}

export interface CodingRecord {
  ticketId:CodingTicketId
  caseId:string
  status:LocalText
  fields:{label:LocalText;value:CodingPrimitive}[]
  allowed:boolean
  confirmed:boolean
  /** Number of units and number of delivery demands produced by confirmation. */
  deliveryDemand:number
  deliveryCount:number
}

/** Deploy must be based on an exact full, successful report, not a subset. */
export function allCodingTestsPassed(ticket:CodingTicket,report:CodingReport|null|undefined):boolean {
  if(report?.kind!=='results'||report.results.length!==ticket.cases.length)return false
  return ticket.cases.every(c=>{
    const matches=report.results.filter(r=>r.id===c.id)
    const r=matches[0]
    return matches.length===1 && r.passed===true && r.value===c.expected &&
      r.expected===c.expected && r.inputs.length===c.inputs.length && r.inputs.every((input,i)=>input===c.inputs[i])
  })
}

const l=(en:string,fr:string):LocalText=>({en,fr})
const field=(en:string,fr:string,value:CodingPrimitive)=>({label:l(en,fr),value})
function fixture(ticketId:string,caseId:string):{ticket:CodingTicket;test:CodingCase} {
  const selected=codingCases(ticketId,[caseId])
  if(!selected)throw new Error('Unknown coding scenario.')
  return {ticket:selected.ticket,test:selected.cases[0]}
}
function baseRecord(ticket:CodingTicket,test:CodingCase, status:LocalText, value:boolean|null):CodingRecord {
  const r:CodingRecord={ticketId:ticket.id,caseId:test.id,status,fields:[],allowed:value===true,confirmed:false,deliveryDemand:0,deliveryCount:0}
  const a=test.inputs
  switch(ticket.id){
    case 'sales-discount': {
      r.confirmed=value===true
      r.deliveryDemand=r.confirmed?10:0
      r.deliveryCount=r.confirmed?1:0
      const discount=a[0] as number
      r.fields=[
        field('Discount (%)','Remise (%)',discount),
        field('Role','Rôle',a[1]),
        field('Threshold (%)','Seuil (%)',a[2]),
        field('Quantity','Quantité',10),
        field('Unit price (EUR)','Prix unitaire (EUR)',120),
        field('Untaxed total (EUR)','Total HT (EUR)',Math.round(10*120*(100-discount))/100),
        field('Delivery demand (units)','Demande de livraison (unités)',r.deliveryDemand),
        field('Delivery documents','Documents de livraison',r.deliveryCount)
      ]
      break
    }
    case 'crm-required':
      r.fields=[field('Customer name','Nom du client',a[0]),field('Email','E-mail',a[1]),field('Opportunity records','Opportunités créées',value===true?1:0)]
      break
    case 'purchase-minimum':
      r.confirmed=value===true
      r.fields=[field('Quantity','Quantité',a[0]),field('Supplier minimum','Minimum fournisseur',a[1]),field('Incoming receipt demand (units)','Demande de réception (unités)',r.confirmed?a[0]:0)]
      break
    case 'inventory-low-stock':
      r.fields=[field('On hand','En stock',a[0]),field('Reserved','Réservées',a[1]),field('Free stock','Stock libre',(a[0] as number)-(a[1] as number)),field('Minimum free stock','Stock libre minimum',a[2]),field('Low-stock flag','Alerte stock bas',value===null?'—':value)]
      break
    case 'accounting-overdue':
      r.fields=[field('Invoice amount (EUR)','Montant de facture (EUR)',1200),field('Days late','Jours de retard',a[0]),field('Paid','Réglée',a[1]),field('Outstanding balance (EUR)','Solde restant dû (EUR)',a[1]?0:1200),field('Overdue flag','Alerte de retard',value===null?'—':value)]
      break
  }
  return r
}
/** A new independent document before running the exercise rule. */
export function initialCodingRecord(ticketId:string,caseId:string):CodingRecord {
  const {ticket,test}=fixture(ticketId,caseId)
  return baseRecord(ticket,test,ticket.initialStatus,null)
}
/**
 * Apply the actual Python boolean output to the simulated record. For blocked
 * mutations the business record stays unconfirmed in its original state; the
 * caller displays the blocked action separately through outcomeLabels/allowed.
 * A confirmed Sales/Purchase record cannot be confirmed twice or reopened by
 * repeating this action. The user must reset a scenario to return to draft.
 */
export function applyCodingOutput(ticketId:string,caseId:string,value:boolean,previous?:CodingRecord):CodingRecord {
  if(typeof value!=='boolean')throw new Error('Only a valid Python boolean can change a training record.')
  const {ticket,test}=fixture(ticketId,caseId)
  if((ticketId==='sales-discount'||ticketId==='purchase-minimum')&&previous?.ticketId===ticketId&&previous.caseId===caseId&&previous.confirmed){
    // Reconstruct the canonical already-confirmed record rather than accepting
    // caller-supplied quantities or counts.
    return baseRecord(ticket,test,ticket.outcomeLabels.true,true)
  }
  const transactional=ticketId==='sales-discount'||ticketId==='crm-required'||ticketId==='purchase-minimum'
  return baseRecord(ticket,test,value?ticket.outcomeLabels.true:transactional?ticket.initialStatus:ticket.outcomeLabels.false,value)
}

/** A slow local runtime should not consume the learner code's 30-second budget. */
export const CODING_STARTUP_TIMEOUT_MS = 90_000
export type CodingRunPhase = 'starting'|'running'
export type CodingWorkerMessage = CodingReport | {kind:'ready'}

/**
 * Each invocation owns a fresh, cancellable worker. Loading the pinned Python
 * runtime has a bounded independent budget; only after the worker confirms
 * initialization do we send the execute signal and start the rule budget.
 */
export function runCodingRule(
  ticketId:string,code:string,caseIds?:string[],timeoutMs=PYTHON_TIMEOUT_MS,
  onPhase?:(phase:CodingRunPhase)=>void
):{ result:Promise<CodingReport>; cancel:()=>void } {
  const resolved=codingCases(ticketId,caseIds)
  if(!resolved||typeof code!=='string'||code.length>MAX_SOURCE)return {
    result:Promise.resolve({kind:'unsupported',message:resolved?'Use at most 4,000 characters.':'Choose a valid coding ticket and scenario.'}), cancel:()=>{}
  }
  let finish:(report:CodingReport)=>void=()=>{}
  const result=new Promise<CodingReport>(resolve=>{
    let worker:Worker|undefined
    let timer:ReturnType<typeof setTimeout>|undefined
    let phase:CodingRunPhase='starting'
    let settled=false
    const notify=(next:CodingRunPhase)=>{
      // A display observer must not disrupt the worker protocol.
      try { onPhase?.(next) } catch { /* observer only */ }
    }
    finish=report=>{
      if(settled)return
      settled=true
      if(timer!==undefined)clearTimeout(timer)
      worker?.terminate()
      resolve(report)
    }
    try {
      notify('starting')
      worker=new Worker(new URL('./coding.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=({data}:MessageEvent<CodingWorkerMessage>)=>{
        if(settled)return
        if(!data||typeof data!=='object'||typeof data.kind!=='string'){
          finish({kind:'runtime',message:'Python worker returned an unreadable result.'})
          return
        }
        if(data.kind==='ready'){
          // A duplicate readiness event must not restart the execution timer.
          if(phase!=='starting')return
          if(timer!==undefined)clearTimeout(timer)
          phase='running'
          const budget=Number.isFinite(timeoutMs)?Math.min(PYTHON_TIMEOUT_MS,Math.max(1,timeoutMs)):PYTHON_TIMEOUT_MS
          timer=setTimeout(()=>finish({kind:'timeout',message:'Python rule execution exceeded its time limit. Retry the exercise; your editor is preserved.'}),budget)
          notify('running')
          if(settled)return
          try { worker?.postMessage({kind:'execute'}) }
          catch { finish({kind:'runtime',message:'The Python worker could not start execution.'}) }
          return
        }
        if(data.kind==='results'&&phase==='starting'){
          finish({kind:'runtime',message:'Python worker returned a result before initialization.'})
          return
        }
        if(!['results','syntax','unsupported','runtime','timeout','cancelled'].includes(data.kind)){
          finish({kind:'runtime',message:'Python worker returned an unreadable result.'})
          return
        }
        finish(data)
      }
      worker.onerror=()=>finish({kind:'runtime',message:'Python worker failed to load. Retry or reload the page.'})
      worker.onmessageerror=()=>finish({kind:'runtime',message:'Python worker returned an unreadable result.'})
      timer=setTimeout(()=>finish({kind:'timeout',message:'The bundled Python engine did not finish starting in 90 seconds. Retry the exercise; your editor is preserved.'}),CODING_STARTUP_TIMEOUT_MS)
      worker.postMessage({kind:'initialise',ticketId,code,runtimeUrl:new URL('./python/',document.baseURI).href,...(caseIds===undefined?{}:{caseIds})})
    }catch {
      finish({kind:'runtime',message:'This browser could not start the Python worker.'})
    }
  })
  return {result,cancel:()=>finish({kind:'cancelled',message:'Execution cancelled. Your editor is preserved.'})}
}
