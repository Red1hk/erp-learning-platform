<script lang="ts">
  import { versionExercises, checkVersionExercise, type TechnicalVersion, type TechnicalLanguage, type ExerciseId, type ExerciseResult } from '../content/version-technical'
  let { version, language, theme, onComplete, completedIds=[] }: {
    version:TechnicalVersion; language:TechnicalLanguage; theme:'dark'|'light';
    onComplete?:(exerciseId:string)=>void; completedIds?:readonly string[]
  } = $props()
  let exercises=$derived(versionExercises(version))
  let activeKind=$state<'xml'|'constraint'|'rpc'>('xml')
  let selected=$derived(exercises.find(e=>e.kind===activeKind)??exercises[0])
  let drafts=$state<Partial<Record<ExerciseId,string>>>({})
  let reports=$state<Partial<Record<ExerciseId,ExerciseResult>>>({})
  let hints=$state<Partial<Record<ExerciseId,boolean>>>({})
  let source=$derived(drafts[selected.id]??selected.starter)
  let report=$derived(reports[selected.id])
  const t=(en:string,fr:string)=>language==='fr'?fr:en
  const labels:Record<string,{en:string;fr:string}>={name:{en:'Description',fr:'Description'},product_qty:{en:'Quantity',fr:'Quantité'},price_unit:{en:'Unit price',fr:'Prix unitaire'}}
  function update(event:Event){
    drafts[selected.id]=(event.currentTarget as HTMLTextAreaElement).value
    delete reports[selected.id]
  }
  function reset(){
    delete drafts[selected.id]; delete reports[selected.id]; delete hints[selected.id]
  }
  function check(){
    const r=checkVersionExercise(version,selected.kind,source)
    reports[selected.id]=r
    if(r.passed&&!completedIds.includes(selected.id)) onComplete?.(selected.id)
  }
</script>

