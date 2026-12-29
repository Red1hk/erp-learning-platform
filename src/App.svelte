<script lang="ts">
  import { onMount } from 'svelte'
  import './app.css'
  import Icon from './components/Icon.svelte'
  import TechnicalLab from './components/TechnicalLab.svelte'
  import OdooWorkspace from './components/OdooWorkspace.svelte'
  import { lessons } from './content/lessons'
  import { dispatch, evaluate, seedState } from './lib/simulation'
  import { loadProgress, saveProgress, exportProgress, importProgress, mergeProgress } from './lib/progress'
  import type { Action, Lesson, Mode, Role, ProgressData, ProgressRecord, BusinessState, CheckResult } from './lib/contracts'

  const roles: {id:Role;name:string;scope:string}[] = [
    {id:'salesperson',name:'Salesperson',scope:'Prepare, send and confirm quotations'},
    {id:'manager',name:'Sales manager',scope:'Review and authorize the discount exception'},
    {id:'buyer',name:'Buyer',scope:'Prepare requests for quotation and confirm purchase orders'},
    {id:'warehouse',name:'Warehouse operator',scope:'Reserve, replenish and deliver stock'},
    {id:'accountant',name:'Accountant',scope:'Create and post invoices; register payment'},
  ]
  // The module hierarchy follows the course ordering, not the menu tree of the ERP.
  // Module categories are inspired by https://www.odoo.com/slides and the Odoo eLearning sections.
  const moduleSections = [
    {id:'crm',title:'CRM',icon:'user',description:'Qualify a customer opportunity and connect it to Sales.'},
    {id:'sales',title:'Sales',icon:'chart',description:'Prepare quotations, negotiate terms and manage approvals.'},
    {id:'purchase',title:'Purchase',icon:'file',description:'Request supplier prices and confirm a purchase order.'},
    {id:'inventory',title:'Inventory',icon:'box',description:'Reserve stock, validate deliveries and receive replenishment.'},
    {id:'accounting',title:'Accounting',icon:'wallet',description:'Invoice delivered goods and record customer payments.'},
    {id:'capstone',title:'Integrated assessment',icon:'layers',description:'Apply the modules together, ending with one complete ERP case without a prescribed click path.'},
  ] as const
  type SectionId = typeof moduleSections[number]['id']
  function sectionOf(l:Lesson):SectionId {
    if(l.section) return l.section
    // Preserve grouping during the transition from the original seven missions.
    if(l.id==='quotation'||l.id==='discount-approval')return 'sales'
    if(l.id==='reservation'||l.id==='partial-delivery'||l.id==='backorder')return 'inventory'
    if(l.id==='invoice-payment')return 'accounting'
    return 'capstone'
  }
  const moduleOf = (l:Lesson) => moduleSections.find(group=>group.id===sectionOf(l))
  const isFinalAssessment = (l:Lesson) => l.id==='full-erp-capstone'
  const defaultMode = (l:Lesson):Mode => isFinalAssessment(l)?'challenge':'guided'
  const modeChoices = (l:Lesson):{id:Mode,name:string}[] => [
    ...(!isFinalAssessment(l)?[{id:'guided' as const,name:'Guided practice'}]:[]),
    {id:'challenge',name:'Independent challenge'},
    ...(l.technical?[{id:'technical' as const,name:'Technical lab'}]:[]),
  ]
  let progress = $state<ProgressData>({version:1,records:[]})
  let lessonId = $state('')
  let mode = $state<Mode>('guided')
  let page = $state<'catalog'|'progress'|'about'|'lesson'>('catalog')
  let track = $state<'all'|'odoo'|'sap'|'salesforce'>('all')
  let search = $state('')
  let navOpen = $state(false)
  let loaded = $state(false)
  let storageError = $state('')
  let storageReady = false
  let resetCounter = $state(0)
  let feedback = $state<{ok:boolean;message:string;section?:string}|null>(null)
  let checked = $state(false)
  let importCandidate = $state<ProgressData|null>(null)
  let importName = $state('')
  let importError = $state('')
  let importInput = $state<HTMLInputElement>()
  let confirmReset = $state(false)
  let coachOpen = $state(true)
  let writeChain = Promise.resolve()
  let lesson = $derived(lessons.find(x=>x.id===lessonId))
  let record = $derived(progress.records.find(r=>r.lessonId===lessonId && r.mode===mode && r.revision===lesson?.revision))
  let business = $derived(record?.state)
  let checks = $derived(lesson && business ? evaluate(business,lesson.criteria) : [])
  let passed = $derived(checks.filter(c=>c.passed).length)
  function capstoneSection(check:CheckResult):SectionId {
    const id=check.id
    if(id==='customer'||id.startsWith('crm-'))return 'crm'
    if(id.startsWith('sales-')||id==='manager-review')return 'sales'
    if(id.startsWith('purchase-'))return 'purchase'
    if(['first-shipment','received','delivered','stock','reserved'].includes(id))return 'inventory'
    if(id.startsWith('invoice-')||id==='payment')return 'accounting'
    return 'capstone' // Never discard unknown future criteria from the result display.
  }
  let capstoneGroups = $derived(moduleSections.map(section=>({...section,checks:checks.filter(check=>capstoneSection(check)===section.id)})).filter(section=>section.checks.length>0))

  let completeCount = $derived(lessons.filter(l=>isComplete(l)).length)
  let nextLesson = $derived(lessons.find(l=>!isComplete(l)))
  let filtered = $derived(lessons.filter(l=>(track==='all'||l.platform===track) && (l.title+' '+l.module+' '+l.objective+' '+(moduleOf(l)?.title??'')).toLowerCase().includes(search.trim().toLowerCase())))
  let groups = $derived(moduleSections.map(section=>({...section,missions:lessons.filter(l=>sectionOf(l)===section.id),visible:filtered.filter(l=>sectionOf(l)===section.id)})))
  let latest = $derived([...progress.records].filter(r=>lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).sort((a,b)=>b.updatedAt-a.updatedAt)[0])
  function isComplete(l:Lesson){ return progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision&&r.mode!=='technical'&&r.completed) }
  function displayTitle(l:Lesson){return l.title.replace(/^\d+\s*·\s*/, '')}
  function verificationLabel(l:Lesson){return l.verification==='real-tested'?'Verified in real environment':l.verification==='documentation-checked'?'Documentation-checked':'Unverified simulation'}
  function jumpTo(id:string){
    const target=document.getElementById(id)
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'})
  }
  function checkDetails(check:CheckResult){
    const criterion=lesson?.criteria.find(c=>c.id===check.id)
    if(criterion?.field==='history'&&criterion.op==='includes')
      return 'Expected: recorded action · Actual: '+(check.passed?'Present':'Not recorded')
    const actual=check.actual.length>120?'See business record':check.actual
    return 'Expected: '+check.expected+' · Actual: '+actual
  }
  function lessonState(l:Lesson){ return isComplete(l)?'Completed':progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision)?'In progress':'Not started' }
  function save(){
    if(!loaded||!storageReady)return
    const snapshot=$state.snapshot(progress) as ProgressData
    writeChain=writeChain.then(()=>saveProgress(snapshot)).then(()=>{storageError=''},e=>{storageError='Progress could not be stored on this device. Export a copy to preserve your work.'; console.warn(e)})
  }
  function upsert(r:ProgressRecord){
    const other=progress.records.filter(p=>!(p.lessonId===r.lessonId&&p.mode===r.mode))
    progress={version:1,records:[...other,r]};save()
  }
  function selectLesson(id:string,selectedMode?:Mode){
    if(!loaded)return
    const l=lessons.find(item=>item.id===id); if(!l){navigate('catalog');return}
    selectedMode=selectedMode??defaultMode(l)
    if(isFinalAssessment(l))selectedMode='challenge'
    if(selectedMode==='technical'&&!l.technical)selectedMode='guided'
    lessonId=id;mode=selectedMode;page='lesson';navOpen=false;confirmReset=false;feedback=null;checked=false
    const prev=progress.records.find(r=>r.lessonId===id&&r.mode===selectedMode&&r.revision===l.revision)
    const current=prev??{lessonId:id,revision:l.revision,mode:selectedMode,state:seedState(l),completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:Date.now()}
    if(!prev){
      const stale=progress.records.find(r=>r.lessonId===id&&r.mode===selectedMode)
      if(stale&&!window.confirm('This lesson was updated. Start the new revision and replace its older local progress?')){
        navigate('catalog');return
      }
      upsert(current)
    }
    coachOpen=true;checked=current.completed
    const hash='#/lesson/'+encodeURIComponent(id)+'/'+selectedMode
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function navigate(to:'catalog'|'progress'|'about'){
    page=to;navOpen=false;confirmReset=false
    const hash=to==='catalog'?'#/catalog':'#/'+to
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function applyHash(){
    const [seg,id,m]=location.hash.replace(/^#\/?/,'').split('/')
    if(seg==='lesson'&&id){try{const lid=decodeURIComponent(id), mm:Mode=m==='challenge'||m==='technical'?m:'guided';if(page!=='lesson'||lessonId!==lid||mode!==mm||!record)selectLesson(lid,mm)}catch{navigate('catalog')}}
    else if(seg==='progress'||seg==='about'){page=seg}
    else page='catalog'
  }
  onMount(()=>{
    let active=true
    loadProgress().then(data=>{if(active){progress=data;storageReady=true}},()=>{if(active)storageError='Local progress could not be loaded. You can still practise and export a copy.'}).finally(()=>{if(active){loaded=true;applyHash()}})
    window.addEventListener('hashchange',applyHash)
    return ()=>{active=false;window.removeEventListener('hashchange',applyHash)}
  })
  function run(action:Action){
    if(!record||!business||!lesson)return false
    const result=dispatch($state.snapshot(business) as BusinessState,action,lesson)
    feedback={ok:result.ok,message:result.message,section:action.type==='role'?'role':['qualifyOpportunity','createQuotationFromOpportunity','markOpportunityWon'].includes(action.type)?'crm':['editPurchase','sendRfq','confirmPurchase'].includes(action.type)?'purchase':['reserveStock','deliverStock','replenish'].includes(action.type)?'inventory':['createInvoice','postInvoice','registerPayment'].includes(action.type)?'finance':'quote'}
    if(result.ok){
      const stillComplete=record.completed&&evaluate(result.state,lesson.criteria).every(c=>c.passed)
      upsert({...$state.snapshot(record),state:result.state,completed:stillComplete,updatedAt:Date.now()})
    }
    return result.ok
  }
  function checkWork(){
    checked=true
    if(!record||!lesson||!business)return
    const all=checks.length>0&&checks.every(c=>c.passed)
    upsert({...$state.snapshot(record),completed:all,updatedAt:Date.now()})
    feedback={ok:all,section:'check',message:all?'All required business outcomes are met. This mission is complete.':passed+' of '+checks.length+' outcomes met. Review the unmet criteria and try again.'}
  }
  function revealHint(){if(record&&lesson&&record.hintsUsed<lesson.hints.length)upsert({...$state.snapshot(record),hintsUsed:record.hintsUsed+1,updatedAt:Date.now()})}
  function revealSolution(){if(record)upsert({...$state.snapshot(record),solutionRevealed:true,updatedAt:Date.now()})}
  function technicalHint(){if(record)upsert({...$state.snapshot(record),hintsUsed:record.hintsUsed+1,updatedAt:Date.now()})}
  function technicalSolution(){if(record)upsert({...$state.snapshot(record),solutionRevealed:true,updatedAt:Date.now()})}
  function technicalComplete(){if(record)upsert({...$state.snapshot(record),completed:true,updatedAt:Date.now()})}
  function reset(){
    if(!lesson||!record)return
    const fresh=seedState(lesson)
    upsert({...$state.snapshot(record),state:fresh,completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:Date.now()})
    resetCounter++;confirmReset=false;checked=false;feedback={ok:true,message:'This mission has been restored to its starting state.'}
  }
  function exportLocal(){
    try {
      const blob=new Blob([exportProgress($state.snapshot(progress) as ProgressData)],{type:'application/json'})
      const href=URL.createObjectURL(blob); const a=document.createElement('a');a.href=href;a.download='erp-learning-progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000)
    }catch(e){importError=e instanceof Error?e.message:'Unable to export progress.'}
  }
  async function readImport(e:Event){
    const input=e.currentTarget as HTMLInputElement
    const file=input.files?.[0]; if(!file)return
    importError='';importCandidate=null
    try{
      if(file.size>5*1024*1024)throw new Error('This progress file exceeds 5 MB.')
      importCandidate=importProgress(await file.text());importName=file.name
    }catch(err){importError=err instanceof Error?err.message:'Cannot import this progress file.'}
    input.value=''
  }
  function acceptImport(strategy:'newest'|'replace'){
    if(!importCandidate)return
    try{progress=mergeProgress($state.snapshot(progress) as ProgressData,$state.snapshot(importCandidate) as ProgressData,strategy);save();importCandidate=null;importError='';navigate('progress')}
    catch(err){importError=err instanceof Error?err.message:'Cannot import this progress file.'}
  }
</script>

<a class="skip" href="#main" onclick={(e)=>{e.preventDefault();document.getElementById('main')?.focus()}}>Skip to main content</a>
<div class={['app-shell', {'odoo-shell': page==='lesson'&&mode!=='technical'}]}>
  {#if page!=='lesson'||mode==='technical'}
  <header class="topbar">
    <button class="icon-btn mobile-toggle" aria-label="Toggle navigation" aria-expanded={navOpen} onclick={()=>navOpen=!navOpen}><Icon name="menu"/></button>
    <button class="brand" onclick={()=>navigate('catalog')} aria-label="ERP Lab home">
      <span class="brand-mark"><Icon name="logo" size={24}/></span>
      <span><strong>ERP Lab</strong><small>Learn by doing</small></span>
    </button>
    <div class="topbar-divider"></div>
    <span class="workspace-title">Learning workspace</span>
    <div class="topbar-end"><span class="local-indicator"><i></i> Local workspace</span><button class="icon-btn" aria-label="Help and about" onclick={()=>navigate('about')}><Icon name="help"/></button></div>
  </header>
  <aside class={['sidebar', {'open': navOpen}]} aria-label="Main navigation">
    <nav>
      <p class="nav-label">WORKSPACE</p>
      <button class={[{'active': page==='catalog'}]} onclick={()=>navigate('catalog')}><Icon name="home" size={18}/> Learning paths</button>
      <button class={[{'active': page==='progress'}]} onclick={()=>navigate('progress')}><Icon name="chart" size={18}/> My progress</button>
      <p class="nav-label tracks-heading">CURRICULUM</p>
      {#each groups as group}
        {#if group.missions.length}
          <section class="sidebar-module" aria-label={group.title}>
            <p class="sidebar-module-title"><Icon name={group.icon} size={14}/><span>{group.title}</span><span class="sidebar-module-count">{group.missions.filter(isComplete).length}/{group.missions.length}</span></p>
            {#each group.missions as l}
              <button class={['lesson-nav', {'active': page==='lesson'&&l.id===lessonId}]} onclick={()=>selectLesson(l.id)} aria-label={'Open '+l.title}>
                <span class={['nav-number', {'done': isComplete(l)}]}>{#if isComplete(l)}<Icon name="check" size={13}/>{:else}{String(lessons.indexOf(l)+1).padStart(2,'0')}{/if}</span>
                <span>{displayTitle(l)}</span>
              </button>
            {/each}
          </section>
        {/if}
      {/each}
      <p class="nav-label tracks-heading">RESOURCES</p>
      <button class={[{'active': page==='about'}]} onclick={()=>navigate('about')}><Icon name="book" size={18}/> About & help</button>
    </nav>
    <section class="sidebar-footer">
      <div class="row spread"><span class="muted small">Odoo learning path</span><strong class="small">{completeCount}/{lessons.length}</strong></div>
      <progress value={completeCount} max={Math.max(lessons.length,1)} aria-label="Odoo learning path progress"></progress>
      <p>Progress stays on this device.</p>
    </section>
  </aside>
  {/if}

  <main id="main" class="main" tabindex="-1">
    {#if !loaded}
      <div class="loading" role="status">Loading your workspace…</div>
    {:else}
      {#if storageError}<div class="global-notice warning" role="alert"><Icon name="alert"/> {storageError} <button onclick={exportLocal}>Export progress</button></div>{/if}
      {#if page==='catalog'}
        <div class="page-wrap catalog-page">
          <div class="eyebrow">PRACTICAL BUSINESS EDUCATION</div>
          <div class="page-title"><div><h1>Learning paths</h1><p>Build real business process skills in a safe, interactive simulation.</p></div><button class="secondary" onclick={()=>navigate('progress')}><Icon name="chart" size={17}/> My progress</button></div>
          <section class="course-overview" aria-label="Odoo learning path">
            <div class="course-intro">
              <div class="course-heading"><span class="course-odoo-icon"><Icon name="layers" size={25}/></span><div><span class="course-label">ODOO 20.0 · TRAINING SIMULATION</span><h2>Odoo · Business operations</h2></div></div>
              <p>Learn each module in its own ERP workspace, then connect CRM, Sales, Purchase, Inventory and Accounting in one final assessment.</p>
              <div class="row wrap course-meta"><span><Icon name="layers" size={15}/>{lessons.length} missions</span><span><Icon name="clock" size={15}/>{lessons.reduce((sum,l)=>sum+l.minutes,0)} min</span><span>5 modules + final assessment</span></div>
            </div>
            <div class="course-continue"><div class="row spread"><strong>{completeCount}/{lessons.length} completed</strong><span>{Math.round(100*completeCount/Math.max(1,lessons.length))}%</span></div><progress value={completeCount} max={Math.max(lessons.length,1)} aria-label="Course progress"></progress>
              <button class="primary full" onclick={()=>nextLesson?selectLesson(nextLesson.id):selectLesson(lessons[0].id)}>{completeCount===lessons.length?'Review learning path':completeCount>0?'Continue learning':'Start learning'} <Icon name="arrow" size={17}/></button>
            </div>
          </section>
          <div class="section-heading curriculum-title"><div><h2>Mission curriculum</h2><p>Practise one module at a time. Finish with the complete business case.</p></div></div>
          <div class="catalog-toolbar">
            <div class="segmented" aria-label="Filter learning paths">
              {#each [{id:'all',name:'All tracks'},{id:'odoo',name:'Odoo'},{id:'sap',name:'SAP'},{id:'salesforce',name:'Salesforce'}] as opt}
                <button class={[{'chosen': track===opt.id}]} aria-pressed={track===opt.id} onclick={()=>track=opt.id as typeof track}>{opt.name}</button>
              {/each}
            </div>
            <label class="search-field"><span class="sr-only">Search missions</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input type="search" placeholder="Search missions…" bind:value={search}/></label>
          </div>
          {#if filtered.length}
            <div class="module-curriculum">
              {#each groups as group}
                {#if group.visible.length}
                  <section class={['module-section',{'assessment-section':group.id==='capstone'}]} data-testid={'module-section-'+group.id} aria-labelledby={'module-'+group.id}>
                    <header class="module-heading">
                      <span class={'course-module-icon module-'+group.id}><Icon name={group.icon} size={24}/></span>
                      <div class="module-heading-copy"><div class="row wrap"><h3 id={'module-'+group.id}>{group.title}</h3>{#if group.id==='capstone'}<span class="assessment-label">FINAL STAGE</span>{/if}</div><p>{group.description}</p></div>
                      <div class="module-completion"><strong>{group.missions.filter(isComplete).length}/{group.missions.length}</strong><span>complete</span></div>
                    </header>
                    <div class="mission-list">
                      <div class="list-head"><span>MISSION</span><span>EST. TIME</span><span>STATUS</span><span></span></div>
                      {#each group.visible as l}
                        <article class={['mission-row',{'final-mission':isFinalAssessment(l)}]}>
                          <div class="mission-name"><span class="mission-number">{String(lessons.indexOf(l)+1).padStart(2,'0')}</span><div><h3>{displayTitle(l)}</h3><p>{l.module} · {l.level}{l.technical?' · Technical exercise':''}</p><p class="mission-prereq">{roles.find(r=>r.id===l.role)?.name} · {isFinalAssessment(l)?'After the previous '+l.prerequisites.length+' missions':l.prerequisites.length?'After '+l.prerequisites.map(id=>{const prior=lessons.find(x=>x.id===id);return prior?displayTitle(prior):id}).join(', '):'No prerequisites'}</p><p class="mission-verification"><Icon name="check" size={12}/>{verificationLabel(l)} · {l.productVersion}</p></div></div>
                          <span class="time"><Icon name="clock" size={14}/> {l.minutes} min</span>
                          <span class={['tag', {'success': isComplete(l), 'working': lessonState(l)==='In progress'}]}>{lessonState(l)}</span>
                          <button class="open-mission" data-testid={'lesson-'+l.id} aria-label={'Open mission: '+l.title} onclick={()=>selectLesson(l.id)}>{isComplete(l)?'Review':isFinalAssessment(l)?'Take test':'Open'} <Icon name="arrow" size={16}/></button>
                        </article>
                      {/each}
                    </div>
                  </section>
                {/if}
              {/each}
            </div>
          {:else if search}<div class="empty">No missions match “{search}”. <button onclick={()=>search=''}>Clear search</button></div>
          {/if}
          {#if track!=='odoo'&&!search}
            <div class="section-heading"><div><h2>More learning tracks</h2><p>Planned after the first learning path has been verified.</p></div></div>
            <div class="roadmap-grid">
              {#if track==='all'||track==='sap'}
                <article class="planned"><div class="row spread"><span class="module-icon"><Icon name="layers"/></span><span class="tag">Planned</span></div><h3>SAP S/4HANA</h3><p>Explore procurement or order-to-cash in a specifically identified S/4HANA interface.</p><a href="https://learning.sap.com/" target="_blank" rel="noopener noreferrer">Official learning resources <Icon name="external" size={14}/></a></article>
              {/if}
              {#if track==='all'||track==='salesforce'}
                <article class="planned"><div class="row spread"><span class="module-icon teal"><Icon name="user"/></span><span class="tag">Planned</span></div><h3>Salesforce CRM</h3><p>Follow lead, opportunity and approval processes in a platform-specific CRM track.</p><a href="https://trailhead.salesforce.com/" target="_blank" rel="noopener noreferrer">Official learning resources <Icon name="external" size={14}/></a></article>
              {/if}
            </div>
          {/if}
          <footer class="page-footer">Independent educational project. Simulated workflows are not vendor environments or certification.</footer>
        </div>
      {:else if page==='lesson'&&lesson&&record&&business}
        {#if mode==='technical'}
<div class="page-wrap lesson-page">
          <div class="breadcrumbs"><button onclick={()=>navigate('catalog')}><Icon name="back" size={16}/> Learning paths</button><Icon name="chevron" size={14}/><span>Odoo · {moduleOf(lesson)?.title}</span><Icon name="chevron" size={14}/><span>Mission {lessons.indexOf(lesson)+1}</span></div>
          <div class="lesson-heading">
            <div><div class="row wrap lesson-tags"><span class="tag indigo">{lesson.module}</span><span class="tag">{lesson.level}</span><span class="tiny"><Icon name="clock" size={14}/> {lesson.minutes} min</span></div><h1>{lesson.title}</h1><p>{lesson.objective}</p></div>
            <button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={16}/> Reset mission</button>
          </div>
          <div class="lesson-modebar"><div class="segmented" aria-label="Learning mode">
            {#each modeChoices(lesson) as m}
              <button class={[{'chosen': mode===m.id}]} aria-pressed={mode===m.id} onclick={()=>selectLesson(lessonId,m.id as Mode)}>{m.name}</button>
            {/each}
          </div><span class="tiny">{lesson.productVersion} · {lesson.edition} · Revision {lesson.revision} · Simulation · {verificationLabel(lesson)}</span></div>
          {#if confirmReset}<div class="global-notice warning" role="alert"><Icon name="alert"/> Reset this mission in the current mode? Other missions will be preserved.<button class="danger" onclick={reset}>Confirm reset</button><button class="secondary" onclick={()=>confirmReset=false}>Cancel</button></div>{/if}
          
            <section class="technical-intro"><span class="eyebrow">TECHNICAL EXERCISE</span><h2>{lesson.title}</h2><p>{lesson.ticket}</p><p class="muted">This browser lab is a simplified compatibility exercise; it is not a live Odoo installation.</p></section>
            {#key lessonId+':'+mode+':'+resetCounter}<TechnicalLab {lesson} oncomplete={technicalComplete} onhint={technicalHint} onsolution={technicalSolution}/>{/key}
          
            <footer class="page-footer">Independent educational simulation · No real customer, warehouse or payment data.</footer>
          </div>
        {:else}
          <div class="odoo-learning">
            {#key lessonId+':'+mode+':'+resetCounter}
              <OdooWorkspace {business} {lesson} feedback={feedback?.section==='check'?null:feedback} {run} {coachOpen} toggleCoach={()=>coachOpen=!coachOpen} openCatalog={()=>navigate('catalog')} openProgress={()=>navigate('progress')} onInstructions={()=>{coachOpen=true;setTimeout(()=>jumpTo('mission-statement'),0)}} onCheck={()=>{coachOpen=true;checkWork();setTimeout(()=>jumpTo('criteria-panel'),0)}} {passed} totalChecks={checks.length}>
                {#snippet coach()}
                  <aside class="odoo-coach" aria-label="Mission instructions" data-testid="coach-panel">
                    <div class="coach-heading">
                      <div class="row spread"><span class="coach-eyebrow">{moduleOf(lesson)?.title?.toUpperCase()} · MISSION {lessons.indexOf(lesson)+1}/{lessons.length}</span><button class="icon-btn" aria-label="Hide coach" onclick={()=>coachOpen=false}><Icon name="x" size={18}/></button></div>
                      <h1>{lesson.title}</h1>
                      <div class="coach-modes" aria-label="Learning mode">{#each modeChoices(lesson) as m}<button aria-pressed={mode===m.id} class={{active:mode===m.id}} onclick={()=>selectLesson(lessonId,m.id)}>{m.name}</button>{/each}</div>
                    </div>
                    <section class="task-card mission-statement" id="mission-statement" data-testid="mission-statement" tabindex="-1">
                      <h2><Icon name="file" size={17}/> Business request</h2>
                      <blockquote><strong>{lesson.ticket}</strong></blockquote>
                      <p class="mission-role"><span>Starting role</span><strong>{roles.find(r=>r.id===lesson.role)?.name}</strong><span>· {lesson.minutes} min</span></p>
                      <p class="mission-context">{lesson.businessContext}</p>
                    </section>
                    {#if mode==='guided'&&lesson.steps?.length}
                      <section class="task-card guided-steps" data-testid="guided-steps">
                        <h2><Icon name="book" size={17}/> How to proceed</h2>
                        <ol>{#each lesson.steps as step}<li><span>{step}</span></li>{/each}</ol>
                      </section>
                    {:else if mode==='challenge'}
                      <section class="task-card challenge-note"><h2><Icon name="layers" size={17}/> Independent challenge</h2><p>Choose your own route through the ERP. Use the request and success criteria; guidance stays hidden unless you ask for a hint.</p></section>
                    {/if}
              <section class="task-card checks-card" data-testid="checks" id="criteria-panel" tabindex="-1"><div class="row spread"><h2>Success criteria</h2><span class="tag indigo">{passed}/{checks.length}</span></div><p class="criteria-note">Your results update as you work. Check when ready.</p><progress value={passed} max={Math.max(1,checks.length)} aria-label="Criteria met"></progress>{#snippet criterionRow(check:CheckResult)}
                    <li data-testid={'criterion-'+check.id}><span class={['check-indicator', {'passed': check.passed}]}>{#if check.passed}<Icon name="check" size={13}/>{:else}<span class="pending-dot"></span>{/if}</span><div><strong>{check.label}</strong><small>{check.passed?'Met':'Not yet met'}{#if checked} · {checkDetails(check)}{/if}</small></div></li>
                  {/snippet}
                  {#if isFinalAssessment(lesson)}
                    {#each capstoneGroups as group}
                      <section class="criterion-group" data-testid={'criteria-module-'+group.id} aria-labelledby={'criteria-heading-'+group.id}>
                        <h3 id={'criteria-heading-'+group.id}><Icon name={group.icon} size={15}/><span>{group.title}</span><strong>{group.checks.filter(c=>c.passed).length}/{group.checks.length}</strong></h3>
                        <ul class="checklist">{#each group.checks as check}{@render criterionRow(check)}{/each}</ul>
                      </section>
                    {/each}
                  {:else}
                    <ul class="checklist">{#each checks as check}{@render criterionRow(check)}{/each}</ul>
                  {/if}<button class="primary full" onclick={checkWork} data-testid="check-work"><Icon name="check" size={17}/> Check my work</button>{#if feedback?.section==='check'}<div data-testid="feedback" class={['inline-feedback', {'success-notice': feedback.ok, 'warning': !feedback.ok}]} role="status"><Icon name={feedback.ok?'check':'alert'} size={20}/><span>{feedback.message}</span></div>{/if}
                {#if checked&&record.completed}<div class="completion" role="status" data-testid="lesson-completed"><strong>Mission complete!</strong><p>{lesson.recap}</p>{#if record.hintsUsed||record.solutionRevealed}<small>Completed with assistance.</small>{:else if mode==='guided'}<small>Completed in guided practice.</small>{:else}<small>Completed without revealed hints or solution.</small>{/if}{#if lessons[lessons.indexOf(lesson)+1]}<button class="secondary full" onclick={()=>selectLesson(lessons[lessons.indexOf(lesson!)+1].id)}>Next mission <Icon name="arrow" size={17}/></button>{:else}<button class="secondary full" onclick={()=>navigate('progress')}>View progress <Icon name="arrow" size={17}/></button>{/if}</div>{/if}
              </section>
              <section class="task-card"><div class="row spread"><h2><Icon name="light" size={19}/> Hints</h2><span class="tiny">{record.hintsUsed}/{lesson.hints.length}</span></div>{#if record.hintsUsed}<ol class="hints-list">{#each lesson.hints.slice(0,record.hintsUsed) as hint}<li>{hint}</li>{/each}</ol>{:else}<p class="muted">{mode==='challenge'?'Try solving this on your own first. Hints are available if you get stuck.':'Reveal a hint one step at a time.'}</p>{/if}<button class="secondary full" disabled={record.hintsUsed>=lesson.hints.length} data-testid="hint" onclick={revealHint}>Reveal next hint</button><button class="link-button full solution-button" disabled={record.solutionRevealed} onclick={revealSolution}>Reveal reference solution</button>{#if record.solutionRevealed}<ol class="hints-list">{#each lesson.solution as item}<li>{item}</li>{/each}</ol>{/if}</section>
              <section class="task-card resources">
                <div class="coach-meta">{lesson.productVersion} · {lesson.edition} · Revision {lesson.revision} · Simulation · {verificationLabel(lesson)}</div>
                <details><summary>Assumptions & sources</summary><p class="tiny">{lesson.verification==='real-tested'?'Tested in a real environment':lesson.verification==='documentation-checked'?'Documentation-checked simulation':'Educational simulation'} · {lesson.productVersion}</p><ul>{#each lesson.assumptions as assumption}<li>{assumption}</li>{/each}</ul>{#each lesson.sources as source}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <Icon name="external" size={13}/></a><p class="tiny">{source.note}</p>{/each}</details>{#if lesson.vocabulary?.length}<details><summary>Key vocabulary</summary><dl>{#each lesson.vocabulary as term}<dt>{term.term}</dt><dd>{term.meaning}</dd>{/each}</dl></details>{/if}
                <div class="coach-reset">
                  <button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={15}/> Reset mission</button>
                  {#if confirmReset}<div class="global-notice warning" role="alert">Reset this mission in the current mode?<button class="danger" onclick={reset}>Confirm reset</button><button class="secondary" onclick={()=>confirmReset=false}>Cancel</button></div>{/if}
                </div>
              </section>
            </aside>
                {/snippet}
              </OdooWorkspace>
            {/key}
          </div>
        {/if}
      {:else if page==='progress'}
        <div class="page-wrap narrow">
          <div class="eyebrow">YOUR WORKSPACE</div><div class="page-title"><div><h1>My progress</h1><p>See your completed missions or move your work to another device.</p></div></div>
          <div class="progress-summary"><div><span>Missions complete</span><strong>{completeCount}<small> / {lessons.length}</small></strong><progress value={completeCount} max={Math.max(lessons.length,1)} aria-label="Completed missions"></progress></div><div><span>Practised modes</span><strong>{progress.records.filter(r=>r.completed).length}</strong></div><div><span>Latest activity</span><strong class="last-activity">{latest?new Date(latest.updatedAt).toLocaleDateString():'Not started'}</strong></div></div>
          <section class="record-card progress-list"><div class="section-label"><h2>Mission history</h2></div>{#each lessons as l}<div class="progress-row"><div><h3>{displayTitle(l)}</h3><span class="small muted">{l.module}</span><div class="row wrap mode-statuses">{#each progress.records.filter(r=>r.lessonId===l.id&&r.revision===l.revision) as r}<button class={['tag mode-tag', {'success': r.completed}]} onclick={()=>selectLesson(l.id,r.mode)}>{r.mode} · {r.completed?(r.hintsUsed||r.solutionRevealed?'Assisted complete':'Complete'):'In progress'}</button>{/each}</div></div><button class="secondary" onclick={()=>selectLesson(l.id)}>Open mission <Icon name="arrow" size={15}/></button></div>{/each}</section>
          <section class="record-card progress-list"><div class="section-label"><h2>Transfer progress</h2></div><p>Progress is stored in this browser. Export a backup before clearing site data or switching devices. No account or server is used.</p>{#if progress.records.some(r=>!lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision))}<p class="global-notice warning">Some records belong to older or unknown mission revisions. They remain in your backup but do not count toward the current curriculum.</p>{/if}<div class="row wrap"><button class="secondary" data-testid="export-progress" onclick={exportLocal}><Icon name="download" size={18}/> Export progress</button><button class="secondary" onclick={()=>importInput?.click()}><Icon name="upload" size={18}/> Import progress</button><input type="file" accept=".json,application/json" class="sr-only" data-testid="import-progress" aria-label="Import progress JSON" bind:this={importInput} onchange={readImport}/></div>
            {#if importError}<div class="inline-feedback warning" role="alert">{importError}</div>{/if}
            {#if importCandidate}<div class="import-preview"><h3>Import preview: {importName}</h3><p>{importCandidate.records.length} records. {importCandidate.records.filter(r=>r.completed).length} marked complete. {importCandidate.records.filter(r=>!lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).length} outdated/unknown revisions.</p><p>Merge keeps the newer record for each mission/mode. Replace discards your current local records and uses the backup.</p><div class="row wrap"><button class="primary" onclick={()=>acceptImport('newest')}>Merge newest</button><button class="secondary" onclick={()=>acceptImport('replace')}>Replace local progress</button><button class="link-button" onclick={()=>importCandidate=null}>Cancel</button></div></div>{/if}
          </section>
        </div>
      {:else if page==='about'}
        <div class="page-wrap narrow"><div class="eyebrow">LEARNING RESOURCES</div><h1>About ERP Lab</h1><p class="lead">Learn to connect decisions, business records and consequences in a safe environment.</p><section class="record-card about-card"><h2>How to use the lab</h2><ol><li>Choose a module and read each mission’s business request before editing.</li><li>Follow the numbered guide through the ERP’s module navigation, document lists, forms and roles, or try an independent challenge without the guide.</li><li>Check results against the success criteria. Feedback explains unmet outcomes, and hints or a reference solution are optional.</li><li>Review the recap, then continue the company story or try Independent challenge mode without hints.</li><li>Use the Technical lab where available to practise a limited Python rule.</li></ol><h2>What is simulated?</h2><p>All business records and users are fictional. The workflows are simplified, lesson-specific approximations of named vendor products. Odoo, SAP and Salesforce are independent product names; this project is not affiliated with, endorsed by or certified by those vendors.</p><p>Practice outcomes are educational and not evidence of production experience. See each mission's assumptions and source links for details.</p><h2>Your data</h2><p>There is no learner account. Progress is kept on this device; export a copy before clearing browser data. Do not enter personal or sensitive information.</p><button class="primary" onclick={()=>navigate('catalog')}>Return to learning paths <Icon name="arrow" size={18}/></button></section></div>
      {/if}
    {/if}
  </main>
</div>
