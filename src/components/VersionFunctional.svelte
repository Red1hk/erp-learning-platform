<script lang="ts">
  import { advanceValuation, functionalDocs, functionalIds, packageOutcome, productOutcome, valuationOutcome } from '../content/version-functional'
  import type { FunctionalVersion, ProductDraft, ValuationStage } from '../content/version-functional'
  let {version, language, theme, completedIds=[], onComplete}: {
    version: FunctionalVersion; language: 'en'|'fr'; theme: 'light'|'dark';
    completedIds?: readonly string[]; onComplete?: (id:string)=>void
  } = $props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  const blankProduct = ():ProductDraft=>({type:'',tracked:false,tracking:'quantity'})
  let activeExercise = $state<'product'|'valuation'|'package'>('product')
  let product = $state<ProductDraft>(blankProduct())
  let savedProduct = $state<ProductDraft|null>(null)
  let valuationStage = $state<ValuationStage>('draft')
  let destination = $state('')
  let produced = $state(false)
  let ids = $derived(functionalIds(version))
  let modern = $derived(version==='19'||version==='20')
  let productResult = $derived(savedProduct ? productOutcome(version,savedProduct) : null)
  let valuation = $derived(valuationOutcome(version,valuationStage))
  let packing = $derived(packageOutcome(version,destination,produced))
  $effect(()=>{
    version
    activeExercise='product'
    product=blankProduct()
    savedProduct=null
    valuationStage='draft'
    destination=''
    produced=false
  })
  const isDone=(id:string)=>completedIds.includes(id)
  function receiveProduct(event:SubmitEvent) {
    event.preventDefault()
    savedProduct={...product}
    if(productOutcome(version,product).correct)onComplete?.(ids.product)
  }
  function valuationAction(action:'receive'|'review'|'bill') {
    valuationStage=advanceValuation(valuationStage,action)
    if(valuationOutcome(version,valuationStage).correct)onComplete?.(ids.valuation)
  }
  function produce(event:SubmitEvent) {
    event.preventDefault()
    produced=true
    if(packageOutcome(version,destination,true).correct)onComplete?.(ids.package)
  }
</script>

