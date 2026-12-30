import type { PyodideInterface } from 'pyodide'
import type { CodingReport, CodingWorkerMessage } from './codingEngine'
import { codingCases } from '../content/coding-tickets'
import { CODING_HARNESS } from './codingHarness'
import { MAX_SOURCE } from './pythonRule'

type Request = {kind:'initialise';ticketId?:unknown;code?:unknown;caseIds?:unknown;runtimeUrl:string} | {kind:'execute'}
const port=self as unknown as {
  onmessage:((e:MessageEvent<Request>)=>void)|null
  postMessage:(msg:CodingWorkerMessage)=>void
}
let phase:'idle'|'starting'|'ready'|'executing'|'finished'='idle'
let prepared:{py:PyodideInterface;code:string;selected:NonNullable<ReturnType<typeof codingCases>>}|undefined
function finish(report:CodingReport){
  phase='finished'
  prepared=undefined
  port.postMessage(report)
}
port.onmessage=async({data})=>{
  try {
    if(data?.kind==='execute'){
      // Executing is explicit and single-use, even if messages arrive twice.
      if(phase!=='ready'||!prepared)return
      phase='executing'
      const {py,code,selected}=prepared
      const {ticket,cases}=selected
      py.globals.set('__coding_request_json',JSON.stringify({code,cases,functionName:ticket.functionName,parameters:ticket.parameters}))
      let report:CodingReport
      try { report=JSON.parse(py.runPython(CODING_HARNESS)) }
      finally { py.globals.delete('__coding_request_json') }
      finish(report)
      return
    }
    if(data?.kind!=='initialise'||phase!=='idle')return
    phase='starting'
    if(typeof data.code!=='string'||data.code.length>MAX_SOURCE){
      finish({kind:'unsupported',message:'Use at most 4,000 characters.'});return
    }
    const selected=codingCases(data.ticketId,data.caseIds)
    if(!selected){
      finish({kind:'unsupported',message:'Choose a valid coding ticket and scenario.'});return
    }
    const url=new URL(data.runtimeUrl)
    // Teacher fixtures only and same-origin bundled runtime; do not install
    // packages or invoke an API. No user-controlled code from a URL.
    if(url.origin!==self.location.origin||!url.pathname.endsWith('/python/')){
      finish({kind:'runtime',message:'The bundled Python runtime URL is invalid.'});return
    }
    const moduleUrl=new URL('pyodide.mjs',url).href
    const {loadPyodide}=await import(/* @vite-ignore */ moduleUrl)
    const py:PyodideInterface=await loadPyodide({
      indexURL:url.href,packageBaseUrl:url.href,lockFileURL:new URL('pyodide-lock.json',url).href
    })
    prepared={py,code:data.code,selected}
    phase='ready'
    // Only signal after loadPyodide fulfilled, not when download started.
    // Wait for the main thread to begin its execution budget.
    port.postMessage({kind:'ready'})
  }catch(err){
    finish({kind:'runtime',message:err instanceof Error?err.message.slice(0,500):'Python execution failed.'})
  }
}
