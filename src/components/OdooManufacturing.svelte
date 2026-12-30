<script lang="ts">
  import { untrack } from 'svelte'
  import type { Action, BusinessState, Lesson } from '../lib/contracts'
  import type { WorkspaceLanguage } from '../lib/workspaceLocale'
  import Icon from './Icon.svelte'
  import '../odoo-manufacturing.css'

  type Module = 'manufacturing'|'quality'|'maintenance'|'productionStock'
  type Landing = 'orders'|'workOrders'|'bom'|'checks'|'requests'|'stock'
  type View = Landing|'order'|'work'|'bomForm'|'check'|'request'
  let { module, initialView, language, business, lesson, run, clearFeedback, openProduction }: {
    module:Module; initialView:Landing; language:WorkspaceLanguage; business:BusinessState; lesson:Lesson;
    run:(action:Action)=>boolean; clearFeedback:()=>void; openProduction:(module:Module,view:Landing)=>void
  } = $props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  const labels:Record<string,[string,string]>={
    draft:['Draft','Brouillon'], confirmed:['Confirmed','Confirmé'], reserved:['Components reserved','Composants réservés'],
    inProgress:['In progress','En cours'], produced:['Produced','Fabriqué'], done:['Done','Terminé'],
    notRequired:['Not required','Non requis'], pending:['To check','À contrôler'], failed:['Failed','Échec'], passed:['Passed','Réussi'],
    ready:['Ready','Disponible'], fault:['Out of service','En panne'], underMaintenance:['Under maintenance','En maintenance'],
    none:['No request','Aucune demande'], requested:['New Request','Nouvelle demande']
  }
  const status=(value:string)=>{const pair=labels[value];return pair?tr(pair[0],pair[1]):value}
  const badge=(value:string)=>['odoo-badge', ['done','passed','ready','reserved','produced'].includes(value)?'ok':['failed','fault','underMaintenance','requested','pending'].includes(value)?'warn':'']
  let view=$state<View>(untrack(()=>initialView))
  let filter=$state('')
  let panelsDraft=$state<number|undefined>(untrack(()=>business.mrpBomPanels||undefined))
  let hardwareDraft=$state<number|undefined>(untrack(()=>business.mrpBomHardware||undefined))
  let quantityDraft=$state<number|undefined>(untrack(()=>business.mrpOrderQuantity))
  let formMessage=$state('')
  const has=(action:Action['type'])=>lesson.actions.includes(action)
  let orderStatus=$derived(business.mrpOrderStatus??'draft')
  let qualityStatus=$derived(business.mrpQualityStatus??'notRequired')
  let maintenanceStatus=$derived(business.mrpMaintenanceStatus??'none')
  let equipmentStatus=$derived(business.mrpEquipmentStatus??'ready')
  let bomSaved=$derived((business.mrpBomPanels??0)>0&&(business.mrpBomHardware??0)>0)
  let orderQuantity=$derived(business.mrpOrderQuantity??0)
  let product=$derived(business.mrpProduct??'Office Desk')
  const seq = () => (lesson.title.match(/^\d+/)?.[0]??'13').padStart(5,'0')
  let moNumber=$derived('WH/MO/'+seq())
  let woNumber=$derived('WH/WO/'+seq())
  let bomNumber=$derived('BOM/'+seq())
  let qcNumber=$derived('QC/'+seq())
  let mtNumber=$derived('MT/'+seq())
  let quantityEditable=$derived(has('mrpEditOrder')&&(orderStatus==='draft'||orderStatus==='confirmed'))
  let bomEditable=$derived(has('mrpSaveBom')&&orderStatus==='draft')
  let quantityDirty=$derived(quantityEditable&&quantityDraft!==orderQuantity)
  let bomDirty=$derived(bomEditable&&(panelsDraft!==(business.mrpBomPanels||undefined)||hardwareDraft!==(business.mrpBomHardware||undefined)))
  let materials=$derived([
    {key:'Panels',name:tr('Desk panel','Panneau de bureau'),per:business.mrpBomPanels??0,stock:business.mrpPanelsStock??0,reserved:business.mrpPanelsReserved??0,consumed:business.mrpPanelsConsumed??0},
    {key:'Hardware',name:tr('Hardware kit','Kit de quincaillerie'),per:business.mrpBomHardware??0,stock:business.mrpHardwareStock??0,reserved:business.mrpHardwareReserved??0,consumed:business.mrpHardwareConsumed??0}
  ])
  let finished=$derived(business.mrpFinishedStock??0)
  let componentsReady=$derived(bomSaved&&materials.every(material=>material.stock>=orderQuantity*material.per))
  let componentLabel=$derived(!bomSaved?tr('BoM missing','Nomenclature manquante'):orderStatus==='produced'||orderStatus==='done'?tr('Consumed','Consommés'):orderStatus==='reserved'||orderStatus==='inProgress'?tr('Reserved','Réservés'):componentsReady?tr('Available','Disponibles'):tr('Not available','Indisponibles'))
  let componentOk=$derived(bomSaved&&(['reserved','inProgress','produced','done'].includes(orderStatus)||componentsReady))
  let opStatus=$derived(['produced','done'].includes(orderStatus)?'done':orderStatus==='inProgress'?'inProgress':orderStatus==='reserved'?'ready':'pending')
  let stageItems=$derived([{key:'draft',label:status('draft')},{key:'confirmed',label:status('confirmed')},{key:'reserved',label:tr('Reserved','Réservé')},{key:'inProgress',label:tr('In progress','En cours')},{key:'produced',label:status('produced')},{key:'done',label:status('done')}])
  const matches=(...values:string[])=>values.some(value=>value.toLowerCase().includes(filter.trim().toLowerCase()))
  const workCenter=()=>tr('Desk assembly station','Poste de montage des bureaux')
  const operationsName=()=>tr('Desk assembly','Montage des bureaux')
  const checkName=()=>tr('Inspect fittings','Contrôle des fixations')
  const repairName=()=>tr('Restore assembly station','Remettre en service le poste de montage')
  function resetDrafts(){
    panelsDraft=business.mrpBomPanels||undefined;hardwareDraft=business.mrpBomHardware||undefined;quantityDraft=business.mrpOrderQuantity
  }
  export function confirmLeave(){
    if((view==='order'&&quantityDirty||view==='bomForm'&&bomDirty)&&!window.confirm(tr('Discard unsaved changes?','Abandonner les modifications non enregistrées ?')))return false
    resetDrafts()
    return true
  }
  function go(next:View){if(!confirmLeave())return;clearFeedback();filter='';formMessage='';view=next}
  function submitQuantity(event:SubmitEvent){
    event.preventDefault(); formMessage=''
    if(quantityDraft===undefined||!Number.isSafeInteger(quantityDraft)||quantityDraft<1){formMessage=tr('Enter a positive whole quantity.','Saisissez une quantité entière positive.');return}
    if(run({type:'mrpEditOrder',quantity:quantityDraft}))clearForm()
  }
  function submitBom(event:SubmitEvent){
    event.preventDefault(); formMessage=''
    if(panelsDraft===undefined||hardwareDraft===undefined||!Number.isSafeInteger(panelsDraft)||!Number.isSafeInteger(hardwareDraft)||panelsDraft<1||hardwareDraft<1){
      formMessage=tr('Enter positive whole component quantities.','Saisissez des quantités entières positives.');return
    }
    if(run({type:'mrpSaveBom',panelsPerUnit:panelsDraft,hardwarePerUnit:hardwareDraft}))clearForm()
  }
  function clearForm(){formMessage=''}
  function discardFields(){resetDrafts();clearFeedback();clearForm()}
  function requestMaintenance(){
    if(run({type:'mrpRequestMaintenance'})){view='request';filter=''}
  }
