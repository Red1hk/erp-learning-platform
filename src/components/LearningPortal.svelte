<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  import GuidePreview from './GuidePreview.svelte'
  import PlatformCardArt from './PlatformCardArt.svelte'
  import { guideGroups, type PortalLanguage, type PortalView, type Translation } from '../content/portal-guide'
  import '../portal.css'

  type Theme = 'light' | 'dark'
  type ModuleProgress = { id: string; label: string; completed: number; total: number }
  type Progress = { completed: number; total: number; modules: ModuleProgress[] }
  type VendorProgress = {functional:{completed:number;total:number};coding:{completed:number;total:number}}
  type Props = {
    view: 'home' | 'platforms' | 'progress' | 'guide'
    language: PortalLanguage
    theme: Theme
    onNavigate: (view: PortalView) => void
    onLanguageChange: (language: PortalLanguage) => void
    onThemeChange: (theme: Theme) => void
    onReplayTour?: () => void
    progress: Progress
    onResume?: () => void
    codingProgress?: { completed: number; total: number }
    versionProgress?: { completed: number; total: number }
    sapProgress?: VendorProgress
    salesforceProgress?: VendorProgress
    vendorStorageError?: boolean
    guideReturn?: 'sap' | 'salesforce' | null
    premiumEnabled?: boolean
    onCoding?: () => void
    progressDetails?: Snippet
    transferDetails?: Snippet
    storageError?: string
    loaded?: boolean
  }

  let { view, language, theme, onNavigate, onLanguageChange, onThemeChange, onReplayTour, progress, onResume, codingProgress, versionProgress, sapProgress, salesforceProgress, vendorStorageError=false, guideReturn=null, premiumEnabled=false, onCoding, progressDetails, transferDetails, storageError, loaded = true }: Props = $props()
  const tr = (en: string, fr: string) => language === 'fr' ? fr : en
  const pick = (value: Translation) => value[language]
  const t = (en: string, fr: string): Translation => ({ en, fr })
  const slides = [
    { eyebrow: t('LEARN THROUGH PRACTICE', 'APPRENDRE PAR LA PRATIQUE'), title: t('Welcome to ERP Learning Lab.', 'Bienvenue dans ERP Learning Lab.'), copy: t('Learn business operations and development by practising in a realistic ERP simulation.', 'Apprenez les processus métier et le développement dans une simulation ERP réaliste.') },
    { eyebrow: t('BUILD YOUR CONFIDENCE', 'GAGNER EN AUTONOMIE'), title: t('Don’t just read. Do it.', 'Ne lisez pas seulement. Pratiquez.'), copy: t('Take on practical business missions and see how each decision changes the record.', 'Résolvez des missions métier et observez l’effet de chaque décision.') },
    { eyebrow: t('ONE LEARNING JOURNEY', 'UN PARCOURS DE FORMATION'), title: t('Different platforms. One goal.', 'Plusieurs plateformes. Un objectif.'), copy: t('Explore Odoo, SAP S/4HANA and Salesforce Sales Cloud at your own pace.', 'Explorez Odoo, SAP S/4HANA et Salesforce Sales Cloud à votre rythme.') }
  ]
  const platforms = [
    { id: 'odoo', name: 'Odoo', category: t('Integrated business suite', 'Suite de gestion intégrée'), description: t('Sales, purchases, inventory, production and accounting. Extend business rules in Python.', 'Ventes, achats, stocks, production et comptabilité. Étendez les règles métier en Python.'), language: 'Python' },
    { id: 'sap', name: 'SAP S/4HANA', category: t('Procurement · Inventory · Finance', 'Achats · Stocks · Finance'), description: t('Navigate a Fiori-inspired workspace, follow linked procurement documents and practise small ABAP rules.', 'Naviguez dans un espace inspiré de Fiori, suivez les documents d’achat liés et pratiquez de petites règles ABAP.'), language: 'ABAP' },
    { id: 'salesforce', name: 'Salesforce Sales Cloud', category: t('Sales CRM', 'CRM commercial'), description: t('Qualify and convert leads, manage opportunities and practise focused Apex and SOQL exercises.', 'Qualifiez et convertissez des pistes, gérez les opportunités et pratiquez Apex et SOQL.'), language: 'Apex · SOQL' }
  ] as const
  let platformProgress=$derived({
    odoo:{functional:{completed:progress.completed,total:progress.total},coding:codingProgress??{completed:0,total:0}},
    sap:sapProgress??{functional:{completed:0,total:0},coding:{completed:0,total:0}},
    salesforce:salesforceProgress??{functional:{completed:0,total:0},coding:{completed:0,total:0}},
  })
  const moduleNames: Record<string, Translation> = {
    crm: t('CRM', 'CRM'), sales: t('Sales', 'Ventes'), purchase: t('Purchase', 'Achats'), inventory: t('Inventory', 'Inventaire'), accounting: t('Accounting', 'Comptabilité'), contacts:t('Contacts','Contacts'), project:t('Project','Projet'), manufacturing:t('Manufacturing','Production'), quality:t('Quality','Qualité'), maintenance:t('Maintenance','Maintenance'), capstone: t('Integrated assessment', 'Évaluation intégrée')
  }
  let slide = $state(0)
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


  $effect(() => {
    if (view === 'guide') {
      if(guideReturn){
        const index=guideTopics.findIndex(({group})=>group.id===guideReturn+'-learning')
        if(index>=0)topicIndex=index
      }
      requestAnimationFrame(() => window.scrollTo({top:0,behavior:'instant'}))
    }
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
        <button data-testid="portal-nav-platforms" class={view==='platforms'?'active':''} aria-current={view==='platforms'?'page':undefined} onclick={() => onNavigate('platforms')}>{tr('Platforms','Plateformes')}</button>
        <button data-testid="portal-nav-progress" class={view === 'progress' ? 'active' : ''} aria-current={view === 'progress' ? 'page' : undefined} onclick={() => onNavigate('progress')}>{tr('My progress', 'Ma progression')}</button>
        <button data-testid="portal-nav-guide" class={view === 'guide' ? 'active' : ''} aria-current={view === 'guide' ? 'page' : undefined} onclick={() => onNavigate('guide')}>{tr('Guide', 'Guide')}</button>
        {#if premiumEnabled}<button data-testid="portal-nav-premium" class="premium-nav-link" onclick={()=>onNavigate('premium')}>{tr('Premium','Premium')}</button>{/if}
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
        {#if onReplayTour}<button data-testid="replay-tour" class="portal-icon-button" onclick={onReplayTour} aria-label={tr('Replay page tour','Revoir la visite de la page')} title={tr('Page tour','Visite de la page')}><Icon name="light" size={19}/></button>{/if}
      </div>
    </div>
  </header>

  <main class={['portal-content',view==='home'&&'portal-home-main']} id="portal-main" tabindex="-1">
    {#if view === 'home'}
      <section class="portal-hero" aria-roledescription="carousel" aria-label={tr('Welcome to ERP Learning Lab', 'Bienvenue dans ERP Learning Lab')}>
        <div class="portal-hero-inner">
          <div class="portal-hero-copy">
            <p class="portal-overline"><span></span>{pick(showcase.eyebrow)}</p>
            <div aria-live="polite">
              {#key slide}<div class="portal-slide" data-testid="carousel-active-platform"><h1>{pick(showcase.title)}</h1><p>{pick(showcase.copy)}</p></div>{/key}
            </div>
            <div class="portal-hero-actions">
              <button data-testid="portal-nav-odoo" class="portal-primary" onclick={() => onNavigate('platforms')}>{tr('Start learning', 'Commencer à apprendre')} <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button>
            </div>
            <div class="portal-carousel">
              <button data-testid="carousel-prev" class="portal-carousel-arrow" onclick={() => chooseSlide(slide - 1)} aria-label={tr('Previous slide', 'Diapositive précédente')}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg></button>
              <div class="portal-carousel-dots" role="group" aria-label={tr('Slides', 'Diapositives')}>
                {#each slides as item, index}<button class={index === slide ? 'active' : ''} aria-label={pick(item.title)} aria-pressed={index === slide} onclick={() => chooseSlide(index)}></button>{/each}
              </div>
              <button data-testid="carousel-next" class="portal-carousel-arrow" onclick={() => chooseSlide(slide + 1)} aria-label={tr('Next slide', 'Diapositive suivante')}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10 6 6 6-6 6"/></svg></button>
            </div>
          </div>
          <div class="portal-card-stage" role="group" aria-label={tr('Available platforms', 'Plateformes disponibles')}>
            <div class="portal-card-glow" aria-hidden="true"></div>
            <div class="portal-stack">
              <article class="portal-stack-card card-odoo" data-testid="platform-card-odoo">
                <div class="stack-card-content">
                  <h2 class="stack-brand">Odoo</h2>
                  <span class="stack-bottom">{tr('Functional + coding', 'Fonctionnel + code')}</span>
                  <span class="stack-status stack-available">{tr('Available', 'Disponible')}</span>
                </div>
                <div class="stack-art" aria-hidden="true" data-testid="odoo-hero-artifact"><PlatformCardArt platform="odoo" {language}/></div>
              </article>
              <article class="portal-stack-card card-sap" data-testid="platform-card-sap">
                <div class="stack-card-content">
                  <h2 class="stack-brand">SAP</h2>
                  <span class="stack-bottom">S/4HANA</span>
                  <span class="stack-status stack-available">{tr('Available', 'Disponible')}</span>
                </div>
                <div class="stack-art" aria-hidden="true" data-testid="sap-hero-artifact"><PlatformCardArt platform="sap" {language}/></div>
              </article>
              <article class="portal-stack-card card-salesforce" data-testid="platform-card-salesforce">
                <div class="stack-card-content">
                  <h2 class="stack-brand">Salesforce</h2>
                  <span class="stack-bottom">Sales Cloud</span>
                  <span class="stack-status stack-available">{tr('Available', 'Disponible')}</span>
                </div>
                <div class="stack-art" aria-hidden="true" data-testid="salesforce-hero-artifact"><PlatformCardArt platform="salesforce" {language}/></div>
              </article>
            </div>
          </div>
        </div>
      </section>
    {:else if view === 'platforms'}
      <div class="portal-page-heading platform-page-heading">
        <p class="portal-kicker">{tr('CHOOSE YOUR WORKSPACE','CHOISISSEZ VOTRE ESPACE')}</p>
        <h1>{tr('Which platform will you learn?','Quelle plateforme souhaitez-vous apprendre ?')}</h1>
        <p>{tr('Learn the real workflows through focused, independent training environments. No account or installation needed.','Apprenez les processus métier dans des environnements pédagogiques indépendants. Aucun compte ni installation nécessaire.')}</p>
      </div>
      <section class="platform-selection" aria-label={tr('Available learning platforms','Plateformes de formation disponibles')}>
        {#each platforms as platform}
          <article class={['platform-selection-card','selection-'+platform.id]} data-testid={'platform-choice-'+platform.id}>
            <div class="platform-selection-visual">
              <div class="platform-selection-visual-copy"><span>{platform.id==='salesforce'?'CRM':tr('ERP','ERP')}</span><strong>{platform.id==='salesforce'?'Sales Cloud':platform.id==='sap'?'S/4HANA':'Odoo'}</strong></div>
              <div class="platform-selection-art"><PlatformCardArt platform={platform.id} {language}/></div>
            </div>
            <div class="platform-selection-body">
              <div class="platform-selection-title"><h2>{platform.name}</h2><span class="portal-status available"><span aria-hidden="true"></span>{tr('Available','Disponible')}</span></div>
              <p class="platform-selection-category">{pick(platform.category)}</p>
              <p class="platform-selection-description">{pick(platform.description)}</p>
              <div class="platform-selection-progress">
                <div><span><Icon name="layers" size={16}/>{tr('Functional','Fonctionnel')}</span><strong>{platformProgress[platform.id].functional.completed}/{platformProgress[platform.id].functional.total}</strong><progress aria-label={platform.name+' '+tr('functional','fonctionnel')} value={platformProgress[platform.id].functional.completed} max={platformProgress[platform.id].functional.total||1}></progress></div>
                <div><span><Icon name="code" size={16}/>{platform.language}</span><strong>{platformProgress[platform.id].coding.completed}/{platformProgress[platform.id].coding.total}</strong><progress aria-label={platform.name+' '+tr('coding','développement')} value={platformProgress[platform.id].coding.completed} max={platformProgress[platform.id].coding.total||1}></progress></div>
              </div>
              <button class="platform-open portal-dark-primary" data-testid={'choose-platform-'+platform.id} onclick={()=>onNavigate(platform.id)}>{tr('Open workspace','Ouvrir le parcours')} <Icon name="arrow" size={18}/></button>
            </div>
          </article>
        {/each}
      </section>
      <p class="platform-learning-note"><Icon name="light" size={18}/>{tr('Practice the interface and business logic, not the entire product. These are independent, simplified simulations.','Familiarisez-vous avec l’interface et la logique métier, pas avec l’intégralité du produit. Ce sont des simulations indépendantes et simplifiées.')}</p>
    {:else if view === 'progress'}
      <div class="portal-page-heading"><p class="portal-kicker">{tr('YOUR LEARNING JOURNEY', 'VOTRE PARCOURS')}</p><h1>{tr('My progress', 'Ma progression')}</h1><p>{tr('Track your practice across the three platforms. Every learning path has independent progress.', 'Suivez votre pratique sur les trois plateformes. Chaque parcours possède sa propre progression.')}</p></div>
      {#if storageError}<p role="alert" class="portal-alert">{storageError}</p>{/if}
      <section class="portal-progress-overview">
        <div class="portal-progress-summary"><span class="portal-stat-mark">odoo</span><div><span class="portal-label">{tr('ODOO LEARNING PATH', 'PARCOURS ODOO')}</span><h2>{tr('Functional missions', 'Missions fonctionnelles')}</h2><p>{tr('Complete modules and apply your skills in integrated business cases.', 'Terminez les modules et appliquez vos acquis aux cas intégrés.')}</p></div></div>
        {#if loaded}<div class="portal-progress-meter"><strong>{percentage}%</strong><span>{progress.completed}/{progress.total} {tr('completed', 'terminées')}</span><progress aria-label={tr('Overall progress', 'Progression globale')} value={progress.completed} max={progress.total || 1}></progress></div>
        {:else}<p role="status">{tr('Loading progress…', 'Chargement de la progression…')}</p>{/if}
        <button class="portal-dark-primary" onclick={() => onResume ? onResume() : onNavigate('odoo')} disabled={!loaded}>{tr('Continue learning', 'Continuer à apprendre')} <span aria-hidden="true">→</span></button>
      </section>
      {#if codingProgress}
        <section data-testid="portal-coding-progress" class="portal-progress-overview portal-coding-overview">
          <div class="portal-progress-summary"><span class="portal-stat-mark portal-code-mark" aria-hidden="true">&lt;/&gt;</span><div><span class="portal-label">{tr('ODOO DEVELOPMENT','DÉVELOPPEMENT ODOO')}</span><h2>{tr('Coding tickets','Tickets de développement')}</h2><p>{tr('Fix and test business rules in an isolated simulation.','Corrigez et testez des règles métier dans une simulation indépendante.')}</p></div></div>
          <div class="portal-progress-meter"><strong>{codingPercentage}%</strong><span>{codingProgress.completed}/{codingProgress.total} {tr('completed','terminés')}</span><progress aria-label={tr('Coding progress','Progression du développement')} value={codingProgress.completed} max={codingProgress.total||1}></progress></div>
          <button class="portal-dark-primary" onclick={()=>onCoding?onCoding():onNavigate('odoo')}>{tr('Continue coding','Continuer le développement')} <span aria-hidden="true">→</span></button>
        </section>
      {/if}
      {#if transferDetails}<div class="portal-progress-transfer">{@render transferDetails()}</div>{/if}
      {#if versionProgress}
        <section class="portal-progress-overview portal-version-overview" data-testid="portal-version-progress">
          <div class="portal-progress-summary"><span class="portal-stat-mark" aria-hidden="true">17–20</span><div><span class="portal-label">{tr('ODOO VERSIONS','VERSIONS ODOO')}</span><h2>{tr('Version-specific practice','Pratique par version')}</h2><p>{tr('Each distinct variant counts once. Completion is stored locally, separately from the functional backup.','Chaque variante distincte compte une fois. La réussite est stockée localement, en dehors de la sauvegarde fonctionnelle.')}</p></div></div>
          <div class="portal-progress-meter"><strong>{Math.round(100*versionProgress.completed/Math.max(1,versionProgress.total))}%</strong><span>{versionProgress.completed}/{versionProgress.total} {tr('completed','terminés')}</span><progress aria-label={tr('Version exercise progress','Progression par version')} value={versionProgress.completed} max={Math.max(1,versionProgress.total)}></progress></div>
          <button class="portal-dark-primary" onclick={()=>onNavigate('odoo')}>{tr('Browse versions','Parcourir les versions')} <span aria-hidden="true">→</span></button>
        </section>
      {/if}
      {#if vendorStorageError}<p role="status" class="portal-alert">{tr('SAP and Salesforce completion is saved for this session only; local storage is unavailable.','La réussite SAP et Salesforce reste disponible pour cette session uniquement ; le stockage local est indisponible.')}</p>{/if}
      {#each [{id:'sap',name:'SAP S/4HANA',data:sapProgress},{id:'salesforce',name:'Salesforce Sales Cloud',data:salesforceProgress}] as vendor}
        {#if vendor.data}
          <section data-testid={'portal-'+vendor.id+'-progress'} class="vendor-progress-card">
            <div class="vendor-progress-heading"><span class={'vendor-progress-symbol symbol-'+vendor.id}><Icon name={vendor.id==='sap'?'box':'user'} size={22}/></span><div><span class="portal-label">{tr('INDEPENDENT LEARNING PATH','PARCOURS INDÉPENDANT')}</span><h2>{vendor.name}</h2></div><button class="portal-dark-primary" onclick={()=>onNavigate(vendor.id as 'sap'|'salesforce')}>{tr('Continue','Continuer')} <Icon name="arrow" size={16}/></button></div>
            <div class="vendor-progress-meters">
              <div><span>{tr('Functional','Fonctionnel')} · {vendor.data.functional.completed}/{vendor.data.functional.total}</span><progress aria-label={vendor.name+' '+tr('functional progress','progression fonctionnelle')} value={vendor.data.functional.completed} max={vendor.data.functional.total||1}></progress></div>
              <div><span>{tr('Coding','Développement')} · {vendor.data.coding.completed}/{vendor.data.coding.total}</span><progress aria-label={vendor.name+' '+tr('coding progress','progression développement')} value={vendor.data.coding.completed} max={vendor.data.coding.total||1}></progress></div>
            </div>
            <small>{tr('Completion is stored locally and not included in Odoo functional backup.','La réussite reste locale et ne fait pas partie de la sauvegarde fonctionnelle Odoo.')}</small>
          </section>
        {/if}
      {/each}
      <section class="portal-progress-modules">
        <div class="portal-section-head"><div><h2>{tr('Odoo module breakdown', 'Progression Odoo par module')}</h2><p>{tr('Each completed mission counts once, across guided and challenge modes.', 'Chaque mission terminée compte une fois, en mode guidé ou défi.')}</p></div></div>
        <div class="portal-module-list">
          {#each progress.modules as module}
            <div class="portal-module-row"><div><strong>{moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label}</strong><span>{module.completed}/{module.total} {tr('missions complete', 'missions terminées')}</span></div><progress aria-label={moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label} value={module.completed} max={module.total || 1}></progress><span class="portal-module-fraction">{module.total ? Math.round(module.completed * 100 / module.total) : 0}%</span></div>
          {/each}
        </div>
      </section>
      {#if progressDetails}<div class="portal-progress-detail">{@render progressDetails()}</div>{/if}
    {:else}
      <div class="portal-page-heading guide-page-head">{#if guideReturn}<div class="guide-return-banner"><button class="guide-step-button" data-testid="guide-return-vendor" onclick={()=>{if(guideReturn)onNavigate(guideReturn)}}><Icon name="back" size={16}/> {tr('Return to your '+(guideReturn==='sap'?'SAP':'Salesforce')+' practice','Revenir à votre pratique '+(guideReturn==='sap'?'SAP':'Salesforce'))}</button><span>{tr('Your current exercise is kept while you read this guide.','Votre exercice actuel est conservé pendant la consultation du guide.')}</span></div>{/if}<p class="portal-kicker">{tr('QUICK WALKTHROUGH', 'PRISE EN MAIN')}</p><h1>{tr('Your guide to ERP Lab', 'Votre guide ERP Lab')}</h1><p>{tr('Choose a topic and learn what the highlighted control does.', 'Choisissez un sujet et découvrez à quoi sert la commande mise en évidence.')}</p>{#if onReplayTour}<button class="guide-step-button" data-testid="guide-replay-tour" onclick={onReplayTour}><Icon name="light" size={16}/> {tr('Replay this page tour','Revoir la visite de cette page')}</button>{/if}</div>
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
                <h3>{pick(group.title)} <span>{group.bricks.length}</span></h3>
                {#each group.bricks as brick}
                  <button data-testid={'guide-brick-'+brick.id} class={currentTopic.brick.id===brick.id?'selected':''} aria-current={currentTopic.brick.id===brick.id?'step':undefined} onclick={()=>selectTopic(brick.id)}><span class="guide-topic-bullet" aria-hidden="true"></span>{pick(brick.title)}</button>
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
            <p class="guide-topic-description">{pick(currentTopic.brick.description)}</p>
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
