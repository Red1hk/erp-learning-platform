import type { SfMissionId,SfCodingId } from '../content/salesforce-learning'
export const sfStages=['Qualification','Needs Analysis','Proposal/Price Quote','Negotiation/Review','Closed Won','Closed Lost'] as const
export type SfStage=typeof sfStages[number]
export type SfState={lead:'Open'|'Qualified'|'Converted';discovery:boolean;account:string;contact:string;opportunity:string;stage:SfStage;quantity:number;decisionMaker:boolean;accepted:boolean;followup:'none'|'open'|'completed';followupDay:number;closeDay:number;forecastReviewed:boolean;extended:boolean}
export const sfSeed=(id:SfMissionId):SfState=>{
 const converted=id!=='sf-lead-conversion'&&id!=='sf-integrated'&&id!=='sf-final-assessment', proposal=id==='sf-close-won'||id==='sf-followup'||id==='sf-forecast'
 return {lead:converted?'Converted':'Open',discovery:converted,account:converted?'Atlas Workspaces':'',contact:converted?'Nadia Amrani':'',opportunity:converted?'Atlas — Office chairs':'',stage:proposal?'Proposal/Price Quote':'Qualification',quantity:proposal?12:0,decisionMaker:false,accepted:false,followup:'none',followupDay:0,closeDay:0,forecastReviewed:false,extended:id==='sf-final-assessment'}
}
export type SfAction={type:'discover'|'qualify'|'role'|'accept'|'complete-followup'|'review-forecast'}|{type:'convert';name:string}|{type:'products';quantity:number}|{type:'stage';stage:SfStage}|{type:'create-followup'|'close-date';day:number}
export type SfError='converted'|'discovery'|'qualified'|'name'|'opportunity'|'quantity'|'stage'|'products'|'approval'|'closed'|'task-exists'|'task-missing'|'day'|'forecast'|'extended'
export type SfResult={ok:true;state:SfState}|{ok:false;state:SfState;error:SfError}
export function sfApply(s:SfState,a:SfAction):SfResult {
 const fail=(error:SfError):SfResult=>({ok:false,state:s,error})
 const good=(patch:Partial<SfState>):SfResult=>({ok:true,state:{...s,...patch}})
 if(a.type==='discover')return s.lead==='Converted'?fail('converted'):good({discovery:true})
 if(a.type==='qualify')return s.lead==='Converted'?fail('converted'):!s.discovery?fail('discovery'):good({lead:'Qualified'})
 if(a.type==='convert'){
   if(s.lead==='Converted')return fail('converted')
   if(s.lead!=='Qualified')return fail('qualified')
   if(!a.name.trim()||a.name.trim().length>80)return fail('name')
   return good({lead:'Converted',account:'Atlas Workspaces',contact:'Nadia Amrani',opportunity:a.name.trim(),stage:'Qualification'})
 }
 if(!s.opportunity)return fail('opportunity')
 if(s.stage==='Closed Won'||s.stage==='Closed Lost')return fail('closed')
 if(a.type==='create-followup'){
   if(s.followup!=='none')return fail('task-exists')
   if(!Number.isInteger(a.day)||a.day<1||a.day>30)return fail('day')
   if(s.stage!=='Proposal/Price Quote'&&s.stage!=='Negotiation/Review')return fail('stage')
   return good({followup:'open',followupDay:a.day})
 }
 if(a.type==='complete-followup')return s.followup!=='open'?fail('task-missing'):good({followup:'completed'})
 if(a.type==='close-date')return Number.isInteger(a.day)&&a.day>=1&&a.day<=30?good({closeDay:a.day,forecastReviewed:s.closeDay===a.day?s.forecastReviewed:false}):fail('day')
 if(a.type==='review-forecast')return s.stage==='Negotiation/Review'&&s.closeDay>0&&s.quantity>0?good({forecastReviewed:true}):fail('forecast')
 if(a.type==='products')return Number.isInteger(a.quantity)&&a.quantity>0&&a.quantity<=1000?good({quantity:a.quantity,accepted:s.quantity===a.quantity?s.accepted:false,forecastReviewed:s.quantity===a.quantity?s.forecastReviewed:false}):fail('quantity')
 if(a.type==='role')return good({decisionMaker:true})
 if(a.type==='accept')return s.stage!=='Proposal/Price Quote'&&s.stage!=='Negotiation/Review'?fail('stage'):good({accepted:true})
 if(a.type==='stage'){
   if(a.stage==='Closed Lost')return good({stage:a.stage,forecastReviewed:false})
   if(sfStages.indexOf(a.stage)!==sfStages.indexOf(s.stage)+1)return fail('stage')
   if(a.stage==='Proposal/Price Quote'&&!s.quantity)return fail('products')
   if(a.stage==='Closed Won'&&(!s.quantity||!s.accepted||!s.decisionMaker))return fail('approval')
   if(a.stage==='Closed Won'&&s.extended&&(s.followup!=='completed'||s.followupDay!==15||s.closeDay!==25||!s.forecastReviewed||s.quantity!==12))return fail('extended')
   return good({stage:a.stage})
 }
 return fail('stage')
}
export function sfForecastCategory(s:SfState):'Pipeline'|'Best Case'|'Commit'|'Closed'|'Omitted'{
 return s.stage==='Closed Won'?'Closed':s.stage==='Closed Lost'?'Omitted':s.stage==='Negotiation/Review'?'Commit':s.stage==='Proposal/Price Quote'?'Best Case':'Pipeline'
}
export function sfCriteria(s:SfState,id:SfMissionId):boolean[]{
 switch(id){
 case 'sf-lead-conversion':return [s.discovery,s.lead==='Converted',!!s.account&&!!s.contact&&!!s.opportunity]
 case 'sf-opportunity-proposal':return [s.quantity===12,s.quantity*250===3000,s.stage==='Proposal/Price Quote']
 case 'sf-close-won':return [s.decisionMaker,s.accepted,s.stage==='Closed Won'&&s.quantity===12]
 case 'sf-followup':return [s.followupDay===15,s.followup==='completed',s.stage==='Proposal/Price Quote']
 case 'sf-forecast':return [s.closeDay===25,s.stage==='Negotiation/Review'&&s.quantity===12,s.forecastReviewed]
 case 'sf-final-assessment':return [s.discovery,s.lead==='Converted'&&!!s.opportunity&&!!s.contact&&!!s.account,s.quantity===12,s.followupDay===15&&s.followup==='completed',s.closeDay===25,s.forecastReviewed,s.decisionMaker,s.accepted,s.stage==='Closed Won']
 case 'sf-integrated':return [s.discovery,s.lead==='Converted'&&!!s.opportunity&&!!s.contact&&!!s.account,s.quantity===12,s.decisionMaker,s.accepted,s.stage==='Closed Won']
 }
}
type Row={Name:string;Amount:number;StageName:string}
const rows:Row[]=[
 {Name:'Atlas — Office chairs',Amount:3000,StageName:'Proposal/Price Quote'},
 {Name:'Bay Labs — Desks',Amount:2400,StageName:'Qualification'},
 {Name:'Nord Workspace',Amount:4800,StageName:'Proposal/Price Quote'},
 {Name:'Summit Office',Amount:1200,StageName:'Closed Won'}
]
export type SfCodeResult={valid:boolean;passed:boolean;rows:Record<string,string|number|boolean>[];message:'syntax'|'mismatch'|'success'}
export function sfRunCode(id:SfCodingId,source:string):SfCodeResult{
 const invalid:SfCodeResult={valid:false,passed:false,rows:[],message:'syntax'}
 if(source.length>4000)return invalid
 if(id==='sf-soql-high-value'){
   const m=source.trim().match(/^SELECT\s+(Name|Amount)\s*,\s*(Name|Amount)\s+FROM\s+Opportunity\s+WHERE\s+Amount\s*(>=|<=|>|<|=|!=)\s*(\d+(?:\.\d+)?)\s*;?$/i)
   if(!m||m[1].toLowerCase()===m[2].toLowerCase())return invalid
   const n=Number(m[4]);if(!Number.isFinite(n))return invalid
   const cmp=(v:number)=>m[3]==='>'?v>n:m[3]==='>='?v>=n:m[3]==='<'?v<n:m[3]==='<='?v<=n:m[3]==='='?v===n:v!==n
   const f=[m[1],m[2]].map(x=>x.toLowerCase()==='name'?'Name':'Amount') as ('Name'|'Amount')[]
   const result=rows.filter(r=>cmp(r.Amount)).map(r=>Object.fromEntries(f.map(k=>[k,r[k]])))
   const passed=m[3]==='>='&&n===3000
   return {valid:true,passed,rows:result,message:passed?'success':'mismatch'}
 }
 if(id==='sf-soql-pipeline'){
   const parsed=source.trim().match(/^SELECT\s+(Name|Amount|StageName)(?:\s*,\s*(Name|Amount|StageName)){0,2}\s+FROM\s+Opportunity(?:\s+WHERE\s+StageName\s*=\s*'([^']*)')?\s*;?$/i)
   if(!parsed)return invalid
   const fields=source.trim().match(/^SELECT\s+(.+?)\s+FROM/i)?.[1].split(',').map(f=>f.trim().toLowerCase())??[]
   if(new Set(fields).size!==fields.length)return invalid
   const canonical=fields.map(f=>(['Name','Amount','StageName'] as const).find(k=>k.toLowerCase()===f)!)
   const result=rows.filter(r=>parsed[3]===undefined||r.StageName===parsed[3]).map(r=>Object.fromEntries(canonical.map(f=>[f,r[f]])))
   const passed=fields.length===2&&fields.includes('name')&&fields.includes('amount')&&parsed[3]==='Proposal/Price Quote'
   return {valid:true,passed,rows:result,message:passed?'success':'mismatch'}
 }
 const p=source.trim().match(/^public\s+static\s+Boolean\s+needsReview\s*\(\s*Decimal\s+discount\s*\)\s*\{\s*return\s+discount\s*(>=|<=|>|<|==|!=)\s*(\d+(?:\.\d+)?)\s*;\s*\}$/i)
 if(!p)return invalid
 const threshold=Number(p[2]);if(!Number.isFinite(threshold))return invalid
 const compare=(n:number)=>p[1]==='>'?n>threshold:p[1]==='>='?n>=threshold:p[1]==='<'?n<threshold:p[1]==='<='?n<=threshold:p[1]==='=='?n===threshold:n!==threshold
 const result=[0,10,15,15.01,20,50].map(n=>({Discount:n,NeedsReview:compare(n),Expected:n>15,Pass:compare(n)===(n>15)}))
 const passed=p[1]==='>'&&threshold===15
 return {valid:true,passed,rows:result,message:passed?'success':'mismatch'}
}