<section class={['version-lab', {dark:theme==='dark'}]} data-testid="version-technical">
  <header class="intro">
    <div>
      <span class="eyebrow">{t('VERSION LAB','ATELIER VERSION')} · Odoo {version}</span>
      <h3>{t('Fix a version-specific bug','Corriger un bug spécifique à la version')}</h3>
      <p>{t('Edit the source, run the local checks and inspect the ERP result. These exercises validate a restricted syntax and simulated records, not a running Odoo server.','Modifiez le code, lancez les vérifications locales et observez le résultat ERP. Ces exercices vérifient une syntaxe limitée et des documents simulés, pas un serveur Odoo en fonctionnement.')}</p>
    </div>
    <span class="local-tag">{t('Local only','100 % local')}</span>
  </header>
  <nav class="lab-tabs" aria-label={t('Version technical exercises','Exercices techniques par version')}>
    {#each exercises as exercise}
      <button data-testid={'version-lab-'+exercise.kind} aria-pressed={selected.kind===exercise.kind} class={{active:selected.kind===exercise.kind}} onclick={()=>activeKind=exercise.kind}>
        {exercise.kind==='xml'?'XML':exercise.kind==='constraint'?'SQL / ORM':'JSON-2'}
        {#if completedIds.includes(exercise.id)}<span class="complete" aria-label={t('Completed','Terminé')}>✓</span>{/if}
      </button>
    {/each}
  </nav>
  <div class="task">
    <strong>{selected.title[language]}</strong>
    <p>{selected.brief[language]}</p>
  </div>
  <div class="lab-grid">
    <div class="code-panel">
      <div class="pane-heading"><span>{selected.kind==='xml'?'views/purchase.xml':selected.kind==='constraint'?'models/purchase_line.py':'request.json'}</span><span>{selected.kind.toUpperCase()}</span></div>
      <textarea aria-label={t('Version exercise source','Code de l’exercice de version')} data-testid="version-lab-source" value={source} oninput={update} spellcheck="false" maxlength="8000" wrap="off"></textarea>
      <div class="actions">
        <button class="primary" data-testid="version-lab-check" onclick={check}>{t('Check & preview','Vérifier et afficher')}</button>
        <button onclick={()=>hints[selected.id]=!hints[selected.id]} aria-expanded={!!hints[selected.id]}>{t('Hint','Indice')}</button>
        <button onclick={reset}>{t('Reset','Réinitialiser')}</button>
      </div>
      {#if hints[selected.id]}<p class="hint">{selected.hint[language]}</p>{/if}
    </div>
    <div class="preview">
      <div class="erp-bar"><strong>{t('Purchase','Achats')}</strong><span>{t('Local ERP preview','Aperçu ERP local')}</span></div>
      {#if !report}
        <div class="preview-placeholder"><strong>{t('Pending verification','Vérification en attente')}</strong><p>{t('Run the checks to see the effect of your code on a sample record.','Lancez les vérifications pour observer l’effet de votre code sur un exemple.')}</p></div>
      {:else if report.passed}
        <div class="business-result" data-testid="version-lab-preview-success">
          {#if selected.kind==='xml'}
            <div class="record-heading">{t('Purchase lines','Lignes d’achat')} <span>2 / 2</span></div>
            <table><thead><tr>{#each report.columns as col}<th>{labels[col]?.[language]??col}</th>{/each}</tr></thead>
              <tbody>{#each [{name:t('Office chair','Chaise de bureau'),product_qty:'5',price_unit:'120.00 €'},{name:t('Desk','Bureau'),product_qty:'2',price_unit:'240.00 €'}] as row}<tr>{#each report.columns as col}<td>{row[col as keyof typeof row]}</td>{/each}</tr>{/each}</tbody>
            </table>
          {:else if selected.kind==='constraint'}
            <div class="record-heading">PO-TECH-01 <span>{t('Purchase order','Bon de commande')}</span></div>
            <dl><div><dt>{t('Quantity','Quantité')} +5</dt><dd>✓ {t('Saved','Enregistrée')}</dd></div><div><dt>{t('Quantity','Quantité')} 0</dt><dd class="rejected">× {t('Validation error','Erreur de validation')}</dd></div><div><dt>{t('Quantity','Quantité')} −2</dt><dd class="rejected">× {t('Validation error','Erreur de validation')}</dd></div></dl>
          {:else}
            <div class="record-heading">{t('Mock response','Réponse simulée')} <span>200 OK</span></div>
            <pre>{JSON.stringify([{code:'en_US',name:'English (US)'},{code:'fr_FR',name:'French / Français'}],null,2)}</pre>
          {/if}
        </div>
      {:else}
        <div class="preview-placeholder error"><strong>{t('Cannot apply this snippet','Ce code ne peut pas être appliqué')}</strong><p>{t('Correct the failed checks before the local record is displayed.','Corrigez les vérifications en échec avant d’afficher le document local.')}</p></div>
      {/if}
      <div class="results" aria-live="polite" data-testid="version-lab-results">
        {#if report}
          <strong class={{pass:report.passed}}>{report.checks.filter(c=>c.pass).length}/{report.checks.length} {t('checks passed','vérifications réussies')}</strong>
          <ul>{#each report.checks as item}<li><span class={{pass:item.pass,fail:!item.pass}}>{item.pass?'✓':'×'}</span>{item.label[language]}</li>{/each}</ul>
        {/if}
      </div>
    </div>
  </div>
  <footer><b>{t('Official reference','Documentation officielle')}:</b> {#each selected.references as reference}<a href={reference.url} target="_blank" rel="noopener noreferrer">{reference.label} ↗</a>{/each}</footer>
</section>

<style>
  .version-lab{--vl-bg:#fff;--vl-surface:#f8fafc;--vl-text:#172033;--vl-muted:#536274;--vl-border:#dce4ed;--vl-accent:#087c91;--vl-button:#0e7490;--vl-error:#b42318;--vl-success:#17683c;border:1px solid var(--vl-border);border-radius:12px;padding:clamp(12px,2vw,22px);background:var(--vl-bg);color:var(--vl-text);min-width:0}
  .version-lab.dark{--vl-bg:#182336;--vl-surface:#111c2c;--vl-text:#e5edf8;--vl-muted:#a9b9cb;--vl-border:#37465a;--vl-accent:#67e8f9;--vl-button:#0e7490;--vl-error:#fca5a5;--vl-success:#86efac}
  .intro{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.intro h3{margin:4px 0;font-size:1.16rem}.intro p,.task p,.hint,.preview-placeholder p{font-size:.88rem;line-height:1.55;color:var(--vl-muted);margin:5px 0 0}
  .eyebrow{font-size:.74rem;letter-spacing:.08em;color:var(--vl-accent);font-weight:750}.local-tag{white-space:nowrap;border:1px solid var(--vl-border);border-radius:100px;padding:4px 9px;font-size:.74rem;color:var(--vl-muted)}
  .lab-tabs,.actions{display:flex;flex-wrap:wrap;gap:7px;margin:14px 0 8px}.version-lab button{font:inherit;font-size:.82rem;padding:8px 11px;border:1px solid var(--vl-border);background:var(--vl-surface);border-radius:7px;color:var(--vl-text);cursor:pointer}.lab-tabs button.active{border-color:var(--vl-accent);color:var(--vl-accent);font-weight:750}.complete{color:var(--vl-success);margin-left:5px}.version-lab button.primary{background:var(--vl-button);color:white;border-color:var(--vl-button);font-weight:700}
  .task{margin:12px 0 14px;padding:12px;background:var(--vl-surface);border-left:3px solid var(--vl-accent);border-radius:4px}.lab-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px}.code-panel,.preview{min-width:0;border:1px solid var(--vl-border);border-radius:8px;overflow:hidden}.pane-heading,.erp-bar{display:flex;justify-content:space-between;gap:8px;padding:10px;font-size:.76rem}.pane-heading{background:#233246;color:#d9e4f2;overflow-wrap:anywhere}.erp-bar{background:#714b67;color:#fff}
  textarea{box-sizing:border-box;display:block;width:100%;height:244px;resize:vertical;border:0;padding:12px;background:#111827;color:#e5edf8;font:12px/1.6 ui-monospace,Consolas,monospace;tab-size:2;white-space:pre}.actions{padding:0 9px;margin:10px 0}.hint{padding:0 10px 10px}
  .preview-placeholder{padding:20px;min-height:100px;display:grid;align-content:center;background:var(--vl-surface)}.preview-placeholder.error strong,.fail,.rejected{color:var(--vl-error)}
  .business-result{padding:10px;overflow:auto}.record-heading{display:flex;justify-content:space-between;gap:4px;font-weight:700;font-size:.86rem;margin:6px 0 10px}.record-heading span{color:var(--vl-muted);font-weight:400;font-size:.75rem}
  table{border-collapse:collapse;width:100%;font-size:.75rem;white-space:nowrap}th,td{text-align:left;border-bottom:1px solid var(--vl-border);padding:8px 5px}th{background:var(--vl-surface)}dl{margin:0;font-size:.78rem}dl div{display:flex;justify-content:space-between;gap:5px;padding:8px;border-bottom:1px solid var(--vl-border)}dd{margin:0;color:var(--vl-success)}pre{font:11px/1.5 ui-monospace,monospace;white-space:pre-wrap}
  .results{padding:9px;font-size:.8rem}.results ul{list-style:none;padding:8px 0 0;margin:0}.results li{display:flex;gap:7px;margin:5px 0;color:var(--vl-muted);overflow-wrap:anywhere}.results li span{font-weight:750}.pass{color:var(--vl-success)}footer{display:flex;align-items:center;flex-wrap:wrap;gap:7px 12px;margin-top:14px;font-size:.77rem;color:var(--vl-muted)}footer a{color:var(--vl-accent);text-decoration:underline}
  @media(max-width:740px){.lab-grid{grid-template-columns:1fr}.local-tag{display:none}}
</style>
