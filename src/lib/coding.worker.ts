import type { PyodideInterface } from 'pyodide'
import type { CodingReport } from './codingEngine'
import { codingCases } from '../content/coding-tickets'
import { CODING_HARNESS } from './codingHarness'
import { MAX_SOURCE } from './pythonRule'
interface Request {ticketId?:unknown;code?:unknown;caseIds?:unknown;runtimeUrl:string}
const port=self as unknown as {
  onmessage:((e:MessageEvent<Request>)=>void)|null
  postMessage:(msg:CodingReport)=>void
}
port.onmessage=async({data})=>{
  try {
    if(typeof data.code!=='string'||data.code.length>MAX_SOURCE){
      port.postMessage({kind:'unsupported',message:'Use at most 4,000 characters.'});return
    }
    const selected=codingCases(data.ticketId,data.caseIds)
    if(!selected){
      port.postMessage({kind:'unsupported',message:'Choose a valid coding ticket and scenario.'});return
    }
    const url=new URL(data.runtimeUrl)
    // Teacher fixtures only and same-origin bundled runtime; do not install
    // packages or invoke an API. No user-controlled code from a URL.
    if(url.origin!==self.location.origin||!url.pathname.endsWith('/python/')){
      port.postMessage({kind:'runtime',message:'The bundled Python runtime URL is invalid.'});return
    }
    const moduleUrl=new URL('pyodide.mjs',url).href
    const {loadPyodide}=await import(/* @vite-ignore */ moduleUrl)
    const py:PyodideInterface=await loadPyodide({
      indexURL:url.href,packageBaseUrl:url.href,lockFileURL:new URL('pyodide-lock.json',url).href
    })
    const {ticket,cases}=selected
    py.globals.set('__coding_request_json',JSON.stringify({code:data.code,cases,functionName:ticket.functionName,parameters:ticket.parameters}))
    try {
      const report:CodingReport=JSON.parse(py.runPython(CODING_HARNESS))
      port.postMessage(report)
    }finally{
      py.globals.delete('__coding_request_json')
    }
  }catch(err){
    port.postMessage({kind:'runtime',message:err instanceof Error?err.message.slice(0,500):'Python execution failed.'})
  }
}
