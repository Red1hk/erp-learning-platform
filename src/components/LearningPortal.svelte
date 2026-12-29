<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import GuidePreview from './GuidePreview.svelte'
  import { guideGroups, type PortalLanguage, type PortalView, type Translation } from '../content/portal-guide'
  import '../portal.css'

  type Theme = 'light' | 'dark'
  type ModuleProgress = { id: string; label: string; completed: number; total: number }
  type Progress = { completed: number; total: number; modules: ModuleProgress[] }
  type Props = {
    view: 'home' | 'progress' | 'guide'
    language: PortalLanguage
    theme: Theme
    onNavigate: (view: PortalView) => void
    onLanguageChange: (language: PortalLanguage) => void
    onThemeChange: (theme: Theme) => void
    progress: Progress
    onResume?: () => void
    codingProgress?: { completed: number; total: number }
    onCoding?: () => void
    progressDetails?: Snippet
    storageError?: string
    loaded?: boolean
  }

  let { view, language, theme, onNavigate, onLanguageChange, onThemeChange, progress, onResume, codingProgress, onCoding, progressDetails, storageError, loaded = true }: Props = $props()
  const tr = (en: string, fr: string) => language === 'fr' ? fr : en
  const pick = (value: Translation) => value[language]
  const t = (en: string, fr: string): Translation => ({ en, fr })
  const slides = [
    { eyebrow: t('LEARN THROUGH PRACTICE', 'APPRENDRE PAR LA PRATIQUE'), title: t('Welcome to ERP Learning Lab.', 'Bienvenue dans ERP Learning Lab.'), copy: t('Learn business operations and development by practising in a realistic ERP simulation.', 'Apprenez les processus métier et le développement dans une simulation ERP réaliste.') },
    { eyebrow: t('BUILD YOUR CONFIDENCE', 'GAGNER EN AUTONOMIE'), title: t('Don’t just read. Do it.', 'Ne lisez pas seulement. Pratiquez.'), copy: t('Take on practical business missions and see how each decision changes the record.', 'Résolvez des missions métier et observez l’effet de chaque décision.') },
    { eyebrow: t('ONE LEARNING JOURNEY', 'UN PARCOURS DE FORMATION'), title: t('Different platforms. One goal.', 'Plusieurs plateformes. Un objectif.'), copy: t('Odoo is available now. Learn at your own pace as new platforms arrive.', 'Odoo est disponible. Apprenez à votre rythme, puis explorez les futures plateformes.') }
  ]
  const platforms = [
    { id: 'odoo', name: 'Odoo', category: t('Integrated business suite', 'Suite de gestion intégrée'), description: t('Work across CRM, sales, purchases, stock and accounting, then connect them in one assessment.', 'Travaillez sur le CRM, les ventes, les achats, le stock et la comptabilité, puis combinez-les dans une évaluation.'), available: true, color: '#875a7b', short: 'o' },
    { id: 'sap', name: 'SAP', category: t('S/4HANA · Enterprise processes', 'S/4HANA · Processus d’entreprise'), description: t('A dedicated environment for enterprise workflows and SAP-style practice is planned.', 'Un espace dédié aux processus d’entreprise et à la pratique de type SAP est prévu.'), available: false, color: '#d7eef9', short: 'S' },
    { id: 'salesforce', name: 'Salesforce', category: t('Sales Cloud · Customer management', 'Sales Cloud · Gestion de la clientèle'), description: t('A separate CRM learning experience with its own workspace is planned.', 'Un parcours CRM distinct, avec son propre espace de travail, est prévu.'), available: false, color: '#b8d9f4', short: 'SF' }
  ]
  const moduleNames: Record<string, Translation> = {
    crm: t('CRM', 'CRM'), sales: t('Sales', 'Ventes'), purchase: t('Purchase', 'Achats'), inventory: t('Inventory', 'Inventaire'), accounting: t('Accounting', 'Comptabilité'), capstone: t('Integrated assessment', 'Évaluation intégrée')
  }
  let slide = $state(0)
  let playing = $state(false)
  let pausedForPointer = $state(false)
  let prefersReduced = $state(false)
  let showcase = $derived(slides[slide]!)
  let percentage = $derived(progress.total ? Math.min(100, Math.max(0, Math.round(progress.completed * 100 / progress.total))) : 0)
  const chooseSlide = (n: number) => { slide = (n + slides.length) % slides.length }
  const guideTopics=guideGroups.flatMap(group=>group.bricks.map(brick=>({group,brick})))
  let topicIndex=$state(0)
  let currentTopic=$derived(guideTopics[topicIndex]!)
  let codingPercentage=$derived(codingProgress?.total?Math.min(100,Math.max(0,Math.round(codingProgress.completed*100/codingProgress.total))):0)
  function setTopic(index:number){
    topicIndex=Math.max(0,Math.min(guideTopics.length-1,index))
    requestAnimationFrame(()=>{
      const heading=document.getElementById('current-guide-heading')
      const top=document.querySelector('.portal-top')?.getBoundingClientRect().bottom??0
      if(heading && (heading.getBoundingClientRect().top<top+8||heading.getBoundingClientRect().top>window.innerHeight-100)){
        heading.scrollIntoView({block:'start',behavior:'instant'})
      }
    })
  }
  function selectTopic(id:string){const i=guideTopics.findIndex(({brick})=>brick.id===id);if(i>=0)setTopic(i)}


  onMount(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => { prefersReduced = mq.matches; if (mq.matches) playing = false }
    sync()
    playing = !prefersReduced
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  })
  $effect(() => {
    if (!playing || pausedForPointer || view !== 'home' || prefersReduced) return
    const interval = window.setInterval(() => chooseSlide(slide + 1), 9000)
    return () => window.clearInterval(interval)
  })
