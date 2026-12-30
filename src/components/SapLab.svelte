<script lang="ts">
  import Icon from './Icon.svelte'
  import {sapMissions,sapTickets,type SapMissionId,type SapTicket} from '../content/sap-learning'
  import {seedSap,createSapPo,receiveSap,invoiceSap,sapChecks,runSapAbap,type SapMessage,type SapState} from '../lib/sap-engine'
  import '../sap-learning.css'
  let {language,theme,onHome,onGuide,onLanguageChange,onThemeChange,onReplayTour,completed,onComplete}:{
    language:'en'|'fr';theme:'light'|'dark';onHome:()=>void;onGuide:()=>void;onLanguageChange:(v:'en'|'fr')=>void;onThemeChange:(v:'light'|'dark')=>void;onReplayTour?:()=>void;completed:string[];onComplete:(id:string)=>void
  }=$props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  type App='purchase'|'receipt'|'invoice'|'stock'
  const apps=[{id:'purchase',group:'Sourcing & Procurement',groupFr:'Achats',title:'Manage Purchase Orders',fr:'Gérer les commandes fournisseur',icon:'file'},{id:'receipt',group:'Inventory Management',groupFr:'Gestion des stocks',title:'Post Goods Receipt',fr:'Comptabiliser la réception',icon:'box'},{id:'stock',group:'Inventory Management',groupFr:'Gestion des stocks',title:'Stock – Single Material',fr:'Stock – Article individuel',icon:'layers'},{id:'invoice',group:'Finance',groupFr:'Finance',title:'Create Supplier Invoice',fr:'Créer une facture fournisseur',icon:'wallet'}] as const
  let view=$state<'hub'|'functional'|'coding'|'mission'|'ticket'>('hub')
  let missionId=$state<SapMissionId>('sap-purchase')
  let mission=$derived(sapMissions.find(m=>m.id===missionId)!)
  let app=$state<App>('purchase')
  let currentApp=$derived(apps.find(a=>a.id===app)!)
  let record=$state<SapState>(seedSap('sap-purchase'))
  let draft=$state(false)
  let supplier=$state('')
  let poQty=$state<number|undefined>()
  let poPrice=$state<number|undefined>()
  let receiptQty=$state<number|undefined>()
  let plant=$state('1000'),location=$state('0001')
  let invQty=$state<number|undefined>(),invAmount=$state<number|undefined>()
  let simulated=$state(false)
  let notice=$state<{ok:boolean;text:string}|null>(null)
  let checkShown=$state(false)
  let checklist=$derived(sapChecks(record,missionId))
  let stockDoc=$derived(record.received>0)
  let ticket=$state<SapTicket>(sapTickets[0])
  let code=$state('')
  let tests=$state<ReturnType<typeof runSapAbap>|null>(null)
  let testedSource=$state('')
  let applied=$state(false)
  let allPass=$derived(tests!==null&&!tests.error&&tests.results.length>0&&tests.results.every(r=>r.actual===r.expected)&&testedSource===code)
  const count=(ids:readonly {id:string}[])=>ids.filter(m=>completed.includes(m.id)).length
  const eur=(c:number)=>new Intl.NumberFormat(language==='fr'?'fr-FR':'en-IE',{style:'currency',currency:'EUR'}).format(c/100)
  function go(v:typeof view){view=v;notice=null;window.scrollTo({top:0,behavior:'instant'})}
  function startMission(id:SapMissionId){
    missionId=id;const m=sapMissions.find(x=>x.id===id)!;app=m.app;record=seedSap(id);draft=false;supplier='';poQty=undefined;poPrice=undefined;receiptQty=undefined;plant='1000';location='0001';invQty=undefined;invAmount=undefined;simulated=false;checkShown=false;go('mission')
  }
  function openApp(a:App){app=a;notice=null;window.scrollTo({top:0,behavior:'instant'})}
  function message(m:SapMessage){
    const msgs:Record<SapMessage,[string,string]>={
      success:['Document saved.','Document enregistré.'],badPurchase:['Choose a supplier and enter a positive whole quantity and net price.','Choisissez un fournisseur, une quantité entière positive et un prix net.'],existingPurchase:['The purchase order has already been created.','La commande existe déjà.'],missingPurchase:['Create the purchase order first.','Créez la commande fournisseur d’abord.'],badReceipt:['Quantity must be positive and cannot exceed the remaining order.','La quantité doit être positive et ne pas dépasser le reliquat.'],wrongLocation:['This delivery belongs to plant 1000 and storage location 0001.','Cette livraison concerne l’usine 1000 et le magasin 0001.'],alreadyReceived:['The order is fully received.','La commande est entièrement réceptionnée.'],badInvoice:['Invoice quantity and price do not match the purchase order and received quantity.','La quantité et le prix ne correspondent pas à la commande et à la réception.'],alreadyInvoiced:['The invoice is already posted.','La facture est déjà comptabilisée.'],missingReceipt:['Complete the goods receipt before this GR-based invoice.','Terminez la réception avant cette facture basée sur réception.']}
    return tr(...msgs[m])
  }
  function update(outcome:ReturnType<typeof createSapPo>,success?:string){record=outcome.state;notice={ok:outcome.ok,text:outcome.ok&&success?success:message(outcome.message)};checkShown=false;return outcome.ok}
  function savePo(){if(update(createSapPo(record,supplier,poQty??0,poPrice??0),tr('Purchase order 4500000101 saved.','Commande 4500000101 enregistrée.')))draft=false}
  function postReceipt(){simulated=false;update(receiveSap(record,receiptQty??0,plant,location),tr('Goods receipt posted. Stock and purchase order history updated.','Réception comptabilisée. Stock et historique mis à jour.'))}
  function simulate(){simulated=update(invoiceSap(record,invQty??0,invAmount??0,false),tr('Simulation balanced. Ready to post.','Simulation équilibrée. Prêt à comptabiliser.'))}
  function postInvoice(){if(!simulated){notice={ok:false,text:tr('Run the invoice simulation first.','Exécutez d’abord la simulation de facture.')};return}if(update(invoiceSap(record,invQty??0,invAmount??0,true),tr('Supplier invoice 5100000101 posted; amount payable recorded.','Facture 5100000101 comptabilisée ; dette fournisseur enregistrée.')))simulated=false}
  function check(){checkShown=true;const pass=checklist.every(Boolean);notice={ok:pass,text:pass?tr('Mission complete! Business records satisfy the request.','Mission terminée ! Les documents satisfont la demande.'):tr('Not yet complete. Compare the record against the business request.','Pas encore terminé. Comparez les documents à la demande métier.')};if(pass)onComplete(missionId)}
  function openTicket(t:SapTicket){ticket=t;code=t.starter;tests=null;testedSource='';applied=false;go('ticket')}
  function run(){tests=runSapAbap(code,ticket);testedSource=code;applied=false}
  function apply(){if(allPass){applied=true;onComplete(ticket.id)}}
  const outcomeLabels=[['Correct purchase order: Northline · 40 × €25','Commande conforme : Northline · 40 × 25 €'],['40 received, stock = 52','40 reçus, stock = 52'],['Invoice of €1,000 posted','Facture de 1 000 € comptabilisée']] as const
  let labels=$derived(missionId==='sap-purchase'?outcomeLabels.slice(0,1):missionId==='sap-receipt'?outcomeLabels.slice(1,2):missionId==='sap-invoice'?outcomeLabels.slice(2):outcomeLabels)
