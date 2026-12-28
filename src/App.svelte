<script lang="ts">
  import { onMount } from 'svelte'
  import './app.css'
  import Icon from './components/Icon.svelte'
  import TechnicalLab from './components/TechnicalLab.svelte'
  import OdooWorkspace from './components/OdooWorkspace.svelte'
  import { lessons } from './content/lessons'
  import { dispatch, evaluate, seedState } from './lib/simulation'
  import { loadProgress, saveProgress, exportProgress, importProgress, mergeProgress } from './lib/progress'
  import type { Action, Lesson, Mode, Role, ProgressData, ProgressRecord, BusinessState } from './lib/contracts'

  const roles: {id:Role;name:string;scope:string}[] = [
    {id:'salesperson',name:'Salesperson',scope:'Prepare, send and confirm quotations'},
    {id:'manager',name:'Sales manager',scope:'Review and authorize the discount exception'},
    {id:'warehouse',name:'Warehouse operator',scope:'Reserve, replenish and deliver stock'},
    {id:'accountant',name:'Accountant',scope:'Create and post invoices; register payment'},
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
  let completeCount = $derived(lessons.filter(l=>isComplete(l)).length)
  let nextLesson = $derived(lessons.find(l=>!isComplete(l)))
  let filtered = $derived(lessons.filter(l=>(track==='all'||l.platform===track) && (l.title+' '+l.module+' '+l.objective).toLowerCase().includes(search.toLowerCase())))
  let latest = $derived([...progress.records].filter(r=>lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).sort((a,b)=>b.updatedAt-a.updatedAt)[0])
  function isComplete(l:Lesson){ return progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision&&r.mode!=='technical'&&r.completed) }
  function displayTitle(l:Lesson){return l.title.replace(/^\d+\s*·\s*/, '')}
  function verificationLabel(l:Lesson){return l.verification==='real-tested'?'Verified in real environment':l.verification==='documentation-checked'?'Documentation-checked':'Unverified simulation'}
  function jumpTo(id:string){
    const target=document.getElementById(id)
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'})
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
  function selectLesson(id:string,selectedMode:Mode='guided'){
    if(!loaded)return
    const l=lessons.find(item=>item.id===id); if(!l){navigate('catalog');return}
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
    feedback={ok:result.ok,message:result.message,section:action.type==='role'?'role':['reserveStock','deliverStock','replenish'].includes(action.type)?'inventory':['createInvoice','postInvoice','registerPayment'].includes(action.type)?'finance':'quote'}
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
      {#each lessons as l,i}
        <button class={['lesson-nav', {'active': page==='lesson'&&l.id===lessonId}]} onclick={()=>selectLesson(l.id)} aria-label={'Open '+l.title}>
          <span class={['nav-number', {'done': isComplete(l)}]}>{#if isComplete(l)}<Icon name="check" size={13}/>{:else}{String(i+1).padStart(2,'0')}{/if}</span>
          <span>{displayTitle(l)}</span>
        </button>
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
          <section class="featured">
            <div class="featured-art" aria-hidden="true">
              <svg width="300" height="155" viewBox="0 0 300 155" fill="none">
                <defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#8995c8" opacity=".25"/></pattern></defs>
                <rect width="300" height="155" rx="12" fill="url(#dots)"/>
                <path d="M56 52h54v60h52V52h72" stroke="#9faad0" stroke-width="1.5" stroke-dasharray="5 5"/>
                <rect x="20" y="30" width="70" height="44" rx="6" fill="#fff" stroke="#ccd3e9"/>
                <rect x="33" y="42" width="15" height="20" rx="2" fill="#e4e8f7" stroke="#6b79bc"/><path d="M54 44h25m-25 7h17m-17 7h20" stroke="#a7b2ce" stroke-width="2"/>
                <rect x="109" y="89" width="78" height="44" rx="6" fill="#fff" stroke="#ccd3e9"/>
                <path d="m120 105 11-5 11 5v13l-11 5-11-5z m0 0 11 5 11-5m-11 5v13" stroke="#6877b6" stroke-width="1.4"/><path d="M148 104h28m-28 8h20m-20 8h23" stroke="#a7b2ce" stroke-width="2"/>
                <rect x="211" y="30" width="70" height="44" rx="6" fill="#fff" stroke="#ccd3e9"/>
                <rect x="222" y="44" width="23" height="16" rx="3" fill="#e1e9fa" stroke="#7180bf"/><path d="M222 49h23M252 43h18m-18 8h16m-16 8h12" stroke="#a7b2ce" stroke-width="2"/>
                <circle cx="110" cy="52" r="4" fill="#5565b1"/><circle cx="162" cy="52" r="4" fill="#5565b1"/>
              </svg>
            </div>
            <div class="featured-content"><span class="tag indigo">AVAILABLE TRACK</span><h2>Odoo · Order to cash</h2><p>Follow a furniture company from the first quotation to warehouse operations, invoicing and payment. Start with guided missions, then solve an unfamiliar scenario independently.</p>
              <div class="row wrap featured-meta"><span><Icon name="layers" size={15}/>{lessons.length} missions</span><span><Icon name="clock" size={15}/>{lessons.reduce((sum,l)=>sum+l.minutes,0)} min</span><span>Odoo 20.0 · Simulation</span></div>
              <button class="primary" onclick={()=>nextLesson?selectLesson(nextLesson.id):selectLesson(lessons[0].id)}>{completeCount===lessons.length?'Review learning path':completeCount>0?'Continue learning':'Start learning'} <Icon name="arrow" size={18}/></button>
            </div>
          </section>
          <div class="section-heading"><div><h2>Mission curriculum</h2><p>Choose a mission to work with realistic business records.</p></div><span class="tiny">{completeCount} of {lessons.length} complete</span></div>
          <div class="catalog-toolbar">
            <div class="segmented" aria-label="Filter learning paths">
              {#each [{id:'all',name:'All tracks'},{id:'odoo',name:'Odoo'},{id:'sap',name:'SAP'},{id:'salesforce',name:'Salesforce'}] as opt}
                <button class={[{'chosen': track===opt.id}]} aria-pressed={track===opt.id} onclick={()=>track=opt.id as typeof track}>{opt.name}</button>
              {/each}
            </div>
            <label class="search-field"><span class="sr-only">Search missions</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input type="search" placeholder="Search missions…" bind:value={search}/></label>
          </div>
          {#if filtered.length}
            <div class="mission-list">
              <div class="list-head"><span>MISSION</span><span>EST. TIME</span><span>STATUS</span><span></span></div>
              {#each filtered as l}
                <article class="mission-row">
                  <div class="mission-name"><span class="mission-number">{String(lessons.indexOf(l)+1).padStart(2,'0')}</span><div><h3>{displayTitle(l)}</h3><p>{l.module} · {l.level}{l.technical?' · Technical exercise':''}</p><p class="mission-prereq">{roles.find(r=>r.id===l.role)?.name} · {l.prerequisites.length?'After '+l.prerequisites.map(id=>{const prior=lessons.find(x=>x.id===id);return prior?displayTitle(prior):id}).join(', '):'No prerequisites'}</p><p class="mission-verification"><Icon name="check" size={12}/>{verificationLabel(l)} · {l.productVersion}</p></div></div>
                  <span class="time"><Icon name="clock" size={14}/> {l.minutes} min</span>
                  <span class={['tag', {'success': isComplete(l), 'working': lessonState(l)==='In progress'}]}>{lessonState(l)}</span>
                  <button class="open-mission" data-testid={'lesson-'+l.id} aria-label={'Open mission: '+l.title} onclick={()=>selectLesson(l.id)}>{isComplete(l)?'Review':'Open'} <Icon name="arrow" size={16}/></button>
                </article>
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
          <div class="breadcrumbs"><button onclick={()=>navigate('catalog')}><Icon name="back" size={16}/> Learning paths</button><Icon name="chevron" size={14}/><span>Odoo · Order to cash</span><Icon name="chevron" size={14}/><span>Mission {lessons.indexOf(lesson)+1}</span></div>
          <div class="lesson-heading">
            <div><div class="row wrap lesson-tags"><span class="tag indigo">{lesson.module}</span><span class="tag">{lesson.level}</span><span class="tiny"><Icon name="clock" size={14}/> {lesson.minutes} min</span></div><h1>{lesson.title}</h1><p>{lesson.objective}</p></div>
            <button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={16}/> Reset mission</button>
          </div>
          <div class="lesson-modebar"><div class="segmented" aria-label="Learning mode">
            {#each [{id:'guided',name:'Guided practice'},{id:'challenge',name:'Independent challenge'},...(lesson.technical?[{id:'technical',name:'Technical lab'}]:[])] as m}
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
              <OdooWorkspace {business} {lesson} feedback={feedback?.section==='check'?null:feedback} {run} {coachOpen} toggleCoach={()=>coachOpen=!coachOpen} openCatalog={()=>navigate('catalog')} openProgress={()=>navigate('progress')} onCheck={()=>{coachOpen=true;checkWork();setTimeout(()=>jumpTo('criteria-panel'),0)}} {passed} totalChecks={checks.length}>
                {#snippet coach()}
                  <aside class="odoo-coach" aria-label="Mission instructions" data-testid="coach-panel">
<div class="coach-heading"><div class="row spread"><span class="coach-eyebrow">TRAINING COACH · MISSION {lessons.indexOf(lesson)+1}/{lessons.length}</span><button class="icon-btn" aria-label="Hide coach" onclick={()=>coachOpen=false}><Icon name="x" size={18}/></button></div><h1>{lesson.title}</h1><p>{lesson.objective}</p><div class="coach-modes" aria-label="Learning mode">{#each [{id:'guided',name:'Guided practice'},{id:'challenge',name:'Independent challenge'},...(lesson.technical?[{id:'technical',name:'Technical lab'}]:[])] as m}<button aria-pressed={mode===m.id} class={{active:mode===m.id}} onclick={()=>selectLesson(lessonId,m.id as Mode)}>{m.name}</button>{/each}</div><div class="coach-meta">{lesson.productVersion} · {lesson.edition} · Revision {lesson.revision} · Simulation · {verificationLabel(lesson)}</div><button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={15}/> Reset mission</button>{#if confirmReset}<div class="global-notice warning" role="alert">Reset this mission in the current mode?<button class="danger" onclick={reset}>Confirm reset</button><button class="secondary" onclick={()=>confirmReset=false}>Cancel</button></div>{/if}</div>
              <section class="task-card"><div class="task-kicker"><Icon name="file" size={19}/> <span>BUSINESS REQUEST</span></div><h2>Mission brief</h2><p>{lesson.businessContext}</p><blockquote>{lesson.ticket}</blockquote><div class="row wrap"><span class="tiny">Starting role:</span><span class="tag">{roles.find(r=>r.id===lesson.role)?.name}</span></div>{#if lesson.prerequisites.length}<p class="tiny">Recommended prerequisites: {lesson.prerequisites.map(id=>lessons.find(l=>l.id===id)?.title??id).join(', ')}</p>{/if}</section>
              <section class="task-card checks-card" data-testid="checks" id="criteria-panel" tabindex="-1"><div class="row spread"><h2>Success criteria</h2><span class="tag indigo">{passed}/{checks.length}</span></div><p class="tiny">The simulator checks the resulting business state, not a prescribed click path.</p><progress value={passed} max={Math.max(1,checks.length)} aria-label="Criteria met"></progress><ul class="checklist">{#each checks as check}<li data-testid={'criterion-'+check.id}><span class={['check-indicator', {'passed': check.passed}]}>{#if check.passed}<Icon name="check" size={13}/>{:else}<span class="pending-dot"></span>{/if}</span><div><strong>{check.label}</strong><small>{check.passed?'Met':'Not yet met'}{#if checked} · Expected: {check.expected} · Actual: {check.actual}{/if}</small></div></li>{/each}</ul><button class="primary full" onclick={checkWork} data-testid="check-work"><Icon name="check" size={17}/> Check my work</button>{#if feedback?.section==='check'}<div data-testid="feedback" class={['inline-feedback', {'success-notice': feedback.ok, 'warning': !feedback.ok}]} role="status"><Icon name={feedback.ok?'check':'alert'} size={20}/><span>{feedback.message}</span></div>{/if}
                {#if checked&&record.completed}<div class="completion" role="status" data-testid="lesson-completed"><strong>Mission complete!</strong><p>{lesson.recap}</p>{#if record.hintsUsed||record.solutionRevealed}<small>Completed with assistance.</small>{:else}<small>Completed without revealed hints or solution.</small>{/if}{#if lessons[lessons.indexOf(lesson)+1]}<button class="secondary full" onclick={()=>selectLesson(lessons[lessons.indexOf(lesson!)+1].id)}>Next mission <Icon name="arrow" size={17}/></button>{:else}<button class="secondary full" onclick={()=>navigate('progress')}>View progress <Icon name="arrow" size={17}/></button>{/if}</div>{/if}
              </section>
              <section class="task-card"><div class="row spread"><h2><Icon name="light" size={19}/> Hints</h2><span class="tiny">{record.hintsUsed}/{lesson.hints.length}</span></div>{#if record.hintsUsed}<ol class="hints-list">{#each lesson.hints.slice(0,record.hintsUsed) as hint}<li>{hint}</li>{/each}</ol>{:else}<p class="muted">{mode==='challenge'?'Try solving this on your own first. Hints are available if you get stuck.':'Reveal a hint one step at a time.'}</p>{/if}<button class="secondary full" disabled={record.hintsUsed>=lesson.hints.length} data-testid="hint" onclick={revealHint}>Reveal next hint</button><button class="link-button full solution-button" disabled={record.solutionRevealed} onclick={revealSolution}>Reveal reference solution</button>{#if record.solutionRevealed}<ol class="hints-list">{#each lesson.solution as item}<li>{item}</li>{/each}</ol>{/if}</section>
              <section class="task-card resources"><details><summary>Assumptions & sources</summary><p class="tiny">{lesson.verification==='real-tested'?'Tested in a real environment':lesson.verification==='documentation-checked'?'Documentation-checked simulation':'Educational simulation'} · {lesson.productVersion}</p><ul>{#each lesson.assumptions as assumption}<li>{assumption}</li>{/each}</ul>{#each lesson.sources as source}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <Icon name="external" size={13}/></a><p class="tiny">{source.note}</p>{/each}</details>{#if lesson.vocabulary?.length}<details><summary>Key vocabulary</summary><dl>{#each lesson.vocabulary as term}<dt>{term.term}</dt><dd>{term.meaning}</dd>{/each}</dl></details>{/if}</section>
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
        <div class="page-wrap narrow"><div class="eyebrow">LEARNING RESOURCES</div><h1>About ERP Lab</h1><p class="lead">Learn to connect decisions, business records and consequences in a safe environment.</p><section class="record-card about-card"><h2>How to use the lab</h2><ol><li>Choose an Odoo mission and read the business request before editing.</li><li>Use the ERP module navigation, document lists, forms and role selector to perform the actions available to that mission.</li><li>Check results against the success criteria. Feedback explains unmet outcomes, and hints or a reference solution are optional.</li><li>Review the recap, then continue the company story or try Independent challenge mode without hints.</li><li>Use the Technical lab where available to practise a limited Python rule.</li></ol><h2>What is simulated?</h2><p>All business records and users are fictional. The workflows are simplified, lesson-specific approximations of named vendor products. Odoo, SAP and Salesforce are independent product names; this project is not affiliated with, endorsed by or certified by those vendors.</p><p>Practice outcomes are educational and not evidence of production experience. See each mission's assumptions and source links for details.</p><h2>Your data</h2><p>There is no learner account. Progress is kept on this device; export a copy before clearing browser data. Do not enter personal or sensitive information.</p><button class="primary" onclick={()=>navigate('catalog')}>Return to learning paths <Icon name="arrow" size={18}/></button></section></div>
      {/if}
    {/if}
  </main>
</div>
