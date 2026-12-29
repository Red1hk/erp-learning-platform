<script lang="ts">
  import type { GuideScene, PortalLanguage, Translation } from '../content/portal-guide'
  let { scene, language, index }: { scene: GuideScene; language: PortalLanguage; index:number } = $props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  const pick=(v:Translation)=>v[language]
</script>

<!-- The controls in this visual are deliberately inert: a preview, not an ERP session. -->
{#snippet focusTarget(kind:'control'|'card'|'navigation'='control')}
  <div class={['guide-target-block','guide-target-'+kind]}>
    <div data-testid="guide-highlight" class="guide-highlight">
      <span class="guide-focus-tag">{String(index+1).padStart(2,'0')}</span>
      <span>{pick(scene.target)}</span>
    </div>
    <div class="guide-callout" data-testid="guide-callout">
      <span class="guide-callout-kicker">{tr('TO DO','À FAIRE')}</span>
      <p>{pick(scene.message)}</p>
    </div>
  </div>
{/snippet}

<div class={['guide-visual', 'guide-visual-'+scene.layout]} aria-label={tr('Illustrated interface preview. Controls are not active.', 'Aperçu illustré de l’interface. Les commandes ne sont pas actives.')} data-testid="guide-preview">
  <header class="guide-browser-bar"><div class="guide-browser-dots" aria-hidden="true"><i></i><i></i><i></i></div><span>{pick(scene.area)}</span><strong>{tr('PREVIEW','APERÇU')}</strong></header>
  {#if scene.layout==='home'||scene.layout==='preferences'}
    <div class="guide-mock-portal">
      <div class="guide-mock-nav"><b>ERP<span>Lab</span></b><span>{tr('Learn','Apprendre')}</span><span>Odoo</span><span>{tr('My progress','Ma progression')}</span><span>Guide</span>
        {#if scene.layout==='preferences'}{@render focusTarget('navigation')}{:else}<span class="guide-ui-option">EN · ☼</span>{/if}
      </div>
      <div class="guide-mock-home">
        <div><span class="guide-mock-kicker">{tr('LEARN THROUGH PRACTICE','APPRENDRE PAR LA PRATIQUE')}</span><h3>{tr('Welcome to ERP Learning Lab.','Bienvenue dans ERP Learning Lab.')}</h3>
          {#if scene.layout==='home'}{@render focusTarget()}{:else}<span class="guide-ui-button">{tr('Start learning','Commencer à apprendre')}</span>{/if}
        </div>
        <div class="guide-mini-stack" aria-hidden="true"><i>SAP</i><i>Salesforce</i><i>Odoo</i></div>
      </div>
    </div>
  {:else if scene.layout==='tracks'}
    <div class="guide-mock-content">
      <div class="guide-mock-subtitle"><span>Odoo</span><h3>{tr('Choose your learning path','Choisissez votre parcours')}</h3></div>
      <div class="guide-two-tracks">
        <div class="guide-track-preview"><span aria-hidden="true">◫</span><strong>{tr('Functional','Fonctionnel')}</strong><small>{tr('Practise business workflows','Pratiquer les processus métier')}</small></div>
        {@render focusTarget('card')}
      </div>
    </div>
  {:else if scene.layout==='progress'}
    <div class="guide-mock-content">
      <div class="guide-mock-subtitle"><span>Odoo</span><h3>{tr('My progress','Ma progression')}</h3></div>
      <div class="guide-progress-preview"><div><span>{tr('Functional missions','Missions fonctionnelles')}</span><strong>4 / 10</strong></div><div class="guide-fake-meter" aria-hidden="true"><i></i></div><div><span>{tr('Coding','Développement')}</span><strong>1 / 5</strong></div><div class="guide-fake-meter short" aria-hidden="true"><i></i></div></div>
      <div class="guide-mock-action-row">{@render focusTarget()}<span class="guide-ui-option">{tr('Import progress','Importer la progression')}</span></div>
    </div>
  {:else if scene.layout==='workspace'}
    <div class="guide-mock-odoo-head">{@render focusTarget('navigation')}<span>CRM</span><span>{tr('Role: Salesperson','Rôle : Commercial')}</span></div>
    <div class="guide-apps-preview">
      {#each [{name:'CRM',symbol:'◎'},{name:tr('Sales','Ventes'),symbol:'▤'},{name:tr('Purchase','Achats'),symbol:'◫'},{name:tr('Inventory','Inventaire'),symbol:'⬡'},{name:tr('Accounting','Comptabilité'),symbol:'≋'}] as app}
        <div><span aria-hidden="true">{app.symbol}</span><b>{app.name}</b></div>
      {/each}
    </div>
  {:else if scene.layout==='coding'}
    <div class="guide-mock-content guide-code-content">
      <div class="guide-mock-subtitle"><span>{tr('SALES · DEVELOPMENT','VENTES · DÉVELOPPEMENT')}</span><h3>{tr('Discount rule','Règle de remise')}</h3></div>
      <div class="guide-code-stage"><span>{tr('Reproduce','Reproduire')}</span><span>{tr('Edit','Modifier')}</span><span>{tr('Test','Tester')}</span><span>{tr('Deploy','Déployer')}</span><span>{tr('Retest','Retester')}</span></div>
      <div class="guide-code-panels">
        <div class="guide-code-example"><div>Python</div><pre aria-label={tr('Illustrative code editor','Exemple illustratif d’éditeur de code')}><code><span>01</span> def rule(value, role):
<span>02</span>     # …
<span>03</span>     return result</code></pre></div>
        <div class="guide-result-preview"><strong>{tr('Business record','Document métier')}</strong><div>{tr('Discount','Remise')}: <b>50%</b></div><div>{tr('Role','Rôle')}: <b>{tr('Salesperson','Commercial')}</b></div><div>{tr('Expected and actual','Attendu et obtenu')}</div></div>
      </div>
      <div class="guide-mock-action-row">{@render focusTarget()}</div>
    </div>
  {:else}
    <div class="guide-mock-odoo-head"><b>▦</b><span>{pick(scene.area)}</span><span>{tr('Role','Rôle')} ▾</span></div>
    <div class="guide-record-layout">
      <div class="guide-record-preview">
        <div class="guide-mock-subtitle"><span>Odoo</span><h3>{scene.title?pick(scene.title):tr('Business record','Document métier')}</h3></div>
        <div class="guide-mock-action-row">
          {#if scene.focus==='action'}{@render focusTarget()}{/if}
          {#each scene.actions??[] as action}<span class="guide-ui-option">{pick(action)}</span>{/each}
        </div>
        <div class="guide-mock-fields">{#each scene.fields??[] as [label,value]}<div><span>{pick(label)}</span><strong>{pick(value)}</strong></div>{/each}</div>
        <div class="guide-mock-table"><div><b>{tr('Product','Produit')}</b><b>{tr('Quantity','Quantité')}</b></div><div><span>{tr('Chair','Chaise')}</span><span>10</span></div></div>
      </div>
      <aside class="guide-mock-coach">
        {#if scene.focus==='coach'}{@render focusTarget('card')}{:else}<strong>{tr('Business request','Énoncé métier')}</strong>{/if}
        <div class="guide-mock-steps"><span>1</span><i aria-hidden="true"></i></div><div class="guide-mock-steps"><span>2</span><i aria-hidden="true"></i></div>
        <div class="guide-mock-criteria"><span>✓</span>{tr('Criteria','Critères')}</div>
      </aside>
    </div>
  {/if}
</div>