<section class={['version-lab', {dark:theme==='dark'}]} aria-label={tr('Functional version workshops','Ateliers fonctionnels par version')}>
  <header class="lab-heading">
    <div><p class="eyebrow">ODOO {version} · {tr('Functional','Fonctionnel')}</p>
    <h2>{tr('Practice the version differences','Pratiquez les différences de version')}</h2></div>
    <span class="sim-label">{tr('Educational simulation · not live Odoo','Simulation pédagogique · pas un Odoo réel')}</span>
  </header>
  {#snippet done(id:string, success:boolean)}
    {#if isDone(id)||success}<span class="badge" role="status">✓ {tr('Done','Terminé')}</span>{/if}
  {/snippet}
  {#snippet metric(label:string,value:string|number,id:string)}
    <div class="metric"><dt>{label}</dt><dd data-testid={id}>{value}</dd></div>
  {/snippet}
  {#snippet source(url:string, label:string)}
    <a class="source-link" href={url} target="_blank" rel="noreferrer">{label} ↗</a>
  {/snippet}
  <div class="exercise-selector" aria-label={tr('Version-specific exercises','Exercices spécifiques à la version')}>
    <button class="secondary" data-testid="version-open-product" aria-pressed={activeExercise==='product'} onclick={()=>activeExercise='product'}>{tr('Product configuration','Configuration produit')} {isDone(ids.product)||productResult?.correct?'✓':''}</button>
    <button class="secondary" data-testid="version-open-valuation" aria-pressed={activeExercise==='valuation'} onclick={()=>activeExercise='valuation'}>{tr('Inventory valuation','Valorisation du stock')} {isDone(ids.valuation)||valuation.correct?'✓':''}</button>
    {#if version==='20'}<button class="secondary" data-testid="version-open-package" aria-pressed={activeExercise==='package'} onclick={()=>activeExercise='package'}>{tr('MO destination package','Colis de destination OF')} {isDone(ids.package)||packing.correct?'✓':''}</button>{/if}
  </div>
  {#if activeExercise==='product'}
  <article data-testid="version-product">
    <header class="record-header">
      <div><span class="crumb">{tr('Inventory / Products','Inventaire / Produits')}</span>
      <h3>{tr('Configure a stocked product','Configurer un produit stocké')}</h3></div>
      {@render done(ids.product, !!productResult?.correct)}
    </header>
    <div class="record-body">
      <p class="mission"><strong>{tr('Task','Mission')} :</strong> {tr('A valve is stocked by quantity. Configure it so five received units can be counted and reordered. No lots or serial numbers are required.','Une vanne est stockée par quantité. Configurez-la pour suivre cinq unités reçues et déclencher un réapprovisionnement. Aucun lot ni numéro de série requis.')}</p>
      <form onsubmit={receiveProduct}>
        <p class="record-name">{tr('Industrial valve','Vanne industrielle')} <small>VLV-005</small></p>
        <label>{tr('Product Type','Type de produit')}
          <select data-testid="version-product-type" bind:value={product.type} required onchange={()=>{savedProduct=null;product.tracked=false}}>
            <option value="" disabled>{tr('Select a type','Sélectionner un type')}</option>
            {#if version==='17'}
              <option value="storable">{tr('Storable Product','Produit stockable')}</option>
              <option value="consumable">{tr('Consumable','Consommable')}</option>
            {:else}
              <option value="goods">{tr('Goods','Biens')}</option>
              <option value="combo">Combo</option>
            {/if}
            <option value="service">Service</option>
          </select>
        </label>
        {#if version!=='17'&&product.type==='goods'}
          <label class="check"><input type="checkbox" data-testid="version-track-inventory" bind:checked={product.tracked} onchange={()=>savedProduct=null}> {tr('Track Inventory','Suivre l’inventaire')}</label>
          {#if product.tracked}
            <label>{tr('Tracking','Suivi')}
              <select data-testid="version-tracking" bind:value={product.tracking} onchange={()=>savedProduct=null}>
                <option value="quantity">{tr('By Quantity','Par quantité')}</option>
                <option value="lots">{tr('By Lots','Par lots')}</option>
                <option value="serial">{tr('By Unique Serial Number','Par numéro de série unique')}</option>
              </select>
            </label>
          {/if}
        {/if}
        <button class="primary" data-testid="version-save-product" type="submit">{tr('Save configuration','Enregistrer la configuration')}</button>
      </form>
      <dl class="metrics">
        {@render metric(tr('On hand after receipt','En stock après réception'),productResult?.stockQuantity ?? '—','version-product-stock')}
        {@render metric(tr('Reordering rules','Règles de réapprovisionnement'),productResult?productResult.replenishment?tr('Available','Disponibles'):tr('Unavailable','Indisponibles'):'—','version-product-reorder')}
      </dl>
      {#if savedProduct && productResult}
        <p class={['feedback',{success:productResult.correct}]} role="status">{productResult.correct ? tr('The five units are tracked and replenishment rules can be configured.','Les cinq unités sont suivies et les règles de réapprovisionnement peuvent être configurées.') : productResult.tracked ? tr('Inventory is tracked, but the scenario requires tracking by quantity.','Le stock est suivi, mais la mission exige un suivi par quantité.') : tr('This configuration cannot monitor stock or trigger reordering.','Cette configuration ne permet pas de suivre le stock ni de déclencher des réapprovisionnements.')}</p>
      {/if}
      {@render source(functionalDocs.product[version],tr(version==='20'?'Product configuration (19 reference)':'Product configuration', version==='20'?'Configuration produit (référence 19)':'Configuration produit'))}
    </div>
  </article>

  {:else if activeExercise==='valuation'}
  <article data-testid="version-valuation">
    <header class="record-header">
      <div><span class="crumb">{tr('Inventory / Receipts · Accounting','Inventaire / Réceptions · Comptabilité')}</span>
      <h3>{tr('Follow perpetual inventory valuation','Suivre la valorisation permanente')}</h3></div>
      {@render done(ids.valuation, valuation.correct)}
    </header>
    <div class="record-body">
      <p class="mission"><strong>{tr('Task','Mission')} :</strong> {tr('Receive five units at €10 each, inspect valuation before invoicing, then post the matching vendor bill. Compare stock and accounting values.','Réceptionnez cinq unités à 10 € chacune, inspectez la valorisation avant facturation, puis comptabilisez la facture fournisseur. Comparez le stock et la comptabilité.')}</p>
      <p class="record-name">WH/IN/00025 <small>PO00025 · {tr('Five units × €10','Cinq unités × 10 €')}</small></p>
      <p class="record-context">{tr('Simplified perpetual valuation with matching price, no taxes or adjustments.','Valorisation permanente simplifiée, prix identique, sans taxes ni ajustements.')}</p>
      <div class="actions">
        <button class="primary" data-testid="version-validate-receipt" disabled={valuationStage!=='draft'} onclick={()=>valuationAction('receive')}>{tr('Validate receipt','Valider la réception')}</button>
        <button class="secondary" data-testid="version-review-valuation" disabled={valuationStage!=='received'} onclick={()=>valuationAction('review')}>{modern?tr('Review bills to receive','Contrôler les factures à recevoir'):tr('Inspect stock journal','Consulter le journal du stock')}</button>
        <button class="primary" data-testid="version-post-bill" disabled={valuationStage!=='reviewed'} onclick={()=>valuationAction('bill')}>{tr('Post vendor bill','Comptabiliser la facture')}</button>
        <button class="secondary" onclick={()=>valuationStage='draft'}>{tr('Reset','Réinitialiser')}</button>
      </div>
      <dl class="metrics">
        {@render metric(tr('Physical stock value','Valeur physique du stock'),valuation.stockValue+' €','version-stock-value')}
        {@render metric(tr('Accounting stock value','Valeur comptable du stock'),valuation.accountingValue+' €','version-accounting-value')}
        {@render metric(tr('Timing gap','Écart temporel'),valuation.difference+' €','version-valuation-gap')}
      </dl>
      {#if valuation.received}
        <p class={['feedback',{success:valuation.correct}]} role="status">
          {#if valuation.billed}
            {tr('The matching bill is posted; physical and accounting stock now agree at €50.','La facture correspondante est comptabilisée ; stock physique et comptable concordent à 50 €.')}
          {:else if modern}
            {tr('Stock increased. From 19, perpetual accounting uses invoice-level entries and closing adjustments; the €50 unbilled receipt gap must be considered at closing if still outstanding.','Le stock augmente. Depuis la version 19, la comptabilité permanente utilise les écritures de facture et les ajustements de clôture ; l’écart de 50 € doit être pris en compte à la clôture si la facture reste en attente.')}
          {:else}
            {tr('Receipt creates a real-time stock valuation entry; accounting stock already reflects €50 before billing.','La réception génère une écriture de valorisation en temps réel ; le stock comptable reflète déjà 50 € avant facturation.')}
          {/if}
        </p>
      {/if}
      {@render source(functionalDocs.valuation[version],tr('Valuation: documented changes in Odoo 19','Valorisation : changements documentés dans Odoo 19'))}
    </div>
  </article>

  {:else if version==='20'}
    <article data-testid="version-mrp-package">
      <header class="record-header">
        <div><span class="crumb">{tr('Manufacturing / Manufacturing Orders','Fabrication / Ordres de fabrication')}</span>
        <h3>{tr('Pack finished goods directly from an MO','Emballer les produits finis depuis un OF')}</h3></div>
        {@render done(ids.package, packing.correct)}
      </header>
      <div class="record-body">
        <p class="mission"><strong>{tr('Task','Mission')} :</strong> {tr('Produce four valve assemblies and send them directly to package PACK-010. Set the destination package before completing production.','Fabriquez quatre ensembles de vannes et placez-les directement dans le colis PACK-010. Définissez le colis de destination avant la production.')}</p>
        <form onsubmit={produce}>
          <p class="record-name">WH/MO/00020 <small>{tr('Valve assembly × 4','Ensemble de vanne × 4')}</small></p>
          <label>{tr('Destination Package','Colis de destination')}
            <select data-testid="version-destination-package" bind:value={destination} disabled={produced}>
              <option value="">{tr('No destination package','Aucun colis de destination')}</option>
              <option value="PACK-010">PACK-010</option>
              <option value="PACK-011">PACK-011</option>
            </select>
          </label>
          <div class="actions"><button class="primary" data-testid="version-produce-all" disabled={produced} type="submit">{tr('Produce all','Tout fabriquer')}</button>
          <button class="secondary" type="button" onclick={()=>{produced=false;destination=''}}>{tr('Reset','Réinitialiser')}</button></div>
        </form>
        <dl class="metrics">
          {@render metric(tr('Finished units','Unités fabriquées'),packing.finishedUnits,'version-package-finished')}
          {@render metric(tr('Units in destination package','Unités dans le colis de destination'),packing.packageUnits,'version-package-units')}
          {@render metric(tr('Package','Colis'),packing.packaged?destination:'—','version-package-id')}
        </dl>
        {#if produced}
          <p class={['feedback',{success:packing.correct}]} role="status">{packing.correct?tr('Odoo 20 automatically adds these four finished units to PACK-010 when production completes.','Odoo 20 ajoute automatiquement ces quatre unités finies au colis PACK-010 à la fin de la fabrication.'):packing.packaged?tr('Production finished, but the units entered a different package. Reset and choose PACK-010.','Fabrication terminée, mais les unités sont dans un autre colis. Réinitialisez et choisissez PACK-010.'):tr('The four units are produced but no destination package was specified. Reset and select it before production.','Les quatre unités sont fabriquées sans colis de destination. Réinitialisez et sélectionnez le colis avant production.')}</p>
        {/if}
        {@render source(functionalDocs.package,tr('Odoo 20 release notes · Put in pack from MO','Notes de version Odoo 20 · Emballage depuis un OF'))}
      </div>
    </article>
  {/if}
</section>

<style>
  .version-lab {--ink:#253342;--muted:#526374;--line:#d6dfe4;--surface:#fff;--subtle:#f5f7f9;--accent:#875a7b;--border-accent:#087e8b;--feedback:#eaf6f8;--ok:#e7f4eb;--ok-ink:#18603b; color:var(--ink); display:grid; gap:1rem;}
  .version-lab.dark {--ink:#edf2f7;--muted:#b5c3d1;--line:#455360;--surface:#252c36;--subtle:#1e2630;--accent:#875a7b;--border-accent:#67e8f9;--feedback:#253d48;--ok:#1c4234;--ok-ink:#a1e5b6}
  .lab-heading,.record-header {display:flex;justify-content:space-between;align-items:flex-start;gap:.65rem;flex-wrap:wrap}
  .eyebrow,.crumb,.sim-label {color:var(--muted);font-size:.78rem}
  .eyebrow {font-weight:700;letter-spacing:.05em;margin:0 0 .25rem}
  h2,h3,p {margin:0} h2{font-size:1.18rem} h3{font-size:1rem;margin-top:.25rem}
  .sim-label {font-size:.75rem;max-width:18rem}
  article {border:1px solid var(--line);background:var(--surface);border-radius:.5rem;overflow:hidden;min-width:0}
  .record-header {background:var(--subtle);border-bottom:1px solid var(--line);padding:.9rem 1rem}
  .record-body {padding:1rem;display:grid;gap:.9rem}
  .mission {border-left:3px solid var(--border-accent);padding-left:.75rem;line-height:1.45}
  .record-name {font-size:1.05rem;font-weight:700}
  small,.record-context {color:var(--muted);font-size:.8rem;font-weight:400}
  form {display:grid;gap:.75rem;justify-items:start}
  label {display:grid;gap:.3rem;font-size:.88rem;font-weight:600;max-width:100%}
  .check{display:flex;align-items:center}.check input {width:1rem;height:1rem;accent-color:var(--accent)}
  select {font:inherit;font-weight:400;min-width:min(16rem,100%);max-width:100%;background:var(--surface);border:1px solid var(--line);color:var(--ink);padding:.55rem;border-radius:.25rem}
  .exercise-selector {display:flex;flex-wrap:wrap;gap:.4rem}
  .exercise-selector button[aria-pressed="true"] {border-color:var(--border-accent);color:var(--border-accent)}
  .actions {display:flex;flex-wrap:wrap;gap:.5rem}
  button {font:inherit;font-size:.85rem;font-weight:600;padding:.55rem .8rem;border-radius:.25rem;border:1px solid transparent;cursor:pointer}
  button:disabled {cursor:not-allowed;opacity:.5}
  .primary {color:white;background:var(--accent)} .secondary {border-color:var(--line);color:var(--ink);background:var(--surface)}
  .metrics {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(10rem,100%),1fr));margin:0;gap:.5rem}
  .metric {border:1px solid var(--line);background:var(--subtle);padding:.65rem .8rem;border-radius:.3rem}
  dt {color:var(--muted);font-size:.8rem} dd {margin:.3rem 0 0;font-weight:650}
  .feedback {background:var(--feedback);border-radius:.3rem;padding:.65rem .8rem;line-height:1.45}
  .feedback.success,.badge {background:var(--ok);color:var(--ok-ink)}
  .badge {padding:.3rem .5rem;border-radius:.25rem;font-size:.75rem;font-weight:700;white-space:nowrap}
  .source-link {color:var(--border-accent);font-size:.78rem;justify-self:start}
</style>
