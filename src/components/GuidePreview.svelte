<script lang="ts">
  import type { GuideScene, PortalLanguage, Translation } from '../content/portal-guide'
  import Icon from './Icon.svelte'
  import OdooMiniature from './OdooMiniature.svelte'
  import { lessons } from '../content/lessons'
  import { codingTickets } from '../content/coding-tickets'
  let { scene, language, index }: {scene:GuideScene;language:PortalLanguage;index:number} = $props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  const pick=(v:Translation)=>v[language]
  let sceneArea = $derived(pick(scene.area).split(' · '))
  let codeTarget = $derived(scene.target.en === 'Confirm quotation' ? 'record':scene.target.en==='Run tests'?'test':'deploy')
  const apps=[
    {name:'CRM',fr:'CRM',icon:'user',color:'#387d87'},
    {name:'Sales',fr:'Ventes',icon:'file',color:'#aa5d70'},
    {name:'Purchase',fr:'Achats',icon:'wallet',color:'#7a6a9d'},
    {name:'Inventory',fr:'Inventaire',icon:'box',color:'#b37a32'},
    {name:'Accounting',fr:'Comptabilité',icon:'chart',color:'#3d6998'},
    {name:'Contacts',fr:'Contacts',icon:'user',color:'#5b894d'},
    {name:'Project',fr:'Projet',icon:'layers',color:'#4d75a9'}
  ]
</script>

