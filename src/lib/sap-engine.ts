import type {SapMissionId,SapTicket} from '../content/sap-learning'
export type SapState={po:boolean;supplier:string;quantity:number;priceCents:number;received:number;invoiceCents:number;invoiced:boolean;stock:number}
export type SapMessage='badPurchase'|'existingPurchase'|'missingPurchase'|'badReceipt'|'wrongLocation'|'alreadyReceived'|'badInvoice'|'alreadyInvoiced'|'missingReceipt'|'success'
type Outcome={state:SapState;ok:boolean;message:SapMessage}
export function seedSap(id:SapMissionId):SapState{
 const po=id==='sap-receipt'||id==='sap-invoice',receipt=id==='sap-invoice'?40:0
 return {po,supplier:po?'Northline':'',quantity:po?40:0,priceCents:po?2500:0,received:receipt,invoiceCents:0,invoiced:false,stock:12+receipt}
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
 return good({...state,received:state.received+quantity,stock:state.stock+quantity})
}
export function invoiceSap(state:SapState,quantity:number,amount:number,post:boolean):Outcome{
 if(!state.po)return bad(state,'missingPurchase')
 if(state.invoiced)return bad(state,'alreadyInvoiced')
 // Simplified exercise configured for GR-based verification and final full receipt.
 if(state.received!==state.quantity)return bad(state,'missingReceipt')
 if(!isWhole(quantity)||quantity!==state.received||cents(amount)!==state.priceCents*quantity)return bad(state,'badInvoice')
 return good(post?{...state,invoiced:true,invoiceCents:cents(amount)}:state)
}
export function sapChecks(state:SapState,id:SapMissionId):boolean[]{
 const checks=[state.po&&state.supplier==='Northline'&&state.quantity===40&&state.priceCents===2500,state.received===40&&state.stock===52,state.invoiced&&state.invoiceCents===100000]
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