</script>

<div class="learning-portal" data-theme={theme} data-testid={'portal-' + view}>
  <a class="portal-skip" href="#portal-main" onclick={(e) => { e.preventDefault(); document.getElementById('portal-main')?.focus() }}>{tr('Skip to content', 'Aller au contenu')}</a>
  <header class="portal-top">
    <div class="portal-top-inner">
      <button class="portal-brand" onclick={() => onNavigate('home')} aria-label={tr('ERP Learning Lab home', 'Accueil ERP Learning Lab')}>
        <span class="portal-brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M6.5 7.5 16 3l9.5 4.5v10.7L16 23l-9.5-4.8V7.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m7 8 9 4.5L25 8M16 12.5v10.4M4 22l12 6 12-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <span><strong>ERP<span>Lab</span></strong><small>{tr('LEARNING PLATFORM', 'PLATEFORME DE FORMATION')}</small></span>
      </button>
      <nav aria-label={tr('Learning portal', 'Portail de formation')}>
        <button data-testid="portal-nav-home" class={view === 'home' ? 'active' : ''} aria-current={view === 'home' ? 'page' : undefined} onclick={() => onNavigate('home')}>{tr('Learn', 'Apprendre')}</button>
        <button data-testid="nav-odoo-catalog" onclick={() => onNavigate('odoo')}>Odoo</button>
        <button data-testid="portal-nav-progress" class={view === 'progress' ? 'active' : ''} aria-current={view === 'progress' ? 'page' : undefined} onclick={() => onNavigate('progress')}>{tr('My progress', 'Ma progression')}</button>
        <button data-testid="portal-nav-guide" class={view === 'guide' ? 'active' : ''} aria-current={view === 'guide' ? 'page' : undefined} onclick={() => onNavigate('guide')}>{tr('Guide', 'Guide')}</button>
      </nav>
      <div class="portal-preferences">
        <label class="portal-language">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg>
          <span class="portal-visually-hidden">{tr('Language', 'Langue')}</span>
          <select data-testid="language-select" value={language} onchange={(event) => onLanguageChange(event.currentTarget.value as PortalLanguage)} aria-label={tr('Language', 'Langue')}><option value="en">EN</option><option value="fr">FR</option></select>
        </label>
        <button data-testid="theme-toggle" class="portal-icon-button" onclick={() => onThemeChange(theme === 'light' ? 'dark' : 'light')} aria-label={tr(theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme', theme === 'light' ? 'Activer le thème sombre' : 'Activer le thème clair')} title={tr(theme === 'light' ? 'Dark theme' : 'Light theme', theme === 'light' ? 'Thème sombre' : 'Thème clair')}>
          {#if theme === 'light'}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg>
          {:else}<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>{/if}
        </button>
      </div>
    </div>
  </header>

  <main class={['portal-content',view==='home'&&'portal-home-main']} id="portal-main" tabindex="-1">
    {#if view === 'home'}
      <section class="portal-hero" aria-roledescription="carousel" aria-label={tr('Welcome to ERP Learning Lab', 'Bienvenue dans ERP Learning Lab')}
        onpointerenter={() => pausedForPointer = true} onpointerleave={() => pausedForPointer = false}
        onfocusin={(e) => { if (!(pausedForPointer && e.target instanceof HTMLElement && e.target.closest('.portal-play'))) playing = false }}>
        <div class="portal-hero-inner">
          <div class="portal-hero-copy">
            <p class="portal-overline"><span></span>{pick(showcase.eyebrow)}</p>
            <div aria-live={playing ? 'off' : 'polite'}>
              {#key slide}<div class="portal-slide" data-testid="carousel-active-platform"><h1>{pick(showcase.title)}</h1><p>{pick(showcase.copy)}</p></div>{/key}
            </div>
            <div class="portal-hero-actions">
              <button data-testid="portal-nav-odoo" class="portal-primary" onclick={() => onNavigate('odoo')}>{tr('Start learning', 'Commencer à apprendre')} <span aria-hidden="true">↗</span></button>
            </div>
            <div class="portal-carousel">
              <div class="portal-carousel-dots" aria-label={tr('Slides', 'Diapositives')}>
                {#each slides as item, index}<button class={index === slide ? 'active' : ''} aria-label={tr('Slide', 'Diapositive') + ' ' + (index + 1) + ': ' + pick(item.title)} aria-pressed={index === slide} onclick={() => { chooseSlide(index); playing = false }}></button>{/each}
              </div>
              <span class="portal-carousel-index">0{slide + 1} / 0{slides.length}</span>
              <button data-testid="carousel-prev" class="portal-carousel-arrow" onclick={() => { chooseSlide(slide - 1); playing = false }} aria-label={tr('Previous slide', 'Diapositive précédente')}>‹</button>
              <button data-testid="carousel-next" class="portal-carousel-arrow" onclick={() => { chooseSlide(slide + 1); playing = false }} aria-label={tr('Next slide', 'Diapositive suivante')}>›</button>
              {#if !prefersReduced}<button class="portal-carousel-arrow portal-play" onclick={() => { playing = !playing }} aria-label={playing ? tr('Pause carousel', 'Mettre le carrousel en pause') : tr('Play carousel', 'Lancer le carrousel')}>{playing ? 'Ⅱ' : '▶'}</button>{/if}
            </div>
          </div>
          <div class="portal-card-stage" aria-label={tr('Available platforms and roadmap', 'Plateformes disponibles et à venir')}>
            <div class="portal-card-glow" aria-hidden="true"></div>
            <div class="portal-stack">
              <article class="portal-stack-card card-salesforce" data-testid="platform-card-salesforce">
                <div class="stack-card-content">
                  <div class="stack-meta"><span>03 / CRM</span><span>{tr('COMING SOON', 'À VENIR')}</span></div>
                  <h2 class="stack-brand">Salesforce</h2>
                  <span class="stack-bottom">Sales Cloud</span>
                </div>
                <div class="stack-art stack-wire-crm" aria-hidden="true"><div><i></i><i></i></div><div><i></i><i></i><i></i></div><div><i></i><i></i></div></div>
              </article>
              <article class="portal-stack-card card-sap" data-testid="platform-card-sap">
                <div class="stack-card-content">
                  <div class="stack-meta"><span>02 / ERP</span><span>{tr('COMING SOON', 'À VENIR')}</span></div>
                  <h2 class="stack-brand">SAP</h2>
                  <span class="stack-bottom">S/4HANA</span>
                </div>
                <div class="stack-art stack-wire-grid" aria-hidden="true"><div></div><div></div><div></div><div></div><div></div><div></div></div>
              </article>
              <article class="portal-stack-card card-odoo" data-testid="platform-card-odoo">
                <div class="stack-card-content">
                  <div class="stack-meta"><span>01 / ERP</span><span class="stack-available">{tr('AVAILABLE', 'DISPONIBLE')}</span></div>
                  <h2 class="stack-brand">Odoo</h2>
                  <span class="stack-bottom">{tr('Functional + coding', 'Fonctionnel + développement')}</span>
                </div>
                <div class="stack-art stack-odoo-art" aria-hidden="true"><svg viewBox="0 0 150 96" fill="none"><path d="M22 50h28m16 0h21m15 0h26M58 43V25m38 34v18" stroke="currentColor" stroke-width="1.8" stroke-dasharray="3 3"/><rect x="3" y="39" width="24" height="24" rx="5" fill="currentColor" opacity=".7"/><rect x="48" y="39" width="24" height="24" rx="5" fill="currentColor" opacity=".9"/><rect x="88" y="39" width="24" height="24" rx="5" fill="currentColor" opacity=".75"/><rect x="123" y="39" width="24" height="24" rx="5" stroke="currentColor" stroke-width="2"/><rect x="48" y="4" width="24" height="24" rx="5" stroke="currentColor" stroke-width="2"/><rect x="88" y="72" width="24" height="20" rx="5" fill="currentColor" opacity=".55"/><path d="m9 51 5 5 8-10m33 5 4 4 8-10m28 6 4 4 8-10" stroke="#392646" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
              </article>
            </div>
          </div>
        </div>
      </section>
    {:else if view === 'progress'}
      <div class="portal-page-heading"><p class="portal-kicker">{tr('YOUR LEARNING JOURNEY', 'VOTRE PARCOURS')}</p><h1>{tr('My progress', 'Ma progression')}</h1><p>{tr('Track your completed functional missions independently of the ERP workspaces.', 'Suivez vos missions fonctionnelles terminées indépendamment des espaces ERP.')}</p></div>
      {#if storageError}<p role="alert" class="portal-alert">{storageError}</p>{/if}
      <section class="portal-progress-overview">
        <div class="portal-progress-summary"><span class="portal-stat-mark">odoo</span><div><span class="portal-label">{tr('ODOO LEARNING PATH', 'PARCOURS ODOO')}</span><h2>{tr('Functional missions', 'Missions fonctionnelles')}</h2><p>{tr('Complete each module, then practise the full business pipeline.', 'Terminez chaque module, puis pratiquez le processus métier complet.')}</p></div></div>
        {#if loaded}<div class="portal-progress-meter"><strong>{percentage}%</strong><span>{progress.completed}/{progress.total} {tr('completed', 'terminées')}</span><progress aria-label={tr('Overall progress', 'Progression globale')} value={progress.completed} max={progress.total || 1}></progress></div>
        {:else}<p role="status">{tr('Loading progress…', 'Chargement de la progression…')}</p>{/if}
        <button class="portal-dark-primary" onclick={() => onResume ? onResume() : onNavigate('odoo')} disabled={!loaded}>{tr('Continue learning', 'Continuer à apprendre')} <span aria-hidden="true">→</span></button>
      </section>
      <section class="portal-progress-modules">
        <div class="portal-section-head"><div><h2>{tr('Module breakdown', 'Progression par module')}</h2><p>{tr('Each completed mission counts once, across guided and challenge modes.', 'Chaque mission terminée compte une fois, en mode guidé ou défi.')}</p></div></div>
        <div class="portal-module-list">
          {#each progress.modules as module, index}
            <div class="portal-module-row"><span class="portal-module-index">{String(index + 1).padStart(2, '0')}</span><div><strong>{moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label}</strong><span>{module.completed}/{module.total} {tr('missions complete', 'missions terminées')}</span></div><progress aria-label={moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label} value={module.completed} max={module.total || 1}></progress><span class="portal-module-fraction">{module.total ? Math.round(module.completed * 100 / module.total) : 0}%</span></div>
          {/each}
        </div>
      </section>
      {#if codingProgress}
        <section data-testid="portal-coding-progress" class="portal-progress-overview portal-coding-overview">
          <div class="portal-progress-summary"><span class="portal-stat-mark portal-code-mark" aria-hidden="true">&lt;/&gt;</span><div><span class="portal-label">{tr('ODOO DEVELOPMENT','DÉVELOPPEMENT ODOO')}</span><h2>{tr('Coding tickets','Tickets de développement')}</h2><p>{tr('Fix and test business rules in an isolated simulation.','Corrigez et testez des règles métier dans une simulation indépendante.')}</p></div></div>
          <div class="portal-progress-meter"><strong>{codingPercentage}%</strong><span>{codingProgress.completed}/{codingProgress.total} {tr('completed','terminés')}</span><progress aria-label={tr('Coding progress','Progression du développement')} value={codingProgress.completed} max={codingProgress.total||1}></progress></div>
          <button class="portal-dark-primary" onclick={()=>onCoding?onCoding():onNavigate('odoo')}>{tr('Continue coding','Continuer le développement')} <span aria-hidden="true">→</span></button>
        </section>
      {/if}
      <section class="portal-roadmap-progress">
        {#each platforms.filter(platform => !platform.available) as platform}
          <article class="portal-roadmap-item"><span class="portal-platform-mark platform-{platform.id}" style:--platform-color={platform.color}>{platform.short}</span><div><strong>{platform.name}</strong><span>{tr('No missions yet', 'Aucune mission pour le moment')}</span></div><span class="portal-status">{tr('Coming soon', 'À venir')}</span></article>
        {/each}
      </section>
      {#if progressDetails}<div class="portal-progress-detail">{@render progressDetails()}</div>{/if}
    {:else}
      <div class="portal-page-heading guide-page-head"><p class="portal-kicker">{tr('QUICK WALKTHROUGH', 'PRISE EN MAIN')}</p><h1>{tr('Your guide to ERP Lab', 'Votre guide ERP Lab')}</h1><p>{tr('Choose a topic and learn what the highlighted control does.', 'Choisissez un sujet et découvrez à quoi sert la commande mise en évidence.')}</p></div>
      <div class="portal-guide-layout">
        <aside class="portal-guide-sidebar">
          <h2>{tr('Topics', 'Sujets')}</h2>
          <label class="guide-mobile-selector">{tr('Choose a topic','Choisir un sujet')}
            <select value={currentTopic.brick.id} aria-label={tr('Guide topic','Sujet du guide')} onchange={e=>selectTopic(e.currentTarget.value)}>
              {#each guideGroups as group}
                <optgroup label={pick(group.title)}>{#each group.bricks as brick}<option value={brick.id}>{pick(brick.title)}</option>{/each}</optgroup>
              {/each}
            </select>
          </label>
          <nav class="guide-topic-nav" aria-label={tr('Guide topics', 'Sujets du guide')}>
            {#each guideGroups as group}
              <section data-testid={'guide-section-'+group.id} class="guide-topic-group">
                <h3>{pick(group.title)}</h3>
                {#each group.bricks as brick}
                  <button data-testid={'guide-brick-'+brick.id} class={currentTopic.brick.id===brick.id?'selected':''} aria-current={currentTopic.brick.id===brick.id?'step':undefined} onclick={()=>selectTopic(brick.id)}>{pick(brick.title)}</button>
                {/each}
              </section>
            {/each}
          </nav>
        </aside>
        <section class="guide-lesson-panel" aria-label={tr('Current guide topic','Sujet actuel du guide')}>
          <div id="current-guide-heading" class="guide-lesson-heading">
            <span class="guide-lesson-label">{pick(currentTopic.group.title)}</span>
            <span class="guide-counter">{String(topicIndex+1).padStart(2,'0')} / {String(guideTopics.length).padStart(2,'0')}</span>
            <h2 data-testid="guide-current-topic" aria-live="polite">{pick(currentTopic.brick.title)}</h2>
          </div>
          <GuidePreview scene={currentTopic.brick.scene} {language} index={topicIndex}/>
          <div class="guide-lesson-navigation">
            <button class="guide-step-button" data-testid="guide-prev" disabled={topicIndex===0} onclick={()=>setTopic(topicIndex-1)}>← {tr('Previous','Précédent')}</button>
            <progress aria-label={tr('Guide position','Position dans le guide')} max={guideTopics.length} value={topicIndex+1}></progress>
            <button class="guide-step-button guide-next" data-testid="guide-next" disabled={topicIndex===guideTopics.length-1} onclick={()=>setTopic(topicIndex+1)}>{tr('Next','Suivant')} →</button>
          </div>
        </section>
      </div>
    {/if}
  </main>
  {#if view!=='home'}<footer class="portal-footer"><div><strong>ERP Lab</strong><p>{tr('Independent educational simulation. No vendor affiliation.', 'Simulation pédagogique indépendante. Sans affiliation aux éditeurs.')}</p></div><span>{tr('Local progress · No account required', 'Progression locale · Aucun compte requis')}</span></footer>{/if}
</div>
