<script lang="ts">
  import { onMount } from 'svelte'
  import './app.css'
  import Icon from './components/Icon.svelte'
  import GuidedTour from './components/GuidedTour.svelte'
  import { tourAreaFor, tourSteps } from './content/tour-steps'
  import OdooMiniature from './components/OdooMiniature.svelte'
  import TechnicalLab from './components/TechnicalLab.svelte'
  import OdooWorkspace from './components/OdooWorkspace.svelte'
  import LearningPortal from './components/LearningPortal.svelte'
  import PremiumWorkspace from './components/PremiumWorkspace.svelte'
  import {premiumEnabled} from './lib/premiumAuth'
  import {lessonId as validPremiumId} from './lib/premiumContent'
  import {premiumCatalog} from './content/premium-catalog'
  import SapLab from './components/SapLab.svelte'
  import SalesforceLab from './components/SalesforceLab.svelte'
  import {sapExerciseIds,sapFunctionalIds,sapCodingIds} from './content/sap-learning'
  import {salesforceExerciseIds,salesforceFunctionalIds,salesforceCodingIds} from './content/salesforce-learning'
  import {completeVendorExercise,loadVendorProgress,vendorCounts} from './lib/vendorProgress'
  import type { PortalView } from './content/portal-guide'
  import CodingWorkbench from './components/CodingWorkbench.svelte'
  import OdooVersionBar from './components/OdooVersionBar.svelte'
  import VersionFunctional from './components/VersionFunctional.svelte'
  import VersionTechnical from './components/VersionTechnical.svelte'
  import { parseOdooVersion, odooVersions, type OdooVersion, loadVersionCompletions, saveVersionCompletion } from './lib/odooVersion'
  import { functionalIds } from './content/version-functional'
  import { versionExercises } from './content/version-technical'
  import { codingTickets, getCodingTicket } from './content/coding-tickets'
  import { loadCodingProgress } from './lib/codingProgress'
  import { localizedLessons } from './content/lessons-fr'
  import { t, translateMessage, type Language } from './lib/i18n'
  import './learning-theme.css'
  import './student-learning.css'
  import { dispatch, evaluate, seedState } from './lib/simulation'
  import { loadProgress, stageAndSaveProgress, ProgressWriteConflict, exportProgress, importProgress, mergeProgress } from './lib/progress'
  import type { Action, Lesson, Mode, Role, ProgressData, ProgressRecord, BusinessState, CheckResult } from './lib/contracts'

  type Theme='light'|'dark'
  type Page='home'|'platforms'|'sap'|'salesforce'|'odoo'|'catalog'|'coding'|'coding-ticket'|'progress'|'guide'|'lesson'|'premium'
  let language=$state<Language>('en')
  let theme=$state<Theme>('light')
  let odooVersion=$state<OdooVersion>('20')
  const versionExerciseIds=[...new Set(odooVersions.flatMap(v=>[functionalIds(v).product,functionalIds(v).valuation,...(v==='20'?[functionalIds(v).package]:[]),...versionExercises(v).map(exercise=>exercise.id)]))]
  let versionCompleted=$state<string[]>([])
  let versionStorageError=$state(false)
  const vendorExerciseIds=[...sapExerciseIds,...salesforceExerciseIds]
  let vendorCompleted=$state<string[]>([])
  let vendorStorageError=$state(false)
  let sapProgress=$derived(vendorCounts(vendorCompleted,sapFunctionalIds,sapCodingIds))
  let salesforceProgress=$derived(vendorCounts(vendorCompleted,salesforceFunctionalIds,salesforceCodingIds))
  function completeVendor(id:string,scope:readonly string[]){
    if(!scope.includes(id))return
    const result=completeVendorExercise(id,vendorCompleted,vendorExerciseIds)
    vendorCompleted=result.completed;vendorStorageError=!result.durable
  }
  function completeVersionExercise(id:string){
    const result=saveVersionCompletion(id,versionCompleted,versionExerciseIds)
    versionCompleted=result.completed
    versionStorageError=!result.durable
  }
  function setOdooVersion(value:OdooVersion){odooVersion=value}
  let preferencesReady=$state(false)
  let returningVisitor=$state(false)
  let tourReplay=$state(0)
  function replayTour(){tourReplay++}
  const tr=(en:string,fr:string)=>t(language,en,fr)
  let lessons=$derived(localizedLessons(language))
  function setLanguage(value:Language){language=value;feedback=null}
  function setTheme(value:Theme){theme=value}
  $effect(()=>{
    if(!preferencesReady)return
    document.documentElement.lang=language
    document.documentElement.dataset.theme=theme
    try{localStorage.setItem('erp-lab-preferences-v1',JSON.stringify({language,theme,odooVersion}))}catch{}
  })
  const roleName=(role:Role)=>({salesperson:tr('Salesperson','Commercial'),manager:tr('Sales manager','Responsable des ventes'),buyer:tr('Buyer','Acheteur'),warehouse:tr('Warehouse operator','Magasinier'),accountant:tr('Accountant','Comptable'),'project-manager':tr('Project manager','Chef de projet'),manufacturer:tr('Manufacturer','Opérateur de production'),'quality-inspector':tr('Quality inspector','Contrôleur qualité'),'maintenance-technician':tr('Maintenance technician','Technicien de maintenance')})[role]
  const modeName=(m:Mode)=>({guided:tr('Guided practice','Pratique guidée'),challenge:tr('Independent challenge','Défi autonome'),technical:tr('Technical lab','Atelier technique')})[m]
  const levelName=(level:Lesson['level'])=>level==='Beginner'?tr('Beginner','Débutant'):tr('Intermediate','Intermédiaire')
  // The module hierarchy follows the course ordering, not the menu tree of the ERP.
  // Module categories are inspired by https://www.odoo.com/slides and the Odoo eLearning sections.
  const sectionDefinitions = [
    {id:'crm',title:'CRM',icon:'user',description:'Qualify a customer opportunity and connect it to Sales.'},
    {id:'sales',title:'Sales',icon:'chart',description:'Prepare quotations, negotiate terms and manage approvals.'},
    {id:'purchase',title:'Purchase',icon:'file',description:'Request supplier prices and confirm a purchase order.'},
    {id:'inventory',title:'Inventory',icon:'box',description:'Reserve stock, validate deliveries and receive replenishment.'},
    {id:'accounting',title:'Accounting',icon:'wallet',description:'Invoice delivered goods and record customer payments.'},
    {id:'contacts',title:'Contacts',icon:'user',description:'Maintain company records and their related people.'},
    {id:'project',title:'Project',icon:'layers',description:'Assign tasks, link dependencies and follow a project board.'},
    {id:'manufacturing',title:'Manufacturing',icon:'box',description:'Plan components, reserve inputs and manufacture finished stock.'},
    {id:'quality',title:'Quality',icon:'check',description:'Record inspection results, correct defects and release compliant batches.'},
    {id:'maintenance',title:'Maintenance',icon:'reset',description:'Track a corrective request and restore a blocked work center.'},
    {id:'capstone',title:'Integrated assessment',icon:'layers',description:'Apply the modules together in independent order-to-cash and production assessments.'},
  ] as const
  type SectionId = typeof sectionDefinitions[number]['id']
  const frenchSections:Record<SectionId,{title:string,description:string}>={
    crm:{title:'CRM',description:'Qualifier une opportunité client et la relier aux ventes.'},
    sales:{title:'Ventes',description:'Préparer les devis, négocier et gérer les approbations.'},
    purchase:{title:'Achats',description:'Demander des prix fournisseurs et confirmer une commande.'},
    inventory:{title:'Inventaire',description:'Réserver, livrer et réceptionner les marchandises.'},
    accounting:{title:'Comptabilité',description:'Facturer les livraisons et enregistrer les paiements clients.'},
    contacts:{title:'Contacts',description:'Tenir à jour les fiches société et les personnes associées.'},
    project:{title:'Projet',description:'Assigner des tâches, relier les dépendances et suivre le tableau du projet.'},
    manufacturing:{title:'Production',description:'Planifier les composants, réserver les matières et fabriquer des produits finis.'},
    quality:{title:'Qualité',description:'Enregistrer les contrôles, corriger les défauts et libérer les lots conformes.'},
    maintenance:{title:'Maintenance',description:'Suivre une demande corrective et rétablir un poste de travail bloqué.'},
    capstone:{title:'Évaluation intégrée',description:'Relier les modules dans deux évaluations autonomes : commande-encaissement et production.'}
  }
  let moduleSections=$derived(sectionDefinitions.map(section=>language==='fr'?{...section,...frenchSections[section.id]}:section))
  function sectionOf(l:Lesson):SectionId {
    if(l.section) return l.section
    // Preserve grouping during the transition from the original seven missions.
    if(l.id==='quotation'||l.id==='discount-approval')return 'sales'
    if(l.id==='reservation'||l.id==='partial-delivery'||l.id==='backorder')return 'inventory'
    if(l.id==='invoice-payment')return 'accounting'
    return 'capstone'
  }
  const moduleOf = (l:Lesson) => moduleSections.find(group=>group.id===sectionOf(l))
  const isFinalAssessment = (l:Lesson) => l.id==='full-erp-capstone'||l.id==='production-capstone'
  const defaultMode = (l:Lesson):Mode => isFinalAssessment(l)?'challenge':'guided'
  const modeChoices = (l:Lesson):{id:Mode,name:string}[] => [
    ...(!isFinalAssessment(l)?[{id:'guided' as const,name:modeName('guided')}]:[]),
    {id:'challenge',name:modeName('challenge')},
    ...(l.technical&&mode==='technical'?[{id:'technical' as const,name:modeName('technical')}]:[]),
  ]
  let progress = $state<ProgressData>({version:1,records:[]})
  let lessonId = $state('')
  let mode = $state<Mode>('guided')
  let page = $state<Page>('home')
  let premiumLessonId=$state('')
  // Keep an unfinished vendor attempt alive while its full guide is open.
  // Other navigation still starts a fresh workspace; no extra persisted personal state.
  type VendorPage='sap'|'salesforce'
  let guideReturn=$state<VendorPage|null>(null)
  function changePage(to:Page){
    if(to==='guide'){
      if(page==='sap'||page==='salesforce')guideReturn=page
    }else guideReturn=null
    page=to
  }
  let ticketId = $state('')
  let codingCompleted = $state<string[]>([])
  let codingCompleteCount = $derived(codingTickets.filter(ticket=>codingCompleted.includes(ticket.id)).length)
  let selectedTicket = $derived(getCodingTicket(ticketId))
  function selectCoding(id:string){
    if(!getCodingTicket(id)){navigate('coding');return}
    changePage('coding-ticket');ticketId=id;navOpen=false;confirmReset=false
    const hash='#/odoo/coding/'+encodeURIComponent(id)
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function updateCodingProgress(ids:string[]){codingCompleted=ids.filter(id=>codingTickets.some(t=>t.id===id))}
  function resumeCoding(){const ticket=codingTickets.find(t=>!codingCompleted.includes(t.id))??codingTickets[0]; if(ticket)selectCoding(ticket.id)}
  const codingModule=(m:string)=>moduleSections.find(s=>s.id===m.toLowerCase())?.title??m

  let search = $state('')
  let moduleFilter = $state<SectionId|'all'>('all')
  // Keep the overview compact; searching exposes every matching lesson automatically.
  let openModules = $state<SectionId[]>(['crm'])
  let closedMatches = $state<SectionId[]>([])
  let filtering = $derived(moduleFilter!=='all'||search.trim()!=='')
  function moduleIsOpen(id:SectionId){return filtering?!closedMatches.includes(id):openModules.includes(id)}
  function toggleModule(id:SectionId){
    if(filtering)closedMatches=closedMatches.includes(id)?closedMatches.filter(item=>item!==id):[...closedMatches,id]
    else openModules=openModules.includes(id)?openModules.filter(item=>item!==id):[...openModules,id]
  }
  function setAllModules(open:boolean){
    if(filtering)closedMatches=open?[]:groups.filter(g=>g.visible.length).map(g=>g.id)
    else openModules=open?groups.filter(g=>g.visible.length).map(g=>g.id):[]
  }
  function chooseModule(id:SectionId|'all'){moduleFilter=id;search='';closedMatches=[];navOpen=false;window.scrollTo({top:0,behavior:'instant'})}
  let navOpen = $state(false)
  let loaded = $state(false)
  let storageError = $state('')
  let storageReady = false
  let resetCounter = $state(0)
  let feedback = $state<{ok:boolean;message:string;section?:string}|null>(null)
  let checked = $state(false)
  let importCandidate = $state<ProgressData|null>(null)
  let importName = $state('')
  let importError = $state('')
  let importInput = $state<HTMLInputElement>()
  let confirmReset = $state(false)
  let coachOpen = $state(true)
  let latestWriteRecoverable = $state(true)
  let saving = $state(false)
  let saveSequence=0
  let lesson = $derived(lessons.find(x=>x.id===lessonId))
  let record = $derived(progress.records.find(r=>r.lessonId===lessonId && r.mode===mode && r.revision===lesson?.revision))
  let business = $derived(record?.state)
  let area=$derived(page==='premium'?null:tourAreaFor(page,page==='lesson'?(mode==='technical'?'technical':business?(business.mrpProduct!==undefined?'production':'functional'):null):null))
  let steps=$derived(area?tourSteps[area]:[])
  let checks = $derived(lesson && business ? evaluate(business,lesson.criteria) : [])
  let passed = $derived(checks.filter(c=>c.passed).length)
  function capstoneSection(check:CheckResult):SectionId {
    const id=check.id
    if(id.startsWith('mrp-'))return 'manufacturing'
    if(id.startsWith('quality-'))return 'quality'
    if(id.startsWith('maintenance-'))return 'maintenance'
    if(id.startsWith('stock-'))return 'inventory'
    if(id==='customer'||id.startsWith('crm-'))return 'crm'
    if(id.startsWith('sales-')||id==='manager-review')return 'sales'
    if(id.startsWith('purchase-'))return 'purchase'
    if(['first-shipment','received','delivered','stock','reserved'].includes(id))return 'inventory'
    if(id.startsWith('invoice-')||id==='payment')return 'accounting'
    return 'capstone' // Never discard unknown future criteria from the result display.
  }
  let capstoneGroups = $derived(moduleSections.map(section=>({...section,checks:checks.filter(check=>capstoneSection(check)===section.id)})).filter(section=>section.checks.length>0))

  let completeCount = $derived(lessons.filter(l=>isComplete(l)).length)
  // Keep original published mission identifiers/numbers, but resume in the visible section order.
  let courseOrder = $derived(moduleSections.flatMap(section=>lessons.filter(l=>sectionOf(l)===section.id)))
  let nextLesson = $derived(courseOrder.find(l=>!isComplete(l)))
  let filtered = $derived(lessons.filter(l=>l.platform==='odoo' && (moduleFilter==='all'||sectionOf(l)===moduleFilter) && (l.title+' '+l.module+' '+l.objective+' '+(moduleOf(l)?.title??'')).toLowerCase().includes(search.trim().toLowerCase())))
  let groups = $derived(moduleSections.map(section=>({...section,missions:lessons.filter(l=>sectionOf(l)===section.id),visible:filtered.filter(l=>sectionOf(l)===section.id)})))
  let latest=$derived([...progress.records].filter(r=>lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).sort((a,b)=>b.updatedAt-a.updatedAt)[0])
  let portalProgress=$derived({completed:completeCount,total:lessons.length,modules:groups.map(g=>({id:g.id,label:g.title,completed:g.missions.filter(isComplete).length,total:g.missions.length}))})
  function portalNavigate(to:PortalView){navigate(to)}
  function selectPremium(id=''){
    if(!premiumEnabled){navigate('platforms');return}
    const selected=validPremiumId(id)&&premiumCatalog.some(item=>item.id===id)?id:''
    premiumLessonId=selected;changePage('premium');navOpen=false;confirmReset=false
    const hash='#/premium'+(selected?'/'+encodeURIComponent(selected):'')
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function isComplete(l:Lesson){ return progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision&&r.mode!=='technical'&&r.completed) }
  function displayTitle(l:Lesson){return l.title.replace(/^\d+\s*·\s*/, '')}
  function verificationLabel(l:Lesson){return l.verification==='real-tested'?tr("Verified in real environment","Vérifié en environnement réel"):l.verification==='documentation-checked'?tr("Documentation-checked","Vérifié par la documentation"):tr("Unverified simulation","Simulation non vérifiée")}
  function jumpTo(id:string){
    const target=document.getElementById(id)
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'})
  }
  function displayCriterionValue(value:string,field?:keyof BusinessState){
    if(language==='en')return value
    const statuses:Record<string,string>={draft:'brouillon',sent:'envoyé',approval:'en attente d’approbation',approved:'approuvé',confirmed:'confirmé',none:'aucune',posted:'comptabilisé',paid:'payé',new:'nouvelle',qualified:'qualifiée',won:'gagnée',contact:'contact',invoice:'facturation',delivery:'livraison',todo:'à faire',inProgress:'en cours',review:'révision',notCreated:'non créée',waiting:'en attente',done:'terminé'}
    if(field==='mrpOrderStatus')return ({draft:'brouillon',confirmed:'confirmé',reserved:'réservé',inProgress:'en cours',produced:'fabriqué',done:'terminé'} as Record<string,string>)[value]??value
    if(field==='mrpQualityStatus')return ({notRequired:'non requis',pending:'en attente',failed:'échoué',passed:'réussi'} as Record<string,string>)[value]??value
    if(field==='mrpEquipmentStatus')return ({ready:'opérationnel',fault:'en panne',underMaintenance:'en maintenance'} as Record<string,string>)[value]??value
    if(field==='mrpMaintenanceStatus')return ({none:'aucune',requested:'demandée',inProgress:'en cours',done:'terminée'} as Record<string,string>)[value]??value
    if(field==='quoteStatus'||field==='purchaseStatus'||field==='invoiceStatus'||field==='crmStage'||field==='contactKind'||field==='projectTaskStage'||field==='projectTaskStatus')return statuses[value]??value
    if(field==='crmQuotationCreated'||field==='contactSaved'||field==='surveyDone'||field==='taskBlockedBySurvey')return value==='true'?'oui':value==='false'?'non':value
    return value
  }
  function checkDetails(check:CheckResult){
    const criterion=lesson?.criteria.find(c=>c.id===check.id)
    if(criterion?.field==='history'&&criterion.op==='includes')
      return tr('Expected: recorded action · Actual: ','Attendu : action enregistrée · Réel : ')+(check.passed?tr('Present','Présente'):tr('Not recorded','Non enregistrée'))
    const actual=check.actual.length>120?tr('See business record','Voir le document métier'):displayCriterionValue(check.actual,criterion?.field)
    return tr('Expected: ','Attendu : ')+displayCriterionValue(check.expected,criterion?.field)+tr(' · Actual: ',' · Réel : ')+actual
  }
  function lessonState(l:Lesson){ return isComplete(l)?tr("Completed","Terminée"):progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision)?tr("In progress","En cours"):tr("Not started","Non commencée") }
  function save(){
    if(!loaded||!storageReady)return
    const snapshot=$state.snapshot(progress) as ProgressData
    const sequence=++saveSequence
    saving=true
    latestWriteRecoverable=false
    // Stage synchronously before rendering success, even with an IDB write queued.
    let committed: Promise<void>
    try {
      const staged=stageAndSaveProgress(snapshot)
      latestWriteRecoverable=staged.recoverable
      committed=staged.committed
    } catch(e) { committed=Promise.reject(e) }
    committed.then(()=>{
      if(sequence===saveSequence){storageError='';saving=false;latestWriteRecoverable=true}
    },e=>{
      if(sequence===saveSequence){
        if(e instanceof ProgressWriteConflict){
          storageError=tr("Another tab saved newer progress. Export this version before reloading.","Un autre onglet a enregistré une progression plus récente. Exportez cette version avant de recharger.")
          latestWriteRecoverable=false
        }else storageError=tr("Progress could not be stored on this device. Export a copy to preserve your work.","Impossible d’enregistrer la progression sur cet appareil. Exportez une copie pour conserver votre travail.")
        saving=false
      }
      console.warn(e)
    })
  }
  function upsert(r:ProgressRecord){
    const other=progress.records.filter(p=>!(p.lessonId===r.lessonId&&p.mode===r.mode))
    progress={version:1,records:[...other,r]};save()
  }
  function selectLesson(id:string,selectedMode?:Mode){
    if(!loaded)return
    const l=lessons.find(item=>item.id===id); if(!l){navigate('catalog');return}
    selectedMode=selectedMode??defaultMode(l)
    if(isFinalAssessment(l))selectedMode='challenge'
    if(selectedMode==='technical'&&!l.technical)selectedMode='guided'
    lessonId=id;mode=selectedMode;changePage('lesson');navOpen=false;confirmReset=false;feedback=null;checked=false
    const prev=progress.records.find(r=>r.lessonId===id&&r.mode===selectedMode&&r.revision===l.revision)
    const current=prev??{lessonId:id,revision:l.revision,mode:selectedMode,state:seedState(l),completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:Date.now()}
    if(!prev){
      const stale=progress.records.find(r=>r.lessonId===id&&r.mode===selectedMode)
      if(stale&&!window.confirm(tr("This lesson was updated. Start the new revision and replace its older local progress?","Cette mission a été mise à jour. Démarrer la nouvelle version et remplacer l’ancienne progression locale ?"))){
        navigate('catalog');return
      }
      upsert(current)
    }
    coachOpen=true;checked=current.completed
    const hash='#/lesson/'+encodeURIComponent(id)+'/'+selectedMode
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function navigate(to:Exclude<Page,'lesson'|'coding-ticket'>){
    if(to==='premium'){selectPremium();return}
    changePage(to);navOpen=false;confirmReset=false; if(to==='catalog'){search='';moduleFilter='all';closedMatches=[]}
    const hash=to==='coding'?'#/odoo/coding':'#/'+to
    if(location.hash!==hash)location.hash=hash
    window.scrollTo({top:0,behavior:'instant'})
  }
  function applyHash(){
    const [seg,id,m]=location.hash.replace(/^#\/?/,'').split('/')
    if(seg==='premium'){
      if(!premiumEnabled){navigate('platforms');return}
      try{selectPremium(id?decodeURIComponent(id):'')}catch{selectPremium()}
    }
    else if(seg==='lesson'&&id){try{const lid=decodeURIComponent(id), mm:Mode=m==='challenge'||m==='technical'?m:'guided';if(page!=='lesson'||lessonId!==lid||mode!==mm||!record)selectLesson(lid,mm)}catch{navigate('catalog')}}
    else if(seg==='odoo'){
      if(id==='coding'&&m){try{const ticket=decodeURIComponent(m);if(page!=='coding-ticket'||ticketId!==ticket)selectCoding(ticket)}catch{navigate('coding')}}
      else if(id==='coding')changePage('coding')
      else if(id==='functional')changePage('catalog')
      else changePage('odoo')
    }
    else if(seg==='progress'||seg==='guide'||seg==='catalog'||seg==='platforms'||seg==='sap'||seg==='salesforce'){changePage(seg)}
    else if(seg==='about'){changePage('guide')}
    else changePage('home')
  }
  onMount(()=>{
    let active=true
    try{
      const rawPreferences=localStorage.getItem('erp-lab-preferences-v1')
      returningVisitor=rawPreferences!==null||localStorage.getItem('erp-lab-coding-progress-v1')!==null
      const p=JSON.parse(rawPreferences||'{}')
      if(p.language==='en'||p.language==='fr')language=p.language
      if(p.theme==='light'||p.theme==='dark')theme=p.theme
      odooVersion=parseOdooVersion(p.odooVersion)
    }catch{}
    preferencesReady=true
    codingCompleted=loadCodingProgress()
    versionCompleted=loadVersionCompletions(versionExerciseIds)
    vendorCompleted=loadVendorProgress(vendorExerciseIds)
    if(codingCompleted.length)returningVisitor=true
    if(versionCompleted.length||vendorCompleted.length)returningVisitor=true
    loadProgress(error=>{
      if(active)storageError=tr("Recovered local progress could not be committed. Export a copy to preserve your work.","La progression locale a été récupérée mais n’a pas pu être enregistrée. Exportez une copie pour conserver votre travail.")
      console.warn(error)
    }).then(data=>{if(active){progress=data;storageReady=true;if(data.records.length)returningVisitor=true}},()=>{if(active)storageError=tr("Local progress could not be loaded. You can still practise and export a copy.","Impossible de charger la progression locale. Vous pouvez toujours pratiquer et exporter une copie.")}).finally(()=>{if(active){loaded=true;applyHash()}})
    const beforeUnload=(event:BeforeUnloadEvent)=>{
      if(!latestWriteRecoverable){event.preventDefault();event.returnValue=''}
    }
    window.addEventListener('hashchange',applyHash)
    window.addEventListener('beforeunload',beforeUnload)
    return ()=>{active=false;window.removeEventListener('hashchange',applyHash);window.removeEventListener('beforeunload',beforeUnload)}
  })
  function run(action:Action){
    if(!record||!business||!lesson)return false
    const result=dispatch($state.snapshot(business) as BusinessState,action,lesson)
    feedback={ok:result.ok,message:result.message,section:action.type==='role'?'role':action.type.startsWith('mrp')?(['mrpRecordQuality','mrpRework'].includes(action.type)?'quality':['mrpRequestMaintenance','mrpStartMaintenance','mrpCompleteMaintenance'].includes(action.type)?'maintenance':'manufacturing'):['qualifyOpportunity','createQuotationFromOpportunity','markOpportunityWon'].includes(action.type)?'crm':['editPurchase','sendRfq','confirmPurchase'].includes(action.type)?'purchase':['reserveStock','deliverStock','replenish'].includes(action.type)?'inventory':['createInvoice','postInvoice','registerPayment'].includes(action.type)?'finance':'quote'}
    if(result.ok){
      const stillComplete=record.completed&&evaluate(result.state,lesson.criteria).every(c=>c.passed)
      upsert({...$state.snapshot(record),state:result.state,completed:stillComplete,updatedAt:Date.now()})
    }
    return result.ok
  }
  function checkWork(){
    checked=true
    if(!record||!lesson||!business)return
    const all=checks.length>0&&checks.every(c=>c.passed)
    upsert({...$state.snapshot(record),completed:all,updatedAt:Date.now()})
    feedback={ok:all,section:'check',message:all?tr("All required business outcomes are met. This mission is complete.","Tous les résultats métier attendus sont satisfaits. Mission terminée."):tr(passed+' of '+checks.length+' outcomes met. Review the unmet criteria and try again.',passed+' sur '+checks.length+' critères satisfaits. Vérifiez les critères manquants et réessayez.')}
  }
  function revealHint(){if(record&&lesson&&record.hintsUsed<lesson.hints.length)upsert({...$state.snapshot(record),hintsUsed:record.hintsUsed+1,updatedAt:Date.now()})}
  function revealSolution(){if(record)upsert({...$state.snapshot(record),solutionRevealed:true,updatedAt:Date.now()})}
  function technicalHint(){if(record)upsert({...$state.snapshot(record),hintsUsed:record.hintsUsed+1,updatedAt:Date.now()})}
  function technicalSolution(){if(record)upsert({...$state.snapshot(record),solutionRevealed:true,updatedAt:Date.now()})}
  function technicalComplete(){if(record)upsert({...$state.snapshot(record),completed:true,updatedAt:Date.now()})}
  function reset(){
    if(!lesson||!record)return
    const fresh=seedState(lesson)
    upsert({...$state.snapshot(record),state:fresh,completed:false,hintsUsed:0,solutionRevealed:false,updatedAt:Date.now()})
    resetCounter++;confirmReset=false;checked=false;feedback={ok:true,message:tr("This mission has been restored to its starting state.","La mission a retrouvé son état initial.")}
  }
  function exportLocal(){
    try {
      const blob=new Blob([exportProgress($state.snapshot(progress) as ProgressData)],{type:'application/json'})
      const href=URL.createObjectURL(blob); const a=document.createElement('a');a.href=href;a.download='erp-learning-progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000)
    }catch(e){importError=e instanceof Error?e.message:tr("Unable to export progress.","Impossible d’exporter la progression.")}
  }
  async function readImport(e:Event){
    const input=e.currentTarget as HTMLInputElement
    const file=input.files?.[0]; if(!file)return
    importError='';importCandidate=null
    try{
      if(file.size>5*1024*1024)throw new Error(tr("This progress file exceeds 5 MB.","Ce fichier de progression dépasse 5 Mo."))
      importCandidate=importProgress(await file.text());importName=file.name
    }catch(err){importError=err instanceof Error?err.message:tr("Cannot import this progress file.","Impossible d’importer ce fichier de progression.")}
    input.value=''
  }
  function acceptImport(strategy:'newest'|'replace'){
    if(!importCandidate)return
    try{progress=mergeProgress($state.snapshot(progress) as ProgressData,$state.snapshot(importCandidate) as ProgressData,strategy);save();importCandidate=null;importError='';navigate('progress')}
    catch(err){importError=err instanceof Error?err.message:tr("Cannot import this progress file.","Impossible d’importer ce fichier de progression.")}
  }
</script>

{#snippet progressDetails()}
  <div class="portal-progress-details">
    <div class="portal-history-meta">
      <span><strong>{progress.records.filter(r=>r.completed&&lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).length}</strong> {tr('completed practice modes','modes de pratique terminés')}</span>
      <span>{tr('Latest activity','Dernière activité')}: <strong>{latest?new Date(latest.updatedAt).toLocaleDateString(language==='fr'?'fr-FR':'en-GB'):tr('Not started','Non commencée')}</strong></span>
    </div>
    <section class="record-card progress-list progress-history">
      <div class="section-label"><h2>{tr("Mission history","Historique des missions")}</h2></div>
      <p>{tr('Only missions you have opened appear here. Browse all missions in the functional catalog.','Seules les missions ouvertes apparaissent ici. Retrouvez toutes les missions dans le parcours fonctionnel.')}</p>
      {#each courseOrder.filter(l=>progress.records.some(r=>r.lessonId===l.id&&r.revision===l.revision)) as l}
        <div class="progress-row"><div><h3>{displayTitle(l)}</h3><span class="small muted">{l.module}</span><div class="row wrap mode-statuses">{#each progress.records.filter(r=>r.lessonId===l.id&&r.revision===l.revision) as r}<button class={['tag mode-tag', {'success': r.completed}]} onclick={()=>selectLesson(l.id,r.mode)}>{language==='en'?r.mode:modeName(r.mode)} · {r.completed?(r.hintsUsed||r.solutionRevealed?tr("Assisted complete","Terminé avec aide"):tr("Complete","Terminé")):tr("In progress","En cours")}</button>{/each}</div></div><button class="secondary" onclick={()=>selectLesson(l.id)}>{tr("Open mission","Ouvrir la mission")} <Icon name="arrow" size={15}/></button></div>
      {:else}
        <div class="history-empty"><Icon name="book" size={20}/><div><strong>{tr('No missions started yet','Aucune mission commencée')}</strong><p>{tr('Start a mission to build your history.','Ouvrez une mission pour créer votre historique.')}</p></div><button class="secondary" onclick={()=>navigate('catalog')}>{tr('Browse missions','Voir les missions')} <Icon name="arrow" size={15}/></button></div>
      {/each}
    </section>
  </div>
{/snippet}
{#snippet transferDetails()}
  <div class="portal-progress-details">
    <p class="persistence-status" role="status" data-testid="progress-save-status" data-saving={saving}>{saving?latestWriteRecoverable?tr('Saving progress…','Enregistrement de la progression…'):tr('Saving progress… Keep this page open.','Enregistrement… Gardez cette page ouverte.'):storageError?tr('Not saved; export a backup','Non enregistrée ; exportez une sauvegarde'):tr('Progress saved on this device','Progression enregistrée sur cet appareil')}</p>
          <section class="record-card progress-list progress-transfer"><div class="section-label"><h2>{tr("Transfer progress","Transférer la progression")}</h2></div><p>{tr("Odoo functional progress is stored in this browser. Export an Odoo functional backup before clearing site data or switching devices. Coding, version exercises, SAP and Salesforce completions are stored separately on this device and are not part of this backup. No account or server is used.","La progression fonctionnelle Odoo est enregistrée dans ce navigateur. Exportez sa sauvegarde avant d’effacer les données ou de changer d’appareil. Les réussites en programmation, par version, SAP et Salesforce restent séparées sur cet appareil et ne font pas partie de cette sauvegarde. Aucun compte ni serveur.")}</p>{#if progress.records.some(r=>!lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision))}<p class="global-notice warning">{tr("Some records belong to older or unknown mission revisions. They remain in your backup but do not count toward the current curriculum.","Certains résultats concernent des versions anciennes ou inconnues. Ils restent dans la sauvegarde sans compter pour le programme actuel.")}</p>{/if}<div class="row wrap"><button class="secondary" data-testid="export-progress" onclick={exportLocal}><Icon name="download" size={18}/> {tr("Export progress","Exporter la progression")}</button><button class="secondary" onclick={()=>importInput?.click()}><Icon name="upload" size={18}/> {tr("Import progress","Importer la progression")}</button><input type="file" accept=".json,application/json" class="sr-only" data-testid="import-progress" aria-label={tr("Import progress JSON","Importer la progression JSON")} bind:this={importInput} onchange={readImport}/></div>
            {#if importError}<div class="inline-feedback warning" role="alert">{translateMessage(language,importError)}</div>{/if}
            {#if importCandidate}<div class="import-preview"><h3>{tr('Import preview:','Aperçu de l’import :')} {importName}</h3><p>{importCandidate.records.length} {tr('records','résultats')}. {importCandidate.records.filter(r=>r.completed).length} {tr('marked complete','terminés')}. {importCandidate.records.filter(r=>!lessons.some(l=>l.id===r.lessonId&&l.revision===r.revision)).length} {tr('outdated/unknown revisions','versions anciennes/inconnues')}.</p><p>{tr("Merge keeps the newer record for each mission/mode. Replace discards your current local records and uses the backup.","La fusion conserve le résultat le plus récent pour chaque mission/mode. Le remplacement utilise la sauvegarde à la place des résultats locaux.")}</p><div class="row wrap"><button class="primary" onclick={()=>acceptImport('newest')}>{tr("Merge newest","Fusionner les plus récents")}</button><button class="secondary" onclick={()=>acceptImport('replace')}>{tr("Replace local progress","Remplacer la progression locale")}</button><button class="link-button" onclick={()=>importCandidate=null}>{tr("Cancel","Annuler")}</button></div></div>{/if}
          </section>
  </div>
{/snippet}
{#if loaded&&(page==='sap'||guideReturn==='sap')}
  <div class="vendor-workspace-retained" hidden={page!=='sap'} inert={page!=='sap'}>
    <SapLab {language} {theme} onHome={()=>navigate('platforms')} onGuide={()=>navigate('guide')} onLanguageChange={setLanguage} onThemeChange={setTheme} completed={vendorCompleted.filter(id=>(sapExerciseIds as readonly string[]).includes(id))} onComplete={id=>completeVendor(id,sapExerciseIds)} onReplayTour={replayTour}/>
  </div>
{/if}
{#if loaded&&(page==='salesforce'||guideReturn==='salesforce')}
  <div class="vendor-workspace-retained" hidden={page!=='salesforce'} inert={page!=='salesforce'}>
    <SalesforceLab {language} {theme} onHome={()=>navigate('platforms')} onGuide={()=>navigate('guide')} onLanguageChange={setLanguage} onThemeChange={setTheme} completed={vendorCompleted.filter(id=>(salesforceExerciseIds as readonly string[]).includes(id))} onComplete={id=>completeVendor(id,salesforceExerciseIds)} onReplayTour={replayTour}/>
  </div>
{/if}
{#if loaded&&page==='premium'&&premiumEnabled}
  <PremiumWorkspace {language} {theme} selectedId={premiumLessonId} onNavigate={()=>navigate('platforms')} onSelect={selectPremium} onLanguageChange={setLanguage} onThemeChange={setTheme}/>
{:else if loaded&&(page==='home'||page==='platforms'||page==='progress'||page==='guide')}
  <LearningPortal view={page} {language} {theme} onReplayTour={replayTour} codingProgress={{completed:codingCompleteCount,total:codingTickets.length}} onCoding={()=>navigate('coding')} onNavigate={portalNavigate} onLanguageChange={setLanguage} onThemeChange={setTheme} progress={portalProgress} {progressDetails} {transferDetails} storageError={storageError} onResume={()=>nextLesson?selectLesson(nextLesson.id):navigate('catalog')} versionProgress={{completed:versionCompleted.length,total:versionExerciseIds.length}} {sapProgress} {salesforceProgress} {vendorStorageError} {guideReturn} {premiumEnabled}/>
{:else if page!=='sap'&&page!=='salesforce'}
<a class="skip" href="#main" onclick={(e)=>{e.preventDefault();document.getElementById('main')?.focus()}}>{tr("Skip to main content","Aller au contenu principal")}</a>
<div class={['app-shell','learning-path-shell', {'odoo-shell': page==='lesson'&&mode!=='technical'}]} data-learning-view={page}>
  {#if page!=='lesson'||mode==='technical'}
  <header class="topbar">
    <button class="icon-btn mobile-toggle" aria-label={tr("Toggle navigation","Afficher la navigation")} aria-expanded={navOpen} onclick={()=>navOpen=!navOpen}><Icon name="menu"/></button>
    <button class="brand" onclick={()=>navigate('catalog')} data-testid="nav-odoo-catalog" aria-label={tr("ERP Lab home","Accueil Odoo")}>
      <span class="brand-mark"><Icon name="logo" size={24}/></span>
      <span><strong>Odoo Lab</strong><small>{tr("Practice workspace","Espace pratique")}</small></span>
    </button>
    <div class="topbar-divider"></div>
    <span class="workspace-title">{page==='coding'||page==='coding-ticket'||(page==='lesson'&&mode==='technical')?tr("Odoo Coding","Programmation Odoo"):page==='odoo'?tr("Odoo learning paths","Parcours Odoo"):tr("Odoo Functional","Odoo fonctionnel")}</span>
    <div class="topbar-end">
      <button class="secondary portal-return" onclick={()=>navigate('home')} data-testid="nav-portal"><Icon name="home" size={15}/> {tr('Portal','Portail')}</button>
      <label class="preference-select"><span class="sr-only">{tr('Language','Langue')}</span><select aria-label={tr('Language','Langue')} value={language} onchange={e=>setLanguage(e.currentTarget.value as Language)}><option value="en">EN</option><option value="fr">FR</option></select></label>
      <button class="icon-btn preference-theme" aria-label={theme==='light'?tr('Switch to dark theme','Passer au thème sombre'):tr('Switch to light theme','Passer au thème clair')} onclick={()=>setTheme(theme==='light'?'dark':'light')}>{theme==='light'?'☾':'☀'}</button><span class="local-indicator"><i></i> {tr("Local workspace","Espace local")}</span>{#if area}<button class="icon-btn" data-testid="replay-tour" aria-label={tr("Replay page tour","Revoir la visite de la page")} title={tr("Page tour","Visite de la page")} onclick={replayTour}><Icon name="light" size={19}/></button>{/if}<button class="icon-btn" aria-label={tr("Help and about","Aide et guide")} onclick={()=>navigate('guide')}><Icon name="help"/></button></div>
  </header>
  <aside class={['sidebar', {'open': navOpen}]} aria-label={tr("Main navigation","Navigation principale")}>
    <nav>
      <button onclick={()=>navigate('home')}><Icon name="back" size={18}/> {tr("Learning portal","Portail pédagogique")}</button>
      <button class={{active:page==='odoo'}} data-testid="nav-odoo-paths" onclick={()=>navigate('odoo')}><Icon name="layers" size={18}/> {tr("Odoo learning paths","Parcours Odoo")}</button>
      <p class="nav-label">{tr("WORKSPACE","ESPACE DE TRAVAIL")}</p>
      <button class={{active:page==='catalog'||(page==='lesson'&&mode!=='technical')}} onclick={()=>navigate('catalog')}><Icon name="layers" size={18}/> {tr("Functional","Fonctionnel")}</button>
      <button class={{active:page==='coding'||page==='coding-ticket'||(page==='lesson'&&mode==='technical')}} data-testid="nav-coding" onclick={()=>navigate('coding')}><Icon name="code" size={18}/> {tr("Coding","Programmation")}</button>
      <button onclick={()=>navigate('progress')}><Icon name="chart" size={18}/> {tr("My progress","Ma progression")}</button>
      {#if page==='coding'||page==='coding-ticket'||(page==='lesson'&&mode==='technical')}
      <p class="nav-label tracks-heading">{tr("DEVELOPMENT TICKETS","ATELIERS DE DÉVELOPPEMENT")}</p>
      {#each codingTickets as ticket,i}
        <button class={['lesson-nav',{'active':page==='coding-ticket'&&ticketId===ticket.id}]} onclick={()=>selectCoding(ticket.id)}>
          <span class={['nav-number',{'done':codingCompleted.includes(ticket.id)}]}>{#if codingCompleted.includes(ticket.id)}<Icon name="check" size={13}/>{:else}{String(i+1).padStart(2,'0')}{/if}</span>
          <span>{ticket.title[language]}</span>
        </button>
      {/each}
      {:else if page!=='odoo'}
      <p class="nav-label tracks-heading">{tr("CURRICULUM","PROGRAMME")}</p>
      {#each groups as group}
        {#if group.missions.length}
          <button class={['sidebar-module-link',{'active':moduleFilter===group.id}]} data-testid={'module-nav-'+group.id} aria-pressed={moduleFilter===group.id} onclick={()=>{if(page!=='catalog')navigate('catalog');chooseModule(group.id)}}>
            <Icon name={group.icon} size={17}/><span>{group.title}</span><span class="sidebar-module-count">{group.missions.filter(isComplete).length}/{group.missions.length}</span>
          </button>
        {/if}
      {/each}
      {/if}
      <p class="nav-label tracks-heading">{tr("RESOURCES","RESSOURCES")}</p>
      <button onclick={()=>navigate('guide')}><Icon name="book" size={18}/> {tr("About & help","Guide et aide")}</button>
    </nav>
    <section class="sidebar-footer">
      {#if page==='coding'||page==='coding-ticket'||(page==='lesson'&&mode==='technical')}
      <div class="row spread"><span class="muted small">{tr('Coding path','Parcours programmation')}</span><strong class="small">{codingCompleteCount}/{codingTickets.length}</strong></div>
      <progress value={codingCompleteCount} max={Math.max(codingTickets.length,1)} aria-label={tr("Coding progress","Progression en programmation")}></progress>
      {:else}
      <div class="row spread"><span class="muted small">{tr("Odoo learning path","Parcours Odoo")}</span><strong class="small">{completeCount}/{lessons.length}</strong></div>
      <progress value={completeCount} max={Math.max(lessons.length,1)} aria-label={tr("Odoo learning path progress","Progression du parcours Odoo")}></progress>
      {/if}
      <p>{tr("Progress stays on this device.","La progression reste sur cet appareil.")}</p>
    </section>
  </aside>
  {/if}

  <main id="main" class="main" tabindex="-1">
    {#if !loaded}
      <div class="loading" role="status">{tr("Loading your workspace…","Chargement de votre espace…")}</div>
    {:else}
      {#if storageError}<div class="global-notice warning" role="alert"><Icon name="alert"/> {translateMessage(language,storageError)} <button onclick={exportLocal}>{tr("Export progress","Exporter la progression")}</button></div>{/if}
      {#if page==='odoo'}
        <div class="page-wrap odoo-paths-page" data-testid="odoo-path-selector">
          <div class="eyebrow">{tr('ODOO LEARNING LAB','FORMATION ODOO')}</div>
          <div class="page-title"><div><h1>{tr('Choose your learning path','Choisissez votre parcours')}</h1><p>{tr('Choose a role. Practise business operations or extend a business rule.','Choisissez un rôle. Pratiquez les opérations métier ou étendez une règle.')}</p></div></div>
          <OdooVersionBar version={odooVersion} {language} onChange={setOdooVersion}/>
          <section class="learning-path-selector" aria-label={tr('Odoo paths','Parcours Odoo')}>
            <article class="learning-path-card" data-path="functional" data-testid="functional-path">
              <div class="path-kicker">{tr('BUSINESS OPERATIONS','PROCESSUS MÉTIER')}</div>
              <div class="path-visual" data-testid="functional-path-preview"><OdooMiniature kind="functional" {language}/></div>
              <h2>{tr('Functional','Fonctionnel')}</h2>
              <p>{tr('Manage opportunities, quotations and operations in an Odoo-style workspace.','Gérez les opportunités, devis et opérations dans un espace inspiré d’Odoo.')}</p>
              <div class="path-meta"><span>{lessons.length} {tr('shared missions','missions communes')}</span><span>{moduleSections.filter(section=>section.id!=='capstone').length} {tr('modules + assessment','modules + évaluation')}</span></div>
              <progress value={completeCount} max={Math.max(1,lessons.length)} aria-label={tr('Functional progress','Progression fonctionnelle')}></progress>
              <span class="path-progress-caption">{completeCount}/{lessons.length} {tr('completed','terminées')}</span>
              <button class="primary path-action" data-testid="start-functional" onclick={()=>navigate('catalog')}>{tr('Open functional path','Ouvrir le parcours fonctionnel')} <Icon name="arrow" size={18}/></button>
            </article>
            <article class="learning-path-card" data-path="coding" data-testid="coding-path">
              <div class="path-kicker">{tr('DEVELOPMENT','DÉVELOPPEMENT')}</div>
              <div class="path-visual" data-testid="coding-path-preview"><OdooMiniature kind="coding" {language}/></div>
              <h2>{tr('Coding','Programmation')}</h2>
              <p>{tr('Fix a business rule, run its tests and see the result in an ERP record.','Corrigez une règle métier, lancez les tests et observez le résultat sur un document.')}</p>
              <div class="path-meta"><span>{codingTickets.length} {tr('shared coding tickets','ateliers de code communs')}</span><span>{tr('Version exercises','Exercices par version')}</span></div>
              <progress value={codingCompleteCount} max={Math.max(1,codingTickets.length)} aria-label={tr('Coding progress','Progression en programmation')}></progress>
              <span class="path-progress-caption">{codingCompleteCount}/{codingTickets.length} {tr('completed','terminés')}</span>
              <button class="primary path-action" data-testid="start-coding" onclick={()=>navigate('coding')}>{tr('Open coding path','Ouvrir le parcours programmation')} <Icon name="arrow" size={18}/></button>
            </article>
          </section>
          <div class="learning-path-note" role="note"><Icon name="light" size={20}/><div><strong>{tr('New to ERP? Start with Functional.','Vous découvrez les ERP ? Commencez par le fonctionnel.')}</strong><p>{tr('Understand the workflow first, then explore customization. Each path includes version-specific practice and a shared core. Switching versions keeps your progress.','Comprenez d’abord le processus, puis la personnalisation. Chaque parcours contient des exercices par version et un tronc commun. Changer de version conserve votre progression.')}</p></div></div>
        </div>
      {:else if page==='coding'}
        <div class="page-wrap coding-catalog" data-testid="coding-catalog">
          <div class="breadcrumbs"><button onclick={()=>navigate('odoo')}><Icon name="back" size={16}/> {tr('Odoo learning paths','Parcours Odoo')}</button><Icon name="chevron" size={14}/><span>{tr('Coding','Programmation')}</span></div>
          <div class="page-title"><div><div class="eyebrow">{tr('ODOO DEVELOPMENT PATH','PARCOURS DÉVELOPPEMENT ODOO')}</div><h1>{tr('Coding workshops','Ateliers de programmation')}</h1><p>{tr('Solve a business ticket. Test your rule, deploy it into the sandbox, then confirm that the business record changes correctly.','Résolvez un ticket métier. Testez votre règle, déployez-la dans le bac à sable puis vérifiez que le document change correctement.')}</p></div><button class="primary" data-tour="coding-resume" onclick={resumeCoding}>{codingCompleteCount===0?tr('Start coding','Commencer'):tr('Continue coding','Continuer')} <Icon name="arrow" size={17}/></button></div>
          <div class="learning-path-note"><Icon name="light" size={20}/><div><strong>{tr('Local Python, simulated deployment','Python local, déploiement simulé')}</strong><p>{tr('These are restricted browser exercises inspired by Odoo development. They do not execute the real Odoo ORM or modify functional missions.','Ces exercices limités dans le navigateur s’inspirent du développement Odoo. Ils n’exécutent pas l’ORM réel et ne modifient pas les missions fonctionnelles.')}</p></div></div>
          <OdooVersionBar version={odooVersion} {language} onChange={setOdooVersion}/>
          <details class="version-practice-panel" data-testid="coding-version-exercises">
            <summary data-testid="open-coding-version-exercises"><span><strong>{tr('Version-specific coding','Programmation par version')} · {odooVersion}.0</strong><small>{tr('XML views, constraints and API changes where applicable','Vues XML, contraintes et évolutions API selon la version')}</small></span><span class="version-panel-action">{tr('Practise','Pratiquer')} <Icon name="chevron" size={16}/></span></summary>
            {#key odooVersion}<VersionTechnical version={odooVersion} {language} {theme} onComplete={completeVersionExercise} completedIds={versionCompleted}/>{/key}
            {#if versionStorageError}<p role="status" class="version-save-warning">{tr('Exercise completion is available for this session only; local storage could not be updated.','La réussite est disponible pour cette session uniquement ; le stockage local n’a pas pu être mis à jour.')}</p>{/if}
          </details>
          <div class="section-heading"><div><h2>{tr('Shared development tickets','Tickets de développement communs')}</h2><p>{codingCompleteCount}/{codingTickets.length} {tr('completed','terminés')}</p></div></div>
          <section class="coding-ticket-grid" aria-label={tr('Coding workshops','Ateliers de programmation')}>
            {#each codingTickets as ticket,i}
              <article class="coding-ticket-card" data-testid={'coding-ticket-'+ticket.id} data-completed={codingCompleted.includes(ticket.id)}>
                <div class="row spread"><span class="ticket-module">{codingModule(ticket.module)}</span><span class="tiny">{ticket.cases.length} {tr('test cases','cas de test')}</span></div>
                <h2>{ticket.title[language]}</h2>
                <p class="ticket-description">{ticket.description[language]}</p>
                <div class="ticket-meta"><span class="tag" data-version-scope="shared">17–20</span><span class={['tag',{'success':codingCompleted.includes(ticket.id)}]}>{codingCompleted.includes(ticket.id)?tr('Completed','Terminé'):tr('Practice','Pratique')}</span></div>
                <button class="primary ticket-action" onclick={()=>selectCoding(ticket.id)}>{codingCompleted.includes(ticket.id)?tr('Review ticket','Revoir le ticket'):tr('Open ticket','Ouvrir le ticket')} <Icon name="arrow" size={16}/></button>
              </article>
            {/each}
          </section>
          <div class="learning-path-note legacy-preview">
            <Icon name="code" size={22}/><div><strong>{tr('Original Python preview','Aperçu Python original')}</strong><p>{tr('The previous single-rule preview remains available for existing learners, separately from the five new workshops.','Le précédent aperçu à règle unique reste accessible aux anciens apprenants, indépendamment des cinq nouveaux ateliers.')}</p></div>
            <button class="secondary" data-testid="legacy-python-preview" onclick={()=>selectLesson('discount-approval','technical')}>{tr('Open Python preview','Ouvrir l’aperçu Python')} <Icon name="arrow" size={16}/></button>
          </div>
        </div>
      {:else if page==='coding-ticket'&&selectedTicket}
        <div class="page-wrap coding-ticket-page">
          <div class="shared-context" data-testid="shared-coding-context"><strong>{tr('Shared ticket','Ticket commun')} · 17–20</strong><span>{tr('Selected context: Odoo','Contexte sélectionné : Odoo')} {odooVersion}.0 · {tr('Python simulation; illustrative reference uses Odoo 20.','Simulation Python ; la référence illustrative utilise Odoo 20.')}</span></div>
          {#key ticketId}<CodingWorkbench {ticketId} {language} {theme} onBack={()=>navigate('coding')} onProgress={updateCodingProgress}/>{/key}
        </div>
      {:else if page==='catalog'}
        <div class="page-wrap catalog-page" data-testid="functional-catalog">
          <div class="breadcrumbs"><button onclick={()=>navigate('odoo')}><Icon name="back" size={16}/> {tr('Odoo learning paths','Parcours Odoo')}</button><Icon name="chevron" size={14}/><span>{tr('Functional','Fonctionnel')}</span></div>
          <div class="eyebrow">{tr("PRACTICAL BUSINESS EDUCATION","FORMATION PRATIQUE EN ENTREPRISE")}</div>
          <div class="page-title"><div><h1>{tr("Learning paths","Parcours pédagogiques")}</h1><p>{tr("Functional path · Build real business process skills in a safe, interactive simulation.","Parcours fonctionnel · Développez vos compétences métier dans une simulation interactive et sûre.")}</p></div><button class="secondary" onclick={()=>navigate('progress')}><Icon name="chart" size={17}/> {tr("My progress","Ma progression")}</button></div>
          <OdooVersionBar version={odooVersion} {language} onChange={setOdooVersion}/>
          <section class="course-overview" aria-label={tr("Odoo learning path","Parcours Odoo")}>
            <div class="course-intro">
              <div class="course-heading"><span class="course-odoo-icon"><Icon name="layers" size={25}/></span><div><span class="course-label">{tr('ODOO 17–20 · SHARED CORE','ODOO 17–20 · TRONC COMMUN')}</span><h2>{tr("Odoo · Business operations","Odoo · Processus métier")}</h2></div></div>
              <p>{tr("Practise in realistic ERP workspaces. Apply your knowledge in connected business and production cases.","Pratiquez dans des espaces ERP réalistes. Appliquez vos connaissances aux cas métier et de production.")}</p>
              <div class="row wrap course-meta"><span><Icon name="layers" size={15}/>{lessons.length} {tr('missions','missions')}</span><span><Icon name="clock" size={15}/>{lessons.reduce((sum,l)=>sum+l.minutes,0)} min</span><span>{groups.filter(g=>g.id!=='capstone'&&g.missions.length).length} {tr('modules','modules')} · {groups.find(g=>g.id==='capstone')?.missions.length??0} {tr('assessments','évaluations')}</span></div>
            </div>
            <div class="course-continue"><div class="row spread"><strong>{completeCount}/{lessons.length} {tr('completed','terminées')}</strong><span>{Math.round(100*completeCount/Math.max(1,lessons.length))}%</span></div><progress value={completeCount} max={Math.max(lessons.length,1)} aria-label={tr("Course progress","Progression du parcours")}></progress>
              <button class="primary full" onclick={()=>nextLesson?selectLesson(nextLesson.id):selectLesson(lessons[0].id)}>{completeCount===lessons.length?tr("Review learning path","Revoir le parcours"):completeCount>0?tr("Continue learning","Continuer"):tr("Start learning","Commencer")} <Icon name="arrow" size={17}/></button>
            </div>
          </section>
          <details class="version-practice-panel" data-testid="functional-version-exercises">
            <summary data-testid="open-functional-version-exercises"><span><strong>{tr('Version-specific functional practice','Pratique fonctionnelle par version')} · {odooVersion}.0</strong><small>{tr('Practise changes in inventory, accounting and production where relevant','Pratiquez les changements de stock, comptabilité et production selon la version')}</small></span><span class="version-panel-action">{tr('Practise','Pratiquer')} <Icon name="chevron" size={16}/></span></summary>
            {#key odooVersion}<VersionFunctional version={odooVersion} {language} {theme} onComplete={completeVersionExercise} completedIds={versionCompleted}/>{/key}
            {#if versionStorageError}<p role="status" class="version-save-warning">{tr('Exercise completion is available for this session only; local storage could not be updated.','La réussite est disponible pour cette session uniquement ; le stockage local n’a pas pu être mis à jour.')}</p>{/if}
          </details>
          <div class="section-heading curriculum-title"><div><h2>{tr("Shared mission curriculum","Programme des missions communes")}</h2><p>{tr("All four versions share these missions. Explore by module or search.","Ces missions sont communes aux quatre versions. Explorez par module ou recherchez.")}</p></div></div>
          <div class="catalog-toolbar">
            <label class="module-filter"><span>{tr('Module','Module')}</span><select data-testid="module-filter" value={moduleFilter} onchange={e=>{moduleFilter=e.currentTarget.value as SectionId|'all';closedMatches=[]}} aria-label={tr('Filter by module','Filtrer par module')}><option value="all">{tr('All modules','Tous les modules')}</option>{#each groups.filter(g=>g.missions.length) as group}<option value={group.id}>{group.title} ({group.missions.length})</option>{/each}</select></label>
            <label class="search-field"><span class="sr-only">{tr("Search missions","Rechercher des missions")}</span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input type="search" placeholder={tr("Search missions…","Rechercher des missions…")} value={search} oninput={e=>{search=e.currentTarget.value;closedMatches=[]}}/></label>
            <div class="catalog-results" role="status" data-testid="catalog-results">{filtered.length}/{lessons.length} {tr('missions','missions')} {#if moduleFilter!=='all'||search}<button data-testid="catalog-clear" class="link-button" onclick={()=>chooseModule('all')}>{tr('Clear filters','Effacer les filtres')}</button>{/if}</div>
          </div>
          {#if filtered.length}
            <div class="curriculum-controls">
              <span>{tr('Modules · select a heading to see its missions','Modules · sélectionnez un titre pour voir ses missions')}</span>
              <div class="curriculum-control-buttons">
                <button class="secondary" data-testid="expand-modules" onclick={()=>setAllModules(true)}>{tr('Expand all','Tout déplier')}</button>
                <button class="secondary" data-testid="collapse-modules" onclick={()=>setAllModules(false)}>{tr('Collapse all','Tout replier')}</button>
              </div>
            </div>
            <div class="module-curriculum">
              {#each groups as group}
                {#if group.visible.length}
                  <section class={['module-section',{'assessment-section':group.id==='capstone'}]} data-testid={'module-section-'+group.id} aria-labelledby={'module-'+group.id}>
                    <header class="module-heading">
                      <h3 class="module-heading-control">
                        <button class="module-toggle" data-testid={'module-toggle-'+group.id}
                          aria-labelledby={'module-'+group.id} aria-describedby={'module-description-'+group.id+' module-count-'+group.id+' module-progress-'+group.id} aria-expanded={moduleIsOpen(group.id)}
                          aria-controls={'missions-'+group.id} onclick={()=>toggleModule(group.id)}>
                          <span class={'course-module-icon module-'+group.id}><Icon name={group.icon} size={24}/></span>
                          <span class="module-heading-copy">
                            <span class="module-title-line"><span class="module-title" id={'module-'+group.id}>{group.title}</span>{#if group.id==='capstone'}<span class="assessment-label">{tr("FINAL STAGE","ÉTAPE FINALE")}</span>{/if}</span>
                            <span class="module-description" id={'module-description-'+group.id}>{group.description}</span>
                            <span class="module-mission-count" id={'module-count-'+group.id}>{group.visible.length} {group.visible.length===1?tr('mission','mission'):tr('missions','missions')}{#if filtering} · {tr('matching',group.visible.length===1?'correspondante':'correspondantes')}{/if}</span>
                          </span>
                          <span class="module-completion" id={'module-progress-'+group.id}><strong>{group.missions.filter(isComplete).length}/{group.missions.length}</strong><span>{tr("complete","terminées")}</span></span>
                          <span class="module-chevron"><Icon name="chevron" size={19}/></span>
                        </button>
                      </h3>
                    </header>
                    <div class="mission-list" id={'missions-'+group.id} hidden={!moduleIsOpen(group.id)}>
                      <div class="list-head"><span>{tr("MISSION","MISSION")}</span><span>{tr("EST. TIME","DURÉE")}</span><span>{tr("STATUS","STATUT")}</span><span></span></div>
                      {#each group.visible as l}
                        <article class={['mission-row',{'final-mission':isFinalAssessment(l)}]}>
                          <div class="mission-name"><span class="mission-number">{String(lessons.indexOf(l)+1).padStart(2,'0')}</span><div><h4>{displayTitle(l)}</h4><p class="mission-meta-line"><span>{levelName(l.level)}</span><span class="mission-prereq">{roleName(l.role)} · {isFinalAssessment(l)?tr('After the '+l.prerequisites.length+' core missions','Après les '+l.prerequisites.length+' missions principales'):l.prerequisites.length?tr('After ','Après ')+l.prerequisites.map(id=>{const prior=lessons.find(x=>x.id===id);return prior?displayTitle(prior):id}).join(', '):tr("No prerequisites","Aucun prérequis")}</span></p><p class="mission-verification"><Icon name="check" size={12}/>{verificationLabel(l)} · {l.productVersion} {tr('reference','référence')} · {tr('Shared 17–20','Commun 17–20')}</p></div></div>
                          <span class="time"><Icon name="clock" size={14}/> {l.minutes} min</span>
                          <span class={['tag', {'success': isComplete(l), 'working': lessonState(l)===tr("In progress","En cours")}]}>{lessonState(l)}</span>
                          <button class="open-mission" data-testid={'lesson-'+l.id} aria-label={tr('Open mission: ','Ouvrir la mission : ')+l.title} onclick={()=>selectLesson(l.id)}>{isComplete(l)?tr("Review","Revoir"):isFinalAssessment(l)?tr("Take test","Passer le test"):tr("Open","Ouvrir")} <Icon name="arrow" size={16}/></button>
                        </article>
                      {/each}
                    </div>
                  </section>
                {/if}
              {/each}
            </div>
          {:else}<div class="empty">{tr('No missions match','Aucune mission ne correspond à')} “{search}”. <button onclick={()=>chooseModule('all')}>{tr("Clear search","Effacer la recherche")}</button></div>
          {/if}
          <footer class="page-footer">{tr("Independent educational project. Simulated workflows are not vendor environments or certification.","Projet pédagogique indépendant. Les simulations ne sont ni des environnements éditeurs ni des certifications.")}</footer>
        </div>
      {:else if page==='lesson'&&lesson&&record&&business}
        {#if mode==='technical'}
<div class="page-wrap lesson-page">
          <div class="breadcrumbs"><button onclick={()=>navigate('coding')}><Icon name="back" size={16}/> {tr("Coding workshops","Ateliers de programmation")}</button><Icon name="chevron" size={14}/><span>Odoo · {moduleOf(lesson)?.title}</span><Icon name="chevron" size={14}/><span>Mission {lessons.indexOf(lesson)+1}</span></div>
          <div class="lesson-heading">
            <div><div class="row wrap lesson-tags"><span class="tag indigo">{lesson.module}</span><span class="tag">{levelName(lesson.level)}</span><span class="tiny"><Icon name="clock" size={14}/> {lesson.minutes} min</span></div><h1>{lesson.title}</h1><p>{lesson.objective}</p></div>
            <button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={16}/> {tr("Reset mission","Réinitialiser la mission")}</button>
          </div>
          <div class="lesson-modebar"><div class="segmented" aria-label={tr("Learning mode","Mode d’apprentissage")}>
            {#each modeChoices(lesson) as m}
              <button class={[{'chosen': mode===m.id}]} aria-pressed={mode===m.id} onclick={()=>selectLesson(lessonId,m.id as Mode)}>{m.name}</button>
            {/each}
          </div><span class="tiny">{tr('Shared 17–20','Commun 17–20')} · Odoo {odooVersion}.0 · {lesson.edition} · {tr('Revision','Version')} {lesson.revision} · Simulation · {verificationLabel(lesson)}</span></div>
          {#if confirmReset}<div class="global-notice warning" role="alert"><Icon name="alert"/> {tr("Reset this mission in the current mode? Other missions will be preserved.","Réinitialiser la mission dans ce mode ? Les autres missions seront conservées.")}<button class="danger" onclick={reset}>{tr("Confirm reset","Confirmer la réinitialisation")}</button><button class="secondary" onclick={()=>confirmReset=false}>{tr("Cancel","Annuler")}</button></div>{/if}
          
            <section class="technical-intro"><span class="eyebrow">{tr("TECHNICAL EXERCISE","EXERCICE TECHNIQUE")}</span><h2>{lesson.title}</h2><p>{lesson.ticket}</p><p class="muted">{tr("This browser lab is a simplified compatibility exercise; it is not a live Odoo installation.","Cet atelier dans le navigateur est une simulation simplifiée, pas une installation Odoo réelle.")}</p></section>
            {#key lessonId+':'+mode+':'+resetCounter}<TechnicalLab {lesson} {language} oncomplete={technicalComplete} onhint={technicalHint} onsolution={technicalSolution}/>{/key}
          
            <footer class="page-footer">{tr("Independent educational simulation · No real customer, warehouse or payment data.","Simulation pédagogique indépendante · Aucune donnée réelle de client, stock ou paiement.")}</footer>
          </div>
        {:else}
          <div class="odoo-learning">
            {#key lessonId+':'+mode+':'+resetCounter}
              <OdooWorkspace {business} {lesson} {language} {theme} version={odooVersion} onReplayTour={replayTour} openHome={()=>navigate('home')} openGuide={()=>navigate('guide')} onLanguageChange={setLanguage} onThemeChange={setTheme} feedback={feedback?.section==='check'?null:feedback} {run} {coachOpen} toggleCoach={()=>coachOpen=!coachOpen} openCatalog={()=>navigate('catalog')} openProgress={()=>navigate('progress')} onInstructions={()=>{coachOpen=true;setTimeout(()=>jumpTo('mission-statement'),0)}} onCheck={()=>{coachOpen=true;checkWork();setTimeout(()=>jumpTo('criteria-panel'),0)}} {passed} totalChecks={checks.length}>
                {#snippet coach()}
                  <aside class="odoo-coach" aria-label={tr("Mission instructions","Consignes de la mission")} data-testid="coach-panel">
                    <div class="coach-heading">
                      <div class="row spread"><span class="coach-eyebrow">{moduleOf(lesson)?.title?.toUpperCase()} · {tr('MISSION','MISSION')} {lessons.indexOf(lesson)+1}/{lessons.length}</span><button class="icon-btn" aria-label={tr("Hide coach","Masquer le guide")} onclick={()=>coachOpen=false}><Icon name="x" size={18}/></button></div>
                      <h1>{lesson.title}</h1>
                      {#if premiumEnabled&&isFinalAssessment(lesson)}<a class="premium-solution-link" href={'#/premium/odoo-solution-'+lesson.id} target="_blank" rel="noopener noreferrer">{tr('Detailed solution · Premium','Solution détaillée · Premium')} ↗</a>{/if}
                      <div class="coach-modes" aria-label={tr("Learning mode","Mode d’apprentissage")}>{#each modeChoices(lesson) as m}<button aria-pressed={mode===m.id} class={{active:mode===m.id}} onclick={()=>selectLesson(lessonId,m.id)}>{m.name}</button>{/each}</div>
                    </div>
                    <section class="task-card mission-statement" id="mission-statement" data-testid="mission-statement" tabindex="-1">
                      <h2><Icon name="file" size={17}/> {tr("Business request","Énoncé métier")}</h2>
                      <blockquote><strong>{lesson.ticket}</strong></blockquote>
                      <p class="mission-role"><span>{tr("Starting role","Rôle initial")}</span><strong>{roleName(lesson.role)}</strong><span>· {lesson.minutes} min</span></p>
                      <p class="mission-context">{lesson.businessContext}</p>
                    </section>
                    {#if mode==='guided'&&lesson.steps?.length}
                      <section class="task-card guided-steps" data-testid="guided-steps">
                        <h2><Icon name="book" size={17}/> {tr("How to proceed","Étapes à suivre")}</h2>
                        <ol>{#each lesson.steps as step}<li><span>{step}</span></li>{/each}</ol>
                      </section>
                    {:else if mode==='challenge'}
                      <section class="task-card challenge-note"><h2><Icon name="layers" size={17}/> {tr("Independent challenge","Défi autonome")}</h2><p>{tr("Choose your own route through the ERP. Use the request and success criteria; guidance stays hidden unless you ask for a hint.","Choisissez votre propre parcours dans l’ERP. Appuyez-vous sur l’énoncé et les critères ; les aides restent masquées sauf sur demande.")}</p></section>
                    {/if}
              <section class="task-card checks-card" data-testid="checks" id="criteria-panel" tabindex="-1"><div class="row spread"><h2>{tr("Success criteria","Critères de réussite")}</h2><span class="tag indigo">{passed}/{checks.length}</span></div><p class="criteria-note">{tr("Your results update as you work. Check when ready.","Les résultats évoluent pendant la pratique. Vérifiez lorsque vous êtes prêt.")}</p><progress value={passed} max={Math.max(1,checks.length)} aria-label={tr("Criteria met","Critères satisfaits")}></progress>{#snippet criterionRow(check:CheckResult)}
                    <li data-testid={'criterion-'+check.id}><span class={['check-indicator', {'passed': check.passed}]}>{#if check.passed}<Icon name="check" size={13}/>{:else}<span class="pending-dot"></span>{/if}</span><div><strong>{check.label}</strong><small>{check.passed?tr("Met","Satisfait"):tr("Not yet met","Non satisfait")}{#if checked} · {checkDetails(check)}{/if}</small></div></li>
                  {/snippet}
                  {#if isFinalAssessment(lesson)}
                    {#each capstoneGroups as group}
                      <section class="criterion-group" data-testid={'criteria-module-'+group.id} aria-labelledby={'criteria-heading-'+group.id}>
                        <h3 id={'criteria-heading-'+group.id}><Icon name={group.icon} size={15}/><span>{group.title}</span><strong>{group.checks.filter(c=>c.passed).length}/{group.checks.length}</strong></h3>
                        <ul class="checklist">{#each group.checks as check}{@render criterionRow(check)}{/each}</ul>
                      </section>
                    {/each}
                  {:else}
                    <ul class="checklist">{#each checks as check}{@render criterionRow(check)}{/each}</ul>
                  {/if}<button class="primary full" onclick={checkWork} data-testid="check-work"><Icon name="check" size={17}/> {tr("Check my work","Vérifier mon travail")}</button>{#if feedback?.section==='check'}<div data-testid="feedback" class={['inline-feedback', {'success-notice': feedback.ok, 'warning': !feedback.ok}]} role="status"><Icon name={feedback.ok?'check':'alert'} size={20}/><span>{feedback.ok&&saving?tr('All outcomes met. Saving completion…','Tous les critères sont satisfaits. Enregistrement…'):feedback.message}</span></div>{/if}
                {#if checked&&record.completed&&!saving}<div class="completion" role="status" data-testid="lesson-completed"><strong>{tr("Mission complete!","Mission terminée !")}</strong>{#if storageError}<small>{tr('Completed in this session only. Export your progress before leaving.','Terminée dans cette session uniquement. Exportez votre progression avant de quitter.')}</small>{/if}<p>{lesson.recap}</p>{#if record.hintsUsed||record.solutionRevealed}<small>{tr("Completed with assistance.","Terminée avec assistance.")}</small>{:else if mode==='guided'}<small>{tr("Completed in guided practice.","Terminée en pratique guidée.")}</small>{:else}<small>{tr("Completed without revealed hints or solution.","Terminée sans indice ni solution dévoilée.")}</small>{/if}{#if courseOrder[courseOrder.indexOf(lesson)+1]}<button class="secondary full" onclick={()=>selectLesson(courseOrder[courseOrder.indexOf(lesson!)+1].id)}>{tr("Next mission","Mission suivante")} <Icon name="arrow" size={17}/></button>{:else}<button class="secondary full" onclick={()=>navigate('progress')}>{tr("View progress","Voir la progression")} <Icon name="arrow" size={17}/></button>{/if}</div>{/if}
              </section>
              <section class="task-card"><div class="row spread"><h2><Icon name="light" size={19}/> {tr("Hints","Indices")}</h2><span class="tiny">{record.hintsUsed}/{lesson.hints.length}</span></div>{#if record.hintsUsed}<ol class="hints-list">{#each lesson.hints.slice(0,record.hintsUsed) as hint}<li>{hint}</li>{/each}</ol>{:else}<p class="muted">{mode==='challenge'?tr("Try solving this on your own first. Hints are available if you get stuck.","Essayez d’abord seul. Des indices sont disponibles en cas de blocage."):tr("Reveal a hint one step at a time.","Dévoilez les indices un à un.")}</p>{/if}<button class="secondary full" disabled={record.hintsUsed>=lesson.hints.length} data-testid="hint" onclick={revealHint}>{tr("Reveal next hint","Afficher l’indice suivant")}</button><button class="link-button full solution-button" disabled={record.solutionRevealed} onclick={revealSolution}>{tr("Reveal reference solution","Afficher la solution de référence")}</button>{#if record.solutionRevealed}<ol class="hints-list">{#each lesson.solution as item}<li>{item}</li>{/each}</ol>{/if}</section>
              <section class="task-card resources">
                <p class="persistence-status" role="status" data-testid="progress-save-status" data-saving={saving}>{saving?latestWriteRecoverable?tr("Saving progress…","Enregistrement de la progression…"):tr("Saving progress… Keep this page open.","Enregistrement… Gardez cette page ouverte."):storageError?tr("Not saved; export a backup","Non enregistrée ; exportez une sauvegarde"):tr("Progress saved on this device","Progression enregistrée sur cet appareil")}</p><div class="coach-meta">{tr('Shared 17–20','Commun 17–20')} · Odoo {odooVersion}.0 · {lesson.edition} · {tr('Revision','Version')} {lesson.revision} · Simulation · {verificationLabel(lesson)}</div>
                <details><summary>{tr("Assumptions & sources","Hypothèses et sources")}</summary><p class="tiny">{lesson.verification==='real-tested'?tr("Tested in a real environment","Testé en environnement réel"):lesson.verification==='documentation-checked'?tr("Documentation-checked simulation","Simulation vérifiée par la documentation"):tr("Educational simulation","Simulation pédagogique")} · {tr('Documentation baseline: Odoo','Base documentaire : Odoo')} {lesson.productVersion}</p><ul>{#each lesson.assumptions as assumption}<li>{assumption}</li>{/each}</ul>{#each lesson.sources as source}<a href={source.url} target="_blank" rel="noopener noreferrer">{source.title} <Icon name="external" size={13}/></a><p class="tiny">{source.note}</p>{/each}</details>{#if lesson.vocabulary?.length}<details><summary>{tr("Key vocabulary","Vocabulaire essentiel")}</summary><dl>{#each lesson.vocabulary as term}<dt>{term.term}</dt><dd>{term.meaning}</dd>{/each}</dl></details>{/if}
                <div class="coach-reset">
                  <button class="secondary" data-testid="reset" onclick={()=>confirmReset=true}><Icon name="reset" size={15}/> {tr("Reset mission","Réinitialiser la mission")}</button>
                  {#if confirmReset}<div class="global-notice warning" role="alert">{tr("Reset this mission in the current mode?","Réinitialiser cette mission dans ce mode ?")}<button class="danger" onclick={reset}>{tr("Confirm reset","Confirmer la réinitialisation")}</button><button class="secondary" onclick={()=>confirmReset=false}>{tr("Cancel","Annuler")}</button></div>{/if}
                </div>
              </section>
            </aside>
                {/snippet}
              </OdooWorkspace>
            {/key}
          </div>
        {/if}
      {/if}
    {/if}
  </main>
</div>

{/if}

{#if vendorStorageError&&(page==='sap'||page==='salesforce')}
  <div class="vendor-save-alert" role="status">{tr('Completion saved for this session only. Local storage could not be updated.','Réussite enregistrée pour cette session uniquement. Le stockage local n’a pas pu être mis à jour.')}</div>
{/if}
<GuidedTour {area} {steps} {language} {theme} enabled={loaded&&preferencesReady} autoEligible={!returningVisitor} replayRequest={tourReplay}/>

<style>
  .vendor-workspace-retained{display:contents}
  .vendor-workspace-retained[hidden]{display:none}
</style>
