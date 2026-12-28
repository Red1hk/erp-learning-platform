<script lang="ts">
  import { untrack } from 'svelte'
  import type { Snippet } from 'svelte'
  import type { Action, BusinessState, Lesson, Role } from '../lib/contracts'
  import { quoteTotal } from '../lib/simulation'
  import Icon from './Icon.svelte'

  type Module = 'sales' | 'inventory' | 'accounting'
  type Screen = 'quotations' | 'orders' | 'overview' | 'deliveries' | 'receipts' | 'invoices' | 'quotation' | 'delivery' | 'receipt' | 'invoice' | 'launcher'
  type Feedback = { ok:boolean; message:string; section?:string } | null
  let { business, lesson, feedback, run, coachOpen, toggleCoach, openCatalog, openProgress, onCheck, passed, totalChecks, coach }: {
    business: BusinessState; lesson: Lesson; feedback: Feedback; run: (action:Action)=>boolean; coachOpen:boolean; toggleCoach:()=>void; openCatalog:()=>void; openProgress:()=>void; onCheck:()=>void; passed:number; totalChecks:number; coach:Snippet
  } = $props()
  const moduleNames = {sales:'Sales',inventory:'Inventory',accounting:'Accounting'}
  const roles: {id:Role;name:string}[] = [{id:'salesperson',name:'Salesperson'}, {id:'manager',name:'Sales manager'}, {id:'warehouse',name:'Warehouse operator'}, {id:'accountant',name:'Accountant'}]
  const quoteStatus = {draft:'Draft quotation',sent:'Quotation sent',approval:'Awaiting approval',approved:'Discount approved',confirmed:'Sales Order confirmed'}
  const invoiceStatus = {none:'No invoice',draft:'Draft',posted:'Posted',paid:'Paid'}
  const screens: Record<Screen,string> = {quotations:'Quotations',orders:'Orders',overview:'Inventory Overview',deliveries:'Delivery Orders',receipts:'Receipts',invoices:'Invoices',quotation:'Sales order',delivery:'Delivery order',receipt:'Receipt',invoice:'Customer Invoice',launcher:'Applications'}
  // Intentional one-transaction sandbox: identifiers are stable fictional references.
  const seq = () => (lesson.title.match(/^\d+/)?.[0]??'01').padStart(5,'0')
  let documentId = $derived('S'+seq())
  let deliveryId = $derived('WH/OUT/'+seq())
  let receiptId = $derived('WH/IN/'+seq())
  let invoiceId = $derived('INV/2026/'+seq())
  let module = $state<Module>(untrack(()=>business.role==='warehouse'?'inventory':business.role==='accountant'?'accounting':'sales'))
  let screen = $state<Screen>(untrack(()=>business.role==='warehouse'?'overview':business.role==='accountant'?'invoices':'quotations'))
  let backScreen = $state<Screen>('quotations')
  let menu = $state<'orders'|'operations'|'customers'|'user'|null>(null)
  let view = $state<'list'|'kanban'>('list')
  let filter = $state('')
  let quoteTab = $state<'lines'|'other'>('lines')
  let modal = $state<'send'|'invoice'|'payment'|null>(null)
  let customerDraft = $state(untrack(()=>business.customer))
  let quantityDraft = $state<number|undefined>(untrack(()=>business.quantity))
  let priceDraft = $state<number|undefined>(untrack(()=>business.unitPrice))
  let discountDraft = $state<number|undefined>(untrack(()=>business.discount))
  let deliveryQty = $state<number|undefined>(untrack(()=>business.reserved>0?business.reserved:1))
  let replenishmentQty = $state<number|undefined>(untrack(()=>Math.max(1,business.quantity-business.delivered-business.stock)))
  let paymentAmount = $state<number|undefined>(untrack(()=>Math.max(0,Math.round((business.invoiceTotal-business.payment)*100)/100)))
  let localAlert = $state('')
  let feedbackArmed = $state(false)
  let deliveryStatus = $derived(business.delivered===business.quantity?'Done':business.reserved>0?'Ready':'Waiting')
  let receiptStatus = $derived(business.replenished>0?'Done':'Ready')
  let remaining = $derived(Math.max(0,business.quantity-business.delivered))
  let due = $derived(Math.max(0,Math.round((business.invoiceTotal-business.payment)*100)/100))
  let dirty = $derived(customerDraft!==business.customer || quantityDraft!==business.quantity || priceDraft!==business.unitPrice || discountDraft!==business.discount)
  let editable = $derived(lesson.actions.includes('editQuote')&&business.quoteStatus!=='confirmed')
  let canReceive = $derived(lesson.actions.includes('replenish'))
  let currentList = $derived(screen==='quotation'?backScreen:screen==='delivery'?'deliveries':screen==='receipt'?'receipts':screen==='invoice'?'invoices':screen)
  let isForm = $derived(['quotation','delivery','receipt','invoice'].includes(screen))
  let rowExists = $derived(screen==='quotations' || (screen==='orders'&&business.quoteStatus==='confirmed') || (screen==='deliveries'&&business.quoteStatus==='confirmed') || (screen==='receipts'&&canReceive) || (screen==='invoices'&&business.invoiceStatus!=='none'))
  let listId = $derived(screen==='deliveries'?deliveryId:screen==='receipts'?receiptId:screen==='invoices'?invoiceId:documentId)
  let listStatus = $derived(screen==='deliveries'?deliveryStatus:screen==='receipts'?receiptStatus:screen==='invoices'?invoiceStatus[business.invoiceStatus]:quoteStatus[business.quoteStatus])
  let listRecord = $derived(screen==='deliveries'?'delivery':screen==='receipts'?'receipt':screen==='invoices'?'invoice':'quotation')
  let matches = $derived(rowExists&&[listId,business.customer,business.product,listStatus].some(x=>x.toLowerCase().includes(filter.toLowerCase().trim())))
  let formId = $derived(screen==='quotation'?documentId:screen==='delivery'?deliveryId:screen==='receipt'?receiptId:invoiceId)

  function money(v:number,currency=business.currency){
    try{return new Intl.NumberFormat('en',{style:'currency',currency}).format(v)}catch{return v.toFixed(2)+' '+currency}
  }
  function initFields(){
    customerDraft=business.customer;quantityDraft=business.quantity;priceDraft=business.unitPrice;discountDraft=business.discount
    deliveryQty=business.reserved>0?business.reserved:1
    replenishmentQty=Math.max(1,business.quantity-business.delivered-business.stock)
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
    if(screen==='quotation'&&editable&&dirty){
      if(!window.confirm('Discard unsaved changes to this quotation?'))return false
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
    module=nextModule;screen=next;menu=null;filter='';modal=null;quoteTab='lines';clearFeedback()
  }
  function openApp(app:Module){navigate(app==='sales'?'quotations':app==='inventory'?'overview':'invoices',app)}
  function openRecord(){
    if(screen==='quotations'||screen==='orders'){backScreen=screen;navigate('quotation','sales')}
    else if(screen==='deliveries')navigate('delivery','inventory')
    else if(screen==='receipts')navigate('receipt','inventory')
    else if(screen==='invoices')navigate('invoice','accounting')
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
  function showModal(kind:'send'|'invoice'|'payment'){
    clearFeedback();modalOpener=document.activeElement instanceof HTMLElement?document.activeElement:null;modal=kind
    if(kind==='payment')paymentAmount=due
  }
  function finishModal(restore=true){dialogEl?.close();modal=null;if(restore){const opener=modalOpener;queueMicrotask(()=>{if(opener?.isConnected)opener.focus();else focusRecord()})}}
  function closeModal(){finishModal();clearFeedback()}
  function statusBadgeClass(status:string){return ['Done','Ready','Paid','Sales Order confirmed','Posted','Discount approved'].includes(status)?'odoo-badge ok':status==='Waiting'||status==='Awaiting approval'?'odoo-badge warn':'odoo-badge'}
  function focusRecord(){const node=document.getElementById('business-record');node?.focus({preventScroll:true});node?.scrollIntoView({block:'start'})}
</script>

{#snippet alert()}
  {#if localAlert}<div class="erp-alert error" role="alert" data-testid="feedback"><Icon name="alert" size={18}/>{localAlert}</div>
  {:else if feedbackArmed&&feedback}<div class={['erp-alert', feedback.ok?'success':'error']} role="status" data-testid="feedback"><Icon name={feedback.ok?'check':'alert'} size={18}/>{feedback.message}</div>{/if}
{/snippet}

<div class="erp-desktop">
  <header class="erp-navbar">
    <button class="erp-app-switch" data-testid="nav-apps" aria-label="Applications" title="Applications" onclick={()=>navigate('launcher')}><svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">{#each [3,10,17] as x}{#each [3,10,17] as y}<rect {x} {y} width="4" height="4" rx=".7"/>{/each}{/each}</svg></button>
    <span class="erp-module-name">{screen==='launcher'?'Applications':moduleNames[module]}</span>
    {#if screen!=='launcher'}
      <nav class="erp-menu" aria-label="ERP modules">
        {#if module==='sales'}
          <div class="erp-dropdown"><button data-testid="menu-orders" aria-expanded={menu==='orders'} onclick={()=>menu=menu==='orders'?null:'orders'}>Orders <span aria-hidden="true">▾</span></button>
            {#if menu==='orders'}<div class="erp-menu-items"><button data-testid="nav-quotations" onclick={()=>navigate('quotations','sales')}>Quotations</button><button data-testid="nav-orders" onclick={()=>navigate('orders','sales')}>Orders</button></div>{/if}
          </div>
        {:else if module==='inventory'}
          <button data-testid="nav-overview" onclick={()=>navigate('overview','inventory')}>Overview</button>
          <div class="erp-dropdown"><button data-testid="menu-operations" aria-expanded={menu==='operations'} onclick={()=>menu=menu==='operations'?null:'operations'}>Operations <span aria-hidden="true">▾</span></button>
            {#if menu==='operations'}<div class="erp-menu-items"><button data-testid="nav-receipts" onclick={()=>navigate('receipts','inventory')}>Receipts</button><button data-testid="nav-deliveries" onclick={()=>navigate('deliveries','inventory')}>Deliveries</button></div>{/if}
          </div>
        {:else}
          <div class="erp-dropdown"><button data-testid="menu-customers" aria-expanded={menu==='customers'} onclick={()=>menu=menu==='customers'?null:'customers'}>Customers <span aria-hidden="true">▾</span></button>
            {#if menu==='customers'}<div class="erp-menu-items"><button data-testid="nav-invoices" onclick={()=>navigate('invoices','accounting')}>Invoices</button></div>{/if}
          </div>
        {/if}
      </nav>
    {/if}
    <div class="erp-nav-right">
      <span class="erp-company">Atlas Seating</span>
      <label class="erp-role"><span class="sr-only">Acting as</span><span class="erp-avatar" aria-hidden="true"><Icon name="user" size={17}/></span><select data-testid="role-select" aria-label="Acting as" value={business.role} disabled={!lesson.actions.includes('role')} onchange={switchRole}>{#each roles as role}<option value={role.id}>{role.name}</option>{/each}</select></label>
      <button class="erp-nav-coach" data-testid="coach-toggle" aria-label="Coach" aria-expanded={coachOpen} onclick={toggleCoach}><Icon name="book" size={17}/><span>Coach</span></button>
    </div>
  </header>
  <div class="erp-training-bar">
    <div><button aria-label="ERP Lab home" onclick={()=>exitTo(openCatalog)}><Icon name="back" size={14}/> Course</button><span class="erp-training-divider"></span><button onclick={()=>exitTo(openProgress)}>My progress</button><span class="erp-sandbox-label">Training database · Fictional records</span></div>
    <nav class="erp-lesson-shortcuts" aria-label="Mission shortcuts"><button onclick={focusRecord}><Icon name="file" size={14}/> Business record</button><span>{passed}/{totalChecks}</span><button onclick={onCheck}><Icon name="check" size={14}/> Check results</button></nav>
  </div>

  <div class={['erp-body',{'coach-visible':coachOpen}]}>
    <section class="erp-surface" tabindex="-1" id="business-record" aria-label="ERP business workspace" data-testid="erp-workspace">
      {#if screen==='launcher'}
        <div class="erp-launcher">
          <div class="erp-launcher-head"><h2>Atlas Seating</h2><span>Training database</span></div>
          <div class="erp-app-grid">
            <button data-testid="app-sales" onclick={()=>openApp('sales')}><span class="erp-tile sales-tile"><Icon name="chart" size={34}/></span>Sales</button>
            <button data-testid="app-inventory" onclick={()=>openApp('inventory')}><span class="erp-tile inventory-tile"><Icon name="box" size={34}/></span>Inventory</button>
            <button data-testid="app-accounting" onclick={()=>openApp('accounting')}><span class="erp-tile accounting-tile"><Icon name="wallet" size={34}/></span>Accounting</button>
          </div>
          <p>Only apps in this training database are shown.</p>
        </div>
      {:else if screen==='overview'}
        <div class="erp-control"><h2>Inventory Overview</h2></div>
        {@render alert()}
        <div class="erp-overview">
          <article class="erp-operation"><div><h3>Receipts</h3><span>Atlas Seating</span></div><button class="erp-btn primary" data-testid="card-receipts" onclick={()=>navigate('receipts','inventory')}>{canReceive&&business.replenished===0?'1':'0'} To Process</button><button class="erp-btn outline" onclick={()=>navigate('receipts','inventory')}>All transfers <Icon name="arrow" size={15}/></button><p><span class="odoo-badge">{business.replenished} received</span></p></article>
          <article class="erp-operation"><div><h3>Delivery Orders</h3><span>Atlas Seating</span></div><button class="erp-btn primary" data-testid="card-deliveries" onclick={()=>navigate('deliveries','inventory')}>{business.quoteStatus==='confirmed'&&remaining>0?'1':'0'} To Process</button><button class="erp-btn outline" onclick={()=>navigate('deliveries','inventory')}>All transfers <Icon name="arrow" size={15}/></button><p><span class="odoo-badge">{business.reserved} reserved · {business.delivered} delivered</span></p></article>
        </div>
      {:else if !isForm}
        <div class="erp-control erp-list-control">{#if screen==='quotations'&&editable&&business.quoteStatus==='draft'}<button class="erp-btn primary" data-testid="new-quotation" title="Open the existing seeded training draft" onclick={openRecord}>New</button>{/if}<h2>{screens[screen]}</h2><div class="erp-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input aria-label="Search records" placeholder="Search…" bind:value={filter}/>{#if filter}<button aria-label="Clear search" onclick={()=>filter=''}>×</button>{/if}</div><div class="erp-list-tail"><span>{matches?'1-1 / 1':'0 / 0'}</span><div class="erp-view-switch" aria-label="View type"><button data-testid="view-list" aria-label="List view" aria-pressed={view==='list'} onclick={()=>view='list'}><Icon name="menu" size={17}/></button><button data-testid="view-kanban" aria-label="Kanban view" aria-pressed={view==='kanban'} onclick={()=>view='kanban'}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="7" height="6" rx=".7"/><rect x="14" y="4" width="7" height="11" rx=".7"/><rect x="3" y="13" width="7" height="7" rx=".7"/></svg></button></div></div></div>
        {@render alert()}
        {#if screen==='quotations'&&editable&&business.quoteStatus==='draft'}<div class="erp-list-note">This training database has one preloaded draft. New or the record number opens it.</div>{/if}
        {#if view==='list'}
          <div class="erp-table-wrap"><table class="erp-list-table"><thead><tr><th>Number</th><th>{screen==='receipts'?'Contact':'Customer'}</th><th>Product</th><th class="numeric">{screen==='deliveries'||screen==='receipts'?'Quantity':'Total'}</th><th>Status</th></tr></thead><tbody>
            {#if matches}<tr><td><button class="erp-record-link" data-testid={'record-'+listRecord} onclick={openRecord}>{listId}</button></td><td>{screen==='receipts'?'Supplier':business.customer}</td><td>{business.product}</td><td class="numeric">{screen==='deliveries'?business.quantity:screen==='receipts'?business.replenished:screen==='invoices'?money(business.invoiceTotal):money(quoteTotal(business))}</td><td><span class={statusBadgeClass(listStatus)}>{listStatus}</span></td></tr>
            {:else}<tr><td colspan="5"><div class="erp-empty"><Icon name="file" size={35}/><h3>{filter?'No matching records':'No records yet'}</h3><p>{filter?'Try another search term.':'Records will appear when they exist in the training database.'}</p></div></td></tr>{/if}
          </tbody></table></div>
        {:else}
          <div class="erp-kanban"><section><h3>{matches?listStatus:'Records'} <span>{matches?1:0}</span></h3>{#if matches}<button class="erp-kanban-card" data-testid={'record-'+listRecord} onclick={openRecord}><strong>{listId}</strong><span>{screen==='receipts'?'Supplier':business.customer}</span><span>{business.product}</span><small>{listStatus}</small></button>{:else}<p class="muted">No records</p>{/if}</section></div>
        {/if}
      {:else}
        <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>navigate(currentList,module)}>{screens[currentList]}</button><span aria-hidden="true">/</span><strong>{formId}</strong></div><span class="erp-pagination">1 / 1</span></div>
        <div class="erp-actionbar">
          <div class="erp-actions">
            {#if screen==='quotation'}
              {#if lesson.actions.includes('sendQuote')&&business.quoteStatus!=='confirmed'}<button class="erp-btn primary" data-testid="open-send" disabled={dirty} onclick={()=>showModal('send')}>Send by Email</button>{/if}
              {#if lesson.actions.includes('confirmQuote')&&business.quoteStatus!=='confirmed'}<button class="erp-btn primary" data-testid="action-confirmQuote" disabled={dirty} onclick={()=>apply({type:'confirmQuote'})}>Confirm</button>{/if}
              {#if lesson.actions.includes('approveDiscount')&&business.quoteStatus==='approval'}<button class="erp-btn outline" data-testid="action-approveDiscount" onclick={()=>apply({type:'approveDiscount'})} title="Training database custom discount approval">Approve Discount</button>{/if}
              {#if lesson.actions.includes('createInvoice')&&business.quoteStatus==='confirmed'&&business.invoiceStatus==='none'}<button class="erp-btn primary" data-testid="open-create-invoice" onclick={()=>showModal('invoice')}>Create Invoice</button>{/if}
              {#if editable}<button class="erp-btn outline" type="submit" form="erp-quote-form" data-testid="action-editQuote">Save</button><button class="erp-btn ghost" onclick={()=>{initFields();clearFeedback()}}>Discard</button>{/if}
            {:else if screen==='delivery'}
              {#if lesson.actions.includes('reserveStock')&&remaining>0}<button class="erp-btn outline" title="Reserve available stock" data-testid="action-reserveStock" onclick={()=>apply({type:'reserveStock'})}>Reserve</button>{/if}
              {#if lesson.actions.includes('deliverStock')&&remaining>0}<button class="erp-btn primary" data-testid="action-deliverStock" onclick={()=>quantityAction('deliverStock')}>Validate</button>{/if}
            {:else if screen==='receipt'}
              {#if canReceive}<button class="erp-btn primary" data-testid="action-replenish" onclick={()=>quantityAction('replenish')}>Validate</button>{/if}
            {:else if screen==='invoice'}
              {#if lesson.actions.includes('postInvoice')&&business.invoiceStatus==='draft'}<button class="erp-btn primary" data-testid="action-postInvoice" onclick={()=>apply({type:'postInvoice'})}>Confirm</button>{/if}
              {#if lesson.actions.includes('registerPayment')&&business.invoiceStatus==='posted'}<button class="erp-btn primary" data-testid="open-payment" onclick={()=>showModal('payment')}>Pay</button>{/if}
            {/if}
          </div>
          {#if screen==='quotation'}
            <div class="erp-statusbar" aria-label="Quotation status"><span class={{current:business.quoteStatus==='draft'}}>Quotation</span><span class={{current:business.quoteStatus==='sent'||business.quoteStatus==='approval'||business.quoteStatus==='approved'}}>Quotation Sent</span><span class={{current:business.quoteStatus==='confirmed'}}>Sales Order</span></div>
          {:else if screen==='delivery'||screen==='receipt'}
            <div class="erp-statusbar" aria-label="Transfer status"><span class={{current:screen==='delivery'&&deliveryStatus==='Waiting'}}>Waiting</span><span class={{current:screen==='delivery'?deliveryStatus==='Ready':receiptStatus==='Ready'}}>Ready</span><span class={{current:screen==='delivery'?deliveryStatus==='Done':receiptStatus==='Done'}}>Done</span></div>
          {:else}
            <div class="erp-statusbar" aria-label="Invoice status"><span class={{current:business.invoiceStatus==='draft'}}>Draft</span><span class={{current:business.invoiceStatus==='posted'||business.invoiceStatus==='paid'}}>Posted</span></div>
          {/if}
        </div>
        {#if !modal}{@render alert()}{/if}
        <div class="erp-form-layout">
          <div class="erp-document">
            <div class="erp-smart-row">
              {#if screen==='quotation'&&business.quoteStatus==='confirmed'}<button data-testid="smart-delivery" onclick={smartDelivery}><Icon name="box" size={24}/><span><strong>1</strong> Delivery</span></button>{/if}
              {#if screen==='quotation'&&business.invoiceStatus!=='none'}<button data-testid="smart-invoice" onclick={smartInvoice}><Icon name="file" size={23}/><span><strong>1</strong> Invoices</span></button>{/if}
              {#if screen!=='quotation'}<button data-testid="smart-order" onclick={sourceOrder}><Icon name="file" size={23}/><span><strong>1</strong> Sales Order</span></button>{/if}
            </div>
            <div class="erp-doc-heading">
              <span>{screen==='quotation'?(business.quoteStatus==='confirmed'?'Sales Order':'Quotation'):screen==='delivery'?'Delivery Order':screen==='receipt'?'Receipt':'Customer Invoice'}</span><h1>{formId}</h1>{#if screen==='delivery'&&business.delivered>0&&remaining>0}<span class="erp-backorder-tag">Backorder · {remaining} units remaining</span>{/if}
              {#if screen==='quotation'}<span data-testid="state-quoteStatus" class={statusBadgeClass(quoteStatus[business.quoteStatus])}>{quoteStatus[business.quoteStatus]}</span>
              {:else if screen==='invoice'}<span data-testid="state-invoiceStatus" class={statusBadgeClass(invoiceStatus[business.invoiceStatus])}>{invoiceStatus[business.invoiceStatus]}</span>
              {:else}<span class={statusBadgeClass(screen==='delivery'?deliveryStatus:receiptStatus)}>{screen==='delivery'?deliveryStatus:receiptStatus}</span>{/if}
            </div>

            {#if screen==='quotation'}
              <form id="erp-quote-form" onsubmit={saveQuote}>
                <div class="erp-sheet-fields"><label><span>Customer</span>{#if editable}<input data-testid="field-customer" bind:value={customerDraft} required maxlength="160"/>{:else}<strong>{business.customer}</strong>{/if}</label><div><span>Pricelist</span><strong>Public Pricelist ({business.currency})</strong></div><div><span>Company</span><strong>Atlas Seating</strong></div><div><span>Salesperson</span><strong>Sales team</strong></div></div>
                <div class="erp-tabs"><button type="button" class={{active:quoteTab==='lines'}} onclick={()=>quoteTab='lines'}>Order Lines</button><button type="button" class={{active:quoteTab==='other'}} onclick={()=>quoteTab='other'}>Other Info</button></div>
                <div hidden={quoteTab!=='lines'}>
                  <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>Product</th><th class="numeric">Quantity</th><th class="numeric">Unit Price</th><th class="numeric">Disc.%</th>{#if business.quoteStatus==='confirmed'}<th class="numeric">Delivered</th>{/if}<th class="numeric">Amount</th></tr></thead><tbody><tr><td>{business.product}</td>
                    <td class="numeric">{#if editable}<input aria-label="Quantity" data-testid="field-quantity" type="number" min="1" step="1" bind:value={quantityDraft} required/>{:else}<span data-testid="state-quantity">{business.quantity}</span>{/if}</td>
                    <td class="numeric">{#if editable}<input aria-label="Unit Price" data-testid="field-unitPrice" type="number" min="0" step=".01" bind:value={priceDraft} required/>{:else}{money(business.unitPrice)}{/if}</td>
                    <td class="numeric">{#if editable}<input aria-label="Discount (%)" data-testid="field-discount" type="number" min="0" max="100" step=".01" bind:value={discountDraft} required/>{:else}<span data-testid="state-discount">{business.discount}%</span>{/if}</td>
                    {#if business.quoteStatus==='confirmed'}<td class="numeric">{business.delivered}</td>{/if}
                    <td class="numeric">{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</td>
                  </tr></tbody></table></div>
                  <div class="erp-amounts"><div><span>Untaxed Amount</span><strong>{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</strong></div><div class="erp-total"><span>Total</span><strong data-testid="state-quoteTotal">{editable?(draftTotal===null?'—':money(draftTotal)):money(quoteTotal(business))}</strong></div>{#if dirty}<span class="erp-unsaved">Preview · saved: {money(quoteTotal(business))}</span>{/if}</div>
                </div>
                <div class="erp-other-info" hidden={quoteTab!=='other'}><h3>Sales</h3><dl><div><dt>Approval threshold (training policy)</dt><dd>{business.threshold}%</dd></div><div><dt>Invoicing Policy</dt><dd>Delivered quantities</dd></div></dl></div>
              </form>
            {:else if screen==='delivery'||screen==='receipt'}
              <div class="erp-sheet-fields"><div><span>{screen==='delivery'?'Delivery Address':'Receive From'}</span><strong>{screen==='delivery'?business.customer:'Supplier'}</strong></div><div><span>Operation Type</span><strong>{screen==='delivery'?'Atlas Seating: Delivery Orders':'Atlas Seating: Receipts'}</strong></div><div><span>Source Document</span><button class="erp-record-link" onclick={sourceOrder}>{documentId}</button></div><div><span>{screen==='delivery'?'Source Location':'Destination Location'}</span><strong>WH/Stock</strong></div></div>
              <div class="erp-tabs"><span class="active">Operations</span></div>
              <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>Product</th><th class="numeric">Demand</th>{#if screen==='delivery'}<th class="numeric">Reserved</th>{/if}<th class="numeric">Quantity</th></tr></thead><tbody><tr><td>{business.product}</td><td class="numeric">{screen==='delivery'?remaining:Math.max(0,business.quantity-business.delivered-business.stock)}</td>{#if screen==='delivery'}<td class="numeric">{business.reserved}</td>{/if}
                <td class="numeric">{#if screen==='delivery'&&lesson.actions.includes('deliverStock')&&remaining>0}<input aria-label="Delivery quantity" data-testid="field-delivery" type="number" min="1" step="1" bind:value={deliveryQty}/>{:else if screen==='receipt'&&canReceive}<input aria-label="Receipt quantity" data-testid="field-replenishment" type="number" min="1" step="1" bind:value={replenishmentQty}/>{:else}{screen==='delivery'?business.delivered:business.replenished}{/if}</td></tr></tbody></table></div>
              <p class="erp-transfer-note">Training simplification: transfers and backorders are represented by this single cumulative record.</p><div class="erp-inventory-summary"><div><span>On Hand</span><strong data-testid="state-stock">{business.stock}</strong></div><div><span>Reserved</span><strong data-testid="state-reserved">{business.reserved}</strong></div><div><span>Delivered</span><strong data-testid="state-delivered">{business.delivered}</strong></div><div><span>Remaining</span><strong>{remaining}</strong></div>{#if screen==='receipt'}<div><span>Received to date</span><strong>{business.replenished}</strong></div>{/if}</div>
            {:else}
              <div class="erp-sheet-fields"><div><span>Customer</span><strong>{business.customer}</strong></div><div><span>Journal</span><strong>Customer Invoices ({business.currency})</strong></div><div><span>Source</span><button class="erp-record-link" onclick={sourceOrder}>{documentId}</button></div><div><span>Payment Status</span><strong>{business.invoiceStatus==='paid'?'Paid':business.payment>0?'Partial':'Not Paid'}</strong></div></div>
              <div class="erp-tabs"><span class="active">Invoice Lines</span></div>
              <div class="erp-table-wrap erp-line-grid"><table><thead><tr><th>Product</th><th class="numeric">Quantity</th><th class="numeric">Price</th><th class="numeric">Disc.%</th><th class="numeric">Amount</th></tr></thead><tbody><tr><td>{business.product}</td><td class="numeric" data-testid="state-invoiceQuantity">{business.invoiceQuantity}</td><td class="numeric">{money(business.unitPrice)}</td><td class="numeric">{business.discount}%</td><td class="numeric">{money(business.invoiceTotal)}</td></tr></tbody></table></div>
              <div class="erp-amounts"><div class="erp-total"><span>Total</span><strong data-testid="state-invoiceTotal">{money(business.invoiceTotal)}</strong></div><div><span>Paid</span><strong data-testid="state-payment">{money(business.payment)}</strong></div><div><span>Amount Due</span><strong>{money(due)}</strong></div></div>
            {/if}
          </div>
          <aside class="erp-chatter" aria-label="Record chatter">
            <div class="erp-chatter-title"><Icon name="file" size={17}/> Chatter <span>{business.history.length} events</span></div>
            {#if business.notes.length}<div class="erp-note">{#each business.notes as note}<p>{note}</p>{/each}</div>{/if}
            {#if business.history.length}<ul>{#each [...business.history].reverse() as event}<li><span class="erp-chatter-avatar">{(roles.find(r=>r.id===event.role)?.name??event.role).slice(0,1)}</span><div><strong>{roles.find(r=>r.id===event.role)?.name??event.role}</strong><p>{event.message}</p></div></li>{/each}</ul>{:else}<p class="muted">Record changes will appear here.</p>{/if}
          </aside>
        </div>
      {/if}
    </section>
    {#if coachOpen}{@render coach()}{/if}
  </div>

  {#if modal}
    <dialog class="erp-modal" bind:this={dialogEl} aria-labelledby="erp-modal-title" oncancel={e=>{e.preventDefault();closeModal()}}>
        <div class="erp-modal-heading"><h2 id="erp-modal-title">{modal==='send'?'Compose Email':modal==='invoice'?'Create Invoices':'Register Payment'}</h2><button aria-label="Close dialog" class="icon-btn" onclick={closeModal}><Icon name="x" size={19}/></button></div>
        <div class="erp-modal-content">
          {#if modal==='send'}<div class="erp-dialog-field"><span>Recipients</span><strong>{business.customer}</strong></div><div class="erp-dialog-field"><span>Subject</span><strong>Quotation {documentId}</strong></div><p>Dear {business.customer},<br/>Please find your quotation for {business.product} ({money(quoteTotal(business))}).</p><p class="muted">Simulated email only. Nothing is sent externally.</p>
          {:else if modal==='invoice'}<div class="erp-dialog-field"><span>Create Invoice</span><strong>Regular invoice</strong></div><p>Use the delivered quantity to create the customer invoice.</p><div class="erp-dialog-field"><span>Delivered</span><strong>{business.delivered} / {business.quantity}</strong></div>
          {:else}<div class="erp-dialog-field"><span>Journal</span><strong>Bank</strong></div><div class="erp-dialog-field"><span>Payment Method</span><strong>Manual</strong></div><label class="erp-dialog-field"><span>Amount ({business.currency})</span><input data-testid="field-payment" type="number" min=".01" step=".01" bind:value={paymentAmount}/></label><p class="muted">Amount due: {money(due)}</p>{/if}
          {@render alert()}
        </div>
        <div class="erp-modal-footer"><button class="erp-btn primary" data-testid={'action-'+(modal==='send'?'sendQuote':modal==='invoice'?'createInvoice':'registerPayment')} onclick={submitModal}>{modal==='send'?'Send':modal==='invoice'?'Create Draft Invoice':'Create Payment'}</button><button class="erp-btn outline" onclick={closeModal}>Cancel</button></div>
    </dialog>
  {/if}
</div>
