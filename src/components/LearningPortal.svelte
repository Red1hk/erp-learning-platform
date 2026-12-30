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
  type Props = {
    view: 'home' | 'progress' | 'guide'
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
    onCoding?: () => void
    progressDetails?: Snippet
    transferDetails?: Snippet
    storageError?: string
    loaded?: boolean
  }

  let { view, language, theme, onNavigate, onLanguageChange, onThemeChange, onReplayTour, progress, onResume, codingProgress, versionProgress, onCoding, progressDetails, transferDetails, storageError, loaded = true }: Props = $props()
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
    if (view === 'guide') requestAnimationFrame(() => window.scrollTo({top:0,behavior:'instant'}))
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
              <button data-testid="portal-nav-odoo" class="portal-primary" onclick={() => onNavigate('odoo')}>{tr('Start learning', 'Commencer à apprendre')} <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button>
            </div>
            <div class="portal-carousel">
              <button data-testid="carousel-prev" class="portal-carousel-arrow" onclick={() => chooseSlide(slide - 1)} aria-label={tr('Previous slide', 'Diapositive précédente')}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg></button>
              <div class="portal-carousel-dots" role="group" aria-label={tr('Slides', 'Diapositives')}>
                {#each slides as item, index}<button class={index === slide ? 'active' : ''} aria-label={pick(item.title)} aria-pressed={index === slide} onclick={() => chooseSlide(index)}></button>{/each}
              </div>
              <button data-testid="carousel-next" class="portal-carousel-arrow" onclick={() => chooseSlide(slide + 1)} aria-label={tr('Next slide', 'Diapositive suivante')}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m10 6 6 6-6 6"/></svg></button>
            </div>
          </div>
          <div class="portal-card-stage" role="group" aria-label={tr('Available platforms and roadmap', 'Plateformes disponibles et à venir')}>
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
                  <span class="stack-status">{tr('Coming soon', 'À venir')}</span>
                </div>
                <div class="stack-art" aria-hidden="true" data-testid="sap-hero-artifact"><PlatformCardArt platform="sap" {language}/></div>
              </article>
              <article class="portal-stack-card card-salesforce" data-testid="platform-card-salesforce">
                <div class="stack-card-content">
                  <h2 class="stack-brand">Salesforce</h2>
                  <span class="stack-bottom">Sales Cloud</span>
                  <span class="stack-status">{tr('Coming soon', 'À venir')}</span>
                </div>
                <div class="stack-art" aria-hidden="true" data-testid="salesforce-hero-artifact"><PlatformCardArt platform="salesforce" {language}/></div>
              </article>
            </div>
          </div>
        </div>
      </section>
    {:else if view === 'progress'}
      <div class="portal-page-heading"><p class="portal-kicker">{tr('YOUR LEARNING JOURNEY', 'VOTRE PARCOURS')}</p><h1>{tr('My progress', 'Ma progression')}</h1><p>{tr('Track your completed functional missions independently of the ERP workspaces.', 'Suivez vos missions fonctionnelles terminées indépendamment des espaces ERP.')}</p></div>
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
      <section class="portal-progress-modules">
        <div class="portal-section-head"><div><h2>{tr('Module breakdown', 'Progression par module')}</h2><p>{tr('Each completed mission counts once, across guided and challenge modes.', 'Chaque mission terminée compte une fois, en mode guidé ou défi.')}</p></div></div>
        <div class="portal-module-list">
          {#each progress.modules as module}
            <div class="portal-module-row"><div><strong>{moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label}</strong><span>{module.completed}/{module.total} {tr('missions complete', 'missions terminées')}</span></div><progress aria-label={moduleNames[module.id] ? pick(moduleNames[module.id]!) : module.label} value={module.completed} max={module.total || 1}></progress><span class="portal-module-fraction">{module.total ? Math.round(module.completed * 100 / module.total) : 0}%</span></div>
          {/each}
        </div>
      </section>
      {#if progressDetails}<div class="portal-progress-detail">{@render progressDetails()}</div>{/if}
    {:else}
      <div class="portal-page-heading guide-page-head"><p class="portal-kicker">{tr('QUICK WALKTHROUGH', 'PRISE EN MAIN')}</p><h1>{tr('Your guide to ERP Lab', 'Votre guide ERP Lab')}</h1><p>{tr('Choose a topic and learn what the highlighted control does.', 'Choisissez un sujet et découvrez à quoi sert la commande mise en évidence.')}</p>{#if onReplayTour}<button class="guide-step-button" data-testid="guide-replay-tour" onclick={onReplayTour}><Icon name="light" size={16}/> {tr('Replay this page tour','Revoir la visite de cette page')}</button>{/if}</div>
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
