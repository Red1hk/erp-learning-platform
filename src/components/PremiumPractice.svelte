<script lang="ts">
 import Icon from './Icon.svelte'
 import {untrack} from 'svelte'
 import {gradePractice,initialPractice,type PremiumPractice,type PracticeValue,type PracticeField,type Vendor} from '../lib/premiumContent'
 let {practice,language,vendor}:{practice:PremiumPractice;language:'en'|'fr';vendor:Vendor}=$props()
 const tr=(en:string,fr:string)=>language==='fr'?fr:en
 let draft=$state<Record<string,PracticeValue>>(untrack(()=>initialPractice(practice)))
 let saved=$state<Record<string,PracticeValue>>(untrack(()=>initialPractice(practice)))
 let results=$state<ReturnType<typeof gradePractice>|null>(null)
 let dirty=$derived(practice.fields.some(f=>draft[f.id]!==saved[f.id]))
 let passed=$derived(results?.every(r=>r.passed)??false)
 function apply(){saved={...draft};results=null}
 function reset(){draft=initialPractice(practice);saved=initialPractice(practice);results=null}
 function labelValue(f:PracticeField,value:PracticeValue){return f.type==='toggle'?(value?tr('Enabled','Activé'):tr('Disabled','Désactivé')):f.options?.find(o=>o.value===value)?.label[language]??String(value)}
 function change(id:string,value:PracticeValue){draft={...draft,[id]:value};results=null}
</script>
<section class={'premium-practice vendor-'+vendor} data-testid="premium-config-lab">
 <div class="premium-config-ribbon"><Icon name="layers" size={17}/> {vendor==='odoo'?tr('Studio-inspired training editor','Éditeur pédagogique inspiré de Studio'):vendor==='sap'?tr('SAP configuration practice','Pratique de configuration SAP'):tr('Salesforce Setup practice','Pratique Salesforce Setup')}<span>{tr('Local simulation','Simulation locale')}</span></div>
 <div class="premium-section-head"><div><span class="premium-eyebrow">{tr('INTERACTIVE CONFIGURATION LAB','ATELIER DE CONFIGURATION INTERACTIF')}</span><h2>{practice.title[language]}</h2><p>{practice.description[language]}</p></div><button class="premium-secondary" onclick={reset}>{tr('Reset','Réinitialiser')}</button></div>
 <div class="premium-practice-grid">
  <section class="premium-config-editor"><h3><Icon name="layers" size={20}/> {tr('Configuration','Configuration')}</h3>
   {#each practice.fields as field}
    <div class="premium-form-field"><label for={'premium-field-'+field.id}>{field.label[language]}</label>
     {#if field.type==='select'}<select id={'premium-field-'+field.id} value={String(draft[field.id])} onchange={e=>change(field.id,e.currentTarget.value)}>{#each field.options??[] as option}<option value={option.value}>{option.label[language]}</option>{/each}</select>
     {:else if field.type==='toggle'}<label class="premium-switch"><input id={'premium-field-'+field.id} type="checkbox" checked={draft[field.id]===true} onchange={e=>change(field.id,e.currentTarget.checked)}/><span>{draft[field.id]?tr('Enabled','Activé'):tr('Disabled','Désactivé')}</span></label>
     {:else if field.type==='number'}<input id={'premium-field-'+field.id} type="number" value={Number.isFinite(draft[field.id])?String(draft[field.id]):''} onchange={e=>change(field.id,e.currentTarget.value===''?NaN:e.currentTarget.valueAsNumber)}/>
     {:else}<input id={'premium-field-'+field.id} type="text" maxlength="200" value={String(draft[field.id])} oninput={e=>change(field.id,e.currentTarget.value)}/>{/if}
     {#if results}<small class={results.find(r=>r.id===field.id)?.passed?'premium-ok':'premium-bad'}>{results.find(r=>r.id===field.id)?.passed?tr('Correct configuration','Configuration correcte'):field.hint[language]}</small>{/if}
    </div>
   {/each}
   <div class="premium-actions"><button class="premium-primary" data-testid="premium-apply-config" disabled={!dirty||practice.fields.some(f=>f.type==='number'&&!Number.isFinite(draft[f.id]))} onclick={apply}>{tr('Apply configuration','Appliquer la configuration')}</button><button class="premium-secondary" disabled={!dirty} onclick={()=>{draft={...saved};results=null}}>{tr('Discard changes','Annuler les modifications')}</button></div>
  </section>
  <section class="premium-config-preview"><h3><Icon name="file" size={20}/> {tr('Saved record preview','Aperçu enregistré')}</h3><p>{tr('Only applied changes appear here. This is a training model, not a live vendor system.','Seules les modifications appliquées apparaissent ici. Ceci est une simulation, pas un système réel.')}</p>
   <dl>{#each practice.fields as field}<div><dt>{field.label[language]}</dt><dd>{labelValue(field,saved[field.id])}</dd></div>{/each}</dl>
   {#if dirty}<p class="premium-muted">{tr('Apply or discard the draft before checking.','Appliquez ou annulez le brouillon avant de vérifier.')}</p>{/if}
   <button class="premium-primary" data-testid="premium-check-config" disabled={dirty} onclick={()=>results=gradePractice(practice,saved)}>{tr('Check configuration','Vérifier la configuration')}</button>
   {#if results}<div role="status" class={['premium-check-result',passed?'premium-success':'premium-warning']}><strong>{results.filter(r=>r.passed).length}/{results.length} {tr('criteria satisfied','critères satisfaits')}</strong><p>{passed?practice.outcome[language]:tr('Review the highlighted configuration fields, apply the changes and check again.','Vérifiez les champs signalés, appliquez les modifications et contrôlez de nouveau.')}</p></div>{/if}
  </section>
 </div>
</section>
