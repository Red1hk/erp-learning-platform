<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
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
    progressDetails?: Snippet
    storageError?: string
    loaded?: boolean
  }

  let { view, language, theme, onNavigate, onLanguageChange, onThemeChange, progress, onResume, progressDetails, storageError, loaded = true }: Props = $props()
  const tr = (en: string, fr: string) => language === 'fr' ? fr : en
  const pick = (value: Translation) => value[language]
  const t = (en: string, fr: string): Translation => ({ en, fr })
  const slides = [
    { eyebrow: t('LEARN THROUGH PRACTICE', 'APPRENDRE PAR LA PRATIQUE'), title: t('Welcome to ERP Learning Lab.', 'Bienvenue dans ERP Learning Lab.'), copy: t('Understand how businesses work, one realistic mission at a time. Start with Odoo and build skills that carry across enterprise platforms.', 'Comprenez le fonctionnement d’une entreprise à travers des missions réalistes. Commencez par Odoo et développez des compétences transférables entre plateformes.') },
    { eyebrow: t('BUILD YOUR CONFIDENCE', 'GAGNER EN AUTONOMIE'), title: t('Don’t just read. Do it.', 'Ne lisez pas seulement. Pratiquez.'), copy: t('Prepare quotations, reserve stock, manage purchases and register payments. Learn inside a realistic workspace with guidance when you need it.', 'Préparez des devis, réservez du stock, gérez les achats et enregistrez les règlements. Apprenez dans un espace réaliste avec des étapes claires.') },
    { eyebrow: t('ONE LEARNING JOURNEY', 'UN PARCOURS DE FORMATION'), title: t('Different platforms. One goal.', 'Plusieurs plateformes. Un objectif.'), copy: t('Learn the business logic first and discover distinct enterprise interfaces as the library grows. Odoo is ready; SAP and Salesforce are planned.', 'Apprenez les processus métier, puis découvrez différentes interfaces à mesure que la bibliothèque grandit. Odoo est prêt ; SAP et Salesforce sont prévus.') }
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
  const jumpGuide = (id: string) => { const el = document.getElementById('portal-guide-' + id); el?.focus({ preventScroll: true }); el?.scrollIntoView({ block: 'start', behavior: 'instant' }) }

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

  <main class="portal-content" id="portal-main" tabindex="-1">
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
              <button data-testid="portal-nav-odoo" class="portal-primary" onclick={() => onNavigate('odoo')}>{tr('Explore Odoo', 'Découvrir Odoo')} <span aria-hidden="true">↗</span></button>
              <button class="portal-secondary" onclick={() => onNavigate('guide')}>{tr('How it works', 'Comment ça marche')}</button>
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
          <div class="portal-card-stage" aria-hidden="true">
            <div class="portal-orbit orbit-one"></div><div class="portal-orbit orbit-two"></div><div class="portal-cross cross-one">+</div><div class="portal-cross cross-two">+</div>
            <div class="portal-stack">
              <div class="portal-stack-card card-salesforce">
                <div class="stack-meta"><span>03 / CRM</span><span>{tr('PLANNED', 'PRÉVU')}</span></div>
                <div class="stack-brand">Salesforce</div>
                <div class="stack-wire stack-wire-crm"><div></div><div></div><div></div></div>
                <span class="stack-bottom">Sales Cloud</span>
              </div>
              <div class="portal-stack-card card-sap">
                <div class="stack-meta"><span>02 / ERP</span><span>{tr('PLANNED', 'PRÉVU')}</span></div>
                <div class="stack-brand">SAP</div>
                <div class="stack-wire stack-wire-grid"><div></div><div></div><div></div><div></div></div>
                <span class="stack-bottom">S/4HANA</span>
              </div>
              <div class="portal-stack-card card-odoo">
                <div class="stack-meta"><span>01 / ERP</span><span class="stack-available">{tr('LIVE', 'ACTIF')}</span></div>
                <div class="stack-brand">odoo</div>
                <div class="stack-wire stack-wire-flow">
                  {#each (language === 'fr' ? ['CRM','VTE','ACH','STK','CPT'] : ['CRM','SALE','PO','WH','ACC']) as short, index}<div><span>{index + 1}</span><small>{short}</small></div>{/each}
                </div>
                <div class="stack-foot"><span>{tr('FUNCTIONAL TRACK', 'PARCOURS FONCTIONNEL')}</span><span>{progress.total} {tr('missions', 'missions')}</span></div>
              </div>
            </div>
            <span class="portal-stage-caption">{tr('THREE PLATFORMS · DISTINCT WORKSPACES', 'TROIS PLATEFORMES · ESPACES DISTINCTS')}</span>
          </div>
        </div>
      </section>
      <section class="portal-platform-section">
        <div class="portal-section-head"><div><p class="portal-kicker">01 — {tr('THE LIBRARY', 'LA BIBLIOTHÈQUE')}</p><h2>{tr('Choose your platform', 'Choisissez votre plateforme')}</h2><p>{tr('Each has its own learning path and workspace.', 'Chacune dispose de son propre parcours et espace de travail.')}</p></div><span class="portal-count">{tr('1 available', '1 disponible')} · {tr('2 planned', '2 prévues')}</span></div>
        <div class="portal-platform-grid">
          {#each platforms as platform}
            <article data-testid={'platform-card-' + platform.id} class="portal-platform-card platform-{platform.id}">
              <div class="portal-platform-head"><span class="portal-platform-mark" style:--platform-color={platform.color}>{platform.short}</span><span class={["portal-status", platform.available && "available"]}><span></span>{platform.available ? tr('Available', 'Disponible') : tr('Coming soon', 'À venir')}</span></div>
              <div><h3>{platform.name}</h3><p class="portal-platform-category">{pick(platform.category)}</p><p class="portal-platform-description">{pick(platform.description)}</p></div>
              {#if platform.available}<div class="portal-platform-foot"><span>{progress.total} {tr('missions', 'missions')} · 5 {tr('modules', 'modules')}</span><button onclick={() => onNavigate('odoo')}>{tr('Open course', 'Ouvrir le cours')} <span aria-hidden="true">→</span></button></div>
              {:else}<div class="portal-platform-foot planned-foot"><span>{tr('In the roadmap', 'Au programme')}</span><span aria-hidden="true">—</span></div>{/if}
            </article>
          {/each}
        </div>
      </section>
      <section class="portal-how">
        <div><p class="portal-kicker">02 — {tr('YOUR LEARNING LOOP', 'VOTRE PARCOURS')}</p><h2>{tr('Learn by solving a business request.', 'Apprenez en résolvant un problème métier.')}</h2></div>
        <div class="portal-loop">
          <div><span>01</span><strong>{tr('Read the request', 'Lire l’énoncé')}</strong><p>{tr('Start from a realistic business situation.', 'Partez d’une situation professionnelle réaliste.')}</p></div>
          <div><span>02</span><strong>{tr('Practise in the ERP', 'Pratiquer dans l’ERP')}</strong><p>{tr('Make decisions in the simulated workspace.', 'Prenez des décisions dans l’espace simulé.')}</p></div>
          <div><span>03</span><strong>{tr('Check your results', 'Vérifier ses résultats')}</strong><p>{tr('Review outcomes, improve and move on.', 'Examinez les résultats, corrigez et poursuivez.')}</p></div>
        </div>
        <button class="portal-text-action" onclick={() => onNavigate('guide')}>{tr('Read the learning guide', 'Lire le guide de formation')} <span aria-hidden="true">→</span></button>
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
      <section class="portal-roadmap-progress">
        {#each platforms.filter(platform => !platform.available) as platform}
          <article class="portal-roadmap-item"><span class="portal-platform-mark platform-{platform.id}" style:--platform-color={platform.color}>{platform.short}</span><div><strong>{platform.name}</strong><span>{tr('No missions yet', 'Aucune mission pour le moment')}</span></div><span class="portal-status">{tr('Coming soon', 'À venir')}</span></article>
        {/each}
      </section>
      {#if progressDetails}<div class="portal-progress-detail">{@render progressDetails()}</div>{/if}
    {:else}
      <div class="portal-page-heading"><p class="portal-kicker">{tr('LEARNING HANDBOOK', 'MANUEL DE FORMATION')}</p><h1>{tr('Your guide to ERP Lab', 'Votre guide ERP Lab')}</h1><p>{tr('A growing handbook for every part of the platform. Open a section to see exactly what to do.', 'Un manuel évolutif pour chaque partie de la plateforme. Ouvrez une rubrique pour savoir quoi faire.')}</p></div>
      <div class="portal-guide-layout">
        <aside class="portal-guide-sidebar"><h2>{tr('On this page', 'Sur cette page')}</h2><nav aria-label={tr('Guide sections', 'Rubriques du guide')}>{#each guideGroups as group, i}<button onclick={() => jumpGuide(group.id)}><span>{String(i + 1).padStart(2,'0')}</span>{pick(group.title)}</button>{/each}</nav><p>{tr('New platform features will receive their own guide entries as they become available.', 'Les nouvelles fonctionnalités auront leurs propres rubriques à mesure de leur disponibilité.')}</p></aside>
        <div class="portal-guide-main">
          {#each guideGroups as group, i}
            <section data-testid={'guide-section-' + group.id} id={'portal-guide-' + group.id} tabindex="-1" class="portal-guide-group">
              <div class="portal-guide-heading"><span>{String(i + 1).padStart(2, '0')}</span><div><h2>{pick(group.title)}</h2><p>{pick(group.intro)}</p></div></div>
              <div class="portal-guide-bricks">
                {#each group.bricks as brick}
                  <details data-testid={'guide-brick-' + brick.id} class="portal-guide-brick">
                    <summary><span><strong>{pick(brick.title)}</strong><small>{pick(brick.description)}</small></span><span class="portal-guide-chevron" aria-hidden="true">+</span></summary>
                    <div class="portal-guide-detail"><ol>{#each brick.steps as step}<li>{pick(step)}</li>{/each}</ol>{#if brick.destination}<button class="portal-text-action" onclick={() => onNavigate(brick.destination!)}>{brick.destination === 'odoo' ? tr('Open Odoo', 'Ouvrir Odoo') : tr('View progress', 'Voir la progression')} <span aria-hidden="true">→</span></button>{/if}</div>
                  </details>
                {/each}
              </div>
            </section>
          {/each}
        </div>
      </div>
    {/if}
  </main>
  <footer class="portal-footer"><div><strong>ERP Lab</strong><p>{tr('Independent educational simulation. No vendor affiliation.', 'Simulation pédagogique indépendante. Sans affiliation aux éditeurs.')}</p></div><span>{tr('Local progress · No account required', 'Progression locale · Aucun compte requis')}</span></footer>
</div>
