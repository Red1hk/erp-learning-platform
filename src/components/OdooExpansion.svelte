<script lang="ts">
  import { untrack } from 'svelte'
  import type { Action, BusinessState, ContactKind, ProjectTaskStage } from '../lib/contracts'
  import type { WorkspaceLanguage } from '../lib/workspaceLocale'
  import Icon from './Icon.svelte'
  import '../odoo-expansion.css'

  type View = 'contacts' | 'company' | 'contact' | 'projects' | 'board' | 'survey' | 'task'
  let { module, business, run, clearFeedback, language }: {
    module: 'contacts'|'project'; business:BusinessState;
    run:(action:Action)=>boolean; clearFeedback:()=>void; language:WorkspaceLanguage
  } = $props()
  const tr=(en:string,fr:string)=>language==='fr'?fr:en
  let view=$state<View>(untrack(()=>module==='contacts'?'contacts':'projects'))
  let filter=$state('')
  let name=$state('')
  let email=$state('')
  let position=$state('')
  let kind=$state<ContactKind>('contact')
  let taskName=$state('')
  let assignee=$state('')
  let blockedBy=$state('')
  const stages: {id:ProjectTaskStage; en:string; fr:string}[] = [
    {id:'todo',en:'To Do',fr:'À faire'}, {id:'inProgress',en:'In Progress',fr:'En cours'}, {id:'review',en:'Review',fr:'Révision'}
  ]
  let contactDirty=$derived(name!==(business.contactName??'') || email!==(business.contactEmail??'') ||
    position!==(business.contactPosition??'') || kind!==(business.contactKind??'contact'))
  let projectDirty=$derived(taskName!==(business.projectTaskName??'') || assignee!==(business.projectAssignee??'') || blockedBy!==(business.taskBlockedBySurvey?'survey':''))
  let taskExists=$derived(business.projectTaskStatus!==undefined && business.projectTaskStatus!=='notCreated')
  let taskEditable=$derived(!taskExists||business.projectTaskStage==='todo'&&business.projectTaskStatus!=='done')
  const match=(...values:string[])=>values.some(value=>value.toLowerCase().includes(filter.trim().toLowerCase()))
  let columns=$derived(stages.map(stage=>({...stage,
    surveyHere:stage.id==='inProgress'&&match('Site survey','Maya Chen'),
    taskHere:taskExists&&business.projectTaskStage===stage.id&&match(business.projectTaskName??'',business.projectAssignee??''),
  })))
  const contactType=(value?:ContactKind)=> value==='invoice'?tr('Invoice Address','Adresse de facturation'):value==='delivery'?tr('Delivery Address','Adresse de livraison'):tr('Contact','Contact')
  const taskStatus=()=>business.projectTaskStatus==='waiting'?tr('Waiting','En attente'):business.projectTaskStatus==='done'?tr('Done','Terminé'):tr('In Progress','En cours')

  export function confirmLeave(){
    if((view==='contact'&&contactDirty || view==='task'&&projectDirty) &&
      !window.confirm(tr('Discard unsaved changes to this record?','Abandonner les modifications non enregistrées de cette fiche ?'))) return false
    return true
  }
  function go(next:View){
    if(!confirmLeave())return
    clearFeedback(); filter=''; view=next
  }
  function editContact(){
    clearFeedback(); name=business.contactName??''; email=business.contactEmail??''
    position=business.contactPosition??'';kind=business.contactKind??'contact';view='contact'
  }
  function editTask(){
    clearFeedback();taskName=business.projectTaskName??'';assignee=business.projectAssignee??''
    blockedBy=business.taskBlockedBySurvey?'survey':''; view='task'
  }
  function saveContact(event:SubmitEvent){
    event.preventDefault()
    if(run({type:'saveContact',kind,name,email,position})){view='company';filter=''}
  }
  function saveTask(event:SubmitEvent){
    event.preventDefault()
    if(run({type:'saveProjectTask',name:taskName,assignee,dependsOnSurvey:blockedBy==='survey'})){
      taskName=taskName.trim()
    }
  }
  function discard(){
    clearFeedback();view=module==='contacts'?'company':'board'
  }
</script>

