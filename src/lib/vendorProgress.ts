/** Independent supplemental completion storage; never touches Odoo's IndexedDB or backups. */
export const VENDOR_PROGRESS_KEY='erp-lab-vendor-progress-v1'
type StorageLike=Pick<Storage,'getItem'|'setItem'>
function browserStorage():StorageLike|undefined {
  try{return typeof localStorage==='undefined'?undefined:localStorage}catch{return undefined}
}
export function parseVendorProgress(raw:string|null,known:readonly string[]):string[]{
  if(!raw||raw.length>24000)return []
  try{
    const value:unknown=JSON.parse(raw)
    if(!value||typeof value!=='object'||!('version' in value)||value.version!==1||
      !('completed' in value)||!Array.isArray(value.completed))return []
    return [...new Set(value.completed.filter((id):id is string=>typeof id==='string'&&known.includes(id)))]
  }catch{return []}
}
export function loadVendorProgress(known:readonly string[],storage=browserStorage()):string[]{
  try{return parseVendorProgress(storage?.getItem(VENDOR_PROGRESS_KEY)??null,known)}catch{return []}
}
export function completeVendorExercise(id:string,current:readonly string[],known:readonly string[],storage=browserStorage()):{completed:string[],durable:boolean}{
  const prior=[...new Set([...loadVendorProgress(known,storage),...current].filter(x=>known.includes(x)))]
  if(!known.includes(id))return {completed:prior,durable:false}
  const completed=[...new Set([...prior,id])]
  try{
    if(!storage)return {completed,durable:false}
    storage.setItem(VENDOR_PROGRESS_KEY,JSON.stringify({version:1,completed}))
    const verified=loadVendorProgress(known,storage)
    return {completed,durable:completed.every(x=>verified.includes(x))}
  }catch{return {completed,durable:false}}
}
export function vendorCounts(completed:readonly string[],functional:readonly string[],coding:readonly string[]){
  return {functional:{completed:functional.filter(id=>completed.includes(id)).length,total:functional.length},
          coding:{completed:coding.filter(id=>completed.includes(id)).length,total:coding.length}}
}
