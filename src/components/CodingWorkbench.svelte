<script module lang="ts">
  import type { CodingReport, CodingRecord, CodingResult } from '../lib/codingEngine'
  type Stage='reproduce'|'reset'|'edit'|'deploy'|'retest'|'complete'
  type Notice='ready'|'reproduced'|'reset'|'tests-passed'|'tests-failed'|'deployed'|'retest-passed'|'retest-failed'|'complete'|'not-reproduced'|'storage-failed'
  type Attempt={
    stage:Stage;notice:Notice;code:string;testedSource:string|null;deployedSource:string|null;
    testReport:CodingReport|null;actionReport:CodingReport|null;activeCaseId:string;
    record:CodingRecord|null;verifiedIds:string[];durable:boolean;
    baseline:{result:CodingResult;record:CodingRecord}|null;
    correctedOriginal:{result:CodingResult;record:CodingRecord}|null
  }
  // Session-only: navigation to Help/catalog must not discard a learner’s
  // work. The map contains only fixed ticket IDs, not durable approvals.
  const attempts=new Map<string,Attempt>()
</script>
<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import Icon from './Icon.svelte'
  import CodingDocument from './CodingDocument.svelte'
  import { codingModuleFiles } from '../lib/codingModuleFiles'
  import type { Language, Theme } from '../lib/i18n'
  import { getCodingTicket, odooAddonExample } from '../content/coding-tickets'
  import type { CodingTicket } from '../content/coding-tickets'
  import { runCodingRule, applyCodingOutput, initialCodingRecord, allCodingTestsPassed } from '../lib/codingEngine'
  import { loadCodingProgress, saveCodingCompletion } from '../lib/codingProgress'
  import '../coding-workbench.css'

  let { ticketId, language, theme, onBack, onProgress }: {
    ticketId:string; language:Language; theme:Theme; onBack:()=>void; onProgress?:(completedIds:string[])=>void
  } = $props()

  const t=(en:string,fr:string)=>language==='fr'?fr:en
  const steps = $derived([
    {id:'reproduce',label:t('Reproduce','Reproduire')},
    {id:'reset',label:t('Reset record','Réinitialiser')},
    {id:'edit',label:t('Edit & test','Coder et tester')},
    {id:'deploy',label:t('Deploy','Déployer')},
    {id:'retest',label:t('Verify','Vérifier')}
  ])
  let ticket=$derived(getCodingTicket(ticketId))
  let stage=$state<Stage>('reproduce')
  let notice=$state<Notice>('ready')
  let code=$state('')
  let testedSource=$state<string|null>(null)
  let deployedSource=$state<string|null>(null)
  let testReport=$state<CodingReport|null>(null)
  let actionReport=$state<CodingReport|null>(null)
  let activeCaseId=$state('')
  let record=$state<CodingRecord|null>(null)
  let verifiedIds=$state<string[]>([])
  let busy=$state<''|'reproduce'|'tests'|'retest'>('')
  let hintOpen=$state(false)
  let solutionOpen=$state(false)
  let durable=$state(true)
  let historicalCompleted=$state(false)
  let baseline=$state<Attempt['baseline']>(null)
  let correctedOriginal=$state<Attempt['correctedOriginal']>(null)
  let currentFile=$state('rules.py')
  let moduleFiles=$derived(ticket?codingModuleFiles(ticket):null)
  let openedFile=$derived(moduleFiles?.files.find(file=>file.path===currentFile))
  let mountedTicketId=''
  let phase=$state<'starting'|'running'>('starting')
  let recordHeading=$derived(ticket?.id==='sales-discount'&&record?.confirmed?t('Sales order SO-TECH-01','Bon de commande SO-TECH-01'):ticket?.id==='purchase-minimum'&&!record?.confirmed?t('Request for quotation PO-TECH-01','Demande de prix PO-TECH-01'):ticket?.recordTitle[language]??'')
  let modelCaption=$derived(ticket?.id==='sales-discount'?t('Orders / Quotations','Commandes / Devis'):ticket?.id==='crm-required'?t('Sales / Pipeline','Ventes / Pipeline'):ticket?.id==='purchase-minimum'?t('Orders / Requests for Quotation','Commandes / Demandes de prix'):ticket?.id==='inventory-low-stock'?t('Products / Stock','Produits / Stock'):t('Customers / Invoices','Clients / Factures'))
  let generation=0
  let cancelWork:(()=>void)|undefined
  let activeCase=$derived(ticket?.cases.find(item=>item.id===activeCaseId))
  let testResults=$derived(testReport?.kind==='results'?testReport.results:[])
  let resultById=$derived(Object.fromEntries(testResults.map(item=>[item.id,item])))
  let countPassed=$derived(testResults.filter(item=>item.passed).length)
  let verifiedCount=$derived(verifiedIds.length)
  let originalCase=$derived(ticket?.cases.find(item=>item.id===ticket?.reproduceCaseId))
  let originalVerified=$derived(!!originalCase&&verifiedIds.includes(originalCase.id))
  let oppositeVerified=$derived(!!originalCase&&!!ticket?.cases.some(item=>item.expected!==originalCase?.expected&&verifiedIds.includes(item.id)))
  let requiredVerifiedCount=$derived(Number(originalVerified)+Number(oppositeVerified))
  let hasPassedTests=$derived(Boolean(ticket && testedSource===code && testReport && allCodingTestsPassed(ticket,testReport)))
  let isDeployed=$derived(deployedSource!==null && deployedSource===code && hasPassedTests)
  let stageIndex=$derived(stage==='complete'?steps.length:Math.max(0,steps.findIndex(item=>item.id===stage)))
  let editable=$derived(stage!=='reproduce' && stage!=='reset' && !busy)
  let runError=$derived((busy?'':actionReport&&actionReport.kind!=='results'?actionReport:testReport&&testReport.kind!=='results'?testReport:null)||null)
  let actionResult=$derived(actionReport?.kind==='results'?actionReport.results[0]:null)
  let message=$derived(
    notice==='reproduced'?t('Bug confirmed. The record changed incorrectly. Reset only this practice record before fixing the rule.','Anomalie confirmée. Le document a été modifié à tort. Réinitialisez uniquement ce document avant de corriger la règle.'):
    notice==='reset'?t('The practice record is back to its initial state. Edit the Python function, then run the tests.','Le document est revenu à son état initial. Modifiez la fonction Python, puis lancez les tests.'):
    notice==='tests-passed'?t('Every test passes. Deploy this exact tested version to the isolated record.','Tous les tests passent. Déployez cette version exacte dans le document isolé.'):
    notice==='tests-failed'?t('Compare expected and actual values. Correct your rule and run all tests again.','Comparez les valeurs attendues et obtenues. Corrigez la règle puis relancez tous les tests.'):
    notice==='deployed'?t('Your rule is active in this simulation. Try the same business action again.','Votre règle est active dans cette simulation. Réessayez la même action métier.'):
    notice==='retest-passed'?t('This record now matches the requirement. Verify the original case and one case with the opposite expected outcome.','Ce document respecte maintenant la règle. Vérifiez le cas original et un cas dont le résultat attendu est opposé.'):
    notice==='retest-failed'?t('The deployed rule did not produce the expected result. Review the tests and code.','La règle déployée n’a pas produit le résultat attendu. Vérifiez les tests et le code.'):
    notice==='complete'?t('Both outcomes are verified. You can try the remaining cases or return to the coding course.','Les deux résultats sont vérifiés. Essayez les autres cas ou retournez au parcours de développement.'):
    notice==='storage-failed'?t('Verified in this session, but the browser could not save your coding progress.','Vérifié dans cette session, mais le navigateur n’a pas pu enregistrer votre progression de développement.'):
    notice==='not-reproduced'?t('The faulty case did not produce the expected anomaly. Retry the original action.','Le cas défectueux n’a pas produit l’anomalie attendue. Réessayez l’action originale.'):
    t('Start with the highlighted business record. Run the faulty rule and observe the result before changing the code.','Commencez par le document métier indiqué. Exécutez la règle défectueuse et observez le résultat avant de modifier le code.')
  )
  function invalidate() {
    testedSource=null
    deployedSource=null
    testReport=null
    actionReport=null
    verifiedIds=[]
    correctedOriginal=null
  }
  function initialise(current:CodingTicket|undefined) {
    generation++
    cancelWork?.()
    cancelWork=undefined
    busy=''
    stage='reproduce'
    notice='ready'
    code=current?.starterCode??''
    activeCaseId=current?.reproduceCaseId??''
    record=current?initialCodingRecord(current.id,current.reproduceCaseId):null
    historicalCompleted=current?loadCodingProgress().includes(current.id):false
    hintOpen=false
    solutionOpen=false
    durable=true
    currentFile='rules.py'
    baseline=null
    invalidate()
  }
  function saveAttempt() {
    if(!mountedTicketId)return
    attempts.set(mountedTicketId,$state.snapshot({
      stage,notice,code,testedSource,deployedSource,testReport,actionReport,activeCaseId,record,verifiedIds,durable,baseline,correctedOriginal
    }))
  }
  function restoreAttempt(current:CodingTicket|undefined) {
    if(mountedTicketId && mountedTicketId!==current?.id)saveAttempt()
    initialise(current)
    mountedTicketId=current?.id??''
    const saved=current?attempts.get(current.id):undefined
    if(!saved)return
    ;({stage,notice,code,testedSource,deployedSource,testReport,actionReport,activeCaseId,record,verifiedIds,durable,baseline,correctedOriginal}=saved)
  }
  $effect(()=>{
    const current=getCodingTicket(ticketId)
    untrack(()=>restoreAttempt(current))
  })
  onDestroy(()=>{ saveAttempt(); generation++; cancelWork?.() })

  function resetRecord() {
    if (!ticket || busy || stage!=='reset') return
    activeCaseId=ticket.reproduceCaseId
    record=initialCodingRecord(ticket.id,activeCaseId)
    invalidate()
    stage='edit'
    notice='reset'
  }
  function edit(value:string) {
    if (!ticket || !editable || value===code) return
    code=value
    currentFile='rules.py'
    invalidate()
    activeCaseId=ticket.reproduceCaseId
    record=initialCodingRecord(ticket.id,activeCaseId)
    stage='edit'
    notice='reset'
  }
  function selectCase(id:string) {
    if (!ticket || !isDeployed || busy || !ticket.cases.some(item=>item.id===id)) return
    if (activeCaseId===id) return
    activeCaseId=id
    record=initialCodingRecord(ticket.id,id)
    actionReport=null
  }
  async function execute(kind:'reproduce'|'tests'|'retest') {
    if (!ticket || busy || !activeCase) return
    if (kind==='reproduce' && stage!=='reproduce') return
    if (kind==='tests' && (!editable || !code.trim())) return
    if (kind==='retest' && (!isDeployed || (stage!=='retest' && stage!=='complete'))) return
    const current=ticket
    const chosenCase=activeCase.id
    const source=kind==='reproduce'?current.starterCode:kind==='retest'?deployedSource!:code
    const run=++generation
    busy=kind
    phase='starting'
    if (kind==='tests') {
      invalidate()
      stage='edit'
    } else actionReport=null
    try {
      const job=runCodingRule(current.id,source,kind==='tests'?undefined:[chosenCase],undefined,next=>{if(run===generation)phase=next})
      cancelWork=job.cancel
      const output=await job.result
      if(run!==generation)return
      if(kind==='tests') {
        testReport=output
        if(allCodingTestsPassed(current,output)) {
          testedSource=source
          stage='deploy'
          notice='tests-passed'
        } else notice='tests-failed'
        return
      }
      actionReport=output
      if(output.kind!=='results') return
      const result=output.results.find(item=>item.id===chosenCase)
      if(!result || typeof result.value!=='boolean') {
        notice=kind==='reproduce'?'not-reproduced':'retest-failed'
        return
      }
      record=applyCodingOutput(current.id,chosenCase,result.value,record??undefined)
      if(kind==='reproduce') {
        if(result.passed) notice='not-reproduced'
        else {baseline={result,record};stage='reset';notice='reproduced'}
        return
      }
      if(!result.passed) {
        notice='retest-failed'
        return
      }
      if(chosenCase===current.reproduceCaseId)correctedOriginal={result,record}
      if(!verifiedIds.includes(chosenCase)) verifiedIds=[...verifiedIds,chosenCase]
      const original=current.cases.find(item=>item.id===current.reproduceCaseId)!
      const oppositeVerified=current.cases.some(item=>item.expected!==original.expected&&verifiedIds.includes(item.id))
      if(verifiedIds.includes(original.id)&&oppositeVerified) {
        stage='complete'
        const saved=saveCodingCompletion(current.id)
        durable=saved.durable
        historicalCompleted=true
        notice=durable?'complete':'storage-failed'
        onProgress?.(saved.completed)
      } else notice='retest-passed'
    } catch(error) {
      const report:CodingReport={kind:'runtime',message:error instanceof Error?error.message:'This rule could not be executed.'}
      if(run===generation) {
        if(kind==='tests') testReport=report
        else actionReport=report
      }
    } finally {
      if(run===generation) {
        busy=''
        cancelWork=undefined
      }
    }
  }
  function deploy() {
    if(!ticket || busy || stage!=='deploy' || !hasPassedTests) return
    deployedSource=testedSource
    activeCaseId=ticket.reproduceCaseId
    record=initialCodingRecord(ticket.id,activeCaseId)
    verifiedIds=[]
    actionReport=null
    stage='retest'
    notice='deployed'
  }
  const outcome=(value:boolean|null|undefined)=>value===null||value===undefined?t('No Boolean result','Aucun résultat booléen'):ticket?.outcomeLabels[value?'true':'false'][language]??String(value)
  const errorLabel=(kind:string)=>kind==='syntax'?t('Syntax error','Erreur de syntaxe'):kind==='unsupported'?t('Unsupported code','Code non pris en charge'):kind==='timeout'?t('Timed out','Délai dépassé'):kind==='cancelled'?t('Cancelled','Annulé'):t('Execution error','Erreur d’exécution')
