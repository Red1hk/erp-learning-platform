import type {SapMissionId,SapTicket} from '../content/sap-learning'
export type SapMovement={type:101|122;quantity:number;reason?:string}
export type SapState={po:boolean;supplier:string;quantity:number;priceCents:number;received:number;invoiceCents:number;invoiced:boolean;stock:number;movements:SapMovement[];varianceReviewed:boolean}
export type SapMessage='badPurchase'|'existingPurchase'|'missingPurchase'|'badReceipt'|'wrongLocation'|'alreadyReceived'|'badInvoice'|'alreadyInvoiced'|'missingReceipt'|'badReturn'|'missingReturnReason'|'varianceNotReviewed'|'assessmentPrerequisites'|'success'
type Outcome={state:SapState;ok:boolean;message:SapMessage}
export function seedSap(id:SapMissionId):SapState{
 const po=id==='sap-receipt'||id==='sap-invoice'||id==='sap-partial-receipt'||id==='sap-supplier-return'||id==='sap-invoice-discrepancy',receipt=id==='sap-invoice'||id==='sap-supplier-return'||id==='sap-invoice-discrepancy'?40:0
 return {po,supplier:po?'Northline':'',quantity:po?40:0,priceCents:po?2500:0,received:receipt,invoiceCents:0,invoiced:false,stock:12+receipt,movements:receipt?[{type:101,quantity:receipt}]:[],varianceReviewed:false}
}
function bad(state:SapState,message:SapMessage):Outcome{return {state,ok:false,message}}
function good(state:SapState):Outcome{return {state,ok:true,message:'success'}}
const isWhole=(v:number)=>Number.isSafeInteger(v)&&v>0&&v<=100000
const cents=(v:number)=>Number.isFinite(v)&&v>0&&v<=1000000&&Math.abs(v*100-Math.round(v*100))<1e-6?Math.round(v*100):0
export function createSapPo(state:SapState,supplier:string,quantity:number,price:number):Outcome{
 if(state.po)return bad(state,'existingPurchase')
 if(!['Northline','Atlas Components'].includes(supplier)||!isWhole(quantity)||!cents(price))return bad(state,'badPurchase')
 return good({...state,po:true,supplier,quantity,priceCents:cents(price)})
}
export function receiveSap(state:SapState,quantity:number,plant:string,location:string):Outcome{
 if(!state.po)return bad(state,'missingPurchase')
 if(state.received===state.quantity)return bad(state,'alreadyReceived')
 if(plant!=='1000'||location!=='0001')return bad(state,'wrongLocation')
 if(!isWhole(quantity)||quantity>state.quantity-state.received||state.invoiced)return bad(state,'badReceipt')
 return good({...state,received:state.received+quantity,stock:state.stock+quantity,movements:[...state.movements,{type:101,quantity}]})
}
export function returnSap(state:SapState,quantity:number,reason:string):Outcome{
 if(!state.po||state.invoiced||!isWhole(quantity)||quantity>state.received||quantity>state.stock)return bad(state,'badReturn')
 if(!['defective','wrong-material'].includes(reason))return bad(state,'missingReturnReason')
 return good({...state,received:state.received-quantity,stock:state.stock-quantity,varianceReviewed:false,movements:[...state.movements,{type:122,quantity,reason}]})
}
export function reviewSapInvoice(state:SapState,quantity:number,amount:number):Outcome{
 const outcome=invoiceSap(state,quantity,amount,false)
 // Record that the learner identified the scenario's original erroneous supplier invoice.
 const expected=state.priceCents*state.received
 if(outcome.message==='badInvoice'&&quantity===state.received&&state.received===state.quantity&&cents(amount)===expected+5000)
  return {...outcome,state:{...state,varianceReviewed:true}}
 return outcome
}
export function invoiceSap(state:SapState,quantity:number,amount:number,post:boolean,missionId?:SapMissionId):Outcome{
 if(!state.po)return bad(state,'missingPurchase')
 if(state.invoiced)return bad(state,'alreadyInvoiced')
 // Simplified exercise configured for GR-based verification and final full receipt.
 if(state.received!==state.quantity)return bad(state,'missingReceipt')
 if(!isWhole(quantity)||quantity!==state.received||cents(amount)!==state.priceCents*quantity)return bad(state,'badInvoice')
 // The two exception missions assess investigation, not just the correct total.
 // Stop the irreversible training posting before a missing objective becomes unreachable.
 if(post&&(missionId==='sap-invoice-discrepancy'||missionId==='sap-final-assessment')&&!state.varianceReviewed)return bad(state,'varianceNotReviewed')
 if(post&&missionId==='sap-final-assessment'&&!sapChecks(state,missionId).slice(0,-1).every(Boolean))return bad(state,'assessmentPrerequisites')
 return good(post?{...state,invoiced:true,invoiceCents:cents(amount)}:state)
}
export function sapChecks(state:SapState,id:SapMissionId):boolean[]{
 const checks=[state.po&&state.supplier==='Northline'&&state.quantity===40&&state.priceCents===2500,state.received===40&&state.stock===52,state.invoiced&&state.invoiceCents===100000]
 const moves=(xs:readonly [number,number][])=>state.movements.length===xs.length&&xs.every(([type,quantity],i)=>state.movements[i].type===type&&state.movements[i].quantity===quantity&&(type!==122||state.movements[i].reason==='defective'))
 if(id==='sap-partial-receipt')return [moves([[101,25]]),state.received===25&&state.quantity-state.received===15&&state.stock===37]
 if(id==='sap-supplier-return')return [moves([[101,40],[122,5],[101,5]]),state.received===40&&state.stock===52]
 if(id==='sap-invoice-discrepancy')return [state.varianceReviewed,checks[2]]
 if(id==='sap-final-assessment')return [checks[0],state.movements.length>=2&&state.movements[0].type===101&&state.movements[0].quantity===25&&state.movements[1].type===101&&state.movements[1].quantity===15,moves([[101,25],[101,15],[122,5],[101,5]]),checks[1],state.varianceReviewed,checks[2]]
 return id==='sap-purchase'?checks.slice(0,1):id==='sap-receipt'?checks.slice(1,2):id==='sap-invoice'?checks.slice(2):checks
}
export function runSapAbap(source:string,ticket:SapTicket){
 // No eval, no external code. Recognize one whole conditional, not arbitrary ABAP.
 const clean=source.split(/\r?\n/).filter(line=>!line.trimStart().startsWith('*')).map(line=>line.split('"')[0]).join(' ').trim()
 if(clean.length>1000)return {error:true,results:[]}
 const pattern=new RegExp('^IF\\s+'+ticket.variable+'\\s*(<=|>=|<>|=|<|>|LE|GE|NE|EQ|LT|GT)\\s*(\\d{1,6})\\s*\\.\\s*'+ticket.result+'\\s*=\\s*(abap_true|abap_false)\\s*\\.\\s*ELSE\\s*\\.\\s*'+ticket.result+'\\s*=\\s*(abap_true|abap_false)\\s*\\.\\s*ENDIF\\s*\\.$','i')
 const match=clean.match(pattern)
 if(!match)return {error:true,results:[]}
 const [,operator,limit,yes,no]=match
 const n=Number(limit)
 const test=(x:number)=>({ '<':x<n,LT:x<n,'>':x>n,GT:x>n,'<=':x<=n,LE:x<=n,'>=':x>=n,GE:x>=n,'=':x===n,EQ:x===n,'<>':x!==n,NE:x!==n }[operator.toUpperCase()]??false)
 return {error:false,results:ticket.cases.map(c=>({...c,actual:(test(c.input)?yes:no).toLowerCase()==='abap_true'}))}
}
