<script lang="ts">
  import Icon from './Icon.svelte'
  import type { CodingTicket, CodingPrimitive } from '../content/coding-tickets'
  import type { CodingRecord } from '../lib/codingEngine'
  import type { Language } from '../lib/i18n'
  let {ticket,record,language}: {ticket:CodingTicket;record:CodingRecord;language:Language}=$props()
  let relatedOpen=$state(false)
  const t=(en:string,fr:string)=>language==='fr'?fr:en
  const display=(v:CodingPrimitive)=>typeof v==='boolean'?t(v?'Yes':'No',v?'Oui':'Non'):v===''?t('(empty)','(vide)'):v==='salesperson'?t('Salesperson','Commercial'):v==='manager'?t('Manager','Responsable'):String(v)
  const money=(v:CodingPrimitive)=>new Intl.NumberFormat(language==='fr'?'fr-FR':'en-IE',{style:'currency',currency:'EUR'}).format(Number(v))
  let sales=$derived(ticket.id==='sales-discount')
  let purchase=$derived(ticket.id==='purchase-minimum')
  let crm=$derived(ticket.id==='crm-required')
  let inventory=$derived(ticket.id==='inventory-low-stock')
  let accounting=$derived(ticket.id==='accounting-overdue')
  let count=$derived(sales?record.deliveryCount:purchase?Number(record.confirmed):crm?Number(record.allowed):0)
  let relatedLabel=$derived(sales?t('Delivery','Livraison'):purchase?t('Receipt','Réception'):t('Opportunity','Opportunité'))
  let onHand=$derived(inventory?Number(record.fields[0].value):0)
  let freeStock=$derived(inventory?Number(record.fields[2].value):0)
  let stockPercent=$derived(onHand>0?Math.max(0,Math.min(100,freeStock/onHand*100)):0)
  $effect(()=>{if (!record.caseId||count===0) relatedOpen=false})
