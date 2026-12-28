import type { PythonReport, PreviewInput } from './pythonRule'
import { MAX_SOURCE, makePreviewCase } from './pythonRule'
export const PYTHON_TIMEOUT_MS = 30000

// The fresh worker is disposed on all terminal paths. Local runtime assets are served from the
// same static site, including GitHub Pages project subdirectories.
export function runPythonRule(code: string, timeoutMs = PYTHON_TIMEOUT_MS, preview?: PreviewInput): {
  result: Promise<PythonReport>; cancel: () => void
} {
  if (code.length > MAX_SOURCE) return { result: Promise.resolve({kind:'unsupported', message:'Use at most 4,000 characters.'}), cancel:()=>{} }
  if (preview !== undefined && !makePreviewCase(preview)) return { result: Promise.resolve({kind:'unsupported', message:'Enter a valid role and percentages between 0 and 100.'}), cancel:()=>{} }
  let finish: (report:PythonReport)=>void = ()=>{}
  const result = new Promise<PythonReport>(resolve => {
    let worker: Worker
    let timer: ReturnType<typeof setTimeout> | undefined
    let settled = false
    finish = report => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      worker?.terminate()
      resolve(report)
    }
    try {
      worker = new Worker(new URL('./python.worker.ts', import.meta.url), {type:'module'})
      worker.onmessage = ({data}:MessageEvent<PythonReport>)=>finish(data)
      worker.onerror = ()=>finish({kind:'runtime', message:'Python worker failed to load. Retry or reload the page.'})
      worker.onmessageerror = ()=>finish({kind:'runtime', message:'Python worker returned an unreadable result.'})
      timer = setTimeout(()=>finish({kind:'timeout', message:'Python did not respond in time. Retry the exercise; your editor is preserved.'}), timeoutMs)
      worker.postMessage({code, runtimeUrl: new URL('./python/', document.baseURI).href, ...(preview === undefined ? {} : {preview})})
    } catch {
      finish({kind:'runtime', message:'This browser could not start the Python worker.'})
    }
  })
  return { result, cancel:()=>finish({kind:'cancelled',message:'Execution cancelled. Your editor is preserved.'}) }
}
