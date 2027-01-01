<script lang="ts">
 import {premiumEnabled} from '../lib/premiumAuth'
 import { salesforceMissions,salesforceCoding,type SfMissionId,type SfCodingId } from '../content/salesforce-learning'
 import { sfApply,sfCriteria,sfSeed,sfStages,sfForecastCategory,sfRunCode,type SfAction,type SfStage,type SfCodeResult,type SfError } from '../lib/salesforce-engine'
 import Icon from './Icon.svelte'
 import '../salesforce-learning.css'
 type Props={language:'en'|'fr';theme:'light'|'dark';onHome:()=>void;onGuide:()=>void;onLanguageChange:(v:'en'|'fr')=>void;onThemeChange:(v:'light'|'dark')=>void;completed:string[];onComplete:(id:string)=>void;onReplayTour?:()=>void}
 let {language,theme,onHome,onGuide,onLanguageChange,onThemeChange,completed,onComplete,onReplayTour}:Props=$props()
 const t=(en:string,fr:string)=>language==='fr'?fr:en
 let mode=$state<'home'|'functional'|'coding'|'mission'|'editor'>('home')
 let missionId=$state<SfMissionId>('sf-lead-conversion')
 let codeId=$state<SfCodingId>('sf-soql-pipeline')
 let mission=$derived(salesforceMissions.find(m=>m.id===missionId)!)
 let ticket=$derived(salesforceCoding.find(m=>m.id===codeId)!)
 let data=$state(sfSeed('sf-lead-conversion'))
 type ObjectTab='Leads'|'Accounts'|'Contacts'|'Opportunities'
 const objects:ObjectTab[]=['Leads','Accounts','Contacts','Opportunities']
 let object=$state<ObjectTab>('Leads')
 let detail=$state(false)
 let recordTab=$state<'details'|'activity'|'related'>('details')
 let targetStage=$state<SfStage>('Qualification')
 let quantity=$state(1)
 let taskDay=$state(15)
 let closeDay=$state(25)
 let opportunityName=$state('Atlas — Office chairs')
 let convertOpen=$state(false)
 let feedback=$state<{ok:boolean;error?:SfError;acceptanceReset?:boolean}|null>(null)
 let checked=$state(false)
 let code=$state('')
 let result=$state<SfCodeResult|null>(null)
 let hints=$state(false)
 let criteria=$derived(sfCriteria(data,missionId))
 let passed=$derived(criteria.every(Boolean))
 let checkedCount=$derived(criteria.filter(Boolean).length)
 const objectName=(o:ObjectTab)=>({Leads:t('Leads','Pistes'),Accounts:t('Accounts','Comptes'),Contacts:t('Contacts','Contacts'),Opportunities:t('Opportunities','Opportunités')})[o]
 const stageName=(s:SfStage)=>({Qualification:t('Qualification','Qualification'),'Needs Analysis':t('Needs Analysis','Analyse des besoins'),'Proposal/Price Quote':t('Proposal/Price Quote','Proposition/Devis'),'Negotiation/Review':t('Negotiation/Review','Négociation/Révision'),'Closed Won':t('Closed Won','Affaire gagnée'),'Closed Lost':t('Closed Lost','Affaire perdue')})[s]
 const leadName=()=>({Open:t('Open','Ouverte'),Qualified:t('Qualified','Qualifiée'),Converted:t('Converted','Convertie')})[data.lead]
 const money=(n:number)=>new Intl.NumberFormat(language==='fr'?'fr-FR':'en-GB',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n)
 function start(id:SfMissionId){missionId=id;data=sfSeed(id);object=id==='sf-lead-conversion'||id==='sf-integrated'||id==='sf-final-assessment'?'Leads':'Opportunities';detail=false;recordTab='details';targetStage=data.stage;quantity=data.quantity||1;taskDay=15;closeDay=25;opportunityName='Atlas — Office chairs';feedback=null;checked=false;convertOpen=false;mode='mission'}
 function startCode(id:SfCodingId){codeId=id;code=salesforceCoding.find(c=>c.id===id)!.starter;result=null;hints=false;mode='editor'}
 function openObject(o:ObjectTab){object=o;detail=false;recordTab='details';convertOpen=false;feedback=null}
 function openRecord(){detail=true;recordTab='details';targetStage=data.stage;quantity=data.quantity||1;feedback=null}
 function action(a:SfAction){const wasAccepted=data.accepted;const r=sfApply(data,a);data=r.state;feedback=r.ok?{ok:true,acceptanceReset:wasAccepted&&!data.accepted}:{ok:false,error:r.error};checked=false;if(r.ok&&a.type==='convert')convertOpen=false}
 function check(){checked=true;if(passed)onComplete(missionId)}
 function run(){result=sfRunCode(codeId,code);if(result.passed)onComplete(codeId)}
 const errorText=(e:SfError)=>({
  converted:t('This lead has already been converted.','Cette piste est déjà convertie.'),discovery:t('Log a discovery call before qualification.','Consignez l’appel de découverte avant la qualification.'),qualified:t('Qualify this lead before conversion.','Qualifiez cette piste avant la conversion.'),name:t('Enter a descriptive opportunity name (1–80 characters).','Saisissez un nom d’opportunité descriptif (1–80 caractères).'),opportunity:t('Convert the lead first.','Convertissez d’abord la piste.'),quantity:t('Enter a whole quantity from 1 to 1000.','Saisissez une quantité entière de 1 à 1 000.'),stage:t('Follow the next sales stage. Acceptance is recorded at proposal or negotiation.','Suivez l’étape commerciale suivante. Consignez l’accord en proposition ou négociation.'),products:t('Add at least one product before sending a proposal.','Ajoutez au moins un produit avant la proposition.'),approval:t('A product, decision maker and recorded acceptance are required to win this training deal.','Un produit, un décideur et un accord consigné sont requis.'),closed:t('This training opportunity is already closed. Reset to retry.','Cette opportunité est clôturée. Réinitialisez pour réessayer.'),'task-exists':t('A follow-up task already exists.','Une tâche de suivi existe déjà.'),'task-missing':t('Create an open follow-up before completing it.','Créez une tâche ouverte avant de la terminer.'),day:t('Enter a whole day from 1 to 30.','Saisissez un jour entier entre 1 et 30.'),forecast:t('Set the closing day and advance to negotiation with a product before reviewing the forecast.','Fixez le jour de clôture puis passez en négociation avec un produit avant de vérifier la prévision.'),extended:t('Finish the follow-up, exact proposal and forecast checks before winning the final assessment.','Terminez le suivi, le devis exact et la vérification de prévision avant de gagner l’évaluation finale.')
 })[e]
 const extendedMission=$derived(['sf-followup','sf-forecast','sf-final-assessment'].includes(missionId))
 const closed=$derived(data.stage==='Closed Won'||data.stage==='Closed Lost')
 const forecastLabel=()=>({Pipeline:t('Pipeline','Pipeline'),'Best Case':t('Best Case','Maximal'),Commit:t('Commit','Engagé'),Closed:t('Closed','Clôturé'),Omitted:t('Omitted','Omis')})[sfForecastCategory(data)]
 const criteriaLabels=()=>missionId==='sf-followup'?[t('Follow-up due day 15','Suivi prévu le 15'),t('Task completed','Tâche terminée'),t('Proposal remains open','Devis reste ouvert')]:missionId==='sf-forecast'?[t('Closing day 25','Clôture prévue le 25'),t('Negotiation · €3,000','Négociation · 3 000 €'),t('Forecast reviewed','Prévision vérifiée')]:missionId==='sf-final-assessment'?[t('Discovery call logged','Appel consigné'),t('Linked CRM records','Fiches CRM liées'),t('12 chairs · €3,000','12 chaises · 3 000 €'),t('Follow-up on day 15 completed','Suivi du 15 terminé'),t('Closing day 25','Clôture prévue le 25'),t('Commit forecast reviewed','Prévision Engagé vérifiée'),t('Decision Maker assigned','Décideur attribué'),t('Customer acceptance logged','Accord client consigné'),t('Closed Won','Affaire gagnée')]:missionId==='sf-integrated'?[t('Discovery call logged','Appel consigné'),t('Lead converted with linked records','Piste convertie avec fiches liées'),t('12 chairs · €3,000','12 chaises · 3 000 €'),t('Decision Maker contact role','Rôle Décideur'),t('Customer acceptance logged','Accord client consigné'),t('Closed Won','Affaire gagnée')]:missionId==='sf-lead-conversion'?[t('Discovery call logged','Appel consigné'),t('Lead converted','Piste convertie'),t('Linked Account, Contact and Opportunity','Compte, Contact et Opportunité liés')]:missionId==='sf-opportunity-proposal'?[t('12 ergonomic chairs','12 chaises ergonomiques'),t('Opportunity amount €3,000','Montant de l’opportunité : 3 000 €'),t('Proposal/Price Quote stage','Étape Proposition/Devis')]:[t('Decision Maker contact role','Rôle Décideur'),t('Customer acceptance logged','Accord client consigné'),t('Closed Won, amount €3,000','Affaire gagnée, montant 3 000 €')]
 let recordName=$derived(object==='Leads'?'Nadia Amrani':object==='Accounts'?data.account:object==='Contacts'?data.contact:data.opportunity)
 const columns=(rows:Record<string,unknown>[])=>Object.keys(rows[0]??{})
