<script lang="ts">
 import {onMount} from 'svelte'
 import Icon from './Icon.svelte'
 import PremiumPractice from './PremiumPractice.svelte'
 import {premiumCatalog} from '../content/premium-catalog'
 import {premiumEnabled,premiumContactEmail,observePremiumAccess,signInPremium,signOutPremium,getPremiumLesson,type PremiumAccess} from '../lib/premiumAuth'
 import {parsePremiumLesson,contactAccessHref,type PremiumLesson,type Vendor,type PremiumKind,type PremiumCatalogEntry} from '../lib/premiumContent'
 import '../premium.css'
 type Lang='en'|'fr'
 type Theme='light'|'dark'
 let {language,theme,selectedId,onNavigate,onSelect,onLanguageChange,onThemeChange}:{language:Lang;theme:Theme;selectedId:string;onNavigate:()=>void;onSelect:(id:string)=>void;onLanguageChange:(v:Lang)=>void;onThemeChange:(v:Theme)=>void}=$props()
 const tr=(en:string,fr:string)=>language==='fr'?fr:en
 const vendors:Record<Vendor,string>={odoo:'Odoo',sap:'SAP S/4HANA',salesforce:'Salesforce'}
 let access=$state<PremiumAccess>({status:premiumEnabled?'loading':'disabled'})
 let busy=$state(false)
 let authError=$state(false)
 let lesson=$state<PremiumLesson|null>(null)
 let loading=$state(false)
 let lessonError=$state(false)
 let step=$state(0)
 let vendor=$state<Vendor|'all'>('all')
 let kind=$state<PremiumKind|'all'>('all')
 let entry=$derived(premiumCatalog.find(x=>x.id===selectedId))
 let filtered=$derived(premiumCatalog.filter(x=>(vendor==='all'||vendor===x.vendor)&&(kind==='all'||kind===x.kind)))
 let activeStep=$derived(lesson?.steps[step])
 let generation=0
 let reloadRequest=$state(0)
 function invalidate(){generation++;lesson=null;loading=false;lessonError=false;step=0}
 onMount(()=>{
   const stop=observePremiumAccess(next=>{
     if(next.status!=='active'||next.user?.uid!==access.user?.uid)invalidate()
     access=next
   })
   return ()=>{generation++;stop()}
 })
 $effect(()=>{
   const state=access.status,uid=access.user?.uid,current=entry
   reloadRequest
   if(state!=='active'||!uid||!current){invalidate();return}
   const run=++generation
   lesson=null;loading=true;lessonError=false;step=0
   void getPremiumLesson(current.id).then(data=>{
      if(run!==generation||access.status!=='active'||access.user?.uid!==uid)return
      const parsed=parsePremiumLesson(data,current)
      if(!parsed){lessonError=true;return}
      lesson=parsed
   }).catch(()=>{if(run===generation){lesson=null;lessonError=true}}).finally(()=>{if(run===generation)loading=false})
 })
 async function signIn(){busy=true;authError=false;try{await signInPremium()}catch{authError=true}finally{busy=false}}
 async function signOut(){busy=true;authError=false;invalidate();access={status:'loading'};try{await signOutPremium()}catch{access={status:'error'};authError=true}finally{busy=false}}
 function reloadLesson(){reloadRequest++}
 function gotoStep(index:number){step=index;document.getElementById('premium-step-heading')?.focus({preventScroll:true})}
 function solutionLink(item:PremiumCatalogEntry){return item.vendor==='odoo'&&item.missionId?'#/lesson/'+encodeURIComponent(item.missionId)+'/challenge':item.vendor==='sap'?'#/sap':'#/salesforce'}
