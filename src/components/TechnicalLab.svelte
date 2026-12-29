<script lang="ts">
  import { onDestroy } from 'svelte'
  import { workspaceText, type WorkspaceLanguage } from '../lib/workspaceLocale'
  import type { Lesson } from '../lib/contracts'
  import { runPythonRule, PYTHON_TIMEOUT_MS } from '../lib/pythonRunner'
  import { ruleCases, starterCode, solutionCode, MAX_SOURCE, makePreviewCase } from '../lib/pythonRule'
  import type { PythonReport } from '../lib/pythonRule'
  let { lesson, oncomplete, onhint, onsolution, language = 'en' }: { lesson:Lesson; oncomplete:()=>void; onhint?:()=>void; onsolution?:()=>void; language?:WorkspaceLanguage } = $props()
  const tr = (english:string) => workspaceText(language, english)
  let code = $state(starterCode)
  let report = $state<PythonReport | null>(null)
  let running = $state(false)
  let previewRunning = $state(false)
  let previewReport = $state<PythonReport | null>(null)
  let previewDiscount = $state<number | undefined>(12)
  let previewThreshold = $state<number | undefined>(10)
  let previewRole = $state<'salesperson'|'manager'>('salesperson')
  let previewCase = $derived(makePreviewCase({discount:previewDiscount, threshold:previewThreshold, role:previewRole}))
  let previewResult = $derived(previewReport?.kind === 'results' ? previewReport.results[0] : null)
  let busy = $derived(running || previewRunning)
  const outcome = (approval:boolean)=>tr(approval ? 'Approval required' : 'Allowed to confirm')
  const errorTitles = {syntax:'Syntax error',unsupported:'Unsupported code',runtime:'Execution error',timeout:'Timeout',cancelled:'Cancelled'} as const
  let active = $state(false)
  let hintLevel = $state(0)
  let cancelRun: (()=>void) | undefined
  let runGeneration = 0
  const hints = [
    'A discount equal to the threshold is allowed without approval.',
    'Use a strict greater-than comparison. A manager may exceed the threshold.',
    'Combine the conditions using the Python boolean operator and.'
  ]
  let allPassed = $derived(report?.kind === 'results' && report.results.length === ruleCases.length && report.results.every(r=>r.passed))
  let results = $derived(report?.kind === 'results' ? report.results : [])
  let passCount = $derived(results.filter(r=>r.passed).length)
  async function run() {
    const generation = ++runGeneration
    report = null
    running = true
    active = true
    const {result,cancel} = runPythonRule(code)
    cancelRun = cancel
    const output = await result
    if (generation !== runGeneration) return
    report = output
    running = false
    cancelRun = undefined
    if (output.kind === 'results' && output.results.length === ruleCases.length && output.results.every(r=>r.passed)) oncomplete()
  }
  async function previewPolicy() {
    if (!previewCase || busy) return
    const generation = ++runGeneration
    previewReport = null
    previewRunning = true
    const {result,cancel} = runPythonRule(code, PYTHON_TIMEOUT_MS, {
      role:previewCase.role, discount:previewCase.discount, threshold:previewCase.threshold
    })
    cancelRun = cancel
    const output = await result
    if (generation !== runGeneration) return
    previewReport = output
    previewRunning = false
    cancelRun = undefined
  }
  function reset() {
    runGeneration++
    cancelRun?.()
    cancelRun = undefined
    code = starterCode
    running = false
    active = false
    report = null
    previewReport = null
    previewRunning = false
    previewDiscount = 12
    previewThreshold = 10
    previewRole = 'salesperson'
    hintLevel = 0
  }
  function edit() {
    report = null
    previewReport = null
    active = false
  }
  function editPreview() { previewReport = null }
  function cancel() { cancelRun?.() }
  onDestroy(()=>{runGeneration++; cancelRun?.()})
</script>