</script>

{#snippet search(label:string)}
  <div class="erp-search"><Icon name="menu" size={16}/><input type="search" aria-label={label} placeholder={tr('Search…','Rechercher…')} bind:value={filter}/>{#if filter}<button aria-label={tr('Clear search','Effacer la recherche')} onclick={()=>filter=''}>×</button>{/if}</div>
{/snippet}
{#snippet empty(columns:number)}
  <tr><td colspan={columns}><div class="erp-empty"><Icon name="file" size={28}/><h3>{tr('No matching records','Aucun enregistrement correspondant')}</h3><p>{tr('Try another search term.','Essayez un autre terme de recherche.')}</p></div></td></tr>
{/snippet}
{#snippet crumb(label:string,id:string,back:View)}
  <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>go(back)}>{label}</button><span aria-hidden="true">/</span><strong>{id}</strong></div></div>
{/snippet}
{#snippet statusbar()}
  <div class="erp-statusbar" aria-label={tr('Manufacturing order status','État de fabrication')}>{#each stageItems as step}<span class={{current:orderStatus===step.key}}>{step.label}</span>{/each}</div>
{/snippet}
{#snippet alert()}
  {#if formMessage}<div class="erp-alert error" role="alert" data-testid="feedback"><Icon name="alert" size={18}/>{formMessage}</div>{/if}
{/snippet}
{#snippet sheetField(label:string,value:string|number,testid?:string)}
  <div><span>{label}</span><strong data-testid={testid}>{value}</strong></div>
{/snippet}
{#snippet stockRows(showRequired:boolean)}
  <div class="erp-table-wrap erp-line-grid mrp-material-lines">
    <table>
      <thead><tr><th>{tr('Component','Composant')}</th><th class="numeric">{tr('Per unit','Par unité')}</th>{#if showRequired}<th class="numeric">{tr('Required','Requis')}</th>{/if}<th class="numeric">{tr('On Hand','En stock')}</th><th class="numeric">{tr('Reserved','Réservé')}</th><th class="numeric">{tr('Consumed','Consommé')}</th></tr></thead>
      <tbody>{#each materials as material}<tr><td>{material.name}</td><td class="numeric">{material.per||'—'}</td>{#if showRequired}<td class="numeric" data-testid={'state-mrp'+material.key+'Required'}>{bomSaved?material.per*orderQuantity:'—'}</td>{/if}<td class="numeric" data-testid={'state-mrp'+material.key+'Stock'}>{material.stock}</td><td class="numeric" data-testid={'state-mrp'+material.key+'Reserved'}>{material.reserved}</td><td class="numeric" data-testid={'state-mrp'+material.key+'Consumed'}>{material.consumed}</td></tr>{/each}</tbody>
    </table>
  </div>
{/snippet}
{#snippet outputLedger()}
  <div class="mrp-result-strip" aria-label={tr('Production outcome','Résultat de la production')}>
    <div><span>{tr('Order quantity','Quantité demandée')}</span><strong data-testid="state-mrpOrderQuantity">{orderQuantity}</strong></div>
    <div><span>{tr('Finished goods on hand','Produits finis en stock')}</span><strong data-testid="state-mrpFinishedStock">{finished}</strong></div>
    <div><span>{tr('Quality','Qualité')}</span><strong data-testid="state-mrpQualityStatus" class={badge(qualityStatus)}>{status(qualityStatus)}</strong></div>
  </div>
{/snippet}
{#snippet linkedApplications()}
  <div class="erp-smart-row mrp-smart-row">
    {#if module==='manufacturing'}
      <button type="button" data-testid="smart-mrp-bom" onclick={()=>go('bomForm')}><Icon name="layers" size={23}/><span><strong>{bomSaved?1:0}</strong> {tr('BoM','Nomenclature')}</span></button>
      <button type="button" data-testid="smart-mrp-work-orders" onclick={()=>go('workOrders')}><Icon name="clock" size={23}/><span><strong>{orderStatus==='draft'?0:1}</strong> {tr('Work Orders','Ordres de travail')}</span></button>
    {:else}
      <button type="button" data-testid="smart-mrp-order" onclick={()=>openProduction('manufacturing','orders')}><Icon name="file" size={23}/><span><strong>1</strong> {tr('Manufacturing Order','Ordre de fabrication')}</span></button>
    {/if}
    <button type="button" data-testid="smart-mrp-stock" onclick={()=>openProduction('productionStock','stock')}><Icon name="box" size={23}/><span>{tr('Stock','Stock')}</span></button>
    {#if module!=='quality'&&qualityStatus!=='notRequired'}<button type="button" data-testid="smart-mrp-quality" onclick={()=>openProduction('quality','checks')}><Icon name="check" size={23}/><span><strong>{['produced','done'].includes(orderStatus)?1:0}</strong> {tr('Quality Checks','Contrôles qualité')}</span></button>{/if}
    {#if module!=='maintenance'&&business.mrpMaintenanceRequired}<button type="button" data-testid="smart-mrp-maintenance" onclick={()=>openProduction('maintenance','requests')}><Icon name="alert" size={23}/><span><strong>{maintenanceStatus==='none'?0:1}</strong> {tr('Maintenance','Maintenance')}</span></button>{/if}
  </div>
{/snippet}

<div class="mrp-workspace" data-testid="mrp-workspace" data-module={module}>
{#if view==='orders'}
  <div class="erp-control erp-list-control"><h2>{tr('Manufacturing Orders','Ordres de fabrication')}</h2>{@render search(tr('Search manufacturing orders','Rechercher des ordres de fabrication'))}<span class="erp-list-tail">{matches(moNumber,product,status(orderStatus))?'1 / 1':'0 / 0'}</span></div>
  <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th scope="col">{tr('Reference','Référence')}</th><th scope="col">{tr('Product','Produit')}</th><th scope="col" class="numeric">{tr('Quantity','Quantité')}</th><th scope="col">{tr('Component status','Disponibilité des composants')}</th><th scope="col">{tr('Status','Statut')}</th></tr></thead><tbody>
    {#if matches(moNumber,product,status(orderStatus))}<tr><td><button class="erp-record-link" onclick={()=>go('order')} data-testid="record-mrp-order">{moNumber}</button></td><td>{product}</td><td class="numeric">{orderQuantity}</td><td><span class={['odoo-badge',componentOk?'ok':'warn']}>{componentLabel}</span></td><td><span class={badge(orderStatus)}>{status(orderStatus)}</span></td></tr>{:else}{@render empty(5)}{/if}
  </tbody></table></div>
{:else if view==='order'}
  {@render crumb(tr('Manufacturing Orders','Ordres de fabrication'),moNumber,'orders')}
  <div class="erp-actionbar"><div class="erp-actions">
    {#if quantityEditable}<button class="erp-btn outline" form="mrp-order-form" type="submit" data-testid="action-mrpEditOrder">{tr('Save','Enregistrer')}</button>{#if quantityDirty}<button class="erp-btn ghost" onclick={discardFields}>{tr('Discard','Abandonner')}</button>{/if}{/if}
    {#if orderStatus==='draft'&&has('mrpConfirmOrder')}<button class="erp-btn primary" data-testid="action-mrpConfirmOrder" disabled={quantityDirty} onclick={()=>run({type:'mrpConfirmOrder'})}>{tr('Confirm','Confirmer')}</button>{/if}
    {#if orderStatus==='confirmed'&&has('mrpReserveComponents')}<button class="erp-btn primary" data-testid="action-mrpReserveComponents" disabled={quantityDirty} onclick={()=>run({type:'mrpReserveComponents'})}>{tr('Check Availability','Vérifier la disponibilité')}</button>{/if}
    {#if (orderStatus==='reserved'||orderStatus==='inProgress')&&has('mrpStartWork')}<button class="erp-btn primary" data-testid="open-mrp-work-orders" onclick={()=>go('workOrders')}>{tr('Work Orders','Ordres de travail')} <Icon name="arrow" size={15}/></button>{/if}
    {#if orderStatus==='produced'&&qualityStatus==='failed'&&has('mrpRework')}<button class="erp-btn primary" data-testid="action-mrpRework" onclick={()=>run({type:'mrpRework'})}>{tr('Rework','Retoucher')}</button>{/if}
    {#if ['confirmed','reserved','inProgress','produced'].includes(orderStatus)&&has('mrpMarkDone')}<button class="erp-btn {orderStatus==='produced'?'primary':'outline'}" data-testid="action-mrpMarkDone" disabled={quantityDirty} onclick={()=>run({type:'mrpMarkDone'})}>{tr('Produce','Produire')}</button>{/if}
  </div>{@render statusbar()}</div>
  {@render alert()}
  <div class="erp-form-layout mrp-form-layout"><form class="erp-document mrp-document" id="mrp-order-form" onsubmit={submitQuantity}>
    {@render linkedApplications()}
    <div class="erp-doc-heading"><span>{tr('Manufacturing Order','Ordre de fabrication')}</span><h1>{moNumber}</h1><span class={badge(orderStatus)} data-testid="state-mrpOrderStatus">{status(orderStatus)}</span></div>
    <div class="erp-sheet-fields">
      {@render sheetField(tr('Product','Produit'),product)}
      <label><span>{tr('Quantity to produce','Quantité à produire')}</span>{#if quantityEditable}<input data-testid="field-mrpOrderQuantity" type="number" min="1" step="1" bind:value={quantityDraft} required/>{:else}<strong>{orderQuantity}</strong>{/if}</label>
      <div><span>{tr('Bill of Materials','Nomenclature')}</span><button type="button" class="erp-record-link" data-testid="open-mrp-bom" onclick={()=>go('bomForm')}>{bomSaved?bomNumber:tr('Configure BoM','Configurer la nomenclature')} <Icon name="arrow" size={14}/></button></div>
      {@render sheetField(tr('Work Center','Poste de travail'),workCenter())}
    </div>
    <div class="erp-tabs"><span class="active">{tr('Components','Composants')}</span><button type="button" data-testid="tab-mrp-work-orders" onclick={()=>go('workOrders')}>{tr('Work Orders','Ordres de travail')}</button></div>
    {@render stockRows(true)}
    {#if equipmentStatus!=='ready'}<p class="mrp-notice warn"><Icon name="alert" size={17}/>{tr('Work Center unavailable. Resolve the corrective request before starting production.','Poste indisponible. Résolvez la demande corrective avant de démarrer la production.')}</p>{/if}
    {#if qualityStatus==='failed'}<p class="mrp-notice warn"><Icon name="alert" size={17}/>{tr('Quality hold — rework and pass a new check before posting finished stock.','Blocage qualité : effectuez la retouche puis validez un nouveau contrôle avant de comptabiliser les produits finis.')}</p>{/if}
    {@render outputLedger()}
  </form></div>
{:else if view==='bom'}
  <div class="erp-control erp-list-control"><h2>{tr('Bills of Materials','Nomenclatures')}</h2>{@render search(tr('Search bills of materials','Rechercher des nomenclatures'))}</div>
  <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th>{tr('Reference','Référence')}</th><th>{tr('Product','Produit')}</th><th>{tr('BoM Type','Type de nomenclature')}</th><th>{tr('Status','Statut')}</th></tr></thead><tbody>
    {#if matches(bomNumber,product)}<tr><td><button data-testid="record-mrp-bom" class="erp-record-link" onclick={()=>go('bomForm')}>{bomSaved?bomNumber:tr('Draft BoM','Nomenclature brouillon')}</button></td><td>{product}</td><td>{tr('Manufacture this product','Fabriquer ce produit')}</td><td><span class={badge(bomSaved?'ready':'draft')}>{bomSaved?tr('Configured','Configurée'):status('draft')}</span></td></tr>{:else}{@render empty(4)}{/if}
  </tbody></table></div>
{:else if view==='bomForm'}
  {@render crumb(tr('Bills of Materials','Nomenclatures'),bomNumber,'bom')}
  <div class="erp-actionbar"><div class="erp-actions">{#if bomEditable}<button class="erp-btn primary" form="mrp-bom-form" type="submit" data-testid="action-mrpSaveBom">{tr('Save','Enregistrer')}</button><button class="erp-btn ghost" onclick={discardFields}>{tr('Discard','Abandonner')}</button>{/if}<button class="erp-btn outline" onclick={()=>go('order')} data-testid="back-to-mrp-order">{tr('Manufacturing Order','Ordre de fabrication')} <Icon name="arrow" size={15}/></button></div><span class={badge(bomSaved?'ready':'draft')}>{bomSaved?tr('Configured','Configurée'):status('draft')}</span></div>
  {@render alert()}
  <div class="erp-form-layout mrp-form-layout"><form id="mrp-bom-form" class="erp-document mrp-document" onsubmit={submitBom}>
    <div class="erp-doc-heading"><span>{tr('Bill of Materials','Nomenclature')}</span><h1>{product}</h1></div>
    <div class="erp-sheet-fields">{@render sheetField(tr('Quantity','Quantité'),1)}{@render sheetField(tr('BoM Type','Type de nomenclature'),tr('Manufacture this product','Fabriquer ce produit'))}</div>
    <div class="erp-tabs"><span class="active">{tr('Components','Composants')}</span></div>
    <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr('Component','Composant')}</th><th class="numeric">{tr('Quantity per unit','Quantité par unité')}</th></tr></thead><tbody>
      <tr><td>{tr('Desk panel','Panneau de bureau')}</td><td class="numeric">{#if bomEditable}<input data-testid="field-mrpBomPanels" type="number" min="1" step="1" aria-label={tr('Panels per unit','Panneaux par unité')} bind:value={panelsDraft} required/>{:else}<span data-testid="state-mrpBomPanels">{business.mrpBomPanels||'—'}</span>{/if}</td></tr>
      <tr><td>{tr('Hardware kit','Kit de quincaillerie')}</td><td class="numeric">{#if bomEditable}<input data-testid="field-mrpBomHardware" type="number" min="1" step="1" aria-label={tr('Hardware kits per unit','Kits de quincaillerie par unité')} bind:value={hardwareDraft} required/>{:else}<span data-testid="state-mrpBomHardware">{business.mrpBomHardware||'—'}</span>{/if}</td></tr>
    </tbody></table></div>
    <div class="mrp-bom-operation"><span>{tr('Operation','Opération')}</span><strong>{operationsName()}</strong><span>{workCenter()}</span></div>
  </form></div>
{:else if view==='workOrders'}
  <div class="erp-control erp-list-control"><h2>{tr('Work Orders','Ordres de travail')}</h2>{@render search(tr('Search work orders','Rechercher des ordres de travail'))}</div>
  <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th>{tr('Reference','Référence')}</th><th>{tr('Operation','Opération')}</th><th>{tr('Work Center','Poste de travail')}</th><th>{tr('Status','Statut')}</th></tr></thead><tbody>
    {#if orderStatus!=='draft'&&matches(woNumber,operationsName(),workCenter())}<tr><td><button data-testid="record-mrp-work-order" class="erp-record-link" onclick={()=>go('work')}>{woNumber}</button></td><td>{operationsName()}</td><td>{workCenter()}</td><td><span class={badge(equipmentStatus!=='ready'?'fault':opStatus)}>{equipmentStatus!=='ready'?tr('Blocked','Bloqué'):opStatus==='pending'?tr('Waiting for components','En attente de composants'):status(opStatus)}</span></td></tr>
    {:else if orderStatus==='draft'}<tr><td colspan="4" class="erp-list-note">{tr('Confirm the manufacturing order to generate its work order.','Confirmez l’ordre de fabrication pour générer son ordre de travail.')}</td></tr>{:else}{@render empty(4)}{/if}
  </tbody></table></div>
{:else if view==='work'}
  {@render crumb(tr('Work Orders','Ordres de travail'),woNumber,'workOrders')}
  <div class="erp-actionbar"><div class="erp-actions">
    {#if !['inProgress','produced','done'].includes(orderStatus)&&has('mrpStartWork')}<button class="erp-btn primary" data-testid="action-mrpStartWork" onclick={()=>run({type:'mrpStartWork'})}>{tr('Start','Démarrer')}</button>{/if}
    {#if orderStatus==='inProgress'&&has('mrpCompleteWork')}<button class="erp-btn primary" data-testid="action-mrpCompleteWork" onclick={()=>run({type:'mrpCompleteWork'})}>{tr('Finish','Terminer')}</button>{/if}
    <button class="erp-btn outline" data-testid="back-to-mrp-order" onclick={()=>go('order')}>{tr('Manufacturing Order','Ordre de fabrication')} <Icon name="arrow" size={15}/></button>
  </div><span class={badge(opStatus)}>{opStatus==='pending'?tr('Waiting for components','En attente de composants'):status(opStatus)}</span></div>
  <div class="erp-form-layout mrp-form-layout"><div class="erp-document mrp-document">
    {@render linkedApplications()}
    <div class="erp-doc-heading"><span>{tr('Work order','Ordre de travail')}</span><h1>{operationsName()}</h1></div>
    <div class="erp-sheet-fields">{@render sheetField(tr('Reference','Référence'),woNumber)}{@render sheetField(tr('Work Center','Poste de travail'),workCenter())}{@render sheetField(tr('Equipment status','État de l’équipement'),status(equipmentStatus),'state-mrpEquipmentStatus')}{@render sheetField(tr('Product','Produit'),product)}{@render sheetField(tr('Quantity','Quantité'),orderQuantity)}</div>
    <div class="erp-tabs"><span class="active">{tr('Operation','Opération')}</span></div>
    <div class="mrp-operation-panel"><Icon name="layers" size={28}/><div><h3>{operationsName()}</h3><p>{tr('Assemble the desk panels and hardware at the work center. Finish records actual component consumption for the full order.','Assemblez les panneaux et la quincaillerie au poste de travail. Terminer enregistre la consommation réelle des composants de l’ordre complet.')}</p></div><span class={badge(equipmentStatus!=='ready'?'fault':opStatus)}>{equipmentStatus!=='ready'?tr('Blocked','Bloqué'):opStatus==='pending'?tr('Waiting','En attente'):status(opStatus)}</span></div>
    {@render stockRows(true)}
  </div></div>
{:else if view==='checks'}
  <div class="erp-control erp-list-control"><h2>{tr('Quality Checks','Contrôles qualité')}</h2>{@render search(tr('Search quality checks','Rechercher des contrôles qualité'))}</div>
  <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th>{tr('Reference','Référence')}</th><th>{tr('Product','Produit')}</th><th>{tr('Control point','Point de contrôle')}</th><th>{tr('Result','Résultat')}</th></tr></thead><tbody>
    {#if qualityStatus!=='notRequired'&&['produced','done'].includes(orderStatus)&&matches(qcNumber,product,checkName())}<tr><td><button class="erp-record-link" data-testid="record-quality-check" onclick={()=>go('check')}>{qcNumber}</button></td><td>{product}</td><td>{checkName()}</td><td><span class={badge(qualityStatus)}>{status(qualityStatus)}</span></td></tr>
    {:else if qualityStatus==='notRequired'}<tr><td colspan="4" class="erp-list-note">{tr('No quality check is required for this order.','Aucun contrôle qualité n’est requis pour cet ordre.')}</td></tr>
    {:else if !['produced','done'].includes(orderStatus)}<tr><td colspan="4" class="erp-list-note">{tr('Finish the work order before inspecting the fittings.','Terminez l’ordre de travail avant de contrôler les fixations.')}</td></tr>{:else}{@render empty(4)}{/if}
  </tbody></table></div>
{:else if view==='check'}
  {@render crumb(tr('Quality Checks','Contrôles qualité'),qcNumber,'checks')}
  <div class="erp-actionbar"><div class="erp-actions">{#if qualityStatus==='pending'&&has('mrpRecordQuality')}<button class="erp-btn primary mrp-pass" data-testid="action-mrpRecordQuality-pass" onclick={()=>run({type:'mrpRecordQuality',passed:true})}>{tr('Pass','Réussite')}</button><button class="erp-btn outline mrp-fail" data-testid="action-mrpRecordQuality-fail" onclick={()=>run({type:'mrpRecordQuality',passed:false})}>{tr('Fail','Échec')}</button>{/if}<button class="erp-btn outline" onclick={()=>openProduction('manufacturing','orders')}>{tr('Manufacturing Order','Ordre de fabrication')} <Icon name="arrow" size={14}/></button></div><span class={badge(qualityStatus)} data-testid="state-mrpQualityStatus">{status(qualityStatus)}</span></div>
  <div class="erp-form-layout mrp-form-layout"><div class="erp-document mrp-document">
    {@render linkedApplications()}<div class="erp-doc-heading"><span>{tr('Quality Check','Contrôle qualité')}</span><h1>{checkName()}</h1></div>
    <div class="erp-sheet-fields">{@render sheetField(tr('Reference','Référence'),qcNumber)}{@render sheetField(tr('Product','Produit'),product)}{@render sheetField(tr('Manufacturing Order','Ordre de fabrication'),moNumber)}{@render sheetField(tr('Type','Type'),tr('Pass - Fail','Réussite - Échec'))}</div>
    <div class="erp-tabs"><span class="active">{tr('Instructions','Instructions')}</span></div>
    <div class="mrp-inspection"><div class="mrp-inspect-icon"><Icon name="check" size={24}/></div><div><h3>{tr('Inspect the desk fittings','Inspecter les fixations du bureau')}</h3><p>{tr('Acceptance criterion: all fittings must be secure before finished goods are released.','Critère d’acceptation : toutes les fixations doivent être solides avant la libération des produits finis.')}</p><p class={['mrp-observation',(business.mrpReworkCount??0)>0?'ok':'warn']} data-testid="mrp-inspection-observation"><strong>{tr('Observed result (simulation)','Résultat observé (simulation)')} :</strong> {(business.mrpReworkCount??0)>0?tr('Fittings are secure after rework.','Les fixations sont solides après retouche.'):tr('A fitting is loose.','Une fixation est desserrée.')}</p></div></div>
    <div class="mrp-result-strip"><div><span>{tr('Failed checks','Contrôles échoués')}</span><strong data-testid="state-mrpQualityFailures">{business.mrpQualityFailures??0}</strong></div><div><span>{tr('Reworks','Retouches')}</span><strong data-testid="state-mrpReworkCount">{business.mrpReworkCount??0}</strong></div><div><span>{tr('Finished stock','Stock de produits finis')}</span><strong data-testid="state-mrpFinishedStock">{finished}</strong></div></div>
    {#if qualityStatus==='failed'}<p class="mrp-notice warn"><Icon name="alert" size={17}/>{tr('Quality hold: rework in Manufacturing, then return for the new check.','Blocage qualité : effectuez la retouche en Production, puis revenez pour le nouveau contrôle.')}</p>{/if}
  </div></div>
{:else if view==='requests'}
  <div class="erp-control erp-list-control"><h2>{tr('Maintenance Requests','Demandes de maintenance')}</h2>{#if maintenanceStatus==='none'&&equipmentStatus==='fault'&&has('mrpRequestMaintenance')}<button class="erp-btn primary" data-testid="action-mrpRequestMaintenance" onclick={requestMaintenance}>{tr('New Request','Nouvelle demande')}</button>{/if}{@render search(tr('Search maintenance requests','Rechercher des demandes de maintenance'))}</div>
  <div class="mrp-equipment-banner"><div><small>{tr('Work Center','Poste de travail')}</small><strong>{workCenter()}</strong></div><span data-testid="state-mrpEquipmentStatus" class={badge(equipmentStatus)}>{status(equipmentStatus)}</span></div>
  <div class="mrp-maintenance-board" data-testid="mrp-maintenance-board" aria-label={tr('Maintenance stages','Étapes de maintenance')}>
    {#each ['requested','inProgress','done'] as stage}
      <section aria-label={status(stage)}><header><h3>{stage==='done'?tr('Repaired','Réparé'):status(stage)}</h3><span>{maintenanceStatus===stage?1:0}</span></header>
      {#if maintenanceStatus===stage&&matches(mtNumber,repairName(),workCenter())}
        <button class="erp-kanban-card mrp-maintenance-card" data-testid="record-maintenance-request" onclick={()=>go('request')}><strong>{repairName()}</strong><span>{mtNumber}</span><span>{workCenter()}</span><small>{tr('Corrective','Corrective')}</small><span class={badge(stage)}>{stage==='done'?tr('Repaired','Réparé'):status(stage)}</span></button>
      {:else}<p class="mrp-board-empty">{tr('No requests','Aucune demande')}</p>{/if}
      </section>
    {/each}
  </div>
{:else if view==='request'}
  {@render crumb(tr('Maintenance Requests','Demandes de maintenance'),mtNumber,'requests')}
  <div class="erp-actionbar"><div class="erp-actions">
    {#if maintenanceStatus==='requested'&&has('mrpStartMaintenance')}<button class="erp-btn primary" data-testid="action-mrpStartMaintenance" onclick={()=>run({type:'mrpStartMaintenance'})}>{tr('Start Maintenance','Démarrer la maintenance')}</button>{/if}
    {#if maintenanceStatus==='inProgress'&&has('mrpCompleteMaintenance')}<button class="erp-btn primary" data-testid="action-mrpCompleteMaintenance" onclick={()=>run({type:'mrpCompleteMaintenance'})}>{tr('Mark Repaired','Marquer réparé')}</button>{/if}
    <button class="erp-btn outline" onclick={()=>openProduction('manufacturing','workOrders')}>{tr('Work Orders','Ordres de travail')} <Icon name="arrow" size={14}/></button></div>
    <div class="erp-statusbar" aria-label={tr('Maintenance status','Statut de maintenance')}>{#each ['requested','inProgress','done'] as stage}<span class={{current:maintenanceStatus===stage}}>{stage==='done'?tr('Repaired','Réparé'):status(stage)}</span>{/each}</div>
  </div>
  <div class="erp-form-layout mrp-form-layout"><div class="erp-document mrp-document">
    {@render linkedApplications()}<div class="erp-doc-heading"><span>{tr('Maintenance Request','Demande de maintenance')}</span><h1>{repairName()}</h1><span data-testid="state-mrpMaintenanceStatus" class={badge(maintenanceStatus)}>{maintenanceStatus==='done'?tr('Repaired','Réparé'):status(maintenanceStatus)}</span></div>
    <div class="erp-sheet-fields">{@render sheetField(tr('Reference','Référence'),mtNumber)}{@render sheetField(tr('Maintenance Type','Type de maintenance'),tr('Corrective','Corrective'))}{@render sheetField(tr('Work Center','Poste de travail'),workCenter())}{@render sheetField(tr('Equipment status','État de l’équipement'),status(equipmentStatus),'state-mrpEquipmentStatus')}</div>
    <div class="erp-tabs"><span class="active">{tr('Notes','Notes')}</span></div><p>{maintenanceStatus==='done'?tr('Corrective intervention completed. The assembly station is ready to resume work.','Intervention corrective terminée. Le poste de montage est prêt à reprendre le travail.'):tr('The assembly station is unavailable until the corrective intervention is completed.','Le poste de montage est indisponible jusqu’à la fin de l’intervention corrective.')}</p>
  </div></div>
{:else}
  <div class="erp-control erp-list-control"><h2>{tr('Production Stock','Stock de production')}</h2><span class="erp-list-tail">WH/Stock</span></div>
  <div class="erp-form-layout mrp-form-layout"><div class="erp-document mrp-document">
    {@render linkedApplications()}<div class="erp-doc-heading"><span>{tr('Inventory','Inventaire')}</span><h1>{tr('Production inventory','Inventaire de production')}</h1></div>
    <div class="erp-tabs"><span class="active">{tr('Raw components','Composants bruts')}</span></div>
    {@render stockRows(true)}
    <div class="erp-tabs mrp-finished-tab"><span class="active">{tr('Finished goods','Produits finis')}</span></div>
    <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr('Product','Produit')}</th><th class="numeric">{tr('On Hand','En stock')}</th><th>{tr('Location','Emplacement')}</th></tr></thead><tbody><tr><td>{product}</td><td class="numeric" data-testid="state-mrpFinishedStock">{finished}</td><td>WH/Stock</td></tr></tbody></table></div>
    <p class="mrp-stock-note">{tr('Only completed manufacturing orders increase finished stock. Reserved components remain on hand until work is finished.','Seuls les ordres de fabrication clôturés augmentent les produits finis. Les composants réservés restent en stock jusqu’à la fin du travail.')}</p>
  </div></div>
{/if}
</div>
