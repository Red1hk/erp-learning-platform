import type { PyodideInterface } from 'pyodide'
import { PYTHON_HARNESS, ruleCases, MAX_SOURCE } from './pythonRule'
import type { PythonReport } from './pythonRule'
interface Request { code: string; runtimeUrl: string }
const port = self as unknown as {
  onmessage: ((e: MessageEvent<Request>) => void) | null
  postMessage: (msg: PythonReport) => void
}
port.onmessage = async ({data}) => {
  try {
    if (typeof data.code !== 'string' || data.code.length > MAX_SOURCE) {
      port.postMessage({kind:'unsupported', message:'Use at most 4,000 characters.'}); return
    }
    const url = new URL(data.runtimeUrl)
    // Only the same-origin bundled runtime. There are no package fetches in the trusted harness.
    if (url.origin !== self.location.origin || !url.pathname.endsWith('/python/')) {
      port.postMessage({kind:'runtime', message:'The bundled Python runtime URL is invalid.'}); return
    }
    const moduleUrl = new URL('pyodide.mjs', url).href
    const { loadPyodide } = await import(/* @vite-ignore */ moduleUrl)
    const py: PyodideInterface = await loadPyodide({
      indexURL: url.href, packageBaseUrl: url.href,
      lockFileURL: new URL('pyodide-lock.json', url).href
    })
    py.globals.set('__request_json', JSON.stringify({code: data.code, cases: ruleCases}))
    const result = py.runPython(PYTHON_HARNESS)
    py.globals.delete('__request_json')
    const report: PythonReport = JSON.parse(result)
    port.postMessage(report)
  } catch (err) {
    port.postMessage({kind:'runtime', message: err instanceof Error ? err.message.slice(0,500) : 'Python execution failed.'})
  }
}