</script>

<div class="sf-lab" data-testid="salesforce-lab" data-theme={theme}>
 <a class="sf-skip" href="#sf-main" onclick={(e)=>{e.preventDefault();document.getElementById('sf-main')?.focus()}}>{t('Skip to main content','Aller au contenu')}</a>
 <header class="sf-top">
   <button class="sf-logo" onclick={()=>mode='home'} aria-label="Sales Cloud Lab"><span class="sf-brand-symbol"><Icon name="layers" size={22}/></span><span><strong>Sales Cloud Lab</strong><small>{t('Independent CRM training','Formation CRM indépendante')}</small></span></button>
   <nav class="sf-path-nav" aria-label={t('Learning paths','Parcours')}>
     <button data-testid="salesforce-functional-path" class={{active:mode==='functional'||mode==='mission'}} onclick={()=>mode='functional'}>{t('Functional','Fonctionnel')}</button>
     <button data-testid="salesforce-coding-path" class={{active:mode==='coding'||mode==='editor'}} onclick={()=>mode='coding'}>{t('Coding','Programmation')}</button>
   </nav>
   <div class="sf-tools">
     <button onclick={onHome}><Icon name="home" size={16}/><span>{t('Portal','Portail')}</span></button>
     <select value={language} onchange={e=>onLanguageChange(e.currentTarget.value as 'en'|'fr')} aria-label={t('Language','Langue')}><option value="en">EN</option><option value="fr">FR</option></select>
     <button onclick={()=>onThemeChange(theme==='light'?'dark':'light')} aria-label={t('Change theme','Changer le thème')}>{theme==='light'?'☾':'☀'}</button>
     {#if onReplayTour}<button onclick={onReplayTour} aria-label={t('Replay page tour','Revoir la visite de la page')}><Icon name="light" size={18}/></button>{/if}
     <button onclick={onGuide} aria-label={t('Guide','Guide')}><Icon name="help" size={18}/></button>
   </div>
 </header>
 <main id="sf-main" tabindex="-1" class="sf-main">
 {#if mode==='home'}
   <section class="sf-intro">
    <span class="sf-kicker">{t('CUSTOMER RELATIONSHIP MANAGEMENT','GESTION DE LA RELATION CLIENT')}</span>
    <h1>Salesforce · Sales Cloud</h1>
    <p>{t('Practise the customer journey in a simplified Lightning-inspired workspace: leads, connected records, opportunities and sales activities.','Pratiquez le parcours client dans un espace simplifié inspiré de Lightning : pistes, fiches liées, opportunités et activités commerciales.')}</p>
    <span class="sf-note">{t('Fictional data • Independent educational simulation • No Salesforce account needed','Données fictives • Simulation pédagogique indépendante • Aucun compte Salesforce requis')}</span>
   </section>
   <div class="sf-path-cards">
    <article><span class="sf-icon"><Icon name="chart" size={24}/></span><h2>{t('Functional practice','Pratique fonctionnelle')}</h2><p>{t('Qualify a prospect, build a proposal and close a sale, then connect the full process.','Qualifiez une piste, préparez une proposition, clôturez une vente puis combinez le processus.')}</p><span>{salesforceMissions.filter(m=>completed.includes(m.id)).length}/{salesforceMissions.length} {t('completed','terminées')}</span><button class="sf-primary" onclick={()=>mode='functional'}>{t('Open functional path','Ouvrir le parcours fonctionnel')} <Icon name="arrow" size={16}/></button></article>
    <article><span class="sf-icon"><Icon name="code" size={24}/></span><h2>{t('Coding workshops','Ateliers de programmation')}</h2><p>{t('Use SOQL filters and a small Apex Boolean rule; see actual local fixture results.','Utilisez les filtres SOQL et une petite règle Apex ; observez les résultats locaux.')}</p><span>{salesforceCoding.filter(m=>completed.includes(m.id)).length}/{salesforceCoding.length} {t('completed','terminés')}</span><button class="sf-primary" onclick={()=>mode='coding'}>{t('Open coding path','Ouvrir le parcours programmation')} <Icon name="arrow" size={16}/></button></article>
   </div>
 {:else if mode==='functional'||mode==='coding'}
   <div class="sf-breadcrumb"><button onclick={()=>mode='home'}>Sales Cloud</button><Icon name="chevron" size={14}/>{mode==='functional'?t('Functional','Fonctionnel'):t('Coding','Programmation')}</div>
   <section class="sf-intro"><span class="sf-kicker">{t('LEARN THROUGH PRACTICE','APPRENDRE PAR LA PRATIQUE')}</span><h1>{mode==='functional'?t('Sales Cloud missions','Missions Sales Cloud'):t('SOQL and Apex workshops','Ateliers SOQL et Apex')}</h1><p>{mode==='functional'?t('Practise independent snapshots of the fictional customer journey, then try the integrated end-to-end challenge.','Entraînez-vous sur des instantanés indépendants du parcours client fictif, puis réalisez le défi intégré de bout en bout.'):t('A restricted local interpreter checks the supported query and comparison patterns. It is not a Salesforce compiler, org or deployment.','Un interpréteur local limité vérifie les formes de requête et comparaison prises en charge. Il ne s’agit ni d’un compilateur, ni d’une organisation Salesforce.')}</p></section>
   <div class="sf-catalog">
    {#if mode==='functional'}{#each salesforceMissions as m,i}
     <details open={i===0}><summary><span><strong>{m.module[language]}</strong><small>1 {t('mission','mission')} · {m.minutes} min</small></span><span class="sf-status">{completed.includes(m.id)?t('Completed','Terminée'):t('Practice','Pratique')} <Icon name="chevron" size={16}/></span></summary><div class="sf-catalog-row"><div><h3>{m.title[language]}</h3><p>{m.request[language]}</p></div><button class="sf-primary" data-testid={'salesforce-open-'+m.id} onclick={()=>start(m.id)}>{t('Open','Ouvrir')} <Icon name="arrow" size={15}/></button></div></details>
    {/each}{:else}{#each salesforceCoding as m,i}
     <details open={i===0}><summary><span><strong>{m.module[language]}</strong><small>{m.minutes} min</small></span><span class="sf-status">{completed.includes(m.id)?t('Completed','Terminé'):t('Practice','Pratique')} <Icon name="chevron" size={16}/></span></summary><div class="sf-catalog-row"><div><h3>{m.title[language]}</h3><p>{m.request[language]}</p></div><button class="sf-primary" data-testid={'salesforce-open-'+m.id} onclick={()=>startCode(m.id)}>{t('Open','Ouvrir')} <Icon name="arrow" size={15}/></button></div></details>
    {/each}{/if}
   </div>
 {:else if mode==='mission'}
  <div class="sf-breadcrumb"><button onclick={()=>mode='functional'}><Icon name="back" size={14}/>{t('Missions','Missions')}</button><Icon name="chevron" size={14}/>{mission.module[language]}</div>
  <div class="sf-appbar"><span class="sf-app-icon"><Icon name="home" size={19}/></span><strong>{t('Sales','Ventes')}</strong>
    <nav aria-label={t('Sales objects','Objets commerciaux')}>{#each objects as o}<button class={{active:o===object}} data-testid={'sf-nav-'+o.toLowerCase()} onclick={()=>openObject(o)}>{objectName(o)}</button>{/each}</nav>
    <span class="sf-demo-label">{t('Training org','Org pédagogique')}</span>
  </div>
  <div class="sf-workspace">
   <section class="sf-record" aria-label={objectName(object)}>
    {#if !detail}
     <div class="sf-record-heading"><span class="sf-object-icon"><Icon name={object==='Opportunities'?'chart':object==='Accounts'?'box':'user'} size={24}/></span><div><span>{t('Sales workspace','Espace commercial')}</span><h2>{objectName(object)}</h2></div></div>
     <div class="sf-list-title"><strong>{t('Recently viewed','Récemment consultés')}</strong><span>{recordName?1:0} {t('records','fiches')}</span></div>
     <div class="sf-table-wrap"><table><thead><tr><th>{t('Name','Nom')}</th><th>{t('Company / Account','Entreprise / Compte')}</th><th>{t('Status','Statut')}</th></tr></thead><tbody>{#if recordName}<tr><td><button class="sf-link" data-testid="sf-open-record" onclick={openRecord}>{recordName}</button></td><td>Atlas Workspaces</td><td>{object==='Leads'?leadName():object==='Opportunities'?stageName(data.stage):t('Active','Actif')}</td></tr>{:else}<tr><td colspan="3">{t('No linked records yet. Convert the qualified lead first.','Aucune fiche liée. Convertissez d’abord la piste qualifiée.')}</td></tr>{/if}</tbody></table></div>
    {:else}
     <div class="sf-record-heading"><span class="sf-object-icon"><Icon name={object==='Opportunities'?'chart':object==='Accounts'?'box':'user'} size={24}/></span><div><button class="sf-link" onclick={()=>detail=false}>{objectName(object)}</button><h2>{recordName}</h2></div>{#if object==='Leads'}<button class="sf-primary sf-heading-action" data-testid="sf-convert-open" onclick={()=>convertOpen=true} disabled={data.lead==='Converted'}>{t('Convert','Convertir')}</button>{/if}</div>
     <div class="sf-highlights"><div><small>{t('Account','Compte')}</small><strong>Atlas Workspaces</strong></div><div><small>{t('Owner','Propriétaire')}</small><strong>{t('Sales team','Équipe commerciale')}</strong></div>{#if object==='Opportunities'}<div><small>{t('Amount','Montant')}</small><strong data-testid="sf-amount">{money(data.quantity*250)}</strong></div><div><small>{t('Stage','Étape')}</small><strong data-testid="sf-stage">{stageName(data.stage)}</strong></div>{:else if object==='Leads'}<div><small>{t('Lead status','Statut de la piste')}</small><strong data-testid="sf-lead-status">{leadName()}</strong></div>{/if}</div>
     {#if object==='Opportunities'}
      <div class="sf-stage-wrap"><div class="sf-stage-track" role="group" aria-label={t('Opportunity Path','Parcours opportunité')}>
      {#each sfStages.filter(s=>s!=='Closed Lost') as s}<button data-testid={'sf-stage-'+sfStages.indexOf(s)} class={{current:s===data.stage,selected:s===targetStage,past:sfStages.indexOf(s)<sfStages.indexOf(data.stage)&&data.stage!=='Closed Lost'}} aria-pressed={s===targetStage} onclick={()=>targetStage=s}>{stageName(s)}</button>{/each}</div><button class="sf-primary" data-testid="sf-mark-stage" disabled={closed||targetStage===data.stage} onclick={()=>action({type:'stage',stage:targetStage})}>{t('Mark as current stage','Définir comme étape actuelle')}</button></div>
     {:else if object==='Leads'&&data.lead!=='Converted'}
      <div class="sf-lead-path"><span class={{current:data.lead==='Open'}}>{t('Open','Ouverte')}</span><span class={{current:data.lead==='Qualified'}}>{t('Qualified','Qualifiée')}</span><span>{t('Converted','Convertie')}</span><button class="sf-primary" data-testid="sf-qualify" onclick={()=>action({type:'qualify'})}>{t('Mark qualified','Marquer qualifiée')}</button></div>
     {/if}
     {#if convertOpen}
      <div class="sf-inline-form" data-testid="sf-convert-form"><h3>{t('Convert Lead','Convertir la piste')}</h3><p>{t('Create an Account and Contact; this exercise also creates an Opportunity.','Créez un Compte et un Contact ; cet exercice crée également une Opportunité.')}</p><p>Atlas Workspaces · Nadia Amrani</p><label>{t('Opportunity Name','Nom de l’opportunité')}<input data-testid="sf-opportunity-name" bind:value={opportunityName} maxlength="80"/></label><div class="sf-actions"><button onclick={()=>convertOpen=false}>{t('Cancel','Annuler')}</button><button class="sf-primary" data-testid="sf-convert-confirm" onclick={()=>action({type:'convert',name:opportunityName})}>{t('Convert','Convertir')}</button></div></div>
     {/if}
     <div class="sf-record-tabs" role="group" aria-label={t('Record sections','Sections de la fiche')}>
      <button class={{active:recordTab==='details'}} data-testid="sf-details" onclick={()=>recordTab='details'}>{t('Details','Détails')}</button>
      <button class={{active:recordTab==='activity'}} data-testid="sf-activity" onclick={()=>recordTab='activity'}>{t('Activity','Activité')}</button>
      <button class={{active:recordTab==='related'}} data-testid="sf-related" onclick={()=>recordTab='related'}>{t('Related','Associés')}</button>
     </div>
     <div class="sf-record-body">
      {#if recordTab==='details'}
       <h3>{t('Record information','Informations de la fiche')}</h3>
       <dl class="sf-fields"><div><dt>{t('Name','Nom')}</dt><dd>{recordName}</dd></div><div><dt>{t('Email','E-mail')}</dt><dd>nadia@example.invalid</dd></div><div><dt>{t('Business need','Besoin commercial')}</dt><dd>{t('12 ergonomic office chairs','12 chaises de bureau ergonomiques')}</dd></div><div><dt>{t('Contact','Contact')}</dt><dd>Nadia Amrani</dd></div></dl>
       {#if object==='Opportunities'&&extendedMission}
         <div class="sf-related-card"><h3>{t('Forecast details','Détails de la prévision')}</h3><p class="sf-note">{t('Training month: days 1–30. Stage-to-category mapping is a fictional configuration.','Mois pédagogique : jours 1–30. Correspondance étape/catégorie fictive.')}</p><div class="sf-product-line"><label>{t('Expected close day','Jour prévu de clôture')}<input data-testid="sf-close-day" type="number" min="1" max="30" bind:value={closeDay} disabled={closed}/></label><button class="sf-primary" data-testid="sf-save-close-day" onclick={()=>action({type:'close-date',day:closeDay})} disabled={closed}>{t('Save close date','Enregistrer la date de clôture')}</button></div>
         <dl class="sf-fields"><div><dt>{t('Close date','Date de clôture')}</dt><dd data-testid="sf-saved-close-day">{data.closeDay||'—'}</dd></div><div><dt>{t('Forecast category','Catégorie de prévision')}</dt><dd data-testid="sf-forecast-category">{forecastLabel()}</dd></div><div><dt>{t('Opportunity amount','Montant de l’opportunité')}</dt><dd>{money(data.quantity*250)}</dd></div><div><dt>{t('Review','Vérification')}</dt><dd data-testid="sf-forecast-status">{data.forecastReviewed?t('Reviewed','Vérifiée'):t('Not reviewed','Non vérifiée')}</dd></div></dl>
         <p class="sf-note">{t('A forecast is expected sales, not an accounting entry.','Une prévision indique des ventes attendues, pas une écriture comptable.')}</p><button class="sf-primary" data-testid="sf-review-forecast" onclick={()=>action({type:'review-forecast'})} disabled={closed||data.forecastReviewed}>{t('Confirm forecast review','Confirmer la vérification')}</button></div>
       {/if}
       {#if data.lead==='Converted'}<div class="sf-related-links"><h3>{t('Connected CRM records','Fiches CRM liées')}</h3>{#each ['Accounts','Contacts','Opportunities'] as a}<button class="sf-link" onclick={()=>{openObject(a as ObjectTab);openRecord()}}>{a==='Accounts'?data.account:a==='Contacts'?data.contact:data.opportunity} <Icon name="arrow" size={14}/></button>{/each}</div>{/if}
      {:else if recordTab==='activity'}
       <h3>{t('Activity timeline','Chronologie des activités')}</h3>
       {#if object==='Leads'}<button data-testid="sf-log-call" class="sf-primary" onclick={()=>action({type:'discover'})} disabled={data.discovery}>{t('Log discovery call','Consigner l’appel de découverte')}</button>{/if}
       {#if object==='Opportunities'}<button data-testid="sf-log-acceptance" class="sf-primary" onclick={()=>action({type:'accept'})} disabled={data.accepted||closed}>{t('Log customer acceptance','Consigner l’accord client')}</button>{/if}
       {#if object==='Opportunities'&&extendedMission}
       <div class="sf-related-card"><h3>{t('Follow-up tasks','Tâches de suivi')}</h3>
       {#if data.followup==='none'}<div class="sf-product-line"><label>{t('Follow-up call due day','Échéance de l’appel de suivi')}<input data-testid="sf-task-day" type="number" min="1" max="30" bind:value={taskDay} disabled={closed}/></label><button class="sf-primary" data-testid="sf-create-task" onclick={()=>action({type:'create-followup',day:taskDay})} disabled={closed}>{t('Create task','Créer la tâche')}</button></div>
       {:else}<p data-testid="sf-task-status"><strong>{t('Follow-up call','Appel de suivi')}</strong> · {t('Day','Jour')} {data.followupDay} · {data.followup==='completed'?t('Completed','Terminée'):t('Open','Ouverte')}</p><button class="sf-primary" data-testid="sf-complete-task" onclick={()=>action({type:'complete-followup'})} disabled={data.followup==='completed'||closed}>{t('Mark complete','Marquer terminée')}</button>{/if}</div>
       {/if}
       <ul class="sf-timeline">{#if data.discovery}<li><Icon name="check" size={16}/>{t('Discovery completed: needs, quantity and budget confirmed.','Découverte terminée : besoin, quantité et budget confirmés.')}</li>{/if}{#if data.accepted}<li><Icon name="check" size={16}/>{t('Customer accepted the offer.','Le client a accepté l’offre.')}</li>{/if}{#if !data.discovery}<li>{t('No activity logged yet.','Aucune activité consignée.')}</li>{/if}</ul>
      {:else if object==='Opportunities'}
       <div class="sf-related-card"><h3>{t('Products','Produits')} ({data.quantity?1:0})</h3><div class="sf-product-line"><div><strong>{t('Ergonomic chair','Chaise ergonomique')}</strong><small>{t('Standard price book','Catalogue standard')} · {money(250)}</small></div><label>{t('Quantity','Quantité')}<input data-testid="sf-product-quantity" type="number" min="1" max="1000" bind:value={quantity} disabled={closed}/></label><button class="sf-primary" data-testid="sf-add-product" disabled={closed} onclick={()=>action({type:'products',quantity})}>{t('Save product','Enregistrer le produit')}</button></div>{#if data.quantity}<p class="sf-note">{data.quantity} × {money(250)} = {money(data.quantity*250)}</p>{/if}</div>
       <div class="sf-related-card"><h3>{t('Contact Roles','Rôles des contacts')}</h3><p>Nadia Amrani · {data.decisionMaker?t('Decision Maker','Décideur'):t('Role not assigned','Rôle non assigné')}</p><button class="sf-primary" data-testid="sf-add-role" disabled={data.decisionMaker||closed} onclick={()=>action({type:'role'})}>{t('Assign Decision Maker','Attribuer Décideur')}</button></div>
      {:else}<h3>{t('Related records','Fiches associées')}</h3>{#if data.lead==='Converted'}<div class="sf-related-links">{#each ['Accounts','Contacts','Opportunities'] as a}<button class="sf-link" onclick={()=>{openObject(a as ObjectTab);openRecord()}}>{a==='Accounts'?data.account:a==='Contacts'?data.contact:data.opportunity}</button>{/each}</div>{:else}<p>{t('Convert the lead to create linked records.','Convertissez la piste pour créer des fiches liées.')}</p>{/if}{/if}
     </div>
    {/if}
    {#if feedback}<p role="status" class={["sf-feedback",{"sf-error":!feedback.ok}]} data-testid="sf-feedback">{feedback.ok?feedback.acceptanceReset?t('Quantity changed. Record customer acceptance for the new proposal again.','Quantité modifiée. Consignez de nouveau l’accord du client pour cette proposition.'):t('Record updated.','Fiche actualisée.'):errorText(feedback.error!)}</p>{/if}
   </section>
   <aside class="sf-coach"><span class="sf-kicker">{t('BUSINESS REQUEST','DEMANDE MÉTIER')}</span><h2>{mission.title[language]}</h2>{#if premiumEnabled&&missionId==='sf-final-assessment'}<a class="premium-solution-link" href="#/premium/sf-solution-final-assessment" target="_blank" rel="noopener noreferrer">{t('Detailed solution · Premium','Solution détaillée · Premium')} ↗</a>{/if}<p class="sf-request"><strong>{mission.request[language]}</strong></p>{#if missionId==='sf-final-assessment'}<p class="sf-note">{t('Final assessment: complete the business objectives independently, then check your results.','Évaluation finale : réalisez les objectifs métier en autonomie, puis vérifiez vos résultats.')}</p>{#key missionId}<details class="sf-assessment-hint"><summary>{t('Reveal guidance if needed','Afficher les étapes si nécessaire')}</summary><ol>{#each mission.steps as step}<li>{step[language]}</li>{/each}</ol></details>{/key}{:else}<h3>{t('Steps','Étapes')}</h3><ol>{#each mission.steps as step}<li>{step[language]}</li>{/each}</ol>{/if}<div class="sf-criteria"><h3>{t('Success criteria','Critères de réussite')} · {checkedCount}/{criteria.length}</h3>{#each criteriaLabels() as label,i}<div><span class={{done:criteria[i]}}>{criteria[i]?'✓':'○'}</span>{label}</div>{/each}</div><button class="sf-primary" data-testid="sf-check-mission" onclick={check}>{t('Check results','Vérifier les résultats')}</button>{#if checked}<p role="status" class={["sf-feedback",{"sf-error":!passed}]} data-testid="sf-mission-result">{passed?t('Mission complete!','Mission terminée !'):t('Some criteria still need work.','Certains critères restent à satisfaire.')}</p>{/if}<button class="sf-reset" onclick={()=>start(missionId)}>{t('Reset scenario','Réinitialiser le scénario')}</button><a href={mission.source} target="_blank" rel="noreferrer">{t('Official Trailhead reference','Référence officielle Trailhead')} ↗</a><p class="sf-disclaimer">{t('Training guards are fictional business policies, not default Salesforce restrictions.','Les contrôles sont des règles métier fictives, pas des restrictions Salesforce par défaut.')}</p></aside>
  </div>
 {:else if mode==='editor'}
  <div class="sf-breadcrumb"><button onclick={()=>mode='coding'}><Icon name="back" size={14}/>{t('Workshops','Ateliers')}</button><Icon name="chevron" size={14}/>{ticket.module[language]}</div>
  <div class="sf-appbar"><span class="sf-app-icon"><Icon name="code" size={19}/></span><strong>{t('Developer workspace','Espace développeur')}</strong><span>{ticket.module[language]}</span><span class="sf-demo-label">{t('Local fixture','Données locales')}</span></div>
  <div class="sf-workspace">
   <section class="sf-record"><div class="sf-record-heading"><span class="sf-object-icon"><Icon name="code" size={24}/></span><div><span>{ticket.module[language]}</span><h2>{ticket.title[language]}</h2></div></div><div class="sf-record-body"><p class="sf-note">{t('Restricted syntax only. No real deployment or Salesforce connection.','Syntaxe limitée uniquement. Aucun déploiement réel ni connexion Salesforce.')}</p><label class="sf-editor-label" for="sf-editor">{codeId==='sf-apex-discount'?'Apex':'SOQL'}</label><textarea id="sf-editor" class="sf-editor" data-testid="sf-code" value={code} oninput={(e)=>{code=e.currentTarget.value;result=null}} spellcheck="false" rows="7"></textarea><div class="sf-actions"><button class="sf-primary" data-testid="sf-run-code" onclick={run}>{t('Run tests','Exécuter les tests')}</button><button onclick={()=>startCode(codeId)}>{t('Reset','Réinitialiser')}</button></div>
     {#if result}<div class="sf-result"><p role="status" class={["sf-feedback",{"sf-error":!result.passed}]} data-testid="sf-code-result">{result.message==='success'?t('All checks passed!','Tous les tests ont réussi !'):result.message==='syntax'?t('Unsupported syntax for this exercise. Use the stated SELECT or Boolean method pattern.','Syntaxe non prise en charge. Utilisez le modèle SELECT ou la méthode booléenne indiqué.'):t('The query or rule ran, but requirements are not met. Inspect the rows.','La requête ou règle a été exécutée, mais les exigences ne sont pas satisfaites. Inspectez les lignes.')}</p>
      {#if result.valid}
       {#if codeId==='sf-apex-discount'}<section class="sf-code-business" data-testid="sf-apex-preview" aria-label={t('Simulated opportunity rule preview','Aperçu simulé de la règle opportunité')}>
         <div class="sf-code-business-title"><span class="sf-object-icon"><Icon name="chart" size={18}/></span><div><small>{t('Opportunity · local training fixture','Opportunité · données pédagogiques locales')}</small><h3>Atlas — Office chairs</h3></div></div>
         <div class="sf-code-business-cases">{#each result.rows.filter(row=>row.Discount===15||row.Discount===20) as row}<div><span>{t('Requested discount','Remise demandée')} <strong>{row.Discount}%</strong></span><span class={['sf-code-decision',row.NeedsReview?'review':'accepted']}>{row.NeedsReview?t('Manager review required','Validation responsable requise'):t('No additional review','Pas de validation supplémentaire')}</span></div>{/each}</div>
       </section>{:else}<h3 class="sf-query-heading">{t('Query results · Opportunity list','Résultats de requête · Liste des opportunités')}</h3>{/if}
       <div class="sf-table-wrap"><table data-testid="sf-code-rows"><thead><tr>{#each columns(result.rows) as col}<th>{col}</th>{/each}</tr></thead><tbody>{#each result.rows as row}<tr>{#each Object.values(row) as v}<td>{String(v)}</td>{/each}</tr>{/each}{#if !result.rows.length}<tr><td>{t('No rows matched','Aucune ligne correspondante')}</td></tr>{/if}</tbody></table></div>{/if}
     </div>{/if}
   </div></section>
   <aside class="sf-coach"><span class="sf-kicker">{t('DEVELOPER TICKET','TICKET DÉVELOPPEUR')}</span><h2>{ticket.title[language]}</h2><p class="sf-request"><strong>{ticket.request[language]}</strong></p><ol>{#each ticket.steps as step}<li>{step[language]}</li>{/each}</ol><button class="sf-reset" onclick={()=>hints=!hints}>{hints?t('Hide example','Masquer l’exemple'):t('Show example','Voir un exemple')}</button>{#if hints}<pre>{ticket.solution}</pre>{/if}<a href={ticket.source} target="_blank" rel="noreferrer">{t('Official Trailhead reference','Référence officielle Trailhead')} ↗</a></aside>
  </div>
 {/if}
 </main>
</div>
