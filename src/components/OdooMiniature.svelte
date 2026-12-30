<script lang="ts">
  import Icon from './Icon.svelte'
  let { kind, language }: {kind:'launcher'|'functional'|'coding'; language:'en'|'fr'} = $props()
  const tr = (en:string, fr:string) => language==='fr'?fr:en
</script>

<div class={['odoo-miniature','mini-'+kind]} aria-hidden="true">
  <div class="mini-top"><span class="mini-waffle">▦</span><strong>{kind==='launcher'?tr('Applications','Applications'):kind==='functional'?tr('Sales','Ventes'):tr('Sales · Development','Ventes · Développement')}</strong><span class="mini-user">A</span></div>
  {#if kind==='launcher'}
    <div class="mini-app-grid">
      <div><span class="mini-app crm"><Icon name="user" size={22}/></span><b>CRM</b></div>
      <div><span class="mini-app sales"><Icon name="file" size={22}/></span><b>{tr('Sales','Ventes')}</b></div>
      <div><span class="mini-app inventory"><Icon name="box" size={22}/></span><b>{tr('Inventory','Stock')}</b></div>
      <div><span class="mini-app accounting"><Icon name="wallet" size={22}/></span><b>{tr('Accounting','Compta.')}</b></div>
    </div>
  {:else if kind==='functional'}
    <div class="mini-record">
      <div class="mini-crumb">{tr('Orders','Commandes')} / {tr('Quotations','Devis')}</div>
      <div class="mini-title"><strong>S00012</strong><span class="mini-status">{tr('Quotation','Devis')}</span></div>
      <div class="mini-fields"><span>{tr('Customer','Client')}</span><strong>Mosaic Offices</strong></div>
      <div class="mini-table"><span>{tr('Product','Produit')}</span><span>{tr('Qty','Qté')}</span><span>{tr('Total','Total')}</span><strong>{tr('Chair','Chaise')}</strong><strong>10</strong><strong>€1,200</strong></div>
      <div class="mini-action-row"><span>{tr('Confirm','Confirmer')}</span><span>€1,200</span></div>
    </div>
  {:else}
    <div class="mini-dev">
      <div class="mini-files"><b>training_sale_policy/</b><span>⌞ __manifest__.py</span><span>⌞ models/</span><span>　sale_order.py</span><strong>rules.py</strong><span>tests/test_rules.py</span></div>
      <div class="mini-editor"><b>rules.py</b><code>def can_confirm(…):<br/>　<span>return</span> …</code></div>
      <div class="mini-dev-result"><span>✓</span><strong>{tr('Tests passed','Tests réussis')}</strong><span class="mini-result-state">SO-TECH-01 · {tr('Blocked','Bloqué')}</span></div>
    </div>
  {/if}
</div>

<style>
 .odoo-miniature{width:100%;min-width:0;background:#f8f6f8;border:1px solid #dacfd8;border-radius:7px;color:#30252e;box-shadow:0 6px 14px #36203524;overflow:hidden;text-align:left;font-family:inherit}
 .mini-top{display:flex;align-items:center;gap:6px;height:26px;padding:4px 9px;background:#714b67;color:#fff;font-size:10px;font-weight:650;white-space:nowrap}
 .mini-top strong{overflow:hidden;text-overflow:ellipsis}.mini-waffle{font-size:14px;line-height:1}.mini-user{font-size:8px;border-radius:50%;width:16px;height:16px;background:#e7d3e2;color:#714b67;display:grid;place-items:center;margin-left:auto;flex:none}
 .mini-app-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 8px;padding:9px 7px}
 .mini-app-grid>div{display:grid;justify-items:center;gap:3px;min-width:0;overflow:hidden}
 .mini-app-grid b{font-size:8px;white-space:nowrap;line-height:1.15;text-overflow:ellipsis;max-width:100%;overflow:hidden}
 .mini-app{display:grid;place-items:center;width:29px;height:29px;border-radius:7px;color:#fff;box-shadow:0 2px 4px #1118271f}
 .mini-app.crm{background:#42929d}.mini-app.sales{background:#ae6071}.mini-app.inventory{background:#d29a46}.mini-app.accounting{background:#6a72ab}
 .mini-record{padding:8px 12px;display:grid;gap:5px;background:#fff;font-size:11px}
 .mini-crumb{color:#82617b;font-size:10px}.mini-title{display:flex;justify-content:space-between;gap:5px;align-items:center}.mini-title>strong{font-size:17px;font-weight:700;color:#342b33}
 .mini-status{font-size:9px;font-weight:650;border:1px solid #e5dbe4;background:#f2eaf1;color:#714b67;padding:3px 7px;border-radius:3px}
 .mini-fields{display:grid;grid-template-columns:minmax(0,0.5fr) minmax(0,1fr);gap:8px}.mini-fields>span{font-weight:650;color:#6b5d67}
 .mini-table{display:grid;grid-template-columns:minmax(0,1.5fr) .5fr .65fr;font-size:10px;gap:5px;background:#f8f7f8;padding:6px;border:1px solid #eee8ed}
 .mini-table>span{color:#705d6b;border-bottom:1px solid #ded5dc;padding-bottom:4px}.mini-action-row{display:flex;align-items:center;justify-content:space-between}.mini-action-row span:first-child{background:#714b67;color:white;padding:4px 8px;border-radius:3px;font-size:10px;font-weight:650}.mini-action-row span:last-child{font-size:12px;font-weight:750}
 .mini-dev{display:grid;grid-template-columns:minmax(85px,.8fr) minmax(110px,1.2fr);grid-template-rows:minmax(80px,1fr) auto;gap:0;font-size:9px}
 .mini-files{display:flex;flex-direction:column;gap:3px;background:#f8f6f8;color:#50434e;padding:10px 9px;min-width:0;overflow:hidden;white-space:nowrap}
 .mini-files strong{color:#714b67;background:#eddfeb;padding:3px 2px}
 .mini-editor{background:#24222d;color:#fff;min-width:0;overflow:hidden;display:flex;flex-direction:column}
 .mini-editor>b{font-size:9px;background:#33303f;padding:7px 9px;color:#d4cad7}.mini-editor code{padding:9px;font-size:9px;line-height:1.8;color:#e4e4e6;white-space:nowrap}.mini-editor code span{color:#bfb6f6}
 .mini-dev-result{grid-column:1/-1;display:flex;gap:5px;align-items:center;background:white;padding:9px;min-width:0;font-size:10px}.mini-dev-result>span:first-child{color:#206147}.mini-result-state{margin-left:auto;color:#206147;font-size:9px}
 @media(max-width:590px){.mini-launcher .mini-top{height:18px;padding:2px 5px;font-size:8px}.mini-launcher .mini-user{display:none}.mini-launcher .mini-waffle{font-size:10px}.mini-app-grid{gap:4px;padding:3px 3px}.mini-app-grid b{font-size:6px}.mini-app{width:18px;height:18px;border-radius:4px}.mini-app :global(svg){width:14px;height:14px}}
</style>