<!-- An explicitly inert, labelled crop of the educational simulator. One focus target + cue. -->
{#snippet focusControl()}
  <span data-testid="guide-highlight" class="guide-highlight"><span class="guide-focus-tag">{String(index+1).padStart(2,'0')}</span>{pick(scene.target)}</span>
{/snippet}
{#snippet focusNote()}
  <div class="guide-callout" data-testid="guide-callout"><p>{pick(scene.message)}</p></div>
{/snippet}
{#snippet focusTarget(kind:'control'|'card'|'navigation'='control')}
  <div class={['guide-target-block','guide-target-'+kind]}>
    {@render focusControl()}
    {@render focusNote()}
  </div>
{/snippet}

{#snippet odooBar(showTarget=false)}
  <div class="guide-mock-odoo-head" data-testid="guide-odoo-bar">
    {#if showTarget}
      {@render focusTarget('navigation')}
    {:else}<span class="guide-app-launcher" aria-hidden="true">▦</span><strong>{sceneArea[0]}</strong>{/if}
    <span class="guide-bar-menu">{sceneArea[1]??tr('Applications','Applications')}</span>
    <span class="guide-bar-right">Atlas Seating <span class="guide-bar-avatar" aria-hidden="true">A</span> {scene.role?pick(scene.role):''}</span>
  </div>
{/snippet}

<div class={['guide-visual','guide-visual-'+scene.layout]} aria-label={tr('Illustrated interface preview. Controls are not active.','Aperçu illustré de l’interface. Les commandes ne sont pas actives.')} data-testid="guide-preview">
  <p class="guide-preview-caption"><Icon name="file" size={16}/> {tr('Interface reference · illustration, not interactive','Repères de l’interface · illustration non interactive')}</p>
  {#if scene.layout==='home'||scene.layout==='preferences'}
    <div class="guide-mock-portal">
      <div class="guide-mock-nav"><b>ERP<span>Lab</span></b><span>{tr('Learn','Apprendre')}</span><span>{tr('Platforms','Plateformes')}</span><span>{tr('My progress','Ma progression')}</span><span>Guide</span>
        {#if scene.layout==='preferences'}{@render focusTarget('navigation')}{:else}<span class="guide-ui-option">EN · ☼</span>{/if}
      </div>
      <div class="guide-mock-home">
        <div><span class="guide-mock-kicker">{tr('LEARN THROUGH PRACTICE','APPRENDRE PAR LA PRATIQUE')}</span><h3>{tr('Welcome to ERP Learning Lab.','Bienvenue dans ERP Learning Lab.')}</h3>
          {#if scene.layout==='home'}{@render focusTarget()}{:else}<span class="guide-ui-button">{tr('Start learning','Commencer à apprendre')}</span>{/if}
        </div>
        <div class="guide-mini-stack" aria-hidden="true"><i>Odoo</i><i>SAP</i><i>Salesforce</i></div>
      </div>
    </div>
  {:else if scene.layout==='vendor'}
    <div class={['guide-vendor-bar','guide-vendor-'+scene.vendor]} data-testid="guide-vendor-bar">
      <strong>{scene.vendor==='sap'?'SAP S/4HANA':'Salesforce'}</strong><span>{sceneArea[1]}</span><small>{tr('Practice','Pratique')}</small>
    </div>
    <div class="guide-mock-content">
      <div class="guide-vendor-nav">{#each (scene.vendor==='sap'?[tr('Procurement','Achats'),tr('Inventory','Stocks'),tr('Finance','Finance')]:[tr('Leads','Pistes'),tr('Accounts','Comptes'),tr('Contacts','Contacts'),tr('Opportunities','Opportunités')]) as label}<span>{label}</span>{/each}</div>
      <div class="guide-mock-subtitle"><h3>{sceneArea[1]}</h3><small>{tr('Illustrative training record','Document pédagogique illustratif')}</small></div>
      <div class="guide-mock-action-row">{@render focusTarget()}{#each scene.actions??[] as action}<span class="guide-ui-option">{pick(action)}</span>{/each}</div>
      <div class="guide-mock-fields" data-testid="guide-record-fields">{#each scene.fields??[] as [label,value]}<div><span>{pick(label)}</span><strong>{pick(value)}</strong></div>{/each}</div>
    </div>
  {:else if scene.layout==='versions'}
    <div class="guide-mock-nav"><b>Odoo</b><span>{tr('Learning paths','Parcours')}</span></div>
    <div class="guide-mock-content">
      <div class="guide-mock-subtitle"><h3>{tr('Choose your learning path','Choisissez votre parcours')}</h3></div>
      {@render focusTarget('navigation')}
      <div class="guide-mock-action-row">{#each ['17.0','18.0','19.0','20.0'] as v}<span class="guide-ui-option">{v}</span>{/each}</div>
      <div class="guide-mock-subtitle"><strong>{tr('Version-specific practice','Pratique par version')}</strong><p>{tr('Documented changes · selected version','Évolutions documentées · version sélectionnée')}</p></div>
      <div class="guide-mock-subtitle"><strong>{tr('Shared core · 17–20','Tronc commun · 17–20')}</strong></div>
    </div>
  {:else if scene.layout==='tracks'}
    <div class="guide-mock-nav"><b>Odoo</b><span>{tr('Learning paths','Parcours pédagogique')}</span></div>
    <div class="guide-mock-content">
      <div class="guide-mock-subtitle"><h3>{tr('Choose your learning path','Choisissez votre parcours')}</h3></div>
      <div class="guide-two-tracks">
        <div class="guide-track-preview"><OdooMiniature kind="functional" {language}/><strong>{tr('Functional','Fonctionnel')}</strong><span class="guide-ui-button">{tr('Open functional path','Ouvrir le parcours fonctionnel')}</span></div>
        <div class="guide-track-preview"><OdooMiniature kind="coding" {language}/><strong>{tr('Coding','Programmation')}</strong>{@render focusTarget()}</div>
      </div>
    </div>
  {:else if scene.layout==='progress'}
    <div class="guide-mock-nav"><b>ERPLab</b><span>{tr('My progress','Ma progression')}</span></div>
    <div class="guide-mock-content">
      <div class="guide-mock-subtitle"><h3>{tr('My progress','Ma progression')}</h3></div>
      <div class="guide-progress-preview"><div><span>{tr('Functional missions','Missions fonctionnelles')}</span><strong>4 / {lessons.length}</strong></div><div class="guide-fake-meter" aria-hidden="true"><i></i></div><div><span>{tr('Coding','Programmation')}</span><strong>1 / {codingTickets.length}</strong></div><div class="guide-fake-meter short" aria-hidden="true"><i></i></div></div>
      <div class="guide-mock-action-row">{@render focusTarget()}<span class="guide-ui-option">{tr('Import progress','Importer la progression')}</span></div>
    </div>
  {:else if scene.layout==='workspace'}
    {@render odooBar(true)}
    <div class="guide-apps-preview">
      {#each apps as app}
        <div><span aria-hidden="true" style:background={app.color}><Icon name={app.icon} size={28}/></span><b>{language==='fr'?app.fr:app.name}</b></div>
      {/each}
    </div>
    <p class="guide-record-note">{tr('Available applications depend on the current mission.','Les applications disponibles dépendent de la mission en cours.')}</p>
  {:else if scene.layout==='coding'}
    {@render odooBar()}
    <div class="guide-code-content">
      <div class="guide-code-stage">
        {#each [tr('Reproduce','Reproduire'),tr('Reset record','Réinitialiser'),tr('Edit & test','Modifier et tester'),tr('Deploy','Déployer'),tr('Verify','Vérifier')] as step,i}
          <span class={{active:codeTarget==='record'?i===0:codeTarget==='test'?i===2:i===3}}>{i+1} {step}</span>
        {/each}
      </div>
      <div class="guide-code-panels">
        <div class="guide-result-preview">
          <div class="guide-mock-subtitle"><div>{tr('Sales · Quotations','Ventes · Devis')}</div><h3>SO-TECH-01</h3></div>
          <div class="guide-quote-status"><span class={{fixed:codeTarget==='deploy'}}>{tr('Quotation','Devis')}</span><span>{tr('Sales Order','Commande client')}</span></div>
          {#if codeTarget==='record'}{@render focusTarget()}{:else}<span class="guide-ui-button">{tr('Confirm quotation','Confirmer le devis')}</span>{/if}
          <div class="guide-mock-fields" data-testid="guide-record-fields"><div><span>{tr('Customer','Client')}</span><strong>Atlas Office</strong></div><div><span>{tr('Discount','Remise')}</span><strong>50%</strong></div><div><span>{tr('Role','Rôle')}</span><strong>{tr('Salesperson','Commercial')}</strong></div></div>
          <div class="guide-dev-before"><strong>{tr('Business outcome','Résultat métier')}</strong><p>{tr('Starter: confirmed · 1 delivery','Initial : confirmé · 1 livraison')}</p>{#if codeTarget==='deploy'}<p class="guide-good">{tr('Fixed original: blocked · 0 deliveries','Cas initial corrigé : bloqué · 0 livraisons')}</p>{/if}</div>
        </div>
        <div class="guide-code-editor-crop">
          <div class="guide-code-file-list"><b>training_sale_policy/</b><span>__manifest__.py</span><span>models/sale_order.py</span><strong>rules.py <small>{tr('editable','modifiable')}</small></strong><span>tests/test_rules.py</span></div>
          <div class="guide-code-example"><div>rules.py</div><pre aria-label={tr('Illustrative code editor','Exemple illustratif d’éditeur de code')}><code><span>01</span> def can_confirm(discount, role, threshold):<br/><span>02</span>     {codeTarget==='deploy'?tr('# tested rule','# règle testée'):'return True'}</code></pre></div>
          <div class="guide-code-actions">
            {#if codeTarget==='test'}{@render focusTarget()}{:else}<span class="guide-ui-option">{tr('Run tests','Exécuter les tests')}</span>{/if}
            {#if codeTarget==='deploy'}{@render focusTarget()}{:else}<span class="guide-ui-option">{tr('Deploy to simulation','Déployer dans la simulation')}</span>{/if}
          </div>
        </div>
      </div>
    </div>
  {:else}
    {@render odooBar()}
    <div class="guide-form-breadcrumb"><span>{sceneArea[1]??pick(scene.area)}</span><span aria-hidden="true">/</span><b>{scene.recordId??(scene.title?pick(scene.title):tr('Document','Document'))}</b><small>1 / 1</small></div>
    {#if scene.focus!=='coach'}
      <div class="guide-form-toolbar">
        <div class="guide-form-toprow">
          <div class="guide-mock-action-row">
            {#if scene.focus==='action'}{@render focusControl()}{/if}
            {#each scene.actions??[] as action}<span class="guide-ui-option">{pick(action)}</span>{/each}
          </div>
          {#if scene.stages}<div class="guide-statusbar" aria-label={tr('Document status','Statut du document')}>{#each scene.stages as stage,i}<span class={{active:scene.activeStage===i}}>{pick(stage)}</span>{/each}</div>{/if}
        </div>
        {#if scene.focus==='action'}{@render focusNote()}{/if}
      </div>
    {/if}
    <div class={['guide-record-layout',scene.focus!=='coach'&&'guide-record-full']}>
      <div class="guide-record-preview">
        <div class="guide-mock-subtitle"><span>{scene.title?pick(scene.title):tr('Business record','Document métier')}</span><h3>{scene.recordId??(scene.title?pick(scene.title):tr('Record','Document'))}</h3></div>
        {#if scene.focus==='coach'}<div class="guide-mock-action-row">{#each scene.actions??[] as action}<span class="guide-ui-option">{pick(action)}</span>{/each}</div>{/if}
        <div class="guide-mock-fields" data-testid="guide-record-fields">{#each scene.fields??[] as [label,value]}<div><span>{pick(label)}</span><strong>{pick(value)}</strong></div>{/each}</div>
        {#if scene.table}
          <div class="guide-table-scroll" data-testid="guide-record-table"><table><thead><tr>{#each scene.table.columns as col}<th>{pick(col)}</th>{/each}</tr></thead><tbody>{#each scene.table.rows as row}<tr>{#each row as item}<td>{pick(item)}</td>{/each}</tr>{/each}</tbody></table></div>
        {/if}
        {#if scene.detail}<div class="guide-record-note">{pick(scene.detail)}</div>{/if}
      </div>
      {#if scene.focus==='coach'}
        <aside class="guide-mock-coach">
          <span class="guide-coach-header"><Icon name="book" size={17}/> {tr('Mission instructions','Consignes de la mission')}</span>
          {@render focusTarget('card')}
          <div class="guide-mock-criteria"><Icon name="check" size={16}/>{tr('Results depend on business outcomes','Résultats selon les critères métier')}</div>
        </aside>
      {/if}
    </div>
  {/if}
</div>
