import { beforeAll, describe, expect, it } from 'vitest'
import { loadPyodide } from 'pyodide'
import type { PyodideInterface } from 'pyodide'
import { PYTHON_HARNESS, ruleCases, solutionCode, starterCode, makePreviewCase } from './pythonRule'
import type { PythonReport } from './pythonRule'
let py: PyodideInterface
beforeAll(async()=>{py = await loadPyodide()}, 60_000)
function run(code:string,cases=ruleCases):PythonReport {
  py.globals.set('__request_json', JSON.stringify({code,cases}))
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

describe('quotation preview',()=>{
  it('derives policy from validated custom percentages and role',()=>{
    expect(makePreviewCase({discount:14.5, threshold:14, role:'salesperson'})?.expected).toBe(true)
    expect(makePreviewCase({discount:14, threshold:14, role:'salesperson'})?.expected).toBe(false)
    expect(makePreviewCase({discount:100, threshold:0, role:'manager'})?.expected).toBe(false)
  })
  it.each([null,{discount:-1,threshold:10,role:'manager'},
    {discount:20,threshold:101,role:'salesperson'},{discount:NaN,threshold:10,role:'salesperson'},
    {discount:"12",threshold:10,role:'salesperson'},{discount:12,threshold:10,role:'admin'}
  ])('rejects malformed custom primitive record %s',x=>expect(makePreviewCase(x)).toBeNull())
  it('runs learner code on an independent custom case, not the six graded cases',()=>{
    const test=makePreviewCase({discount:21,threshold:20,role:'salesperson'})!
    const wrong=run(starterCode,[test]), right=run(solutionCode,[test])
    expect(wrong.kind).toBe('results')
    expect(right.kind).toBe('results')
    if(wrong.kind==='results' && right.kind==='results'){
      expect(wrong.results).toHaveLength(1)
      expect(wrong.results[0]).toMatchObject({actual:'False',expected:true,passed:false})
      expect(right.results[0]).toMatchObject({actual:'True',expected:true,passed:true})
    }
  })
})