</script>
{#snippet fields(list:CodingRecord['fields'])}
  <dl class="coding-document-fields">
    {#each list as field}
      <div><dt>{field.label[language]}</dt><dd>{display(field.value)}</dd></div>
    {/each}
  </dl>
{/snippet}
<div class="coding-document-sheet" data-testid="coding-document-sheet">
  <div class="coding-document-meta">
    <div>
      <p class="coding-mini-eyebrow">{sales?t('CUSTOMER','CLIENT'):purchase?t('VENDOR','FOURNISSEUR'):crm?t('CONTACT','CONTACT'):inventory?t('WAREHOUSE','ENTREPÔT'):t('CUSTOMER','CLIENT')}</p>
      <strong>{sales||accounting?'Atlas Office':purchase?'Cedar Components':crm?display(record.fields[0].value):'WH / Stock'}</strong>
    </div>
    {#if sales||purchase||crm}
      <button type="button" class="coding-smart-button" disabled={!count} aria-expanded={relatedOpen} onclick={()=>relatedOpen=!relatedOpen} data-testid="coding-smart-document">
        <Icon name={crm?'user':'box'} size={20}/><span><strong>{count}</strong>{relatedLabel}</span>
      </button>
    {:else if accounting}
      <span class={["coding-payment-ribbon",{paid:record.fields[2].value===true}]}>{record.fields[2].value===true?t('Paid','Payée'):t('Unpaid','Impayée')}</span>
    {:else}
      <span class="coding-product-tag">{t('Storable product','Produit stockable')}</span>
    {/if}
  </div>
  {#if sales}
    {@render fields(record.fields.slice(0,3))}
    <div class="coding-document-tab">{t('Order Lines','Lignes de commande')}</div>
    <div class="coding-order-table-wrap"><table class="coding-order-lines">
      <thead><tr><th>{t('Product','Produit')}</th><th>{t('Qty','Qté')}</th><th>{t('Unit price','Prix unitaire')}</th><th>{t('Disc.','Rem.')}</th><th>{t('Amount','Montant')}</th></tr></thead>
      <tbody><tr><td>{t('Office Chair','Chaise de bureau')}</td><td>{record.fields[3].value}</td><td>{money(record.fields[4].value)}</td><td>{record.fields[0].value}%</td><td>{money(record.fields[5].value)}</td></tr></tbody>
    </table></div>
    <div class="coding-sheet-total"><span>{t('Untaxed total','Total HT')}</span><strong>{money(record.fields[5].value)}</strong></div>
    {@render fields(record.fields.slice(6))}
  {:else if purchase}
    {#snippet purchaseQty()}
      <div class="coding-document-tab">{t('Products','Produits')}</div>
      <table class="coding-order-lines"><thead><tr><th>{t('Product','Produit')}</th><th>{t('Quantity','Quantité')}</th><th>{record.fields[1].label[language]}</th></tr></thead>
      <tbody><tr><td>{t('Office Chair','Chaise de bureau')}</td><td>{record.fields[0].value}</td><td>{record.fields[1].value}</td></tr></tbody></table>
    {/snippet}
    {@render purchaseQty()}
    {@render fields(record.fields.slice(2))}
  {:else if crm}
    <div class="coding-document-tab">{t('Opportunity details','Détails de l’opportunité')}</div>
    {@render fields(record.fields.slice(0,2))}
    <div class="coding-pipeline">
      <span class="coding-pipeline-heading">{t('Pipeline / New','Pipeline / Nouveau')}</span>
      {#if record.allowed}
        <div class="coding-opportunity-card"><Icon name="user" size={18}/><div><strong>{display(record.fields[0].value)}</strong><small>{display(record.fields[1].value)}</small></div></div>
      {:else}
        <div class="coding-pipeline-empty">{t('No opportunity created','Aucune opportunité créée')}</div>
      {/if}
    </div>
    {@render fields(record.fields.slice(2))}
  {:else if inventory}
    <div class="coding-document-tab">{t('Inventory','Inventaire')}</div>
    {@render fields(record.fields.slice(0,4))}
    <div class="coding-stock-meter" role="img" aria-label={t('Free stock','Stock libre')+': '+freeStock+' / '+onHand}>
      <span style:width={stockPercent+'%'}></span>
    </div>
    <div class="coding-stock-caption"><span>{t('Free stock','Stock libre')} · {freeStock}</span><span>{t('Reserved','Réservé')} · {record.fields[1].value}</span></div>
    <div class={["coding-document-indicator",{flag:record.fields[4].value===true}]}>
      <Icon name={record.fields[4].value===true?'alert':'box'} size={19}/><span>{record.fields[4].label[language]}</span><strong>{display(record.fields[4].value)}</strong>
    </div>
  {:else if accounting}
    {@render fields(record.fields.slice(1,3))}
    <div class="coding-document-tab">{t('Invoice Lines','Lignes de facture')}</div>
    <table class="coding-order-lines"><thead><tr><th>{t('Description','Description')}</th><th>{t('Amount','Montant')}</th></tr></thead><tbody><tr><td>{t('Office furniture','Mobilier de bureau')}</td><td>{money(record.fields[0].value)}</td></tr></tbody></table>
    <div class="coding-sheet-total"><span>{record.fields[3].label[language]}</span><strong>{money(record.fields[3].value)}</strong></div>
    <div class={["coding-document-indicator",{flag:record.fields[4].value===true}]}><Icon name={record.fields[4].value===true?'alert':'wallet'} size={19}/><span>{record.fields[4].label[language]}</span><strong>{display(record.fields[4].value)}</strong></div>
  {/if}
  {#if relatedOpen&&count>0}
    <aside class="coding-linked-panel" data-testid="coding-related-record">
      <div><strong>{relatedLabel} · {sales?'WH/OUT/TECH-01':purchase?'WH/IN/TECH-01':'OP-TECH-01'}</strong><button type="button" class="coding-text-button" aria-label={t('Close related record','Fermer le document lié')} onclick={()=>relatedOpen=false}><Icon name="x" size={16}/></button></div>
      <p>{sales?t('Demand','Demande')+': '+record.deliveryDemand+' · '+t('Not yet delivered','Pas encore livrée'):purchase?t('Demand','Demande')+': '+record.fields[2].value+' · '+t('Not yet received','Pas encore réceptionnée'):display(record.fields[0].value)+' · '+display(record.fields[1].value)}</p>
    </aside>
  {/if}
</div>
