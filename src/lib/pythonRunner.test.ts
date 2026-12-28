import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runPythonRule } from './pythonRunner'
class FakeWorker {
  static created:FakeWorker[]=[]
  onmessage: ((e:{data:unknown})=>void)|null=null
  onerror: (()=>void)|null=null
  onmessageerror: (()=>void)|null=null
  terminate=vi.fn()
  postMessage=vi.fn()
  constructor(){FakeWorker.created.push(this)}
}
beforeEach(()=>{
  vi.useFakeTimers()
  FakeWorker.created=[]
  vi.stubGlobal('Worker',FakeWorker)
  vi.stubGlobal('document',{baseURI:'https://example.github.io/erp-learning-platform/#lesson'})
})
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals()})
describe('browser worker lifecycle',()=>{
  it('uses the local project asset URL and terminates on normal results',async()=>{
    const task=runPythonRule('code')
    const w=FakeWorker.created[0]
    expect(w.postMessage).toHaveBeenCalledWith({code:'code',runtimeUrl:'https://example.github.io/erp-learning-platform/python/'})
    w.onmessage!({data:{kind:'results',results:[]}})
    expect(await task.result).toEqual({kind:'results',results:[]})
    expect(w.terminate).toHaveBeenCalledTimes(1)
  })
  it('terminates a blocked worker on timeout',async()=>{
    const task=runPythonRule('code',50)
    await vi.advanceTimersByTimeAsync(50)
    expect((await task.result).kind).toBe('timeout')
    expect(FakeWorker.created[0].terminate).toHaveBeenCalledTimes(1)
  })
  it('terminates when the learner cancels and ignores late results',async()=>{
    const task=runPythonRule('code')
    task.cancel()
    const w=FakeWorker.created[0]
    w.onmessage!({data:{kind:'results',results:[]}})
    expect((await task.result).kind).toBe('cancelled')
    expect(w.terminate).toHaveBeenCalledTimes(1)
  })
  it('accepts a validated independent quotation preview without changing the regular request',async()=>{
    const preview={discount:21,threshold:20,role:'salesperson'} as const
    const task=runPythonRule('code',100,preview)
    expect(FakeWorker.created[0].postMessage).toHaveBeenCalledWith({code:'code',runtimeUrl:'https://example.github.io/erp-learning-platform/python/',preview})
    task.cancel()
    await task.result
    const bad=runPythonRule('x',100,{discount:101,threshold:20,role:'manager'})
    expect((await bad.result).kind).toBe('unsupported')
    expect(FakeWorker.created).toHaveLength(1)
  })
  it('reports errors and disposes of broken worker',async()=>{
    const task=runPythonRule('code')
    FakeWorker.created[0].onerror!()
    expect((await task.result).kind).toBe('runtime')
    expect(FakeWorker.created[0].terminate).toHaveBeenCalledTimes(1)
  })
})
