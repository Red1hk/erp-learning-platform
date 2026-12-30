<script lang="ts">
  import { untrack, tick } from 'svelte'
  import type { Snippet } from 'svelte'
  import type { Action, BusinessState, Lesson, Role } from '../lib/contracts'
  import { quoteTotal, purchaseTotal as procurementTotal } from '../lib/simulation'
  import Icon from './Icon.svelte'
  import OdooManufacturing from './OdooManufacturing.svelte'
  import OdooExpansion from './OdooExpansion.svelte'
  import { workspaceText, type WorkspaceLanguage } from '../lib/workspaceLocale'
  import { translateMessage } from '../lib/i18n'
  import { reservationLabel, type OdooVersion } from '../lib/odooVersion'
  import '../odoo-modules.css'

  type Module = 'crm' | 'sales' | 'purchase' | 'inventory' | 'accounting' | 'contacts' | 'project' | 'manufacturing' | 'quality' | 'maintenance'
  type Screen = 'pipeline' | 'opportunity' | 'rfqs' | 'purchaseOrders' | 'purchaseOrder' | 'quotations' | 'orders' | 'overview' | 'deliveries' | 'receipts' | 'invoices' | 'quotation' | 'delivery' | 'receipt' | 'invoice' | 'launcher' | 'contacts' | 'project' | 'manufacturing' | 'quality' | 'maintenance' | 'productionStock'
  type Feedback = { ok:boolean; message:string; section?:string } | null
  let { business, lesson, feedback, run, coachOpen, toggleCoach, openCatalog, openProgress, onCheck, onInstructions, passed, totalChecks, coach, language = 'en', openHome, openGuide, onReplayTour, theme = 'light', onLanguageChange, onThemeChange, version='20' }: {
    business: BusinessState; lesson: Lesson; version?:OdooVersion; feedback: Feedback; run: (action:Action)=>boolean; coachOpen:boolean; toggleCoach:()=>void; openCatalog:()=>void; openProgress:()=>void; onCheck:()=>void; onInstructions?:()=>void; passed:number; totalChecks:number; coach:Snippet; language?:WorkspaceLanguage; openHome?:()=>void; openGuide?:()=>void; onReplayTour?:()=>void; theme?:'light'|'dark'; onLanguageChange?:(language:WorkspaceLanguage)=>void; onThemeChange?:(theme:'light'|'dark')=>void
  } = $props()
  const productionTranslations:Record<string,string>={Manufacturing:'Production',Quality:'Qualité',Maintenance:'Maintenance',Manufacturer:'Opérateur de production','Quality inspector':'Contrôleur qualité','Maintenance technician':'Technicien de maintenance'}
  const tr = (english:string) => language==='fr'&&productionTranslations[english]?productionTranslations[english]:workspaceText(language, english)
  const moduleNames = {crm:'CRM',sales:'Sales',purchase:'Purchase',inventory:'Inventory',accounting:'Accounting',contacts:'Contacts',project:'Project',manufacturing:'Manufacturing',quality:'Quality',maintenance:'Maintenance'}
  let production = $derived(business.mrpProduct!==undefined)
  let apps = $derived<Module[]>(production?['manufacturing','quality','maintenance','inventory']:['crm','sales','purchase','inventory','accounting',...(business.contactCompany?['contacts' as const]:[]),...(business.projectName?['project' as const]:[])])
  const crmStages = [{id:'new',label:'New'}, {id:'qualified',label:'Qualified'}, {id:'won',label:'Won'}] as const
  const purchaseStatus = {draft:'RFQ',sent:'RFQ Sent',confirmed:'Purchase Order'}
  let roles = $derived<{id:Role;name:string}[]>(production?[{id:'manufacturer',name:'Manufacturer'},{id:'warehouse',name:'Warehouse operator'},{id:'quality-inspector',name:'Quality inspector'},{id:'maintenance-technician',name:'Maintenance technician'}]:lesson.role==='project-manager'?[{id:'project-manager',name:'Project manager'}]:[{id:'salesperson',name:'Salesperson'}, {id:'manager',name:'Sales manager'}, {id:'buyer',name:'Purchase buyer'}, {id:'warehouse',name:'Warehouse operator'}, {id:'accountant',name:'Accountant'}])
  const quoteStatus = {draft:'Draft quotation',sent:'Quotation sent',approval:'Awaiting approval',approved:'Discount approved',confirmed:'Sales Order confirmed'}
  const invoiceStatus = {none:'No invoice',draft:'Draft',posted:'Posted',paid:'Paid'}
  const screens: Record<Screen,string> = {pipeline:'Pipeline',opportunity:'Opportunity',rfqs:'Requests for Quotation',purchaseOrders:'Purchase Orders',purchaseOrder:'Purchase Order',quotations:'Quotations',orders:'Orders',overview:'Inventory Overview',deliveries:'Delivery Orders',receipts:'Receipts',invoices:'Invoices',quotation:'Sales order',delivery:'Delivery order',receipt:'Receipt',invoice:'Customer Invoice',launcher:'Applications',contacts:'Contacts',project:'Projects',manufacturing:'Manufacturing Orders',quality:'Quality Checks',maintenance:'Maintenance Requests',productionStock:'Inventory'}
  // Intentional one-transaction sandbox: identifiers are stable fictional references.
  const seq = () => (lesson.title.match(/^\d+/)?.[0]??'01').padStart(5,'0')
  let documentId = $derived('S'+seq())
  let deliveryId = $derived('WH/OUT/'+seq())
  let receiptId = $derived('WH/IN/'+seq())
  let invoiceId = $derived('INV/2026/'+seq())
  let purchaseId = $derived('P'+seq())
  let pipelineEl = $state<HTMLDivElement>()
  const initialModule = untrack(()=>business.mrpProduct!==undefined?(lesson.section==='quality'?'quality':lesson.section==='maintenance'?'maintenance':'manufacturing'):business.contactCompany?'contacts':business.projectName?'project':business.role==='buyer'?'purchase':business.role==='warehouse'?'inventory':business.role==='accountant'?'accounting':business.crmStage!==undefined&&!business.crmQuotationCreated?'crm':'sales') as Module
  let module = $state<Module>(initialModule)
  let screen = $state<Screen>(initialModule==='manufacturing'||initialModule==='quality'||initialModule==='maintenance'?initialModule:initialModule==='contacts'?'contacts':initialModule==='project'?'project':initialModule==='crm'?'pipeline':initialModule==='purchase'?'rfqs':initialModule==='inventory'?'overview':initialModule==='accounting'?'invoices':'quotations')
  let backScreen = $state<Screen>('quotations')
  let purchaseBackScreen = $state<Screen>('rfqs')
  let menu = $state<'orders'|'purchaseOrders'|'operations'|'customers'|'user'|null>(null)
  let view = $state<'list'|'kanban'>('list')
  let filter = $state('')
  let quoteTab = $state<'lines'|'other'>('lines')
  let modal = $state<'send'|'rfq'|'invoice'|'payment'|null>(null)
  let customerDraft = $state(untrack(()=>business.customer))
  let quantityDraft = $state<number|undefined>(untrack(()=>business.quantity))
  let priceDraft = $state<number|undefined>(untrack(()=>business.unitPrice))
  let discountDraft = $state<number|undefined>(untrack(()=>business.discount))
  let supplierDraft = $state(untrack(()=>business.purchaseSupplier??''))
  let purchaseQuantityDraft = $state<number|undefined>(untrack(()=>business.purchaseQuantity))
  let purchasePriceDraft = $state<number|undefined>(untrack(()=>business.purchaseUnitPrice))
  let deliveryQty = $state<number|undefined>(untrack(()=>business.reserved>0?business.reserved:1))
  let replenishmentQty = $state<number|undefined>(untrack(()=>Math.max(1,business.purchaseStatus==='confirmed'?(business.purchaseQuantity??0)-business.replenished:business.quantity-business.delivered-business.stock)))
  let paymentAmount = $state<number|undefined>(untrack(()=>Math.max(0,Math.round((business.invoiceTotal-business.payment)*100)/100)))
  let expansionNavCounter = $state(0)
  let productionView = $state<'orders'|'workOrders'|'bom'|'checks'|'requests'|'stock'>('orders')
  let manufacturingComponent = $state<ReturnType<typeof OdooManufacturing>>()
  let expansionComponent = $state<ReturnType<typeof OdooExpansion>>()
  let localAlert = $state('')
  let feedbackArmed = $state(false)
  let deliveryStatus = $derived(business.delivered===business.quantity?'Done':business.reserved>0?'Ready':'Waiting')
  let receiptStatus = $derived(business.purchaseStatus==='confirmed'?(business.replenished>=(business.purchaseQuantity??0)?'Done':'Ready'):business.replenished>0?'Done':'Ready')
  let receiptDemand = $derived(business.purchaseStatus==='confirmed'?Math.max(0,(business.purchaseQuantity??0)-business.replenished):Math.max(0,business.quantity-business.delivered-business.stock))
  let receiptExists = $derived(business.purchaseStatus!==undefined?business.purchaseStatus==='confirmed':lesson.actions.includes('replenish'))
  let quoteExists = $derived(business.crmStage===undefined||business.crmQuotationCreated===true)
  let opportunityName = $derived(business.customer+' — '+business.product)
  let purchaseTotal = $derived(procurementTotal(business))
  let purchaseDraftTotal = $derived(purchaseQuantityDraft!==undefined&&purchasePriceDraft!==undefined&&Number.isSafeInteger(purchaseQuantityDraft)&&purchaseQuantityDraft>0&&Number.isFinite(purchasePriceDraft)&&purchasePriceDraft>=0?procurementTotal({...business,purchaseQuantity:purchaseQuantityDraft,purchaseUnitPrice:purchasePriceDraft}):null)
  let purchaseEditable = $derived(lesson.actions.includes('editPurchase')&&business.purchaseStatus!==undefined&&business.purchaseStatus!=='confirmed')
  let purchaseDirty = $derived(supplierDraft!==business.purchaseSupplier||purchaseQuantityDraft!==business.purchaseQuantity||purchasePriceDraft!==business.purchaseUnitPrice)
  // Odoo-style mobile Kanban stays horizontally scrollable. When the board
  // opens, focus its actual occupied stage rather than hiding a won record.
  $effect(()=>{
    const stage=business.crmStage
    const board=pipelineEl
    if(screen==='pipeline'&&stage&&board){
      void tick().then(()=>{
        if(board.scrollWidth<=board.clientWidth)return
        const column=board.querySelector<HTMLElement>('[data-testid="crm-column-'+stage+'"]')
        if(column)board.scrollLeft=column.offsetLeft-board.offsetLeft
      })
    }
  })
  let crmStageLabel = $derived(crmStages.find(x=>x.id===business.crmStage)?.label??'')
  let opportunityMatches = $derived(business.crmStage!==undefined&&[opportunityName,crmStageLabel,tr(crmStageLabel),business.customer,business.product].some(x=>x.toLowerCase().includes(filter.toLowerCase().trim())))
  let remaining = $derived(Math.max(0,business.quantity-business.delivered))
  let due = $derived(Math.max(0,Math.round((business.invoiceTotal-business.payment)*100)/100))
  let dirty = $derived(customerDraft!==business.customer || quantityDraft!==business.quantity || priceDraft!==business.unitPrice || discountDraft!==business.discount)
  let editable = $derived(lesson.actions.includes('editQuote')&&business.quoteStatus!=='confirmed')
  let canReceive = $derived(lesson.actions.includes('replenish'))
  let currentList = $derived(screen==='quotation'?backScreen:screen==='purchaseOrder'?purchaseBackScreen:screen==='opportunity'?'pipeline':screen==='delivery'?'deliveries':screen==='receipt'?'receipts':screen==='invoice'?'invoices':screen)
  let isForm = $derived(['quotation','opportunity','purchaseOrder','delivery','receipt','invoice'].includes(screen))
  let rowExists = $derived((screen==='quotations'&&quoteExists) || (screen==='rfqs'&&business.purchaseStatus!==undefined) || (screen==='purchaseOrders'&&business.purchaseStatus==='confirmed') || (screen==='orders'&&business.quoteStatus==='confirmed') || (screen==='deliveries'&&business.quoteStatus==='confirmed') || (screen==='receipts'&&receiptExists) || (screen==='invoices'&&business.invoiceStatus!=='none'))
  let listId = $derived(screen==='rfqs'||screen==='purchaseOrders'?purchaseId:screen==='deliveries'?deliveryId:screen==='receipts'?receiptId:screen==='invoices'?invoiceId:documentId)
  let listStatus = $derived(screen==='rfqs'||screen==='purchaseOrders'?purchaseStatus[business.purchaseStatus??'draft']:screen==='deliveries'?deliveryStatus:screen==='receipts'?receiptStatus:screen==='invoices'?invoiceStatus[business.invoiceStatus]:quoteStatus[business.quoteStatus])
  let listRecord = $derived(screen==='rfqs'||screen==='purchaseOrders'?'rfq':screen==='deliveries'?'delivery':screen==='receipts'?'receipt':screen==='invoices'?'invoice':'quotation')
  let matches = $derived(rowExists&&[listId,business.customer,business.product,listStatus,tr(listStatus),business.purchaseSupplier??''].some(x=>x.toLowerCase().includes(filter.toLowerCase().trim())))
  let formId = $derived(screen==='opportunity'?opportunityName:screen==='purchaseOrder'?purchaseId:screen==='quotation'?documentId:screen==='delivery'?deliveryId:screen==='receipt'?receiptId:invoiceId)

  let purchaseList = $derived(screen==='rfqs'||screen==='purchaseOrders')
  let listPartner = $derived(purchaseList||screen==='receipts'?(business.purchaseSupplier??tr('Supplier')):business.customer)
  let listAmount = $derived(purchaseList?money(purchaseTotal):screen==='deliveries'?String(business.quantity):screen==='receipts'?String(business.purchaseStatus==='confirmed'?business.purchaseQuantity??0:business.replenished):screen==='invoices'?money(business.invoiceTotal):money(quoteTotal(business)))

  function money(v:number,currency=business.currency){
    try{return new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en',{style:'currency',currency}).format(v)}catch{return v.toFixed(2)+' '+currency}
  }
  function initFields(){
    customerDraft=business.customer;quantityDraft=business.quantity;priceDraft=business.unitPrice;discountDraft=business.discount
    supplierDraft=business.purchaseSupplier??'';purchaseQuantityDraft=business.purchaseQuantity;purchasePriceDraft=business.purchaseUnitPrice
    deliveryQty=business.reserved>0?business.reserved:1
    replenishmentQty=Math.max(1,business.purchaseStatus==='confirmed'?(business.purchaseQuantity??0)-business.replenished:business.quantity-business.delivered-business.stock)
    paymentAmount=due
  }
  let dialogEl = $state<HTMLDialogElement>()
  let modalOpener: HTMLElement | null = null
  $effect(()=>{if(dialogEl&&modal&&!dialogEl.open)dialogEl.showModal()})
  let draftTotal = $derived.by(()=>{
    if(quantityDraft===undefined||priceDraft===undefined||discountDraft===undefined||!Number.isSafeInteger(quantityDraft)||quantityDraft<1||!Number.isFinite(priceDraft)||priceDraft<0||!Number.isFinite(discountDraft)||discountDraft<0||discountDraft>100)return null
    try{return quoteTotal({...business,quantity:quantityDraft,unitPrice:priceDraft,discount:discountDraft})}catch{return null}
  })
  function discardGuard(){
    if((screen==='manufacturing'||screen==='quality'||screen==='maintenance'||screen==='productionStock')&&manufacturingComponent&&!manufacturingComponent.confirmLeave())return false
    if((screen==='contacts'||screen==='project')&&expansionComponent&&!expansionComponent.confirmLeave())return false
    if(screen==='quotation'&&editable&&dirty){
      if(!window.confirm(tr('Discard unsaved changes to this quotation?')))return false
      initFields()
    }
    if(screen==='purchaseOrder'&&purchaseEditable&&purchaseDirty){
      if(!window.confirm(tr('Discard unsaved changes to this request for quotation?')))return false
      initFields()
    }
    return true
  }
  function exitTo(fn:()=>void){if(discardGuard())fn()}
  function switchRole(e:Event){
    const select=e.currentTarget as HTMLSelectElement
    const role=select.value as Role
    if(discardGuard())apply({type:'role',role})
    else select.value=business.role
  }

  function clearFeedback(){localAlert='';feedbackArmed=false}
  function navigate(next:Screen, nextModule:Module=module){
    if(!discardGuard())return
    expansionNavCounter++;module=nextModule;screen=next;menu=null;filter='';modal=null;quoteTab='lines';clearFeedback()
  }
  function openApp(app:Module){
    if(production){if(app==='manufacturing')openProduction('manufacturing','orders');else if(app==='quality')openProduction('quality','checks');else if(app==='maintenance')openProduction('maintenance','requests');else if(app==='inventory')openProduction('productionStock','stock');return}
    navigate(app==='contacts'?'contacts':app==='project'?'project':app==='crm'?'pipeline':app==='sales'?'quotations':app==='purchase'?'rfqs':app==='inventory'?'overview':'invoices',app)}
  function openProduction(next:Screen,target:typeof productionView){
    if(!discardGuard())return
    productionView=target;expansionNavCounter++;screen=next;module=next==='productionStock'?'inventory':next as Module;menu=null;filter='';modal=null;clearFeedback()
  }
  function openRecord(){
    if(screen==='quotations'||screen==='orders'){backScreen=screen;navigate('quotation','sales')}
    else if(screen==='rfqs'||screen==='purchaseOrders'){purchaseBackScreen=screen;navigate('purchaseOrder','purchase')}
    else if(screen==='pipeline')navigate('opportunity','crm')
    else if(screen==='deliveries')navigate('delivery','inventory')
    else if(screen==='receipts')navigate('receipt','inventory')
    else if(screen==='invoices')navigate('invoice','accounting')
  }
  function smartOpportunity(){navigate('opportunity','crm')}
  function smartQuotation(){backScreen=business.quoteStatus==='confirmed'?'orders':'quotations';navigate('quotation','sales')}
  function smartPurchase(){purchaseBackScreen=business.purchaseStatus==='confirmed'?'purchaseOrders':'rfqs';navigate('purchaseOrder','purchase')}
  function smartReceipt(){navigate('receipt','inventory')}
  function createLinkedQuote(){if(apply({type:'createQuotationFromOpportunity'})){smartQuotation();feedbackArmed=true;queueMicrotask(focusRecord)}}
  function savePurchase(e:SubmitEvent){
    e.preventDefault()
    if(purchaseQuantityDraft===undefined||purchasePriceDraft===undefined){localAlert='Enter a valid quantity and unit price.';return}
    apply({type:'editPurchase',supplier:supplierDraft,quantity:purchaseQuantityDraft,unitPrice:purchasePriceDraft})
  }
  function smartDelivery(){navigate('delivery','inventory')}
  function smartInvoice(){navigate('invoice','accounting')}
  function sourceOrder(){backScreen=business.quoteStatus==='confirmed'?'orders':'quotations';navigate('quotation','sales')}
  function apply(action:Action){
    localAlert='';feedbackArmed=true
    const ok=run(action)
    // Transaction commits synchronously; fields refresh in the next reactive update.
    if(ok)queueMicrotask(initFields)
    return ok
  }
  function saveQuote(e:SubmitEvent){
    e.preventDefault()
    if(quantityDraft===undefined||priceDraft===undefined||discountDraft===undefined){localAlert='Enter a valid quantity, unit price and discount.';return}
    apply({type:'editQuote',customer:customerDraft,quantity:quantityDraft,unitPrice:priceDraft,discount:discountDraft})
  }
  function submitModal(){
    if(modal==='send'){if(apply({type:'sendQuote'}))finishModal()}
    else if(modal==='rfq'){if(apply({type:'sendRfq'}))finishModal()}
    else if(modal==='invoice'){if(apply({type:'createInvoice'})){finishModal(false);navigate('invoice','accounting');feedbackArmed=true;queueMicrotask(focusRecord)}}
    else if(modal==='payment'){
      if(paymentAmount===undefined){localAlert='Enter an amount first.';return}
      if(apply({type:'registerPayment',amount:paymentAmount}))finishModal()
    }
  }
  function quantityAction(kind:'deliverStock'|'replenish'){
    const qty=kind==='deliverStock'?deliveryQty:replenishmentQty
    if(qty===undefined){localAlert='Enter a quantity first.';return}
    apply({type:kind,quantity:qty})
  }
  function showModal(kind:'send'|'rfq'|'invoice'|'payment'){
    clearFeedback();modalOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;modal=kind
    if(kind==='payment')paymentAmount=due
  }
  function finishModal(restore=true){dialogEl?.close();modal=null;if(restore){const opener=modalOpener;queueMicrotask(()=>{if(opener?.isConnected)opener.focus();else focusRecord()})}}
  function closeModal(){finishModal();clearFeedback()}
  function statusBadgeClass(status:string){return ['Done','Ready','Paid','Sales Order confirmed','Posted','Discount approved','Won','Purchase Order'].includes(status)?'odoo-badge ok':status==='Waiting'||status==='Awaiting approval'?'odoo-badge warn':'odoo-badge'}
  function focusRecord(){const node=document.getElementById('business-record');node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'})}
</script>

{#snippet alert()}
  {#if localAlert}<div class="erp-alert error" role="alert" data-testid="feedback"><Icon name="alert" size={18}/>{tr(localAlert)}</div>
  {:else if feedbackArmed&&feedback}<div class={['erp-alert', feedback.ok?'success':'error']} role="status" data-testid="feedback"><Icon name={feedback.ok?'check':'alert'} size={18}/>{translateMessage(language, feedback.message)}</div>{/if}
{/snippet}

<div class={["erp-desktop",{"mrp-mode":production}]}>
  <header class="erp-navbar">
    <button class="erp-app-switch" data-testid="nav-apps" aria-label={tr("Applications")} title={tr("Applications")} onclick={()=>navigate('launcher')}><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{#each [3,10,17] as x}{#each [3,10,17] as y}<rect {x} {y} width="4" height="4" rx=".7"/>{/each}{/each}</svg></button>
    <span class="erp-module-name">{tr(screen==='launcher'?'Applications':moduleNames[module])}</span>
    {#if screen!=='launcher'}
      <nav class="erp-menu" aria-label={tr("ERP modules")}>
        {#if module==='crm'}
          <button data-testid="nav-pipeline" onclick={()=>navigate('pipeline','crm')}>{tr("Pipeline")}</button>
        {:else if module==='purchase'}
          <div class="erp-dropdown"><button data-testid="menu-purchase-orders" aria-expanded={menu==='purchaseOrders'} onclick={()=>menu=menu==='purchaseOrders'?null:'purchaseOrders'}>{tr("Orders")} <span aria-hidden="true">▾</span></button>
            {#if menu==='purchaseOrders'}<div class="erp-menu-items"><button data-testid="nav-rfqs" onclick={()=>navigate('rfqs','purchase')}>{tr("Requests for Quotation")}</button><button data-testid="nav-purchase-orders" onclick={()=>navigate('purchaseOrders','purchase')}>{tr("Purchase Orders")}</button></div>{/if}
          </div>
        {:else if module==='sales'}
          <div class="erp-dropdown"><button data-testid="menu-orders" aria-expanded={menu==='orders'} onclick={()=>menu=menu==='orders'?null:'orders'}>{tr("Orders")} <span aria-hidden="true">▾</span></button>
            {#if menu==='orders'}<div class="erp-menu-items"><button data-testid="nav-quotations" onclick={()=>navigate('quotations','sales')}>{tr("Quotations")}</button><button data-testid="nav-orders" onclick={()=>navigate('orders','sales')}>{tr("Orders")}</button></div>{/if}
          </div>
        {:else if module==='contacts'}
          <button data-testid="nav-contacts" onclick={()=>navigate('contacts','contacts')}>{tr('Contacts')}</button>
        {:else if module==='project'}
          <button data-testid="nav-projects" onclick={()=>navigate('project','project')}>{tr('Projects')}</button>
        {:else if module==='manufacturing'}
          <button data-testid="nav-mrp-orders" onclick={()=>openProduction('manufacturing','orders')}>{language==='fr'?'Ordres de fabrication':'Manufacturing Orders'}</button>
          <button data-testid="nav-mrp-work-orders" onclick={()=>openProduction('manufacturing','workOrders')}>{language==='fr'?'Ordres de travail':'Work Orders'}</button>
          <button data-testid="nav-mrp-bom" onclick={()=>openProduction('manufacturing','bom')}>{language==='fr'?'Nomenclatures':'Bills of Materials'}</button>
        {:else if module==='quality'}
          <button data-testid="nav-quality-checks" onclick={()=>openProduction('quality','checks')}>{language==='fr'?'Contrôles qualité':'Quality Checks'}</button>
        {:else if module==='maintenance'}
          <button data-testid="nav-maintenance-requests" onclick={()=>openProduction('maintenance','requests')}>{language==='fr'?'Demandes de maintenance':'Maintenance Requests'}</button>
        {:else if module==='inventory'&&production}
          <button data-testid="nav-production-stock" onclick={()=>openProduction('productionStock','stock')}>{language==='fr'?'Stock de production':'Production Stock'}</button>
        {:else if module==='inventory'}
          <button data-testid="nav-overview" onclick={()=>navigate('overview','inventory')}>{tr("Overview")}</button>
          <div class="erp-dropdown"><button data-testid="menu-operations" aria-expanded={menu==='operations'} onclick={()=>menu=menu==='operations'?null:'operations'}>{tr("Operations")} <span aria-hidden="true">▾</span></button>
            {#if menu==='operations'}<div class="erp-menu-items"><button data-testid="nav-receipts" onclick={()=>navigate('receipts','inventory')}>{tr("Receipts")}</button><button data-testid="nav-deliveries" onclick={()=>navigate('deliveries','inventory')}>{tr("Deliveries")}</button></div>{/if}
          </div>
        {:else}
          <div class="erp-dropdown"><button data-testid="menu-customers" aria-expanded={menu==='customers'} onclick={()=>menu=menu==='customers'?null:'customers'}>{tr("Customers")} <span aria-hidden="true">▾</span></button>
            {#if menu==='customers'}<div class="erp-menu-items"><button data-testid="nav-invoices" onclick={()=>navigate('invoices','accounting')}>{tr("Invoices")}</button></div>{/if}
          </div>
        {/if}
      </nav>
    {/if}
    <div class="erp-nav-right">
      <span class="erp-company">Atlas Seating</span>
      <label class="erp-role"><span class="sr-only">{tr("Acting as")}</span><span class="erp-avatar" aria-hidden="true"><Icon name="user" size={17}/></span><select data-testid="role-select" aria-label={tr("Acting as")} value={business.role} disabled={!lesson.actions.includes('role')} onchange={switchRole}>{#each roles as role}<option value={role.id}>{tr(role.name)}</option>{/each}</select></label>
      <button class="erp-nav-coach" data-testid="coach-toggle" aria-label={tr("Coach")} aria-expanded={coachOpen} onclick={toggleCoach}><Icon name="book" size={17}/><span>{tr("Coach")}</span></button>
    </div>
  </header>
  <div class="erp-training-bar">
    <div class="erp-path-links"><button data-testid="nav-odoo-catalog" aria-label={tr("ERP Lab home")} onclick={()=>exitTo(openCatalog)}><Icon name="back" size={14}/> {tr("Course")}</button><span class="erp-training-divider"></span><button data-testid="nav-portal-progress" onclick={()=>exitTo(openProgress)}>{tr("My progress")}</button><span class="erp-sandbox-label">{tr("Training database · Fictional records")} · Odoo {version}.0</span></div>
    {#if openHome || openGuide || onReplayTour || onLanguageChange || onThemeChange}
      <div class="erp-portal-controls">
        {#if openHome}<button data-testid="nav-portal-home" onclick={()=>exitTo(openHome!)}><Icon name="home" size={14}/> {tr("Portal")}</button>{/if}
        {#if openGuide}<button data-testid="nav-portal-guide" onclick={()=>exitTo(openGuide!)}><Icon name="help" size={14}/> {tr("Guide")}</button>{/if}
        {#if onReplayTour}<button data-testid="replay-tour" aria-label={language==='fr'?'Revoir la visite de la page':'Replay page tour'} title={language==='fr'?'Visite de la page':'Page tour'} onclick={onReplayTour}><Icon name="light" size={14}/> <span>{language==='fr'?'Visite':'Tour'}</span></button>{/if}
        {#if onLanguageChange}<label><span class="sr-only">{tr("Language")}</span><select class="erp-preference" data-testid="workspace-language-select" aria-label={tr("Language")} value={language} onchange={event=>onLanguageChange?.(event.currentTarget.value as WorkspaceLanguage)}><option value="en">EN</option><option value="fr">FR</option></select></label>{/if}
        {#if onThemeChange}<label><span class="sr-only">{tr("Appearance")}</span><select class="erp-preference" data-testid="workspace-theme-select" aria-label={tr("Appearance")} value={theme} onchange={event=>onThemeChange?.(event.currentTarget.value as 'light'|'dark')}><option value="light">{tr("Light")}</option><option value="dark">{tr("Dark")}</option></select></label>{/if}
      </div>
    {/if}
    <nav class="erp-lesson-shortcuts" aria-label={tr("Mission shortcuts")}>{#if onInstructions}<button class="erp-mobile-instructions" data-testid="instructions-shortcut" onclick={onInstructions}><Icon name="book" size={14}/> {tr("Instructions")}</button>{/if}<button data-tour="business-record-shortcut" onclick={focusRecord}><Icon name="file" size={14}/> {tr("Business record")}</button><span>{passed}/{totalChecks}</span><button data-tour="check-shortcut" onclick={onCheck}><Icon name="check" size={14}/> {tr("Check results")}</button></nav>
  </div>

  <div class={['erp-body',{'coach-visible':coachOpen}]}>
    <section class="erp-surface" tabindex="-1" id="business-record" aria-label={tr("ERP business workspace")} data-testid="erp-workspace">
      {#if screen==='launcher'}
        <div class="erp-launcher">
          <div class="erp-launcher-head"><h2>Atlas Seating</h2><span>{tr("Training database")}</span></div>
          <div class="erp-app-grid">
            {#each apps as app}
              <button data-testid={'app-'+app} onclick={()=>openApp(app)}>
                <span class={'erp-tile '+app+'-tile'}>
                  <svg width="47" height="47" viewBox="0 0 48 48" aria-hidden="true">
                    {#if app==='crm'}
                      <path d="M5 7h38L31 23v13l-13 7V23z" fill="#987292"/><path d="M5 7h23L19 23z" fill="#e4a3ae"/><path d="M31 23v13l-13 7V23z" fill="#725476"/><circle cx="38" cy="8" r="5" fill="#d8bc75"/>
                    {:else if app==='sales'}
                      <path d="M4 37h40v6H4z" fill="#855f80"/><path d="M7 24h9v13H7z" fill="#c998be"/><path d="M19 15h9v22h-9z" fill="#a77f9d"/><path d="M31 5h10v32H31z" fill="#765675"/>
                    {:else if app==='purchase'}
                      <path d="M7 14h34l-3 21H11z" fill="#69a8a6"/><path d="M7 14h16l1 21H11z" fill="#a8cdb9"/><path d="M1 7h8l6 27h22" fill="none" stroke="#287f83" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="41" r="4" fill="#526a78"/><circle cx="33" cy="41" r="4" fill="#526a78"/>
                    {:else if app==='inventory'}
                      <path d="M4 13 24 3l20 10v24L24 46 4 37z" fill="#a6bc8d"/><path d="M4 13 24 23v23L4 37z" fill="#e0bc78"/><path d="M24 23 44 13v24L24 46z" fill="#648d79"/><path d="m12 9 20 10v10l-7-4v-9L5 7" fill="#fff3" opacity=".78"/>
                    {:else if app==='manufacturing'}
                      <path d="M4 42V19l14 8V15l13 7V5h8v37Z" fill="#8d7092"/><path d="M4 42h35v4H4Z" fill="#664e6c"/><path d="M9 32h7v6H9m11-6h7v6h-7m11-6h5v6h-5" fill="#f2decf"/><path d="M37 5h4v37h-4z" fill="#c7a1ba"/>
                    {:else if app==='quality'}
                      <path d="M7 5h28l6 6v32H7Z" fill="#6a9f92"/><path d="M35 5v8h6" fill="#c6dfc6"/><path d="m12 23 8 8 15-17" stroke="#fff" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 36h22" stroke="#fff" stroke-width="2"/>
                    {:else if app==='maintenance'}
                      <circle cx="21" cy="25" r="18" fill="#deb17a"/><path d="M43 5c-7-3-14 2-14 10l-20 20a5 5 0 1 0 7 7l20-20c8 1 13-7 10-14l-8 8-6-6z" fill="#7c8b9e" stroke="#fff" stroke-width="1.5"/>
                    {:else if app==='contacts'}
                      <rect x="4" y="5" width="40" height="38" rx="5" fill="#e4ae71"/><rect x="8" y="5" width="15" height="38" rx="3" fill="#c98670"/><circle cx="16" cy="18" r="5" fill="#fff"/><path d="M7 32c0-10 18-10 18 0z" fill="#fff"/><path d="M29 17h11m-11 7h8m-8 7h11" stroke="#fff" stroke-width="2.5"/>
                    {:else if app==='project'}
                      <rect x="5" y="5" width="14" height="36" rx="3" fill="#7e9fae"/><rect x="21" y="5" width="11" height="25" rx="3" fill="#dcb57e"/><rect x="34" y="5" width="9" height="31" rx="3" fill="#729e86"/><path d="m8 17 3 3 5-7m8 4 2 3 4-7m6 4 2 2 3-6" fill="none" stroke="#fff" stroke-width="2"/>
                    {:else}
                      <rect x="8" y="4" width="32" height="40" rx="5" fill="#7e6685"/><rect x="8" y="4" width="32" height="12" rx="4" fill="#b59ab8"/><rect x="13" y="21" width="8" height="6" rx="1.4" fill="#fff" opacity=".9"/><rect x="26" y="21" width="8" height="6" rx="1.4" fill="#fff" opacity=".9"/><rect x="13" y="32" width="8" height="6" rx="1.4" fill="#fff" opacity=".9"/><rect x="26" y="32" width="8" height="6" rx="1.4" fill="#82c7b6"/>
                    {/if}
                  </svg>
                </span>{tr(moduleNames[app])}
              </button>
            {/each}
          </div>
          <p>{tr("Only apps in this training database are shown.")}</p>
        </div>
      {:else if screen==='manufacturing'||screen==='quality'||screen==='maintenance'||screen==='productionStock'}
        {@render alert()}
        {#key expansionNavCounter}
          <OdooManufacturing bind:this={manufacturingComponent} module={screen} initialView={screen==='quality'?'checks':screen==='maintenance'?'requests':screen==='productionStock'?'stock':productionView} {language} {business} {lesson} run={apply} {clearFeedback} {openProduction}/>
        {/key}
      {:else if screen==='contacts'||screen==='project'}
        {@render alert()}
        {#key expansionNavCounter}
          <OdooExpansion bind:this={expansionComponent} module={screen} {language} {business} run={apply} {clearFeedback}/>
        {/key}
      {:else if screen==='overview'}
        <div class="erp-control"><h2>{tr("Inventory Overview")}</h2></div>
        {@render alert()}
        <div class="erp-overview">
          <article class="erp-operation"><div><h3>{tr("Receipts")}</h3><span>Atlas Seating</span></div><button class="erp-btn primary" data-testid="card-receipts" onclick={()=>navigate('receipts','inventory')}>{receiptExists&&receiptStatus!=='Done'?'1':'0'} {tr('To Process')}</button><button class="erp-btn outline" onclick={()=>navigate('receipts','inventory')}>{tr("All transfers")} <Icon name="arrow" size={15}/></button><p><span class="odoo-badge">{business.replenished} {tr('received')}</span></p></article>
          <article class="erp-operation"><div><h3>{tr("Delivery Orders")}</h3><span>Atlas Seating</span></div><button class="erp-btn primary" data-testid="card-deliveries" onclick={()=>navigate('deliveries','inventory')}>{business.quoteStatus==='confirmed'&&remaining>0?'1':'0'} {tr('To Process')}</button><button class="erp-btn outline" onclick={()=>navigate('deliveries','inventory')}>{tr("All transfers")} <Icon name="arrow" size={15}/></button><p><span class="odoo-badge">{business.reserved} {tr('reserved')} · {business.delivered} {tr('delivered')}</span></p></article>
        </div>
      {:else if screen==='pipeline'}
        <div class="erp-control erp-list-control">
          <h2>{tr("Pipeline")}</h2><div class="erp-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input aria-label={tr("Search opportunities")} placeholder={tr("Search…")} bind:value={filter}/>{#if filter}<button aria-label={tr("Clear search")} onclick={()=>filter=''}>×</button>{/if}</div><span class="crm-pipeline-filter"><Icon name="user" size={14}/> {tr("My pipeline")}</span>
        </div>
        {@render alert()}
        {#if business.crmStage===undefined}<div class="erp-list-note">{tr("No CRM opportunity is attached to this scenario.")}</div>{/if}
        <div class="crm-pipeline" bind:this={pipelineEl} data-testid="crm-pipeline" aria-label={tr("Opportunity pipeline")}>
          {#each crmStages as stage}
            <section aria-label={tr(stage.label)} data-testid={'crm-column-'+stage.id}>
              <header><div><h3>{tr(stage.label)}</h3><span>{opportunityMatches&&business.crmStage===stage.id?1:0}</span></div><div class="crm-stage-meter"><span class={{filled:opportunityMatches&&business.crmStage===stage.id}}></span></div></header>
              {#if opportunityMatches&&business.crmStage===stage.id}
                <button class="erp-kanban-card crm-opportunity-card" data-testid="record-opportunity" onclick={openRecord}><strong>{opportunityName}</strong><span>{business.customer}</span><small>{business.crmQuotationCreated?money(quoteTotal(business))+' · '+tr('Linked quotation'):tr('Unquoted opportunity')}</small><footer><span><Icon name="user" size={14}/> {tr("Sales team")}</span><span>{tr(stage.label)}</span></footer></button>
              {/if}
            </section>
          {/each}
        </div>
      {:else if !isForm}
        <div class="erp-control erp-list-control">{#if screen==='rfqs'&&purchaseEditable&&business.purchaseStatus==='draft'}<button class="erp-btn primary" data-testid="new-rfq" title={tr("Open the existing seeded training RFQ")} onclick={openRecord}>{tr("New")}</button>{/if}{#if screen==='quotations'&&quoteExists&&editable&&business.quoteStatus==='draft'}<button class="erp-btn primary" data-testid="new-quotation" title={tr("Open the existing seeded training draft")} onclick={openRecord}>{tr("New")}</button>{/if}<h2>{tr(screens[screen])}</h2><div class="erp-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input aria-label={tr("Search records")} placeholder={tr("Search…")} bind:value={filter}/>{#if filter}<button aria-label={tr("Clear search")} onclick={()=>filter=''}>×</button>{/if}</div><div class="erp-list-tail"><span>{matches?'1-1 / 1':'0 / 0'}</span><div class="erp-view-switch" aria-label={tr("View type")}><button data-testid="view-list" aria-label={tr("List view")} aria-pressed={view==='list'} onclick={()=>view='list'}><Icon name="menu" size={17}/></button><button data-testid="view-kanban" aria-label={tr("Kanban view")} aria-pressed={view==='kanban'} onclick={()=>view='kanban'}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="7" height="6" rx=".7"/><rect x="14" y="4" width="7" height="11" rx=".7"/><rect x="3" y="13" width="7" height="7" rx=".7"/></svg></button></div></div></div>
        {@render alert()}
        {#if screen==='rfqs'&&rowExists}<div class="purchase-overview" aria-label={tr("Purchase status summary")}>
          <div><strong>{business.purchaseStatus==='draft'?1:0}</strong><span>{tr("To Send")}</span></div><div><strong>{business.purchaseStatus==='sent'?1:0}</strong><span>{tr("Sent")}</span></div><div><strong>{business.purchaseStatus==='confirmed'?1:0}</strong><span>{tr("Purchase Orders")}</span></div>
        </div>{/if}
        {#if screen==='quotations'&&quoteExists&&editable&&business.quoteStatus==='draft'}<div class="erp-list-note">{tr("This training database has one preloaded draft. New or the record number opens it.")}</div>{/if}
        {#if view==='list'}
          <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th>{tr("Number")}</th><th>{tr(purchaseList?'Vendor':screen==='receipts'?'Contact':'Customer')}</th><th>{tr("Product")}</th><th class="numeric">{tr(screen==='deliveries'||screen==='receipts'?'Quantity':'Total')}</th><th>{tr("Status")}</th></tr></thead><tbody>
            {#if matches}<tr><td><button class="erp-record-link" data-testid={'record-'+listRecord} onclick={openRecord}>{listId}</button></td><td>{listPartner}</td><td>{business.product}</td><td class="numeric">{listAmount}</td><td><span class={statusBadgeClass(listStatus)}>{tr(listStatus)}</span></td></tr>
            {:else}<tr><td colspan="5"><div class="erp-empty"><Icon name="file" size={35}/><h3>{tr(filter?'No matching records':'No records yet')}</h3><p>{tr(filter?'Try another search term.':'Records will appear when they exist in the training database.')}</p></div></td></tr>{/if}
          </tbody></table></div>
        {:else}
          <div class="erp-kanban"><section><h3>{tr(matches?listStatus:'Records')} <span>{matches?1:0}</span></h3>{#if matches}<button class="erp-kanban-card" data-testid={'record-'+listRecord} onclick={openRecord}><strong>{listId}</strong><span>{listPartner}</span><span>{business.product}</span><small>{tr(listStatus)}</small></button>{:else}<p class="muted">{tr("No records")}</p>{/if}</section></div>
        {/if}
      {:else}
        <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>navigate(currentList,module)}>{tr(screens[currentList])}</button><span aria-hidden="true">/</span><strong>{formId}</strong></div><span class="erp-pagination">1 / 1</span></div>
        <div class="erp-actionbar">
          <div class="erp-actions">
            {#if screen==='quotation'}
              {#if lesson.actions.includes('sendQuote')&&business.quoteStatus!=='confirmed'}<button class="erp-btn primary" data-testid="open-send" disabled={dirty} onclick={()=>showModal('send')}>{tr("Send by Email")}</button>{/if}
              {#if lesson.actions.includes('confirmQuote')&&business.quoteStatus!=='confirmed'}<button class="erp-btn primary" data-testid="action-confirmQuote" disabled={dirty} onclick={()=>apply({type:'confirmQuote'})}>{tr("Confirm")}</button>{/if}
              {#if lesson.actions.includes('approveDiscount')&&business.quoteStatus==='approval'}<button class="erp-btn outline" data-testid="action-approveDiscount" onclick={()=>apply({type:'approveDiscount'})} title={tr("Training database custom discount approval")}>{tr("Approve Discount")}</button>{/if}
              {#if lesson.actions.includes('createInvoice')&&business.quoteStatus==='confirmed'&&business.invoiceStatus==='none'}<button class="erp-btn primary" data-testid="open-create-invoice" onclick={()=>showModal('invoice')}>{tr("Create Invoice")}</button>{/if}
              {#if editable}<button class="erp-btn outline" type="submit" form="erp-quote-form" data-testid="action-editQuote">{tr("Save")}</button><button class="erp-btn ghost" onclick={()=>{initFields();clearFeedback()}}>{tr("Discard")}</button>{/if}
            {:else if screen==='opportunity'}
              {#if business.crmStage==='new'&&lesson.actions.includes('qualifyOpportunity')}<button class="erp-btn primary" data-testid="action-qualifyOpportunity" onclick={()=>apply({type:'qualifyOpportunity'})}>{tr("Qualify")}</button>{/if}
              {#if business.crmStage==='qualified'&&!business.crmQuotationCreated&&lesson.actions.includes('createQuotationFromOpportunity')}<button class="erp-btn primary" data-testid="action-createQuotationFromOpportunity" onclick={createLinkedQuote}>{tr("New Quotation")}</button>{/if}
              {#if business.crmStage==='qualified'&&business.quoteStatus==='confirmed'&&lesson.actions.includes('markOpportunityWon')}<button class="erp-btn primary" data-testid="action-markOpportunityWon" onclick={()=>apply({type:'markOpportunityWon'})}>{tr("Mark Won")}</button>{/if}
            {:else if screen==='purchaseOrder'}
              {#if lesson.actions.includes('sendRfq')&&business.purchaseStatus==='draft'}<button class="erp-btn primary" data-testid="open-send-rfq" disabled={purchaseDirty} onclick={()=>showModal('rfq')}>{tr("Send by Email")}</button>{/if}
              {#if lesson.actions.includes('confirmPurchase')&&business.purchaseStatus!=='confirmed'}<button class="erp-btn primary" data-testid="action-confirmPurchase" disabled={purchaseDirty} onclick={()=>apply({type:'confirmPurchase'})}>{tr("Confirm Order")}</button>{/if}
              {#if purchaseEditable}<button class="erp-btn outline" type="submit" form="erp-purchase-form" data-testid="action-editPurchase">{tr("Save")}</button><button class="erp-btn ghost" onclick={()=>{initFields();clearFeedback()}}>{tr("Discard")}</button>{/if}
            {:else if screen==='delivery'}
              {#if lesson.actions.includes('reserveStock')&&remaining>0}<button class="erp-btn outline" title={tr("Reserve available stock")} data-testid="action-reserveStock" onclick={()=>apply({type:'reserveStock'})}>{reservationLabel(version,language)}</button>{/if}
              {#if lesson.actions.includes('deliverStock')&&remaining>0}<button class="erp-btn primary" data-testid="action-deliverStock" onclick={()=>quantityAction('deliverStock')}>{tr("Validate")}</button>{/if}
            {:else if screen==='receipt'}
              {#if canReceive&&receiptExists&&(business.purchaseStatus===undefined||receiptStatus!=='Done')}<button class="erp-btn primary" data-testid="action-replenish" onclick={()=>quantityAction('replenish')}>{tr("Validate")}</button>{/if}
            {:else if screen==='invoice'}
              {#if lesson.actions.includes('postInvoice')&&business.invoiceStatus==='draft'}<button class="erp-btn primary" data-testid="action-postInvoice" onclick={()=>apply({type:'postInvoice'})}>{tr("Confirm")}</button>{/if}
              {#if lesson.actions.includes('registerPayment')&&business.invoiceStatus==='posted'}<button class="erp-btn primary" data-testid="open-payment" onclick={()=>showModal('payment')}>{tr("Pay")}</button>{/if}
            {/if}
          </div>
          {#if screen==='quotation'}
            <div class="erp-statusbar" aria-label={tr("Quotation status")}><span class={{current:business.quoteStatus==='draft'}}>{tr("Quotation")}</span><span class={{current:business.quoteStatus==='sent'||business.quoteStatus==='approval'||business.quoteStatus==='approved'}}>{tr("Quotation Sent")}</span><span class={{current:business.quoteStatus==='confirmed'}}>{tr("Sales Order")}</span></div>
          {:else if screen==='opportunity'}
            <div class="erp-statusbar" aria-label={tr("Opportunity stage")}>{#each crmStages as stage}<span class={{current:business.crmStage===stage.id}}>{tr(stage.label)}</span>{/each}</div>
          {:else if screen==='purchaseOrder'}
            <div class="erp-statusbar" aria-label={tr("Purchase status")}><span class={{current:business.purchaseStatus==='draft'}}>{tr("RFQ")}</span><span class={{current:business.purchaseStatus==='sent'}}>{tr("RFQ Sent")}</span><span class={{current:business.purchaseStatus==='confirmed'}}>{tr("Purchase Order")}</span></div>
          {:else if screen==='delivery'||screen==='receipt'}
            <div class="erp-statusbar" aria-label={tr("Transfer status")}><span class={{current:screen==='delivery'&&deliveryStatus==='Waiting'}}>{tr("Waiting")}</span><span class={{current:screen==='delivery'?deliveryStatus==='Ready':receiptStatus==='Ready'}}>{tr("Ready")}</span><span class={{current:screen==='delivery'?deliveryStatus==='Done':receiptStatus==='Done'}}>{tr("Done")}</span></div>
          {:else}
            <div class="erp-statusbar" aria-label={tr("Invoice status")}><span class={{current:business.invoiceStatus==='draft'}}>{tr("Draft")}</span><span class={{current:business.invoiceStatus==='posted'||business.invoiceStatus==='paid'}}>{tr("Posted")}</span></div>
          {/if}
        </div>
        {#if !modal}{@render alert()}{/if}
        <div class="erp-form-layout">
          <div class="erp-document">
            <div class="erp-smart-row">
              {#if screen==='quotation'&&business.quoteStatus==='confirmed'}<button data-testid="smart-delivery" onclick={smartDelivery}><Icon name="box" size={24}/><span><strong>1</strong> {tr("Delivery")}</span></button>{/if}
              {#if screen==='quotation'&&business.invoiceStatus!=='none'}<button data-testid="smart-invoice" onclick={smartInvoice}><Icon name="file" size={23}/><span><strong>1</strong> {tr("Invoices")}</span></button>{/if}
              {#if screen==='quotation'&&business.crmQuotationCreated}<button data-testid="smart-opportunity" onclick={smartOpportunity}><Icon name="user" size={23}/><span><strong>1</strong> {tr("Opportunity")}</span></button>{/if}
              {#if screen==='opportunity'&&business.crmQuotationCreated}<button data-testid="smart-quotation" onclick={smartQuotation}><Icon name="file" size={23}/><span><strong>1</strong> {tr(business.quoteStatus==='confirmed'?'Orders':'Quotations')}</span></button>{/if}
              {#if screen==='purchaseOrder'&&receiptExists}<button data-testid="smart-receipt" onclick={smartReceipt}><Icon name="box" size={23}/><span><strong>1</strong> {tr("Receipt")}</span></button>{/if}
              {#if screen==='receipt'&&business.purchaseStatus==='confirmed'}<button data-testid="smart-purchase" onclick={smartPurchase}><Icon name="file" size={23}/><span><strong>1</strong> {tr("Purchase Order")}</span></button>{/if}
              {#if screen==='delivery'||screen==='invoice'||(screen==='receipt'&&business.purchaseStatus===undefined)}<button data-testid="smart-order" onclick={sourceOrder}><Icon name="file" size={23}/><span><strong>1</strong> {tr("Sales Order")}</span></button>{/if}
            </div>
            <div class="erp-doc-heading">
              <span>{tr(screen==='opportunity'?'Opportunity':screen==='purchaseOrder'?(business.purchaseStatus==='confirmed'?'Purchase Order':'Request for Quotation'):screen==='quotation'?(business.quoteStatus==='confirmed'?'Sales Order':'Quotation'):screen==='delivery'?'Delivery Order':screen==='receipt'?'Receipt':'Customer Invoice')}</span><h1>{formId}</h1>{#if screen==='opportunity'&&business.crmStage==='won'}<span class="crm-won-ribbon">{tr("Won")}</span>{/if}{#if screen==='delivery'&&business.delivered>0&&remaining>0}<span class="erp-backorder-tag">{tr('Backorder')} · {remaining} {tr('units remaining')}</span>{/if}
              {#if screen==='quotation'}<span data-testid="state-quoteStatus" class={statusBadgeClass(quoteStatus[business.quoteStatus])}>{tr(quoteStatus[business.quoteStatus])}</span>
              {:else if screen==='opportunity'}<span data-testid="state-crmStage" class={statusBadgeClass(crmStageLabel)}>{tr(crmStageLabel)}</span>
              {:else if screen==='purchaseOrder'}<span data-testid="state-purchaseStatus" class={statusBadgeClass(purchaseStatus[business.purchaseStatus??'draft'])}>{tr(purchaseStatus[business.purchaseStatus??'draft'])}</span>
              {:else if screen==='invoice'}<span data-testid="state-invoiceStatus" class={statusBadgeClass(invoiceStatus[business.invoiceStatus])}>{tr(invoiceStatus[business.invoiceStatus])}</span>
              {:else}<span class={statusBadgeClass(screen==='delivery'?deliveryStatus:receiptStatus)}>{tr(screen==='delivery'?deliveryStatus:receiptStatus)}</span>{/if}
            </div>

            {#if screen==='quotation'}
              <form id="erp-quote-form" onsubmit={saveQuote}>
                <div class="erp-sheet-fields"><label><span>{tr("Customer")}</span>{#if editable}<input data-testid="field-customer" bind:value={customerDraft} required maxlength="160"/>{:else}<strong>{business.customer}</strong>{/if}</label><div><span>{tr("Pricelist")}</span><strong>{tr('Public Pricelist')} ({business.currency})</strong></div><div><span>{tr("Company")}</span><strong>Atlas Seating</strong></div><div><span>{tr("Salesperson")}</span><strong>{tr("Sales team")}</strong></div></div>
                <div class="erp-tabs"><button type="button" class={{active:quoteTab==='lines'}} onclick={()=>quoteTab='lines'}>{tr("Order Lines")}</button><button type="button" class={{active:quoteTab==='other'}} onclick={()=>quoteTab='other'}>{tr("Other Info")}</button></div>
                <div hidden={quoteTab!=='lines'}>
                  <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr("Product")}</th><th class="numeric">{tr("Quantity")}</th><th class="numeric">{tr("Unit Price")}</th><th class="numeric">{tr("Disc.%")}</th>{#if business.quoteStatus==='confirmed'}<th class="numeric">{tr("Delivered")}</th>{/if}<th class="numeric">{tr("Amount")}</th></tr></thead><tbody><tr><td>{business.product}</td>
                    <td class="numeric">{#if editable}<input aria-label={tr("Quantity")} data-testid="field-quantity" type="number" min="1" step="1" bind:value={quantityDraft} required/>{:else}<span data-testid="state-quantity">{business.quantity}</span>{/if}</td>
                    <td class="numeric">{#if editable}<input aria-label={tr("Unit Price")} data-testid="field-unitPrice" type="number" min="0" step=".01" bind:value={priceDraft} required/>{:else}{money(business.unitPrice)}{/if}</td>
                    <td class="numeric">{#if editable}<input aria-label={tr("Discount (%)")} data-testid="field-discount" type="number" min="0" max="100" step=".01" bind:value={discountDraft} required/>{:else}<span data-testid="state-discount">{business.discount}%</span>{/if}</td>
                    {#if business.quoteStatus==='confirmed'}<td class="numeric">{business.delivered}</td>{/if}
                    <td class="numeric">{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</td>
                  </tr></tbody></table></div>
                  <div class="erp-amounts"><div><span>{tr("Untaxed Amount")}</span><strong>{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</strong></div><div class="erp-total"><span>{tr("Total")}</span><strong data-testid="state-quoteTotal">{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</strong></div>{#if dirty}<span class="erp-unsaved">{tr('Preview · saved:')} {money(quoteTotal(business))}</span>{/if}</div>
                </div>
                <div class="erp-other-info" hidden={quoteTab!=='other'}><h3>{tr("Sales")}</h3><dl><div><dt>{tr("Approval threshold (training policy)")}</dt><dd>{business.threshold}%</dd></div><div><dt>{tr("Invoicing Policy")}</dt><dd>{tr("Delivered quantities")}</dd></div></dl></div>
              </form>
            {:else if screen==='opportunity'}
              <div class="crm-revenue"><span>{tr("Quotation amount")}</span><strong>{business.crmQuotationCreated?money(quoteTotal(business)):'—'}</strong></div>
              <div class="erp-sheet-fields"><div><span>{tr("Customer")}</span><strong>{business.customer}</strong></div><div><span>{tr("Salesperson")}</span><strong>{tr("Sales team")}</strong></div><div><span>{tr("Sales Team")}</span><strong>{tr("Sales")}</strong></div><div><span>{tr("Product interest")}</span><strong>{business.product}</strong></div></div>
              <div class="erp-tabs"><span class="active">{tr("Internal Notes")}</span></div>
              <p class="crm-record-note">{tr(business.crmQuotationCreated?'A quotation is linked to this opportunity.':business.crmStage==='qualified'?'The opportunity is qualified and can be quoted.':'This opportunity is new.')}</p>
            {:else if screen==='purchaseOrder'}
              <form id="erp-purchase-form" onsubmit={savePurchase}>
                <div class="erp-sheet-fields"><label><span>{tr("Vendor")}</span>{#if purchaseEditable}<input aria-label={tr("Vendor")} data-testid="field-purchaseSupplier" bind:value={supplierDraft} required maxlength="160"/>{:else}<strong>{business.purchaseSupplier}</strong>{/if}</label><div><span>{tr("Buyer")}</span><strong>{tr("Purchase team")}</strong></div><div><span>{tr("Currency")}</span><strong>{business.currency}</strong></div><div><span>{tr("Deliver To")}</span><strong>{tr("WH/Stock: Receipts")}</strong></div></div>
                <div class="erp-tabs"><span class="active">{tr("Products")}</span></div>
                <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr("Product")}</th><th class="numeric">{tr("Quantity")}</th>{#if business.purchaseStatus==='confirmed'}<th class="numeric">{tr("Received")}</th>{/if}<th class="numeric">{tr("Unit Price")}</th><th class="numeric">{tr("Amount")}</th></tr></thead><tbody><tr><td>{business.product}</td>
                  <td class="numeric">{#if purchaseEditable}<input aria-label={tr("Purchase quantity")} data-testid="field-purchaseQuantity" type="number" min="1" step="1" bind:value={purchaseQuantityDraft} required/>{:else}<span data-testid="state-purchaseQuantity">{business.purchaseQuantity}</span>{/if}</td>
                  {#if business.purchaseStatus==='confirmed'}<td class="numeric">{business.replenished}</td>{/if}
                  <td class="numeric">{#if purchaseEditable}<input aria-label={tr("Purchase unit price")} data-testid="field-purchaseUnitPrice" type="number" min="0" step=".01" bind:value={purchasePriceDraft} required/>{:else}<span data-testid="state-purchaseUnitPrice">{money(business.purchaseUnitPrice??0)}</span>{/if}</td>
                  <td class="numeric">{purchaseEditable?(purchaseDraftTotal===null?'—':money(purchaseDraftTotal)):money(purchaseTotal)}</td>
                </tr></tbody></table></div>
                <div class="erp-amounts"><div><span>{tr("Untaxed Amount")}</span><strong>{purchaseEditable?(purchaseDraftTotal===null?'—':money(purchaseDraftTotal)):money(purchaseTotal)}</strong></div><div class="erp-total"><span>{tr("Total")}</span><strong data-testid="state-purchaseTotal">{purchaseEditable?(purchaseDraftTotal===null?'—':money(purchaseDraftTotal)):money(purchaseTotal)}</strong></div>{#if purchaseEditable&&purchaseDirty}<span class="erp-unsaved">{tr('Preview · saved:')} {money(purchaseTotal)}</span>{/if}</div>
              </form>
            {:else if screen==='delivery'||screen==='receipt'}
              <div class="erp-sheet-fields"><div><span>{tr(screen==='delivery'?'Delivery Address':'Receive From')}</span><strong>{screen==='delivery'?business.customer:(business.purchaseSupplier??tr('Supplier'))}</strong></div><div><span>{tr("Operation Type")}</span><strong>{tr(screen==='delivery'?'Atlas Seating: Delivery Orders':'Atlas Seating: Receipts')}</strong></div><div><span>{tr("Source Document")}</span><button class="erp-record-link" onclick={screen==='receipt'&&business.purchaseStatus==='confirmed'?smartPurchase:sourceOrder}>{screen==='receipt'&&business.purchaseStatus==='confirmed'?purchaseId:documentId}</button></div><div><span>{tr(screen==='delivery'?'Source Location':'Destination Location')}</span><strong>WH/Stock</strong></div></div>
              <div class="erp-tabs"><span class="active">{tr("Operations")}</span></div>
              <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr("Product")}</th><th class="numeric">{tr("Demand")}</th>{#if screen==='delivery'}<th class="numeric">{tr("Reserved")}</th>{/if}<th class="numeric">{tr("Quantity")}</th></tr></thead><tbody><tr><td>{business.product}</td><td class="numeric">{screen==='delivery'?remaining:receiptDemand}</td>{#if screen==='delivery'}<td class="numeric">{business.reserved}</td>{/if}
                <td class="numeric">{#if screen==='delivery'&&lesson.actions.includes('deliverStock')&&remaining>0}<input aria-label={tr("Delivery quantity")} data-testid="field-delivery" type="number" min="1" step="1" bind:value={deliveryQty}/>{:else if screen==='receipt'&&canReceive&&(business.purchaseStatus===undefined||receiptStatus!=='Done')}<input aria-label={tr("Receipt quantity")} data-testid="field-replenishment" type="number" min="1" step="1" bind:value={replenishmentQty}/>{:else}{screen==='delivery'?business.delivered:business.replenished}{/if}</td></tr></tbody></table></div>
              <p class="erp-transfer-note">{tr("Training simplification: transfers and backorders are represented by this single cumulative record.")}</p><div class="erp-inventory-summary"><div><span>{tr("On Hand")}</span><strong data-testid="state-stock">{business.stock}</strong></div><div><span>{tr("Reserved")}</span><strong data-testid="state-reserved">{business.reserved}</strong></div><div><span>{tr("Delivered")}</span><strong data-testid="state-delivered">{business.delivered}</strong></div><div><span>{tr("Remaining")}</span><strong>{remaining}</strong></div>{#if screen==='receipt'}<div><span>{tr("Received to date")}</span><strong>{business.replenished}</strong></div>{/if}</div>
            {:else}
              <div class="erp-sheet-fields"><div><span>{tr("Customer")}</span><strong>{business.customer}</strong></div><div><span>{tr("Journal")}</span><strong>{tr('Customer Invoices')} ({business.currency})</strong></div><div><span>{tr("Source")}</span><button class="erp-record-link" onclick={sourceOrder}>{documentId}</button></div><div><span>{tr("Payment Status")}</span><strong>{tr(business.invoiceStatus==='paid'?'Paid':business.payment>0?'Partial':'Not Paid')}</strong></div></div>
              <div class="erp-tabs"><span class="active">{tr("Invoice Lines")}</span></div>
              <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>{tr("Product")}</th><th class="numeric">{tr("Quantity")}</th><th class="numeric">{tr("Price")}</th><th class="numeric">{tr("Disc.%")}</th><th class="numeric">{tr("Amount")}</th></tr></thead><tbody><tr><td>{business.product}</td><td class="numeric" data-testid="state-invoiceQuantity">{business.invoiceQuantity}</td><td class="numeric">{money(business.unitPrice)}</td><td class="numeric">{business.discount}%</td><td class="numeric">{money(business.invoiceTotal)}</td></tr></tbody></table></div>
              <div class="erp-amounts"><div class="erp-total"><span>{tr("Total")}</span><strong data-testid="state-invoiceTotal">{money(business.invoiceTotal)}</strong></div><div><span>{tr("Paid")}</span><strong data-testid="state-payment">{money(business.payment)}</strong></div><div><span>{tr("Amount Due")}</span><strong>{money(due)}</strong></div></div>
            {/if}
          </div>
          <aside class="erp-chatter" aria-label={tr("Record chatter")}>
            <div class="erp-chatter-title"><Icon name="file" size={17}/> {tr('Chatter')} <span>{business.history.length} {tr('events')}</span></div>
            {#if business.notes.length}<div class="erp-note">{#each business.notes as note}<p>{translateMessage(language, note)}</p>{/each}</div>{/if}
            {#if business.history.length}<ul>{#each [...business.history].reverse() as event}<li><span class="erp-chatter-avatar">{tr(roles.find(r=>r.id===event.role)?.name??event.role).slice(0,1)}</span><div><strong>{tr(roles.find(r=>r.id===event.role)?.name??event.role)}</strong><p>{translateMessage(language, event.message)}</p></div></li>{/each}</ul>{:else}<p class="muted">{tr("Record changes will appear here.")}</p>{/if}
          </aside>
        </div>
      {/if}
    </section>
    {#if coachOpen}{@render coach()}{/if}
  </div>

  {#if modal}
    <dialog class="erp-modal" bind:this={dialogEl} aria-labelledby="erp-modal-title" oncancel={e=>{e.preventDefault();closeModal()}}>
        <div class="erp-modal-heading"><h2 id="erp-modal-title">{tr(modal==='send'||modal==='rfq'?'Compose Email':modal==='invoice'?'Create Invoices':'Register Payment')}</h2><button aria-label={tr("Close dialog")} class="icon-btn" onclick={closeModal}><Icon name="x" size={19}/></button></div>
        <div class="erp-modal-content">
          {#if modal==='send'}<div class="erp-dialog-field"><span>{tr("Recipients")}</span><strong>{business.customer}</strong></div><div class="erp-dialog-field"><span>{tr("Subject")}</span><strong>{tr('Quotation')} {documentId}</strong></div><p>{tr('Dear')} {business.customer},<br/>{language==='fr'? `Veuillez trouver votre devis pour ${business.product} (${money(quoteTotal(business))}).` : `Please find your quotation for ${business.product} (${money(quoteTotal(business))}).`}</p><p class="muted">{tr("Simulated email only. Nothing is sent externally.")}</p>
          {:else if modal==='rfq'}<div class="erp-dialog-field"><span>{tr("Recipients")}</span><strong>{business.purchaseSupplier}</strong></div><div class="erp-dialog-field"><span>{tr("Subject")}</span><strong>{tr('Request for Quotation')} {purchaseId}</strong></div><p>{tr('Dear')} {business.purchaseSupplier},<br/>{language==='fr'? `Veuillez trouver notre demande de prix pour ${business.purchaseQuantity} × ${business.product} (${money(purchaseTotal)}).` : `Please find the request for ${business.purchaseQuantity} × ${business.product} (${money(purchaseTotal)}).`}</p><p class="muted">{tr("Simulated vendor email only. Nothing is sent externally.")}</p>
          {:else if modal==='invoice'}<div class="erp-dialog-field"><span>{tr("Create Invoice")}</span><strong>{tr("Regular invoice")}</strong></div><p>{tr("Use the delivered quantity to create the customer invoice.")}</p><div class="erp-dialog-field"><span>{tr("Delivered")}</span><strong>{business.delivered} / {business.quantity}</strong></div>
          {:else}<div class="erp-dialog-field"><span>{tr("Journal")}</span><strong>{tr("Bank")}</strong></div><div class="erp-dialog-field"><span>{tr("Payment Method")}</span><strong>{tr("Manual")}</strong></div><label class="erp-dialog-field"><span>{tr('Amount')} ({business.currency})</span><input data-testid="field-payment" type="number" min=".01" step=".01" bind:value={paymentAmount}/></label><p class="muted">{tr('Amount due:')} {money(due)}</p>{/if}
          {@render alert()}
        </div>
        <div class="erp-modal-footer"><button class="erp-btn primary" data-testid={'action-'+(modal==='send'?'sendQuote':modal==='rfq'?'sendRfq':modal==='invoice'?'createInvoice':'registerPayment')} onclick={submitModal}>{tr(modal==='send'||modal==='rfq'?'Send':modal==='invoice'?'Create Draft Invoice':'Create Payment')}</button><button class="erp-btn outline" onclick={closeModal}>{tr("Cancel")}</button></div>
    </dialog>
  {/if}
</div>
