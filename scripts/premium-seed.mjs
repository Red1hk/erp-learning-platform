// Owner-only import of private lesson documents. No service keys, tokens or
// premium course files belong in the repository. Run in the owner's authorized
// Google Cloud Shell or another gcloud-authenticated terminal.
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {parsePremiumLesson,lessonId} from '../src/lib/premiumContent.ts'
const args=process.argv.slice(2)
const value=(flag)=>args[args.indexOf(flag)+1]
const project=args.includes('--project')?value('--project'):''
const source=args.includes('--source')?resolve(value('--source')):''
const apply=args.includes('--apply')
if(!/^[a-z][a-z0-9-]{4,29}$/.test(project)||!source)throw Error('Usage: node --experimental-strip-types scripts/premium-seed.mjs --project PROJECT_ID --source PRIVATE_FOLDER [--apply]')
const paths=[]
for(const vendor of ['odoo','sap','salesforce']){
 const dir=join(source,vendor)
 for(const name of readdirSync(dir))if(name.endsWith('.json')&&statSync(join(dir,name)).isFile())paths.push(join(dir,name))
}
const docs=paths.map(path=>JSON.parse(readFileSync(path,'utf8')))
if(!docs.length||docs.length>100||new Set(docs.map(d=>d.id)).size!==docs.length)throw Error('Invalid, empty or duplicate document list')
for(const doc of docs){
 if(!lessonId(doc.id)||!['odoo','sap','salesforce'].includes(doc.vendor)||!['solution','advanced'].includes(doc.kind)||!doc.id.startsWith((doc.vendor==='salesforce'?'sf':doc.vendor)+'-')||!parsePremiumLesson(doc,doc)||Buffer.byteLength(JSON.stringify(doc),'utf8')>800000)throw Error('Invalid lesson schema or size: '+String(doc.id))
}
console.log(`Validated ${docs.length} private documents for project ${project}.`)
if(!apply){console.log('Dry run only. Add --apply to insert; existing IDs will not be overwritten. Deploy deny-by-default rules first.');process.exit(0)}
// OAuth credentials remain in gcloud; never log the token or raw request body.
const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()
if(!token)throw Error('Missing authorized account token')
function field(v){
 if(v===null)return {nullValue:null}
 if(typeof v==='string')return {stringValue:v}
 if(typeof v==='boolean')return {booleanValue:v}
 if(typeof v==='number')return Number.isSafeInteger(v)?{integerValue:String(v)}:{doubleValue:v}
 if(Array.isArray(v))return {arrayValue:{values:v.map(field)}}
 if(v&&typeof v==='object')return {mapValue:{fields:fields(v)}}
 throw Error('Unsupported field')
}
const fields=(object)=>Object.fromEntries(Object.entries(object).map(([k,v])=>[k,field(v)]))
const root=`projects/${project}/databases/(default)/documents`
const writes=docs.map(d=>({update:{name:`${root}/premiumLessons/${d.id}`,fields:fields(d)},currentDocument:{exists:false}}))
const response=await fetch(`https://firestore.googleapis.com/v1/${root}:commit`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({writes})})
if(!response.ok){const err=await response.json().catch(()=>({}));throw Error('Firestore import rejected: '+response.status+' '+(err?.error?.status??'')+'. No raw content printed.')}
const result=await response.json()
if(result.writeResults?.length!==docs.length)throw Error('Unexpected write result count; inspect console before retrying.')
console.log(`Inserted ${result.writeResults.length} new private documents. No existing documents were replaced.`)