</script>

<section class="coding-workbench" data-theme={theme} data-testid="coding-workbench" data-running={String(!!busy)} data-runtime-phase={busy?phase:"idle"} data-deployed={String(isDeployed)}>
  {#if ticket}
    <header class="coding-top">
      <button class="coding-back" type="button" onclick={onBack}><Icon name="back" size={18}/>{t('Coding course','Parcours développement')}</button>
      <span class="coding-kicker"><Icon name="code" size={17}/> Odoo · {ticket.moduleLabel[language]}</span>
      {#if historicalCompleted&&stage!=='complete'}<span class="coding-history-badge"><Icon name="check" size={15}/>{t('Previously verified','Déjà vérifié')}</span>{/if}
    </header>
    <div class="coding-body">
      <div class="coding-workspace-caption"><span><i></i> {t('Development database','Base de développement')}</span><span>{t('Python sandbox · No Odoo server','Bac à sable Python · Aucun serveur Odoo')}</span></div>
      <section class="coding-heading">
        <div>
          <p class="coding-eyebrow">{t('CODING TICKET','TICKET DE DÉVELOPPEMENT')} · {ticket.moduleLabel[language]}</p>
          <h1>{ticket.title[language]}</h1>
          <p class="coding-brief">{ticket.brief[language]}</p>
        </div>
      </section>
      <nav class="coding-stages" aria-label={t('Exercise steps','Étapes de l’exercice')} data-testid="coding-stage" data-stage={stage}>
        <ol>
          {#each steps as step,index (step.id)}
            <li class={{current:stageIndex===index,done:stageIndex>index}} aria-current={stageIndex===index?'step':undefined}>
              <span class="coding-step-number">{#if stageIndex>index}<Icon name="check" size={15}/>{:else}{index+1}{/if}</span><span>{step.label}</span>
            </li>
          {/each}
        </ol>
      </nav>
      <aside class="coding-callout" role="status" aria-live="polite" data-testid="coding-instruction">
        <span class="coding-callout-number">{stage==='complete'?t('Done','Terminé'):`${stageIndex+1}/5`}</span>
        <div><strong>{busy?(phase==='starting'?t('Starting local Python…','Démarrage de Python local…'):t('Running local Python…','Exécution locale de Python…')):message}</strong>{#if busy}<p>{t('The first run downloads nothing; it starts the bundled engine. Your code stays in this browser.','La première exécution démarre le moteur fourni sans téléchargement externe. Votre code reste dans ce navigateur.')}</p>{/if}</div>
      </aside>
      <div class="coding-grid">
        <section class="coding-record-panel" aria-labelledby="coding-record-heading">
          <div class="coding-record-top"><span class="coding-odoo-mark"><Icon name="home" size={19}/></span><strong>{ticket.moduleLabel[language]}</strong><span class="coding-record-section">{modelCaption}</span><span class="coding-db-dot" title={t('Training database','Base pédagogique')}></span></div>
          <div class="coding-record-content" data-testid="coding-record" data-case-id={activeCaseId} data-allowed={String(record?.allowed??false)} data-confirmed={String(record?.confirmed??false)} data-delivery-demand={record?.deliveryDemand??0} data-delivery-count={record?.deliveryCount??0}>
            <div class="coding-record-header"><span class="coding-breadcrumb">{modelCaption} / <strong>{t('Training record','Document pédagogique')}</strong></span></div>
            <label class="coding-case-picker">
              <span>{t('Business case','Cas métier')}</span>
              <select data-testid="coding-case" aria-label={t('Business case','Cas métier')} value={activeCaseId} disabled={!isDeployed||!!busy} onchange={event=>selectCase(event.currentTarget.value)}>
                {#each ticket.cases as item (item.id)}
                  <option value={item.id}>{item.label[language]}{verifiedIds.includes(item.id)?' ✓':''}</option>
                {/each}
              </select>
            </label>
            <div class="coding-record-toolbar">
              {#if stage==='reproduce'}
                <button type="button" class="coding-odoo-action coding-focused-action" data-testid="coding-reproduce" disabled={!!busy} onclick={()=>execute('reproduce')}>{ticket.action[language]} <Icon name="arrow" size={15}/></button>
              {:else if stage==='reset'}
                <button type="button" class="coding-odoo-action coding-focused-action" data-testid="coding-reset" disabled={!!busy} onclick={resetRecord}><Icon name="reset" size={16}/>{t('Reset practice record','Réinitialiser le document')}</button>
              {:else if stage==='retest'||stage==='complete'}
                <button type="button" class={["coding-odoo-action",{"coding-focused-action":stage==="retest"}]} data-testid="coding-retest" disabled={!isDeployed||!!busy} onclick={()=>execute('retest')}>{ticket.action[language]} <Icon name="arrow" size={15}/></button>
              {:else}
                <button class="coding-odoo-action" type="button" disabled>{ticket.action[language]}</button>
                <small>{t('Deploy your tested rule first','Déployez d’abord la règle testée')}</small>
              {/if}
              <div class="coding-statusbar"><span data-testid="coding-record-status">{record?.status[language]??ticket.initialStatus[language]}</span></div>
            </div>
            <div class="coding-record-result">
              <h2 id="coding-record-heading">{recordHeading}</h2>
              {#if record}{#key record.caseId}<CodingDocument {ticket} {record} {language}/>{/key}{/if}
              {#if actionResult}
                <div class={["coding-outcome",{correct:actionResult.passed}]} role="status" data-testid="coding-action-result">
                  <span class="coding-outcome-icon"><Icon name={actionResult.passed?'check':'alert'} size={19}/></span>
                  <div>
                    <strong>{actionResult.passed?t('Matches the requirement','Conforme à la règle'):t('Unexpected outcome','Résultat inattendu')}</strong>
                    <span>{t('Expected','Attendu')} · {outcome(actionResult.expected)}<br/>{t('Actual','Obtenu')} · {outcome(actionResult.value)}</span>
                  </div>
                </div>
              {:else}<p class="coding-subtle">{t('Run the action to see the actual business result.','Exécutez l’action pour voir le résultat métier réel.')}</p>{/if}
            </div>
      {#if baseline}
      <section class="coding-change-review" data-testid="coding-change-review">
        <div class="coding-change-heading"><Icon name="layers" size={20}/><div><h3>{t('Business impact','Impact métier')}</h3><p>{t('Original case · compare actual results on the same record','Cas initial · comparez les résultats réels du même document')}</p></div></div>
        <div class="coding-compare-grid">
          <article class="coding-compare-before" data-testid="coding-before"><span>{t('BEFORE · faulty rule','AVANT · règle défectueuse')}</span><strong>{outcome(baseline.result.value)}</strong><small>{baseline.record.status[language]}{#if ticket.id==='sales-discount'} · {baseline.record.deliveryCount} {baseline.record.deliveryCount===1?t('delivery document','document de livraison'):t('delivery documents','documents de livraison')}{/if}</small></article>
          <div class="coding-compare-arrow"><Icon name="arrow" size={23}/></div>
          <article class={["coding-compare-after",{verified:!!correctedOriginal}]} data-testid="coding-after"><span>{t('AFTER · deployed rule','APRÈS · règle déployée')}</span><strong>{correctedOriginal?outcome(correctedOriginal.result.value):t('Not yet verified','Pas encore vérifié')}</strong><small>{#if correctedOriginal}{correctedOriginal.record.status[language]}{#if ticket.id==='sales-discount'} · {correctedOriginal.record.deliveryCount} {correctedOriginal.record.deliveryCount===1?t('delivery document','document de livraison'):t('delivery documents','documents de livraison')}{/if}{:else}{t('Retest the original case to see the new result.','Revérifiez le cas initial pour voir le résultat.')}{/if}</small></article>
        </div>
      </section>
      {/if}
          </div>
        </section>
        <section class="coding-code-panel" aria-labelledby="coding-editor-heading">
          <header class="coding-panel-head"><div><span class="coding-mini-eyebrow"><Icon name="code" size={14}/> {t('CUSTOM ADD-ON','MODULE PERSONNALISÉ')}</span><h2 id="coding-editor-heading">{t('Rule editor','Éditeur de règle')}</h2></div><span class={["coding-badge",{deployed:isDeployed}]}>{isDeployed?t('Deployed','Déployée'):t('Local draft','Brouillon local')}</span></header>
          <p class="coding-description">{ticket.description[language]}</p>
          {#if moduleFiles}
          <div class="coding-ide">
            <div class="coding-project-folder"><Icon name="box" size={16}/><strong>{moduleFiles.folder}</strong></div>
            <div class="coding-ide-main">
              <nav class="coding-file-tree" aria-label={t('Module files','Fichiers du module')}>
                {#each moduleFiles.files as file (file.path)}
                  <button class={{active:currentFile===file.path}} type="button" aria-pressed={currentFile===file.path} data-testid={'coding-file-'+file.kind} onclick={()=>currentFile=file.path}><Icon name="file" size={14}/><span>{file.path}</span>{#if file.kind==='patch'}<i title={t('Editable patch','Correctif modifiable')}></i>{/if}</button>
                {/each}
              </nav>
              <div class="coding-source">
                <div class="coding-file-head"><Icon name="file" size={16}/><span>{currentFile}</span><span class="coding-character-count">{openedFile?.kind==='patch'?t('Editable','Modifiable'):t('Read-only','Lecture seule')}</span></div>
                {#if openedFile?.kind==='patch'}
                  <label class="coding-sr-only" for="coding-editor">{t('Python rule editor','Éditeur de règle Python')}</label>
                  <div class="coding-patch-editor"><div class="coding-line-numbers" aria-hidden="true">{#each code.split('\n') as _,index}<span>{index+1}</span>{/each}</div><textarea id="coding-editor" data-testid="coding-editor" maxlength="4000" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" value={code} disabled={!editable} oninput={event=>edit(event.currentTarget.value)}></textarea></div>
                {:else}
                  <pre class="coding-readonly-file" data-testid="coding-file-preview">{openedFile?.content}</pre>
                {/if}
              </div>
            </div>
          </div>
          {/if}
          <p class="coding-patch-note">{openedFile?.kind==='patch'?t('Only the rule needs changing. Keep the signature; modify the body.','Seule la règle doit changer. Gardez la signature et modifiez le corps.'):t('Illustrative reference · not executed here. Return to rules.py to edit the browser exercise.','Référence illustrative non exécutée ici. Revenez à rules.py pour modifier l’exercice.')}</p>
          <div class="coding-actions">
            <button class={["coding-primary",{"coding-focused-action":stage==="edit"}]} data-testid="coding-run-tests" type="button" disabled={!editable||!code.trim()} onclick={()=>execute('tests')}><Icon name="check" size={17}/>{busy==='tests'?t('Running tests…','Tests en cours…'):t('Run tests','Lancer les tests')}</button>
            <button class={["coding-strong-action",{"coding-focused-action":stage==="deploy"}]} data-testid="coding-deploy" type="button" disabled={!hasPassedTests||stage!=='deploy'||!!busy} onclick={deploy}><Icon name="upload" size={17}/>{t('Deploy to simulation','Déployer dans la simulation')}</button>
            {#if busy}<button class="coding-secondary" data-testid="coding-cancel" type="button" onclick={()=>cancelWork?.()}>{t('Cancel','Annuler')}</button>{/if}
          </div>
          <div class="coding-help">
            <button class="coding-text-button" data-testid="coding-hint" type="button" aria-expanded={hintOpen} onclick={()=>hintOpen=!hintOpen}><Icon name="light" size={16}/>{hintOpen?t('Hide hint','Masquer l’indice'):t('Show hint','Afficher un indice')}</button>
            <button class="coding-text-button" data-testid="coding-solution" type="button" aria-expanded={solutionOpen} onclick={()=>solutionOpen=!solutionOpen}><Icon name="book" size={16}/>{solutionOpen?t('Hide solution','Masquer la solution'):t('Reference solution','Solution de référence')}</button>
            {#if hintOpen}<p class="coding-help-text">{ticket.hint[language]}</p>{/if}
            {#if solutionOpen}
              <div class="coding-reference"><pre>{ticket.solutionCode}</pre><button class="coding-secondary" type="button" disabled={!editable} onclick={()=>edit(ticket!.solutionCode)}>{t('Use reference code','Utiliser le code de référence')}</button></div>
            {/if}
          </div>
          {#if runError}
            <div class="coding-error" role="alert" data-testid="coding-error"><Icon name="alert" size={17}/><div><strong>{errorLabel(runError.kind)}</strong><p>{runError.message}</p></div></div>
          {/if}
          <details class="coding-test-panel" data-testid="coding-test-result" open={!!testReport} aria-labelledby="coding-test-heading">
            <summary class="coding-test-head"><h3 id="coding-test-heading"><Icon name="chevron" size={14}/>{t('Test results','Résultats des tests')}</h3><span class={["coding-test-count",{all:hasPassedTests}]}>{#if testReport}{countPassed}/{ticket.cases.length} {t('passed','réussis')}{:else}{ticket.cases.length} {t('cases · not run','cas · non lancés')}{/if}</span></summary>
            <div class="coding-table-wrap">
              <table>
                <thead><tr><th>{t('Case','Cas')}</th><th>{t('Expected','Attendu')}</th><th>{t('Actual','Obtenu')}</th></tr></thead>
                <tbody>
                  {#each ticket.cases as item (item.id)}
                    <tr data-testid={'coding-test-case-'+item.id} data-passed={resultById[item.id]?String(resultById[item.id].passed):undefined}>
                      <th scope="row">{item.label[language]}</th>
                      <td><code>{item.expected?'True':'False'}</code><small>{outcome(item.expected)}</small></td>
                      <td class={{pass:resultById[item.id]?.passed,fail:resultById[item.id]&&!resultById[item.id].passed}}>
                        {#if resultById[item.id]}<strong>{resultById[item.id].passed?'✓':'✕'} {resultById[item.id].actual}</strong><small>{outcome(resultById[item.id].value)}</small>{:else}<span class="coding-subtle">—</span>{/if}
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      </div>
      {#if isDeployed}
        <section class="coding-verification"><div><h3>{t('Verify the deployed rule on practice scenarios','Vérifier la règle déployée sur les scénarios')}</h3><p>{t('Choose each case in the ERP record, then run its business action.','Choisissez chaque cas dans le document ERP, puis exécutez son action métier.')}</p><ul class="coding-verification-checks"><li class={{verified:originalVerified}}><Icon name={originalVerified?'check':'clock'} size={15}/>{t('Original case','Cas initial')}</li><li class={{verified:oppositeVerified}}><Icon name={oppositeVerified?'check':'clock'} size={15}/>{t('One opposite outcome','Un résultat opposé')}</li></ul></div><div class="coding-verified-count"><strong>{requiredVerifiedCount}/2</strong><small>{t('required retests','revérifications requises')}</small><small>{verifiedCount}/{ticket.cases.length} {t('total cases','cas au total')}</small></div></section>
      {/if}
      {#if stage==='complete'}
        <section data-testid="coding-complete" class="coding-completion" role="status"><div class="coding-completion-icon"><Icon name="check" size={24}/></div><div><h2>{t('Coding ticket complete!','Ticket de développement terminé !')}</h2><p>{durable?t('Your verified completion has been saved in this browser. Functional progress is unchanged.','Votre réussite vérifiée est enregistrée dans ce navigateur. La progression fonctionnelle reste inchangée.'):t('Your result is verified, but browser storage is unavailable.','Votre résultat est vérifié, mais le stockage du navigateur est indisponible.')}</p></div><button class="coding-primary" type="button" onclick={onBack}>{t('Back to coding course','Retour au parcours de développement')} <Icon name="arrow" size={17}/></button></section>
      {/if}
      <details class="coding-context">
        <summary><Icon name="book" size={17}/>{t('Real Odoo module pattern · read-only reference','Modèle de module Odoo réel · référence en lecture seule')}</summary>
        <p>{ticket.explanation[language]}</p><p class="coding-context-warning">{t('Illustrative Odoo model code: not executed here and not install-tested.','Exemple de code de modèle Odoo : non exécuté ici et non testé à l’installation.')}</p><pre data-testid="coding-odoo-example">{ticket.odooExample}</pre><p>{ticket.odooExampleNote[language]}</p><p>{t('This restricted browser exercise runs actual Python with comparisons, Boolean operations, simple local variables and arithmetic where supported. It does not execute Odoo ORM, imports, calls, loops, or production modules.','Cet exercice restreint dans le navigateur exécute du vrai Python avec comparaisons, opérateurs booléens, variables locales simples et calculs autorisés. Il n’exécute ni ORM Odoo, ni imports, appels, boucles ou modules de production.')}</p>
        <div class="coding-reference-links"><a href={ticket.reference.url} target="_blank" rel="noreferrer">{ticket.reference.title} <Icon name="external" size={14}/></a><a href={ticket.odooModelSource} target="_blank" rel="noreferrer">{t('Odoo 20 model source','Source du modèle Odoo 20')} <Icon name="external" size={14}/></a></div>
        <details class="coding-addon">
          <summary>{t('How a real Odoo add-on is organized','Structure d’un vrai module Odoo')}</summary>
          <p>{odooAddonExample.description[language]}</p>
          <div class="coding-addon-grid">
            <div><h3>{t('Example folder structure','Exemple d’arborescence')}</h3><pre>{odooAddonExample.tree}</pre></div>
            <div><h3>__manifest__.py</h3><pre>{odooAddonExample.manifest}</pre></div>
          </div>
          <div class="coding-reference-links"><a href={odooAddonExample.reference} target="_blank" rel="noreferrer">{t('Odoo add-on architecture','Architecture des modules Odoo')} <Icon name="external" size={14}/></a><a href={odooAddonExample.testReference} target="_blank" rel="noreferrer">{t('Testing on an Odoo server','Tests sur un serveur Odoo')} <Icon name="external" size={14}/></a></div>
        </details>
      </details>
      <footer class="coding-footer">
        <button type="button" class="coding-text-button" onclick={()=>{attempts.delete(ticket!.id);initialise(ticket)}} disabled={!!busy}><Icon name="reset" size={16}/>{t('Restart this ticket','Recommencer ce ticket')}</button>
        <span>{t('Draft and stage stay when you navigate in this tab. Reload restarts the attempt. Functional records are unchanged.','Le brouillon et l’étape restent dans cet onglet pendant la navigation. Rechargez pour recommencer. Les documents fonctionnels restent inchangés.')}</span>
      </footer>
    </div>
  {:else}
    <div class="coding-empty"><h1>{t('Ticket unavailable','Ticket indisponible')}</h1><p>{t('Choose a published coding ticket.','Choisissez un ticket de développement publié.')}</p><button class="coding-primary" onclick={onBack}>{t('Back to coding course','Retour au parcours de développement')}</button></div>
  {/if}
</section>
