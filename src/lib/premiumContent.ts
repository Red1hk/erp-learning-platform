// Only safe catalog metadata is bundled. Actual lessons, expectations & solutions
// arrive over authenticated Firestore document GETs and are never persisted here.
export type Bilingual={en:string;fr:string}
export type Vendor='odoo'|'sap'|'salesforce'
export type PremiumKind='solution'|'advanced'
export type PracticeValue=string|number|boolean
export type PracticeField={id:string;label:Bilingual;type:'select'|'toggle'|'text'|'number';initial:PracticeValue;expected:PracticeValue;options?:{value:string;label:Bilingual}[];hint:Bilingual}
export type PremiumPractice={title:Bilingual;description:Bilingual;fields:PracticeField[];outcome:Bilingual}
export type PremiumCatalogEntry={id:string;vendor:Vendor;kind:PremiumKind;title:Bilingual;summary:Bilingual;durationMinutes:number;missionId?:string}
export type PremiumLesson=PremiumCatalogEntry & {scenario:Bilingual;prerequisites:Bilingual[];steps:{title:Bilingual;action:Bilingual;why:Bilingual;expected:Bilingual;check:Bilingual}[];troubleshooting:{question:Bilingual;answer:Bilingual}[];sources:{title:string;url:string;scope:Bilingual}[];practice?:PremiumPractice}
const obj=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const str=(value:unknown,max=3000):value is string=>typeof value==='string'&&value.trim().length>0&&value.length<=max
const bilingual=(v:unknown):v is Bilingual=>obj(v)&&str(v.en)&&str(v.fr)
export const lessonId=(v:unknown):v is string=>typeof v==='string'&&/^(odoo|sap|sf)-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)&&v.length<=90
const isHttps=(s:unknown):s is string=>typeof s==='string'&&s.length<=1000&&(/^https:\/\//i.test(s))&&(()=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}})()
const validArray=(a:unknown,min:number,max:number,predicate:(v:unknown)=>boolean)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(predicate)
function valueFor(type:unknown,v:unknown):v is PracticeValue{
 if(type==='toggle')return typeof v==='boolean'
 if(type==='number')return typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000000
 return typeof v==='string'&&v.length<=200
}
export function validPractice(v:unknown):v is PremiumPractice{
 if(!obj(v)||!bilingual(v.title)||!bilingual(v.description)||!bilingual(v.outcome)||!Array.isArray(v.fields)||v.fields.length<2||v.fields.length>8)return false
 const ids=new Set<string>()
 return v.fields.every(f=>{
   if(!obj(f)||typeof f.id!=='string'||!(/^[a-z][a-z0-9-]{0,45}$/).test(f.id)||['constructor','prototype','__proto__'].includes(f.id)||ids.has(f.id)||!bilingual(f.label)||!bilingual(f.hint)||!['select','toggle','text','number'].includes(String(f.type))||!valueFor(f.type,f.initial)||!valueFor(f.type,f.expected))return false
   ids.add(f.id)
   if(f.type==='select'){
     if(!Array.isArray(f.options)||f.options.length<2||f.options.length>12||!f.options.every(o=>obj(o)&&str(o.value,100)&&bilingual(o.label)))return false
     const values=f.options.map(o=>o.value)
     if(new Set(values).size!==values.length||!values.includes(f.expected)||!values.includes(f.initial))return false
   }
   return true
 })
}
export function parsePremiumLesson(v:unknown,entry:PremiumCatalogEntry):PremiumLesson|null{
 if(!obj(v)||!lessonId(v.id)||!['odoo','sap','salesforce'].includes(String(v.vendor))||!['solution','advanced'].includes(String(v.kind))||v.id!==entry.id||v.vendor!==entry.vendor||v.kind!==entry.kind||!bilingual(v.title)||!bilingual(v.summary)||!bilingual(v.scenario)||typeof v.durationMinutes!=='number'||!Number.isInteger(v.durationMinutes)||v.durationMinutes<1||v.durationMinutes>180)return null
 if(!validArray(v.prerequisites,1,12,bilingual)||!validArray(v.steps,2,20,s=>obj(s)&&bilingual(s.title)&&bilingual(s.action)&&bilingual(s.why)&&bilingual(s.expected)&&bilingual(s.check))||!validArray(v.troubleshooting,1,12,x=>obj(x)&&bilingual(x.question)&&bilingual(x.answer))||!validArray(v.sources,1,12,x=>obj(x)&&str(x.title,250)&&isHttps(x.url)&&bilingual(x.scope)))return null
 if(entry.kind==='advanced'&&!validPractice(v.practice))return null
 if(v.practice!==undefined&&!validPractice(v.practice))return null
 if(entry.missionId && v.missionId!==entry.missionId)return null
 return v as unknown as PremiumLesson
}
export function gradePractice(practice:PremiumPractice,values:Record<string,PracticeValue>){
 return practice.fields.map(f=>({id:f.id,passed:typeof values[f.id]===typeof f.expected&&(typeof f.expected==='string'?String(values[f.id]).trim()===f.expected.trim():values[f.id]===f.expected)}))
}
export function initialPractice(practice:PremiumPractice):Record<string,PracticeValue>{return Object.fromEntries(practice.fields.map(f=>[f.id,f.initial]))}
export function contactAccessHref(destination:string,language:'en'|'fr',user?:{email:string;uid:string}):string{
 const subject=language==='fr'?'Demande d’accès Premium — ERP Lab':'Premium access request — ERP Lab'
 const body=(language==='fr'?'Bonjour, je souhaite obtenir l’accès Premium.':'Hello, I would like premium access.')+(user?`\n\n${language==='fr'?'E-mail de compte':'Account email'}: ${user.email}\n${language==='fr'?'Identifiant de compte':'Account ID'}: ${user.uid}`:'')+(language==='fr'?'\n\nMerci de m’indiquer les conditions.':'\n\nPlease let me know the terms.')
 return 'mailto:'+destination+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