</script>
<div class="learning-portal premium-shell" data-theme={theme} data-testid="premium-workspace">
 <header class="premium-top">
  <button class="premium-brand" onclick={onNavigate}><Icon name="back" size={19}/><span>ERP <strong>Lab</strong> <small>{tr('Learning portal','Portail pédagogique')}</small></span></button>
  <div class="premium-top-label"><span class="premium-lock"><Icon name="layers" size={16}/></span>{tr('Expert guidance','Accompagnement expert')}</div>
  <div class="premium-actions"><select aria-label={tr('Language','Langue')} value={language} onchange={e=>onLanguageChange(e.currentTarget.value as Lang)}><option value="en">EN</option><option value="fr">FR</option></select><button class="premium-icon" aria-label={theme==='light'?tr('Dark theme','Thème sombre'):tr('Light theme','Thème clair')} onclick={()=>onThemeChange(theme==='light'?'dark':'light')}>{theme==='light'?'☾':'☀'}</button>
   {#if access.user}<button class="premium-secondary" disabled={busy} onclick={signOut}>{tr('Sign out','Se déconnecter')}</button>{/if}
  </div>
 </header>
 <main class="premium-main">
  {#if !premiumEnabled}
   <section class="premium-account-panel"><h1>{tr('Premium is not configured','Premium n’est pas configuré')}</h1><p>{tr('The free learning platform is available without registration.','La plateforme de formation gratuite reste accessible sans inscription.')}</p><button class="premium-primary" onclick={onNavigate}>{tr('Return to learning','Revenir à la formation')}</button></section>
  {:else}
   {#if !entry}
    <section class="premium-intro"><div><span class="premium-eyebrow">{tr('ERP LAB · PREMIUM','ERP LAB · PREMIUM')}</span><h1>{tr('Understand the hard parts.','Maîtrisez les points difficiles.')}</h1><p>{tr('Expert worked solutions and advanced configuration exercises, from business request to verified result. Learn why each step matters, not just which button to press.','Solutions détaillées et ateliers de configuration avancée, de l’énoncé métier au résultat vérifié. Comprenez pourquoi chaque étape compte, pas seulement où cliquer.')}</p></div><div class="premium-account-panel" data-testid="premium-account-panel">
     {#if access.status==='loading'}<p role="status">{tr('Checking access…','Vérification de l’accès…')}</p>
     {:else if access.status==='signed-out'}<span class="premium-state">{tr('Sign in to request access','Connectez-vous pour demander l’accès')}</span><h2>{tr('One account. Manual approval.','Un compte. Validation manuelle.')}</h2><p>{tr('Sign in with Google. Contact the owner privately about access; there is no checkout or payment form on this site.','Connectez-vous avec Google. Contactez le responsable en privé pour l’accès ; aucun paiement ni formulaire de carte sur ce site.')}</p><button class="premium-primary full" data-testid="premium-google-signin" disabled={busy} onclick={signIn}>{tr('Continue with Google','Continuer avec Google')}</button>
     {:else if access.status==='active'}<span class="premium-state active">{tr('Premium access active','Accès Premium actif')}</span><h2>{tr('Welcome to the expert library','Bienvenue dans la bibliothèque experte')}</h2><p class="premium-email">{access.user?.email}</p>
     {:else if access.status==='pending'}<span class="premium-state pending">{tr('Awaiting access approval','En attente de validation')}</span><h2>{tr('Request premium access','Demander l’accès Premium')}</h2><p class="premium-email">{access.user?.email}</p><p>{tr('Your account is signed in. Send an email request; the owner enables access manually after you agree privately.','Vous êtes connecté. Envoyez une demande par e-mail ; le responsable active l’accès manuellement après accord privé.')}</p>
     {:else}<span class="premium-state pending">{tr('Access unavailable','Accès indisponible')}</span><p role="alert">{tr('Your account could not be verified right now. Protected content stays locked.','Votre compte n’a pas pu être vérifié. Le contenu protégé reste verrouillé.')}</p>{#if !access.user}<button class="premium-primary" disabled={busy} onclick={signIn}>{tr('Try sign-in again','Réessayer la connexion')}</button>{/if}{/if}
     {#if access.status!=='active'}<a class="premium-contact" data-testid="premium-contact" href={contactAccessHref(premiumContactEmail,language,access.user)}>{tr('Email for premium access','Contacter pour un accès Premium')} →</a><small>{premiumContactEmail}</small>{/if}
     {#if authError}<p role="alert" class="premium-bad">{tr('Sign-in or sign-out did not finish. Please try again.','La connexion ou déconnexion n’a pas abouti. Réessayez.')}</p>{/if}
    </div></section>
    <div class="premium-section-head"><div><h2>{tr('Expert library','Bibliothèque experte')}</h2><p>{tr('Choose a platform and type of practice. The free courses are unchanged.','Choisissez une plateforme et un type de pratique. Les cours gratuits restent inchangés.')}</p></div><span class="premium-state">{filtered.length} {tr('resources','ressources')}</span></div>
    <div class="premium-filters"><label>{tr('Platform','Plateforme')}<select aria-label={tr('Platform','Plateforme')} value={vendor} onchange={e=>vendor=e.currentTarget.value as typeof vendor}><option value="all">{tr('All platforms','Toutes les plateformes')}</option>{#each Object.entries(vendors) as [id,name]}<option value={id}>{name}</option>{/each}</select></label><label>{tr('Type','Type')}<select aria-label={tr('Type','Type')} value={kind} onchange={e=>kind=e.currentTarget.value as typeof kind}><option value="all">{tr('All resources','Toutes les ressources')}</option><option value="solution">{tr('Worked solutions','Solutions détaillées')}</option><option value="advanced">{tr('Advanced configuration','Configuration avancée')}</option></select></label></div>
    <section class="premium-cards" aria-label={tr('Premium resources','Ressources Premium')}>{#each filtered as item}<article class={'premium-card vendor-'+item.vendor}>
     <div class="premium-card-banner"><strong>{vendors[item.vendor]}</strong><span>{item.kind==='solution'?tr('Worked solution','Solution détaillée'):tr('Configuration lab','Atelier de configuration')}</span></div>
     <div class="premium-card-body"><div class="premium-card-meta"><span>{item.durationMinutes} min</span><span>{access.status==='active'?tr('Available','Disponible'):tr('Premium','Premium')}</span></div><h3>{item.title[language]}</h3><p>{item.summary[language]}</p><button class="premium-secondary" data-testid={'premium-open-'+item.id} onclick={()=>onSelect(item.id)}>{access.status==='active'?tr('Open resource','Ouvrir la ressource'):tr('Preview','Aperçu')} <Icon name="arrow" size={16}/></button></div>
    </article>{:else}<p>{tr('No resources match these filters.','Aucune ressource ne correspond à ces filtres.')}</p>{/each}</section>
   {:else}
    <button class="premium-back" onclick={()=>onSelect('')}><Icon name="back" size={16}/> {tr('Back to expert library','Retour à la bibliothèque experte')}</button>
    <div class={'premium-lesson-header vendor-'+entry.vendor}><span class="premium-eyebrow">{vendors[entry.vendor]} · {entry.kind==='solution'?tr('WORKED SOLUTION','SOLUTION DÉTAILLÉE'):tr('ADVANCED CONFIGURATION','CONFIGURATION AVANCÉE')}</span><h1>{entry.title[language]}</h1><p>{entry.summary[language]}</p><span>{entry.durationMinutes} min</span>{#if entry.kind==='solution'&&entry.missionId}<a href={solutionLink(entry)} target="_blank" rel="noopener noreferrer">{tr('Open free practice in another tab','Ouvrir la pratique gratuite dans un autre onglet')} ↗</a>{/if}</div>
    {#if access.status!=='active'}<section class="premium-account-panel" data-testid="premium-locked"><h2>{tr('This resource requires premium access','Cette ressource exige un accès Premium')}</h2><p>{tr('The detailed walkthrough and configuration exercise are securely stored outside the public site.','La solution détaillée et l’atelier sont stockés de façon sécurisée hors du site public.')}</p>{#if access.status==='signed-out'}<button class="premium-primary" disabled={busy} onclick={signIn}>{tr('Continue with Google','Continuer avec Google')}</button>{:else if access.status==='loading'}<p role="status">{tr('Checking access…','Vérification de l’accès…')}</p>{:else}<a class="premium-primary" href={contactAccessHref(premiumContactEmail,language,access.user)}>{tr('Email for access','Contacter pour l’accès')}</a><p>{premiumContactEmail}</p>{/if}{#if authError}<p role="alert">{tr('Authentication did not finish. Try again.','La connexion n’a pas abouti. Réessayez.')}</p>{/if}</section>
    {:else if loading}<section class="premium-account-panel" role="status">{tr('Loading private resource securely…','Chargement sécurisé de la ressource privée…')}</section>
    {:else if lessonError||!lesson}<section class="premium-account-panel"><h2>{tr('Resource unavailable','Ressource indisponible')}</h2><p>{tr('Access or content could not be verified. No cached solution will be displayed.','Impossible de vérifier l’accès ou le contenu. Aucune solution en cache ne sera affichée.')}</p><button class="premium-secondary" onclick={reloadLesson}>{tr('Try again','Réessayer')}</button></section>
    {:else}
     <section class="premium-scenario"><h2>{tr('Business scenario','Énoncé métier')}</h2><p>{lesson.scenario[language]}</p><details><summary>{tr('Prerequisites and scope','Prérequis et périmètre')}</summary><ul>{#each lesson.prerequisites as p}<li>{p[language]}</li>{/each}</ul></details></section>
     <section class="premium-walkthrough" data-testid="premium-private-steps">
      <aside class="premium-step-nav" aria-label={tr('Solution steps','Étapes de solution')}><h2>{tr('Step by step','Étape par étape')}</h2>{#each lesson.steps as s,i}<button class={{current:i===step}} aria-current={i===step?'step':undefined} onclick={()=>gotoStep(i)}><span>{String(i+1).padStart(2,'0')}</span>{s.title[language]}</button>{/each}</aside>
      <div class="premium-step"><div class="premium-step-counter"><span>{tr('STEP','ÉTAPE')} {step+1}/{lesson.steps.length}</span><progress value={step+1} max={lesson.steps.length} aria-label={tr('Walkthrough position','Position dans la solution')}></progress></div>
       {#if activeStep}<h2 tabindex="-1" id="premium-step-heading">{activeStep.title[language]}</h2><h3>{tr('What to do','Action à effectuer')}</h3><p class="premium-action-text">{activeStep.action[language]}</p><h3>{tr('Why it matters','Pourquoi cette étape compte')}</h3><p>{activeStep.why[language]}</p><div class="premium-expected"><h3>{tr('Expected result','Résultat attendu')}</h3><p>{activeStep.expected[language]}</p><h3>{tr('Verify before continuing','À vérifier avant de continuer')}</h3><p>{activeStep.check[language]}</p></div>{/if}
       <div class="premium-step-controls"><button class="premium-secondary" disabled={step===0} onclick={()=>gotoStep(step-1)}>← {tr('Previous','Précédent')}</button><button class="premium-primary" disabled={step===lesson.steps.length-1} onclick={()=>gotoStep(step+1)}>{tr('Next step','Étape suivante')} →</button></div>
      </div>
     </section>
     {#if lesson.practice}{#key lesson.id}<PremiumPractice practice={lesson.practice} vendor={lesson.vendor} {language}/>{/key}{/if}
     <section class="premium-scenario"><h2>{tr('Troubleshooting','Dépannage')}</h2>{#each lesson.troubleshooting as item}<details><summary>{item.question[language]}</summary><p>{item.answer[language]}</p></details>{/each}</section>
     <section class="premium-scenario"><h2>{tr('Official references and limits','Références officielles et limites')}</h2>{#each lesson.sources as source}<div class="premium-source"><a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a><p>{source.scope[language]}</p></div>{/each}</section>
    {/if}
   {/if}
   <section class="premium-privacy"><strong>{tr('Privacy and independent training','Confidentialité et formation indépendante')}</strong><p>{tr('Google sign-in identifies your account for access approval. Your verified email and account ID are used only to manage access. Do not send passwords, card details or payment information through the platform. Free practice still works without an account. Paid resources are educational simulations, not vendor certification or live systems.','La connexion Google identifie votre compte pour la validation d’accès. Votre e-mail vérifié et votre identifiant servent uniquement à gérer l’accès. N’envoyez ni mots de passe, ni données bancaires ou de paiement via la plateforme. La pratique gratuite reste sans compte. Les ressources payantes sont des simulations pédagogiques, pas des certifications ni des systèmes réels.')}</p></section>
  {/if}
 </main>
</div>