<section class="technical-lab" aria-labelledby="python-heading">
  <header class="lab-top">
    <div>
      <div class="lab-kicker"><span class="lab-dot"></span> {tr("TECHNICAL EXERCISE")} <span class="lab-version">{tr("PYTHON · LOCAL")}</span></div>
      <h2 id="python-heading">{tr("Implement the discount approval rule")}</h2>
      <p>{tr("Translate the business requirement into a reusable function for the simulated")} <strong>{lesson.productVersion}</strong>{language === "fr" ? "." : " sales workflow."}</p>
    </div>
    <span class="lab-chip">{tr("Optional lab")}</span>
  </header>
  <div class="lab-rule">
    <h3>{tr("Business requirement")}</h3>
    <p>{tr("A salesperson needs manager approval only when the discount is")} <strong>{tr("strictly above")}</strong> {tr("the configured threshold. A manager does not need additional approval. Return a Boolean for each record. The threshold can change.")}</p>
    <p class="lab-note">{tr("Educational customization, not a built-in Odoo feature. This exercise runs real Python on a small rule, not the Odoo server or ORM.")}</p>
  </div>
  <div class="lab-grid">
    <div class="lab-editor">
      <div class="lab-file"><span aria-hidden="true">⌘</span> approval_rule.py <small>{code.length} / {MAX_SOURCE}</small></div>
      <label class="sr-only" for="rule-editor">{tr("Python rule editor")}</label>
      <textarea id="rule-editor" aria-label={tr("Python rule editor")} rows="12" wrap="off" maxlength={MAX_SOURCE} spellcheck="false" autocapitalize="off" autocomplete="off" bind:value={code} disabled={busy} oninput={edit}></textarea>
      <div class="lab-actions">
        <button type="button" class="lab-run" onclick={run} disabled={busy || !code.trim()}>
          <span aria-hidden="true">▷</span> {tr(running ? 'Running tests…' : 'Run tests')}
        </button>
        {#if busy}<button type="button" class="lab-secondary" onclick={cancel}>{tr("Cancel")}</button>{/if}
        <button type="button" class="lab-secondary" onclick={reset}>{tr("Reset code")}</button>
        <span class="lab-engine">{tr("Python/WebAssembly · no upload")}</span>
      </div>
    </div>
    <aside class="lab-cases">
      <div class="lab-case-head">
        <h3>{tr("Test cases")}</h3>
        <span class={["lab-counter",{ complete: allPassed }]}>{passCount}/{ruleCases.length} {tr('passed')}</span>
      </div>
      <div class="lab-table-wrap">
        <table>
          <thead><tr><th>{tr("Case")}</th><th>{tr("Expected")}</th><th>{tr("Actual")}</th></tr></thead>
          <tbody>
            {#each ruleCases as test,index (test.name)}
              <tr>
                <td><strong>{tr(test.name)}</strong><small>{test.discount}% · {tr(test.role)} · {tr('limit')} {test.threshold}%</small></td>
                <td>{test.expected ? 'True' : 'False'}</td>
                <td class={{'case-pass':results[index]?.passed,'case-fail':results[index] && !results[index].passed}}>{results[index] ? (results[index].passed ? '✓ ' : '✕ ') + results[index].actual : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div class="lab-status" role="status" aria-live="polite">
        {#if running}
          <p>{tr("Starting bundled Python and checking your rule. The first run may take a few seconds.")}</p>
        {:else if report?.kind === 'results'}
          <p class={{'status-pass':allPassed,'status-fail':!allPassed}}>{allPassed ? tr('All 6 tests passed.') : language==='fr' ? `${passCount} tests sur 6 réussis. Comparez les valeurs attendues et obtenues, puis réessayez.` : `${passCount} of 6 tests passed. Review the expected and actual values, then try again.`}</p>
        {:else if report}
          <p class="status-fail"><strong>{tr(errorTitles[report.kind])}:</strong> {tr(report.message)}</p>
        {:else if !active}
          <p>{tr("Run the tests to see your results. All six must pass.")}</p>
        {/if}
      </div>
    </aside>
  </div>

  <section class="policy-preview" aria-labelledby="preview-heading">
    <div class="preview-head">
      <div>
        <h3 id="preview-heading">{tr("Preview policy on a quotation")}</h3>
        <p>{tr("Try your rule on a different customer quotation. Only the educational discount policy is evaluated; the functional mission and six graded tests are unchanged.")}</p>
      </div>
      <span class="lab-chip">{tr("Independent preview")}</span>
    </div>
    <div class="preview-controls">
      <label>{tr("Quotation discount (%)")}<input type="number" min="0" max="100" step="any" bind:value={previewDiscount} oninput={editPreview} disabled={busy}/></label>
      <label>{tr("Approval threshold (%)")}<input type="number" min="0" max="100" step="any" bind:value={previewThreshold} oninput={editPreview} disabled={busy}/></label>
      <label>{tr("Quotation role")}<select bind:value={previewRole} onchange={editPreview} disabled={busy}><option value="salesperson">{tr("Salesperson")}</option><option value="manager">{tr("Manager")}</option></select></label>
      <button type="button" class="lab-run" disabled={busy || !previewCase || !code.trim()} onclick={previewPolicy}>{tr(previewRunning ? 'Evaluating quotation…' : 'Preview policy')}</button>
    </div>
    <div class="preview-output" aria-live="polite">
      {#if !previewCase}
        <p class="status-fail">{tr("Enter both percentages between 0 and 100.")}</p>
      {:else}
        <div class="preview-comparison">
          <div><span class="preview-label">{tr("Expected company policy")}</span><strong data-testid="policy-expected">{outcome(previewCase.expected)}</strong></div>
          <div><span class="preview-label">{tr("Your deployed rule (preview)")}</span><strong data-testid="policy-actual" class={{'status-pass':previewResult?.passed,'status-fail':previewResult && !previewResult.passed}}>{previewResult ? (previewResult.actual==='True' ? outcome(true) : previewResult.actual==='False' ? outcome(false) : previewResult.actual) : tr('Not evaluated')}</strong></div>
        </div>
        {#if previewRunning}
          <p>{tr("Running the actual Python rule on this quotation…")}</p>
        {:else if previewResult}
          <p class={{'status-pass':previewResult.passed,'status-fail':!previewResult.passed}}>{tr(previewResult.passed ? 'Your rule matches the company policy.' : previewResult.actual==='True' || previewResult.actual==='False' ? 'Your rule changes the intended business outcome. Review the conditions.' : 'Your rule did not produce a valid decision.')}</p>
        {:else if previewReport && previewReport.kind !== 'results'}
          <p class="status-fail"><strong>{tr(errorTitles[previewReport.kind])}:</strong> {tr(previewReport.message)}</p>
        {/if}
        <p>{tr(previewCase.role==='manager' ? 'A manager is exempt from further approval, whatever the discount.' : previewCase.expected ? 'The salesperson exceeds the configured threshold; approval is required before confirming.' : 'The salesperson is at or below the threshold; this rule permits confirmation.')}</p>
        <p class="lab-note">{tr("Preview only: no quotation, stock, invoice or progress record is modified.")}</p>
      {/if}
    </div>
  </section>
  <footer class="lab-bottom">
    <div class="lab-help">
      <h3>{tr("Need a hint?")}</h3>
      {#if hintLevel > 0}<ol>{#each hints.slice(0,hintLevel) as hint}<li>{tr(hint)}</li>{/each}</ol>{/if}
      {#if hintLevel < hints.length}<button type="button" class="lab-secondary" onclick={()=>{hintLevel++;onhint?.()}}>{tr('Reveal hint')} {hintLevel+1}</button>{/if}
      {#if hintLevel === hints.length}
        <details ontoggle={(event)=>{if (event.currentTarget.open) onsolution?.()}}><summary>{tr("Show reference solution")}</summary><pre>{solutionCode}</pre></details>
      {/if}
    </div>
    <div class="lab-limits">
      <h3>{tr("Supported Python")}</h3>
      <p>{tr("One function with")} <code>if</code>/<code>else</code>{tr(", comparisons, Boolean operators, simple local variables and")} <code>return</code>{tr(". Imports, calls, loops and attribute access are intentionally disabled. Tests use six separate records.")}</p>
      <a href="https://www.odoo.com/documentation/20.0/developer/reference/backend/orm.html" target="_blank" rel="noreferrer">{tr("Read the real Odoo ORM reference ↗")}</a>
    </div>
  </footer>
</section>

<style>
  .technical-lab{--lab-text:#253247;--lab-muted:#67758b;--lab-border:#dce3eb;--lab-accent:#315d8a; color:var(--lab-text); width:100%; padding:1.1rem; border:1px solid var(--lab-border); border-radius:.65rem; background:#fff}
  .lab-top{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem}
  .lab-kicker{display:flex;align-items:center;gap:.45rem;font-size:.68rem;font-weight:800;letter-spacing:.06em;color:var(--lab-accent)}
  .lab-dot{width:.5rem;height:.5rem;background:#315d8a;border-radius:50%}
  .lab-version{color:var(--lab-muted);font-weight:600}
  h2{font-size:1.3rem;line-height:1.3;margin:.6rem 0}
  h3{font-size:.86rem;line-height:1.4;margin:0 0 .6rem;font-weight:750}
  p,li{font-size:.85rem;line-height:1.55;color:var(--lab-muted);margin:.4rem 0}
  .lab-chip,.lab-counter{font-size:.72rem;font-weight:700;padding:.3rem .55rem;border-radius:.35rem;background:#edf1f6;color:var(--lab-muted);white-space:nowrap}
  .lab-rule{border-left:3px solid #5279a1;padding:.6rem .9rem;background:#f5f8fb;margin:1rem 0}
  .lab-rule h3{margin:0}
  .lab-note{font-size:.75rem}
  .lab-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:1rem}
  .lab-editor,.lab-cases{min-width:0;border:1px solid var(--lab-border);border-radius:.45rem;overflow:hidden}
  .lab-file{display:flex;gap:.45rem;background:#f6f8fa;border-bottom:1px solid var(--lab-border);font-family:monospace;font-size:.82rem;padding:.7rem;align-items:center}
  .lab-file small{margin-left:auto;color:var(--lab-muted)}
  textarea{display:block;width:100%;min-height:13rem;resize:vertical;border:0;background:#172437;color:#edf5fc;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.81rem;line-height:1.6;padding:.9rem;tab-size:4;box-sizing:border-box}
  textarea:focus-visible,button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid #4f8dd7;outline-offset:2px}
  .lab-actions{display:flex;gap:.5rem;flex-wrap:wrap;padding:.65rem;align-items:center}
  button{font:inherit;cursor:pointer;font-size:.78rem;font-weight:650;border-radius:.32rem;padding:.5rem .65rem;border:1px solid var(--lab-border);white-space:nowrap}
  .lab-run{background:#315d8a;color:#fff;border-color:#315d8a}.lab-run:disabled{opacity:.55;cursor:not-allowed}
  .lab-secondary{background:#fff;color:var(--lab-text)}
  .lab-engine{font-size:.66rem;color:var(--lab-muted)}
  .lab-case-head{display:flex;justify-content:space-between;align-items:center;padding:.75rem .75rem .5rem}
  .lab-case-head h3{margin:0}
  .lab-counter.complete{background:#e0f4e8;color:#185b30}
  .lab-table-wrap{overflow-x:auto}
  table{width:100%;border-collapse:collapse;font-size:.77rem;text-align:left}
  th,td{padding:.55rem .65rem;border-bottom:1px solid var(--lab-border);vertical-align:top}
  th{color:var(--lab-muted);font-size:.69rem;background:#f6f8fa}
  td small{display:block;font-size:.65rem;color:var(--lab-muted);margin:.2rem 0 0}
  .case-pass,.status-pass{color:#1f6b3f}
  .case-fail,.status-fail{color:#a72d39}
  .lab-status{padding:.65rem .75rem;min-height:2rem}
  .lab-status p{font-size:.78rem;margin:0;overflow-wrap:anywhere}
  .lab-bottom{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:1rem;border-top:1px solid var(--lab-border);padding-top:1rem}
  .lab-bottom ol{padding-left:1.15rem;margin:.5rem 0}
  details{font-size:.8rem;margin-top:.6rem}summary{cursor:pointer;color:var(--lab-accent)}
  pre{background:#f4f7fb;padding:.5rem;white-space:pre-wrap;overflow-wrap:anywhere;font-size:.73rem}
  .lab-limits code{font-size:.77rem;color:#374d65}
  .lab-limits a{color:#315d8a;font-size:.78rem;text-decoration:underline}
  .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .policy-preview{margin-top:1rem;border:1px solid var(--lab-border);border-radius:.45rem;padding:1rem}
  .preview-head{display:flex;justify-content:space-between;align-items:flex-start;gap:.7rem;margin-bottom:.75rem}.preview-head p{margin:0}
  .preview-controls{display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:.65rem;align-items:end}
  .preview-controls label{font-size:.74rem;font-weight:650;color:var(--lab-text);display:grid;gap:.35rem;min-width:0}
  .preview-controls input,.preview-controls select{font:inherit;color:var(--lab-text);width:100%;min-width:0;border:1px solid var(--lab-border);border-radius:.35rem;padding:.55rem;background:#fff;box-sizing:border-box}
  .preview-output{margin-top:.8rem;padding:.7rem .85rem;background:#f5f8fb;border-radius:.35rem}
  .preview-comparison{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}
  .preview-label{display:block;color:var(--lab-muted);font-size:.68rem;text-transform:uppercase;font-weight:750;letter-spacing:.035em;margin-bottom:.3rem}
  .preview-comparison strong{font-size:.9rem;overflow-wrap:anywhere}
  @media(max-width:600px){.preview-controls,.preview-comparison{grid-template-columns:1fr}.preview-head{flex-wrap:wrap}}
  @media(max-width:820px){.lab-grid,.lab-bottom{grid-template-columns:1fr}.technical-lab{padding:.75rem}.lab-top{flex-wrap:wrap}}

  :global([data-theme="dark"]) .technical-lab{--lab-text:#e7eaf0;--lab-muted:#b0bbcb;--lab-border:#454d5a;--lab-accent:#98c6f2;background:#272d37;color-scheme:dark;color:var(--lab-text)}
  :global([data-theme="dark"]) .technical-lab :is(.lab-chip,.lab-counter,.lab-rule,.lab-file,th,pre,.preview-output,.lab-secondary,.preview-controls input,.preview-controls select){background:#343c48;color:var(--lab-text)}
  :global([data-theme="dark"]) .technical-lab .lab-chip{color:var(--lab-muted)}
  :global([data-theme="dark"]) .technical-lab .lab-counter.complete{background:#244637;color:#b0e9c5}
  :global([data-theme="dark"]) .technical-lab :is(.case-pass,.status-pass){color:#a4e6be}
  :global([data-theme="dark"]) .technical-lab :is(.case-fail,.status-fail){color:#ffbaba}
  :global([data-theme="dark"]) .technical-lab :is(.lab-limits code,.lab-limits a){color:var(--lab-accent)}
  :global([data-theme="dark"]) .technical-lab textarea{background:#141b27;color:#edf5fc}
  @media(max-width:980px){.preview-controls{grid-template-columns:1fr 1fr}.preview-controls .lab-run{white-space:normal}}
  @media(max-width:600px){.preview-controls{grid-template-columns:1fr}}
</style>