</script>

<div class="sap-lab" data-testid="sap-lab" data-theme={theme}>
  <a class="sap-skip" href="#sap-main" onclick={e=>{e.preventDefault();document.getElementById('sap-main')?.focus()}}>{tr('Skip to main content','Aller au contenu principal')}</a>
  <header class="sap-shell">
    <button class="sap-brand" onclick={onHome}><Icon name="back" size={18}/><span class="sap-mark">S4</span><span>SAP <small>S/4HANA practice</small></span></button>
    <span class="sap-context">{tr('Fiori-inspired training workspace','Espace d’apprentissage inspiré de Fiori')}</span>
    <div class="sap-utilities">
      <select value={language} aria-label={tr('Language','Langue')} onchange={e=>onLanguageChange(e.currentTarget.value as 'en'|'fr')}><option value="en">EN</option><option value="fr">FR</option></select>
      <button class="sap-icon" aria-label={tr('Toggle theme','Changer le thème')} onclick={()=>onThemeChange(theme==='light'?'dark':'light')}>{theme==='light'?'☾':'☀'}</button>
      {#if onReplayTour}<button class="sap-icon" aria-label={tr('Replay tour','Revoir la visite')} title={tr('Replay tour','Revoir la visite')} onclick={onReplayTour}><Icon name="light" size={20}/></button>{/if}
      <button class="sap-icon" aria-label={tr('Guide','Guide')} onclick={onGuide}><Icon name="help" size={20}/></button>
    </div>
  </header>
  <nav class="sap-spaces" aria-label={tr('Learning spaces','Espaces de formation')}>
    <button class={{active:view==='hub'}} onclick={()=>go('hub')}>{tr('My Learning','Mon parcours')}</button>
    <button data-testid="sap-nav-functional" class={{active:view==='functional'||view==='mission'}} onclick={()=>go('functional')}>{tr('Business processes','Processus métier')}</button>
    <button data-testid="sap-nav-coding" class={{active:view==='coding'||view==='ticket'}} onclick={()=>go('coding')}>{tr('Development','Développement')}</button>
    <span>{tr('Local training tenant · No live SAP','Mandant de formation local · Pas de SAP réel')}</span>
  </nav>
  <main id="sap-main" tabindex="-1" class="sap-main">
    {#if view==='hub'}
      <div class="sap-heading"><p>{tr('SAP S/4HANA · LEARNING SPACES','SAP S/4HANA · ESPACES DE FORMATION')}</p><h1>{tr('Choose your learning path','Choisissez votre parcours')}</h1><p>{tr('Practice essential transactions and recognize the Fiori work patterns before using a real system.','Pratiquez les transactions essentielles et reconnaissez les usages Fiori avant d’utiliser un vrai système.')}</p></div>
      <section class="sap-paths">
        <article class="sap-panel sap-path"><span class="sap-tile-icon"><Icon name="layers" size={30}/></span><h2>{tr('Functional','Fonctionnel')}</h2><p>{tr('Use role-based apps: purchase orders, goods receipts, stock and invoice verification.','Utilisez des applications par rôle : commandes fournisseur, réceptions, stock et contrôle de factures.')}</p><strong>{count(sapMissions)}/{sapMissions.length} {tr('missions completed','missions terminées')}</strong><progress aria-label={tr('SAP functional progress','Progression fonctionnelle SAP')} value={count(sapMissions)} max={sapMissions.length}></progress><button data-testid="sap-functional-path" class="sap-primary" onclick={()=>go('functional')}>{tr('Open functional path','Ouvrir le parcours fonctionnel')} <Icon name="arrow" size={17}/></button></article>
        <article class="sap-panel sap-path"><span class="sap-tile-icon"><Icon name="code" size={30}/></span><h2>{tr('Coding · ABAP','Programmation · ABAP')}</h2><p>{tr('Understand an ABAP-style conditional by fixing a business rule and running supplied test cases.','Comprenez une condition de type ABAP en corrigeant une règle métier et en exécutant les tests fournis.')}</p><strong>{count(sapTickets)}/{sapTickets.length} {tr('tickets completed','tickets terminés')}</strong><progress aria-label={tr('SAP coding progress','Progression programmation SAP')} value={count(sapTickets)} max={sapTickets.length}></progress><button data-testid="sap-coding-path" class="sap-primary" onclick={()=>go('coding')}>{tr('Open coding path','Ouvrir le parcours de programmation')} <Icon name="arrow" size={17}/></button></article>
      </section>
      <aside class="sap-note"><Icon name="light" size={20}/>{tr('Training simulation, independent of SAP. Only essential controls and sample business records are included.','Simulation pédagogique indépendante de SAP. Seuls les contrôles essentiels et documents fictifs sont inclus.')}</aside>
    {:else if view==='functional'}
      <div class="sap-heading"><p>{tr('LEARNING SPACE','ESPACE DE FORMATION')}</p><h1>{tr('Business processes','Processus métier')}</h1><p>{tr('Choose a role-based mission. The integrated challenge connects all three apps using a single record.','Choisissez une mission par rôle. Le défi intégré relie les trois applications sur un seul document.')}</p></div>
      {#each sapMissions as m,i}
      <details class="sap-panel sap-rubric" open={i===0} data-testid={'sap-module-'+m.id}><summary><span><strong>{i===3?tr('Integrated assessment','Évaluation intégrée'):tr(apps.find(a=>a.id===m.app)!.group,apps.find(a=>a.id===m.app)!.groupFr)}</strong><small>1 {tr('mission','mission')}</small></span><span class={['sap-badge',{done:completed.includes(m.id)}]}>{completed.includes(m.id)?tr('Completed','Terminée'):tr('Practice','Pratique')}</span><Icon name="chevron" size={18}/></summary><div class="sap-mission-row"><span class="sap-number">{String(i+1).padStart(2,'0')}</span><div><h3>{m.title[language]}</h3><p>{m.role[language]}</p><span class={['sap-badge',{done:completed.includes(m.id)}]}>{completed.includes(m.id)?tr('Completed','Terminée'):tr('Practice','Pratique')}</span></div><button class="sap-secondary" data-testid={'sap-mission-'+m.id} onclick={()=>startMission(m.id)}>{tr('Open mission','Ouvrir la mission')} <Icon name="arrow" size={16}/></button></div></details>
      {/each}
    {:else if view==='mission'}
      <div class="sap-workspace">
      <section class="sap-work-area">
        <div class="sap-object-heading"><button class="sap-link" onclick={()=>go('functional')}><Icon name="back" size={16}/> {tr('Missions','Missions')}</button><h1>{tr(currentApp.title,currentApp.fr)}</h1><span>{tr('Company code','Code société')} 1000 · {tr('Training client','Mandant formation')} 100</span></div>
        <section class="sap-launchpad" aria-label={tr('Quick access applications','Applications d’accès rapide')}>
          <div class="sap-tile-caption">{tr('Quick access','Accès rapide')}</div>
          <div class="sap-apps">{#each apps as a}<button data-testid={'sap-app-'+a.id} class={{selected:app===a.id}} aria-pressed={app===a.id} onclick={()=>openApp(a.id)}><Icon name={a.icon} size={22}/><span>{tr(a.title,a.fr)}</span><small>{tr(a.group,a.groupFr)}</small></button>{/each}</div>
        </section>
        {#if notice}<div data-testid="sap-feedback" class={['sap-message',{bad:!notice.ok}]} role={notice.ok?'status':'alert'}>{notice.text}</div>{/if}
        {#if app==='purchase'}
          <section class="sap-panel sap-record">
            <header><div><small>{tr('Purchase orders','Commandes fournisseur')}</small><h2>{record.po?'4500000101':tr('Manage purchase orders','Gérer les commandes')}</h2></div><button data-testid="sap-create-draft" class="sap-primary" disabled={record.po||draft} onclick={()=>{draft=true;notice=null}}>{tr('Create','Créer')}</button></header>
            {#if draft}
              <div class="sap-form"><h3>{tr('General information','Informations générales')}</h3><label>{tr('Supplier','Fournisseur')}<select data-testid="sap-supplier" bind:value={supplier}><option value="">{tr('Choose supplier','Choisir le fournisseur')}</option><option>Northline</option><option>Atlas Components</option></select></label><label>{tr('Material','Article')}<input value="BRG-100 · Bearing" readonly/></label><label>{tr('Order quantity','Quantité commandée')}<input data-testid="sap-po-quantity" type="number" min="1" step="1" bind:value={poQty}/></label><label>{tr('Net price (€)','Prix net (€)')}<input data-testid="sap-po-price" type="number" min=".01" step=".01" bind:value={poPrice}/></label><label>{tr('Plant','Usine')}<input readonly value="1000"/></label><label>{tr('Net order value','Valeur nette de commande')}<output>{eur(Math.round((poQty??0)*(poPrice??0)*100))}</output></label><button class="sap-primary" data-testid="sap-save-po" onclick={savePo}>{tr('Save purchase order','Enregistrer la commande')}</button><button class="sap-secondary" onclick={()=>draft=false}>{tr('Cancel','Annuler')}</button></div>
            {:else}
              <div class="sap-filter"><span>{tr('Plant','Usine')} <strong>1000</strong></span><span>{tr('Material','Article')} <strong>BRG-100</strong></span></div>
              <div class="sap-table-wrap"><table><thead><tr><th>{tr('Purchase order','Commande')}</th><th>{tr('Supplier','Fournisseur')}</th><th>{tr('Quantity','Quantité')}</th><th>{tr('Net value','Valeur nette')}</th><th>{tr('Status','Statut')}</th></tr></thead><tbody>{#if record.po}<tr><td><strong>4500000101</strong></td><td>{record.supplier}</td><td>{record.quantity}</td><td>{eur(record.quantity*record.priceCents)}</td><td><span class="sap-badge done">{tr('Saved','Enregistrée')}</span></td></tr>{:else}<tr><td colspan="5">{tr('No purchase order. Choose Create to begin.','Aucune commande. Sélectionnez Créer pour commencer.')}</td></tr>{/if}</tbody></table></div>
            {/if}
          </section>
        {:else if app==='receipt'}
          <section class="sap-panel sap-record"><header><div><small>{tr('Goods movement · 101','Mouvement article · 101')}</small><h2>{tr('Purchasing document','Document d’achat')}</h2></div><span class={['sap-badge',{done:stockDoc}]}>{stockDoc?tr('Posted','Comptabilisée'):tr('Open','Ouverte')}</span></header>
          <div class="sap-form"><label>{tr('Purchase order','Commande fournisseur')}<input readonly value={record.po?'4500000101':'—'}/></label><label>{tr('Remaining quantity','Quantité restante')}<output>{record.quantity-record.received}</output></label><label>{tr('Quantity received','Quantité reçue')}<input type="number" min="1" step="1" bind:value={receiptQty} data-testid="sap-receipt-quantity"/></label><label>{tr('Plant','Usine')}<select bind:value={plant} data-testid="sap-receipt-plant"><option value="1000">1000</option><option value="2000">2000</option></select></label><label>{tr('Storage location','Magasin')}<select bind:value={location} data-testid="sap-receipt-location"><option value="0001">0001</option><option value="0002">0002</option></select></label><button class="sap-primary" data-testid="sap-post-receipt" disabled={!record.po||record.received===record.quantity} onclick={postReceipt}>{tr('Post goods receipt','Comptabiliser la réception')}</button></div>
          {#if stockDoc}<p class="sap-record-line">{tr('Material document posted · received to date','Document article comptabilisé · total reçu')} <strong>{record.received}</strong> EA</p>{/if}</section>
        {:else if app==='invoice'}
          <section class="sap-panel sap-record"><header><div><small>{tr('Supplier invoice','Facture fournisseur')}</small><h2>{record.invoiced?'5100000101':tr('Create supplier invoice','Créer une facture fournisseur')}</h2></div><span class={['sap-badge',{done:record.invoiced}]}>{record.invoiced?tr('Posted','Comptabilisée'):tr('Draft','Brouillon')}</span></header>
          <div class="sap-form"><label>{tr('Reference PO','Commande de référence')}<input readonly value={record.po?'4500000101':'—'}/></label><label>{tr('Supplier','Fournisseur')}<input readonly value={record.supplier}/></label><label>{tr('Quantity','Quantité')}<input data-testid="sap-invoice-quantity" type="number" min="1" step="1" bind:value={invQty} oninput={()=>simulated=false}/></label><label>{tr('Invoice amount (€) · net','Montant facture (€) · net')}<input data-testid="sap-invoice-amount" type="number" min=".01" step=".01" bind:value={invAmount} oninput={()=>simulated=false}/></label><label>{tr('Received quantity','Quantité réceptionnée')}<output>{record.received}</output></label><label>{tr('Expected net value','Valeur nette attendue')}<output>{eur(record.received*record.priceCents)}</output></label><button class="sap-secondary" data-testid="sap-simulate-invoice" onclick={simulate} disabled={record.invoiced}>{tr('Simulate','Simuler')}</button><button class="sap-primary" data-testid="sap-post-invoice" onclick={postInvoice} disabled={!simulated||record.invoiced}>{tr('Post invoice','Comptabiliser la facture')}</button></div>
          {#if record.invoiced}<p class="sap-record-line">{tr('Payable balance','Dette fournisseur')} <strong>{eur(record.invoiceCents)}</strong></p>{/if}</section>
        {:else}
          <section class="sap-panel sap-record"><header><div><small>BRG-100</small><h2>{tr('Stock – Single Material','Stock – Article individuel')}</h2></div><span class="sap-badge">{tr('Unrestricted','Libre utilisation')}</span></header><div class="sap-table-wrap"><table><thead><tr><th>{tr('Plant','Usine')}</th><th>{tr('Storage location','Magasin')}</th><th>{tr('Initial stock','Stock initial')}</th><th>{tr('Goods receipt','Réception')}</th><th>{tr('Available','Disponible')}</th></tr></thead><tbody><tr><td>1000</td><td>0001</td><td>12 EA</td><td>{record.received} EA</td><td data-testid="sap-stock-quantity"><strong>{record.stock} EA</strong></td></tr></tbody></table></div></section>
        {/if}
        <section class="sap-panel sap-record sap-history"><header><h2>{tr('Purchase order history','Historique de commande')}</h2></header><div class="sap-document-flow"><div class={{posted:record.po}}><Icon name="file" size={20}/><strong>{tr('Purchase order','Commande')}</strong><span>{record.po?'4500000101':'—'}</span></div><Icon name="arrow" size={18}/><div class={{posted:stockDoc}}><Icon name="box" size={20}/><strong>{tr('Goods receipt','Réception')}</strong><span>{record.received} / {record.quantity} EA</span></div><Icon name="arrow" size={18}/><div class={{posted:record.invoiced}}><Icon name="wallet" size={20}/><strong>{tr('Supplier invoice','Facture fournisseur')}</strong><span>{record.invoiced?'5100000101':'—'}</span></div></div></section>
      </section>
      <aside class="sap-panel sap-coach"><span class="sap-kicker">{tr('LEARNING COACH','GUIDE PÉDAGOGIQUE')}</span><h2>{mission.title[language]}</h2><span class="sap-badge">{mission.role[language]}</span><h3>{tr('Business request','Énoncé métier')}</h3><blockquote>{mission.brief[language]}</blockquote><h3>{tr('Steps','Étapes')}</h3><ol>{#each mission.steps as step}<li>{step[language]}</li>{/each}</ol><h3>{tr('Outcome checks','Critères de réussite')}</h3><ul class="sap-checks">{#each checklist as pass,i}<li class={{passed:checkShown&&pass}}><span>{checkShown?(pass?'✓':'○'):'○'}</span>{tr(labels[i][0],labels[i][1])}</li>{/each}</ul>{#if checkShown}<p data-testid="sap-check-result" class={["sap-message",{bad:!checklist.every(Boolean)}]}>{checklist.every(Boolean)?tr("Mission complete!","Mission terminée !"):tr("Some criteria are still incomplete.","Certains critères ne sont pas encore satisfaits.")}</p>{/if}<button class="sap-primary" data-testid="sap-check-work" onclick={check}>{tr('Check results','Vérifier les résultats')}</button><button class="sap-secondary" data-testid="sap-reset-mission" onclick={()=>startMission(missionId)}>{tr('Reset practice','Réinitialiser la pratique')}</button><p class="sap-muted">{tr('Reset only changes this practice record; completed progress remains.','La réinitialisation ne change que ce document ; la progression reste acquise.')}</p></aside>
      </div>
    {:else if view==='coding'}
      <div class="sap-heading"><p>ABAP · {tr('DEVELOPMENT SPACE','ESPACE DE DÉVELOPPEMENT')}</p><h1>{tr('ABAP coding tickets','Ateliers de programmation ABAP')}</h1><p>{tr('Fix one method body, run deterministic checks, then apply the tested rule to a mock business record. No live ABAP runtime.','Corrigez le corps d’une méthode, lancez les tests déterministes puis appliquez la règle testée à un document fictif. Aucun runtime ABAP réel.')}</p></div>
      <div class="sap-paths">{#each sapTickets as t}<article class="sap-panel sap-path"><span class="sap-tile-icon"><Icon name="code" size={28}/></span><h2>{t.title[language]}</h2><p>{t.description[language]}</p><span class={['sap-badge',{done:completed.includes(t.id)}]}>{completed.includes(t.id)?tr('Completed','Terminé'):tr('ABAP conditional','Condition ABAP')}</span><button data-testid={'sap-ticket-'+t.id} class="sap-primary" onclick={()=>openTicket(t)}>{tr('Open ticket','Ouvrir le ticket')}</button></article>{/each}</div>
    {:else}
      <div class="sap-object-heading"><button class="sap-link" onclick={()=>go('coding')}><Icon name="back" size={16}/> {tr('Coding tickets','Ateliers de programmation')}</button><h1>{ticket.title[language]}</h1><span>{tr('Method body · ABAP subset · training only','Corps de méthode · Sous-ensemble ABAP · Formation')}</span></div>
      <div class="sap-workspace">
      <section class="sap-panel sap-code-panel"><header><h2>{tr('Method implementation','Implémentation de méthode')}</h2><button class="sap-secondary" onclick={()=>openTicket(ticket)}>{tr('Reset','Réinitialiser')}</button></header><div class="sap-editor-info">IMPORTING {ticket.variable} TYPE i · RETURNING VALUE({ticket.result}) TYPE abap_bool</div><label for="sap-code" class="sap-kicker">{tr('Editable method body','Corps de méthode modifiable')}</label><textarea id="sap-code" data-testid="sap-code" spellcheck="false" bind:value={code} oninput={()=>{tests=null;applied=false}} rows="9"></textarea><div class="sap-code-actions"><button class="sap-primary" data-testid="sap-run-tests" onclick={run}>{tr('Run tests','Exécuter les tests')}</button><button class="sap-secondary" data-testid="sap-apply-code" disabled={!allPass||applied} onclick={apply}>{tr('Apply tested rule','Appliquer la règle testée')}</button></div>
      {#if tests?.error}<p class="sap-message bad" role="alert">{tr('Unsupported syntax. Use one IF condition, assign abap_true or abap_false in each branch, then ELSE. and ENDIF.','Syntaxe non prise en charge. Utilisez une condition IF, affectez abap_true ou abap_false dans chaque branche, puis ELSE. et ENDIF.')}</p>{:else if tests}<div class="sap-table-wrap"><table><thead><tr><th>{ticket.inputLabel[language]}</th><th>{tr('Expected','Attendu')}</th><th>{tr('Actual','Obtenu')}</th><th>{tr('Result','Résultat')}</th></tr></thead><tbody>{#each tests.results as r}<tr><td>{r.input}</td><td>{r.expected?ticket.trueLabel[language]:ticket.falseLabel[language]}</td><td>{r.actual?ticket.trueLabel[language]:ticket.falseLabel[language]}</td><td><span class={['sap-badge',{done:r.actual===r.expected}]}>{r.actual===r.expected?tr('Pass','Réussi'):tr('Fail','Échec')}</span></td></tr>{/each}</tbody></table></div>{/if}
      {#if applied&&tests}<div class="sap-panel sap-applied" data-testid="sap-applied-result"><h3>{tr('Business preview · updated rule','Aperçu métier · règle mise à jour')}</h3>{#each tests.results.slice(1,4) as r}<div><span>{ticket.inputLabel[language]}: {r.input}</span><strong>{r.actual?ticket.trueLabel[language]:ticket.falseLabel[language]}</strong></div>{/each}<p role="status">{tr('Ticket complete! Tested code applied in this simulation.','Atelier terminé ! Code testé appliqué dans cette simulation.')}</p></div>{/if}
      </section><aside class="sap-panel sap-coach"><span class="sap-kicker">{tr('DEVELOPMENT TICKET','TICKET DE DÉVELOPPEMENT')}</span><h2>{ticket.title[language]}</h2><h3>{tr('Business request','Énoncé métier')}</h3><blockquote>{ticket.description[language]}</blockquote><ol><li>{tr('Run the initial tests; inspect the boundary failure.','Lancez les tests initiaux et inspectez l’échec au seuil.')}</li><li>{tr('Change the comparison. Keep the IF / ELSE / ENDIF structure.','Modifiez la comparaison. Gardez la structure IF / ELSE / ENDIF.')}</li><li>{tr('Run tests again and apply the passing rule.','Relancez les tests puis appliquez la règle valide.')}</li></ol><p class="sap-muted">{tr('A safe interpreter supports a single conditional with numeric comparison; it does not execute arbitrary ABAP and does not modify a real system.','Un interpréteur limité accepte une seule condition avec comparaison numérique ; il n’exécute pas d’ABAP arbitraire et ne modifie aucun vrai système.')}</p><a href="https://help.sap.com/docs/abap-cloud/abap-keyword/if" target="_blank" rel="noreferrer">{tr('Official ABAP IF reference','Référence IF ABAP officielle')} ↗</a></aside>
      </div>
    {/if}
    <footer class="sap-footer">{tr('Independent educational simulation · fictional records · not affiliated with SAP','Simulation pédagogique indépendante · documents fictifs · non affiliée à SAP')} · <a href="https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/navigating-the-sap-fiori-launchpad_a3ea5351-a1d2-4c44-a5da-c5af15e2af77" target="_blank" rel="noreferrer">{tr('SAP Learning reference','Référence SAP Learning')} ↗</a></footer>
  </main>
</div>
