import { beforeAll, describe, expect, it } from 'vitest'
import { loadPyodide } from 'pyodide'
import type { PyodideInterface } from 'pyodide'
import { PYTHON_HARNESS, ruleCases, solutionCode, starterCode } from './pythonRule'
import type { PythonReport } from './pythonRule'
let py: PyodideInterface
beforeAll(async()=>{py = await loadPyodide()}, 60_000)
function run(code:string):PythonReport {
  py.globals.set('__request_json', JSON.stringify({code,cases:ruleCases}))
  try { return JSON.parse(py.runPython(PYTHON_HARNESS)) }
  finally { py.globals.delete('__request_json') }
}
describe('real Python discount lab',()=>{
  it('checks six independent records, normal/exact/manager/variable threshold',()=>{
    const result = run(solutionCode)
    expect(result.kind).toBe('results')
    if(result.kind==='results'){
      expect(result.results).toHaveLength(6)
      expect(result.results.every(r=>r.passed)).toBe(true)
      expect(result.results.map(r=>r.actual)).toEqual(['False','False','True','False','False','True'])
    }
  })
  it('reports wrong starter as four passes and two failures',()=>{
    const result=run(starterCode)
    expect(result.kind).toBe('results')
    if(result.kind==='results') expect(result.results.filter(r=>r.passed)).toHaveLength(4)
  })
  it('accepts equivalent conditional logic with local assignments',()=>{
    const result=run('def requires_approval(discount, role, threshold):\n    high = discount > threshold\n    if role == "manager":\n        return False\n    return high')
    expect(result.kind).toBe('results')
    if(result.kind==='results') expect(result.results.every(r=>r.passed)).toBe(true)
  })
  it('reports malformed syntax distinctly',()=>expect(run('def requires_approval(discount, role, threshold)\n    return False').kind).toBe('syntax'))
  it('rejects a non-bool result',()=>{
    const result=run('def requires_approval(discount, role, threshold):\n    return 0')
    expect(result.kind).toBe('results')
    if(result.kind==='results') expect(result.results.every(r=>!r.passed && r.actual.includes('Expected bool'))).toBe(true)
  })
  it.each([
    'import js\ndef requires_approval(discount, role, threshold):\n    return False',
    'def requires_approval(discount, role, threshold):\n    return role.__class__',
    'def requires_approval(discount, role, threshold):\n    return __import__("js")',
    'def requires_approval(discount, role, threshold):\n    while True:\n        pass',
    '@print\ndef requires_approval(discount, role, threshold):\n    return False',
    'def requires_approval(discount, role, threshold=print("side effect")):\n    return False',
    'def requires_approval(discount, role, threshold):\n    return "x" * 10000000'
  ])('rejects unsupported capabilities: %s',code=>expect(run(code).kind).toBe('unsupported'))
  it('reports unassigned name as a per-record runtime error',()=>{
    const result=run('def requires_approval(discount, role, threshold):\n    return missing')
    expect(result.kind).toBe('results')
    if(result.kind==='results') expect(result.results.every(r=>!r.passed && r.actual.includes('NameError'))).toBe(true)
  })
})