{#snippet search(label:string)}
  <div class="erp-search"><Icon name="menu" size={16}/><input type="search" aria-label={label} placeholder={tr('Search…','Rechercher…')} bind:value={filter}/>{#if filter}<button aria-label={tr('Clear search','Effacer la recherche')} onclick={()=>filter=''}>×</button>{/if}</div>
{/snippet}

{#snippet avatar(icon:string)}
  <span class="exp-avatar" aria-hidden="true"><Icon name={icon} size={27}/></span>
{/snippet}

{#if module==='contacts'}
  {#if view==='contacts'}
    <div class="erp-control erp-list-control"><h2>{tr('Contacts','Contacts')}</h2>{@render search(tr('Search contacts','Rechercher des contacts'))}<span class="erp-list-tail">{business.contactSaved?'2':'1'} {tr('records','fiches')}</span></div>
    <div class="exp-card-grid" aria-label={tr('Contacts','Contacts')}>
      {#if match(business.contactCompany??'')}
        <button class="erp-kanban-card exp-contact-card" data-testid="record-company" onclick={()=>go('company')}>
          {@render avatar('box')}<span><strong>{business.contactCompany}</strong><small>{tr('Company','Société')} · {business.contactSaved?1:0} {tr('related contact','contact associé')}</small></span>
        </button>
      {/if}
      {#if business.contactSaved&&match(business.contactName??'',business.contactEmail??'',business.contactCompany??'')}
        <button class="erp-kanban-card exp-contact-card" data-testid="record-related-contact" onclick={editContact}>
          {@render avatar('user')}<span><strong>{business.contactName}</strong><small>{business.contactCompany}</small><small>{business.contactEmail}</small></span>
        </button>
      {/if}
      {#if !match(business.contactCompany??'')&&(!business.contactSaved||!match(business.contactName??'',business.contactEmail??'',business.contactCompany??''))}<p class="erp-list-note">{tr('No matching records','Aucune fiche correspondante')}</p>{/if}
    </div>
  {:else if view==='company'}
    <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>go('contacts')}>{tr('Contacts','Contacts')}</button><span>/</span><strong>{business.contactCompany}</strong></div></div>
    <div class="erp-form-layout">
      <div class="erp-document exp-document" data-testid="contact-company">
        <div class="exp-identity">{@render avatar('box')}<div class="erp-doc-heading"><span>{tr('Company','Société')}</span><h1>{business.contactCompany}</h1></div></div>
        <div class="erp-sheet-fields">
          <div><strong>{tr('Name','Nom')}</strong><span>{business.contactCompany}</span></div>
          <div><strong>{tr('Contact type','Type de contact')}</strong><span>{tr('Company','Société')}</span></div>
        </div>
        <div class="erp-tabs"><span>{tr('Contacts','Contacts')}</span></div>
        <div class="exp-related" data-testid="related-contacts-list">
          {#if business.contactSaved}
            <button class="erp-kanban-card exp-contact-card" data-testid="record-related-contact" onclick={editContact}>
              {@render avatar('user')}<span><strong>{business.contactName}</strong><small>{business.contactPosition}</small><small>{contactType(business.contactKind)} · {business.contactEmail}</small></span>
            </button>
          {:else}
            <button class="erp-btn outline" data-testid="contact-add" onclick={editContact}>+ {tr('Add','Ajouter')}</button>
          {/if}
        </div>
      </div>
    </div>
  {:else}
    <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>go('contacts')}>{tr('Contacts','Contacts')}</button><span>/</span><button onclick={()=>go('company')}>{business.contactCompany}</button><span>/</span><strong>{business.contactSaved?business.contactName:tr('New related contact','Nouveau contact associé')}</strong></div></div>
    <div class="erp-actionbar"><div class="erp-actions"><button class="erp-btn primary" type="submit" form="related-contact-form" data-testid="action-saveContact">{tr('Save','Enregistrer')}</button><button class="erp-btn ghost" onclick={discard}>{tr('Discard','Abandonner')}</button></div></div>
    <div class="erp-form-layout"><form id="related-contact-form" class="erp-document exp-document" onsubmit={saveContact} novalidate>
      <div class="exp-identity">{@render avatar('user')}<div class="erp-doc-heading"><span>{tr('Related contact','Contact associé')}</span><h1>{business.contactSaved?business.contactName:tr('New contact','Nouveau contact')}</h1></div></div>
      <div class="erp-sheet-fields exp-fields">
        <div><strong>{tr('Parent company','Société parente')}</strong><span data-testid="state-contactCompany">{business.contactCompany}</span></div>
        <label><strong>{tr('Contact type','Type de contact')}</strong><select bind:value={kind} data-testid="field-contactKind"><option value="contact">{contactType('contact')}</option><option value="invoice">{contactType('invoice')}</option><option value="delivery">{contactType('delivery')}</option></select></label>
        <label><strong>{tr('Name','Nom')}</strong><input data-testid="field-contactName" bind:value={name} maxlength={160} required /></label>
        <label><strong>{tr('Job Position','Poste')}</strong><input data-testid="field-contactPosition" bind:value={position} maxlength={160} required /></label>
        <label><strong>{tr('Email','E-mail')}</strong><input type="email" data-testid="field-contactEmail" bind:value={email} maxlength={254} required /></label>
      </div>
    </form></div>
  {/if}
{:else if view==='projects'}
  <div class="erp-control erp-list-control"><h2>{tr('Projects','Projets')}</h2>{@render search(tr('Search projects','Rechercher des projets'))}</div>
  <div class="exp-card-grid">
    {#if match(business.projectName??'',business.customer)}
      <button class="erp-kanban-card exp-project-card" data-testid="record-project" onclick={()=>go('board')}>
        <span class="exp-project-heading"><strong>{business.projectName}</strong><Icon name="layers" size={24}/></span>
        <small>{business.customer}</small><span class="exp-project-meter"><i style:width={((business.surveyDone?1:0)+(business.projectTaskStatus==='done'?1:0))/(taskExists?2:1)*100+'%'}></i></span>
        <span class="exp-project-summary"><span>{(business.surveyDone?1:0)+(business.projectTaskStatus==='done'?1:0)} / {taskExists?2:1} {tr('Done','Terminées')}</span><span>{taskExists?2:1} {tr('Tasks','Tâches')} →</span></span>
      </button>
    {:else}<p class="erp-list-note">{tr('No matching records','Aucune fiche correspondante')}</p>{/if}
  </div>
{:else if view==='board'}
  <div class="erp-control"><div class="erp-breadcrumb"><button onclick={()=>go('projects')}>{tr('Projects','Projets')}</button><span>/</span><strong>{business.projectName}</strong></div>{#if !taskExists}<button class="erp-btn primary" data-testid="task-new" onclick={editTask}>{tr('New','Nouveau')}</button>{/if}{@render search(tr('Search tasks','Rechercher des tâches'))}</div>
  <div class="crm-pipeline exp-board" data-testid="project-board" aria-label={tr('Project tasks','Tâches de projet')}>
    {#each columns as stage}
      <section data-testid={'project-column-'+stage.id} aria-label={tr(stage.en,stage.fr)}>
        <header><div><h3>{tr(stage.en,stage.fr)}</h3><span>{(stage.surveyHere?1:0)+(stage.taskHere?1:0)}</span></div><div class="crm-stage-meter"><span class={{filled:stage.surveyHere||stage.taskHere}}></span></div></header>
        {#if stage.surveyHere}<button class="erp-kanban-card exp-task-card" data-testid="record-survey" onclick={()=>go('survey')}><strong>Site survey</strong><small><Icon name="user" size={14}/> Maya Chen</small><span class={['odoo-badge',business.surveyDone?'ok':'']}>{business.surveyDone?tr('Done','Terminé'):tr('In Progress','En cours')}</span></button>{/if}
        {#if stage.taskHere}<button class="erp-kanban-card exp-task-card" data-testid="record-project-task" onclick={editTask}><strong>{business.projectTaskName}</strong><small><Icon name="user" size={14}/> {business.projectAssignee}</small><span class={['odoo-badge',business.projectTaskStatus==='done'?'ok':business.projectTaskStatus==='waiting'?'warn':'']}>{taskStatus()}</span>{#if business.taskBlockedBySurvey}<small>{tr('Blocked by','Bloqué par')}: Site survey</small>{/if}</button>{/if}
      </section>
    {/each}
  </div>
{:else if view==='survey'}
  <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>go('projects')}>{tr('Projects','Projets')}</button><span>/</span><button onclick={()=>go('board')}>{tr('Tasks','Tâches')}</button><span>/</span><strong>Site survey</strong></div></div>
  <div class="erp-actionbar"><div class="erp-actions">{#if !business.surveyDone}<button class="erp-btn primary" data-testid="action-completeSurvey" onclick={()=>run({type:'completeSurvey'})}>{tr('Mark Done','Marquer terminée')}</button>{/if}</div><span data-testid="state-surveyDone" class={['odoo-badge',business.surveyDone?'ok':'']}>{business.surveyDone?tr('Done','Terminé'):tr('In Progress','En cours')}</span></div>
  <div class="erp-form-layout"><div class="erp-document exp-document">
    <div class="erp-doc-heading"><span>{tr('Task','Tâche')}</span><h1>Site survey</h1></div>
    <div class="erp-sheet-fields"><div><strong>{tr('Project','Projet')}</strong><span>{business.projectName}</span></div><div><strong>{tr('Assignees','Assignataires')}</strong><span>Maya Chen</span></div><div><strong>{tr('Stage','Étape')}</strong><span>{tr('In Progress','En cours')}</span></div></div>
    <div class="erp-tabs"><span>{tr('Description','Description')}</span></div><p>{tr('Survey the room before workstation installation starts.','Examiner la salle avant le début de l’installation des postes de travail.')}</p>
    {#if business.taskBlockedBySurvey}<div class="erp-tabs"><span>{tr('Blocking','Bloque')}</span></div><button class="erp-record-link" onclick={editTask}>{business.projectTaskName} →</button>{/if}
  </div></div>
{:else}
  <div class="erp-control erp-form-control"><div class="erp-breadcrumb"><button onclick={()=>go('projects')}>{tr('Projects','Projets')}</button><span>/</span><button onclick={()=>go('board')}>{tr('Tasks','Tâches')}</button><span>/</span><strong>{business.projectTaskName||tr('New task','Nouvelle tâche')}</strong></div></div>
  <div class="erp-actionbar"><div class="erp-actions">
    {#if taskEditable}<button class="erp-btn primary" type="submit" form="project-task-form" data-testid="action-saveProjectTask">{tr('Save','Enregistrer')}</button><button class="erp-btn ghost" onclick={discard}>{tr('Discard','Abandonner')}</button>{/if}
    {#if taskExists&&business.projectTaskStatus!=='done'}<button class="erp-btn outline" data-testid="action-completeProjectTask" disabled={projectDirty} onclick={()=>run({type:'completeProjectTask'})}>{tr('Mark Done','Marquer terminée')}</button>{/if}
  </div>
  {#if taskExists}<div class="exp-stage-actions" aria-label={tr('Task stage','Étape de la tâche')}>{#each stages as stage}<button data-testid={'task-stage-'+stage.id} aria-pressed={business.projectTaskStage===stage.id} class={{active:business.projectTaskStage===stage.id}} disabled={projectDirty||business.projectTaskStatus==='done'} onclick={()=>run({type:'moveProjectTask',stage:stage.id})}>{tr(stage.en,stage.fr)}</button>{/each}</div>{/if}
  </div>
  <div class="erp-form-layout"><form id="project-task-form" class="erp-document exp-document" onsubmit={saveTask} novalidate>
    <div class="erp-doc-heading"><span>{tr('Task','Tâche')}</span><h1>{business.projectTaskName||tr('New task','Nouvelle tâche')}</h1></div>
    {#if taskExists}<p class="exp-state-label">{tr('Status','Statut')}: <span data-testid="state-projectTaskStatus" class={['odoo-badge',business.projectTaskStatus==='waiting'?'warn':business.projectTaskStatus==='done'?'ok':'']}>{taskStatus()}</span></p>{/if}
    <div class="erp-sheet-fields exp-fields">
      <div><strong>{tr('Project','Projet')}</strong><span>{business.projectName}</span></div>
      <label><strong>{tr('Title','Titre')}</strong><input data-testid="field-projectTaskName" bind:value={taskName} maxlength={160} required disabled={!taskEditable}/></label>
      <label><strong>{tr('Assignees','Assignataires')}</strong><select data-testid="field-projectAssignee" bind:value={assignee} disabled={!taskEditable} required><option value="">{tr('Choose an assignee','Choisir un assignataire')}</option><option>Maya Chen</option><option>Omar Idrissi</option></select></label>
    </div>
    <div class="erp-tabs"><span>{tr('Blocked by','Bloqué par')}</span></div>
    <div class="exp-fields exp-dependency">
      <label><strong>{tr('Predecessor','Prédécesseur')}</strong><select data-testid="task-dependency" bind:value={blockedBy} disabled={!taskEditable}><option value="">{tr('No dependency','Aucune dépendance')}</option><option value="survey">Site survey</option></select></label>
      {#if blockedBy==='survey'}<button type="button" class="erp-record-link" onclick={()=>go('survey')}>Site survey →</button><span class={['odoo-badge',business.surveyDone?'ok':'warn']}>{business.surveyDone?tr('Done','Terminé'):tr('In Progress','En cours')}</span>{/if}
    </div>
  </form></div>
{/if}
