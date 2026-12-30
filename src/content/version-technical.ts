export type TechnicalVersion = '17' | '18' | '19' | '20'
export type TechnicalLanguage = 'en' | 'fr'
type LocalText = { en:string; fr:string }
const l = (en:string,fr:string):LocalText => ({en,fr})
export type ExerciseKind = 'xml' | 'constraint' | 'rpc'
export type ExerciseId = 'xml-17' | 'xml-18plus' | 'constraint-17-18' | 'constraint-19plus' | 'rpc-db-20'
export interface VersionExercise {
  id: ExerciseId; kind: ExerciseKind; title: LocalText; brief: LocalText; hint: LocalText;
  starter:string; solution:string; references:{label:string;url:string}[]
}
export interface ExerciseCheck { label:LocalText; pass:boolean }
export interface ExerciseResult { checks: ExerciseCheck[]; passed:boolean; columns:string[] }
const docs=(v:TechnicalVersion,path:string)=>`https://www.odoo.com/documentation/${v}.0/developer/${path}.html`
const fieldNames=['name','product_qty','price_unit'] as const
const oldXml=(v:TechnicalVersion)=>v==='17'
const oldConstraint=(v:TechnicalVersion)=>v==='17'||v==='18'
function xmlCode(root:string,mode:string) { return `<odoo>
  <record id="training_purchase_line_view" model="ir.ui.view">
    <field name="name">training.purchase.line</field>
    <field name="model">purchase.order.line</field>
    <field name="arch" type="xml">
      <${root}>
        <field name="name"/>
        <field name="product_qty"/>
        <field name="price_unit"/>
      </${root}>
    </field>
  </record>
  <record id="training_purchase_line_action" model="ir.actions.act_window">
    <field name="name">Purchase lines</field>
    <field name="res_model">purchase.order.line</field>
    <field name="view_mode">${mode},form</field>
    <field name="view_id" ref="training_purchase_line_view"/>
  </record>
</odoo>` }
const oldSql = `_sql_constraints = [
    ("positive_quantity", "CHECK(product_qty > 0)", "Quantity must be positive.")
]`
const newSql = `_positive_quantity = models.Constraint(
    "CHECK(product_qty > 0)",
    "Quantity must be positive."
)`
const rpcOld=JSON.stringify({method:'POST',path:'/jsonrpc',body:{jsonrpc:'2.0',method:'call',params:{service:'db',method:'list_lang',args:[]},id:1}},null,2)
const rpcNew=JSON.stringify({method:'POST',path:'/json/2/res.lang/search_read',body:{domain:[],fields:['code','name']}},null,2)
export function versionExercises(version:TechnicalVersion):VersionExercise[] {
  const root=oldXml(version)?'tree':'list', wrong=oldXml(version)?'list':'tree'
  const legacy=oldConstraint(version)
  const exercises:VersionExercise[]=[
    {
      id:oldXml(version)?'xml-17':'xml-18plus',kind:'xml',
      title:l('Repair the purchase-line view','Réparer la vue des lignes d’achat'),
      brief:l(`Restore an Odoo ${version} list view: repair the XML root and its window action. Keep description, quantity and unit price as columns.`,`Rétablissez une vue de liste Odoo ${version} : corrigez la racine XML et l’action fenêtre. Conservez les colonnes description, quantité et prix unitaire.`),
      hint:l(`Use <${root}> and view_mode ${root},form. Both must agree.`,`Utilisez <${root}> et view_mode ${root},form. Les deux doivent correspondre.`),
      starter:xmlCode(wrong,wrong),solution:xmlCode(root,root),
      references:[{label:`Odoo ${version} · View architectures`,url:docs(version,'reference/user_interface/view_architectures')},{label:`Odoo ${version} · Actions`,url:docs(version,'reference/backend/actions')}]
    },{
      id:legacy?'constraint-17-18':'constraint-19plus',kind:'constraint',
      title:l('Prevent invalid purchase quantities','Empêcher les quantités d’achat invalides'),
      brief:l(`Protect a fictional custom purchase-line model: quantities must be strictly positive. Use the SQL-constraint declaration style documented for Odoo ${version}.`,`Protégez un modèle pédagogique de ligne d’achat : les quantités doivent être strictement positives. Utilisez la déclaration SQL documentée pour Odoo ${version}.`),
      hint:legacy?l('Use _sql_constraints containing a name, CHECK expression and message.','Utilisez _sql_constraints avec un nom, une expression CHECK et un message.'):l('Use an underscore-prefixed models.Constraint attribute with the CHECK expression and message.','Utilisez un attribut models.Constraint préfixé par _ avec l’expression CHECK et un message.'),
      starter:legacy?newSql:oldSql,solution:legacy?oldSql:newSql,
      references:[{label:`Odoo ${version} · Constraints`,url:legacy?docs(version,version==='17'?'tutorials/getting_started/11_constraints':'tutorials/server_framework_101/10_constraints'):docs(version,'reference/backend/orm')+'#constraints-and-indexes'}]
    }
  ]
  if(version==='20') exercises.push({
    id:'rpc-db-20',kind:'rpc',title:l('Replace the removed database RPC service','Remplacer le service RPC de base supprimé'),
    brief:l('A legacy connector used the database RPC service to obtain available languages. Migrate this request to JSON-2. JSON-2 arrived in 19; Odoo 20 removed the old db service, not the common and object services. All requests here are local mocks.','Un connecteur historique utilisait le service RPC de base pour obtenir les langues. Migrez vers JSON-2. JSON-2 est arrivé en 19 ; Odoo 20 a supprimé le service db, pas les services common et object. Toutes les requêtes ici sont simulées.'),
    hint:l('POST /json/2/res.lang/search_read with an empty domain and fields code and name. Real requests need an API key in the Authorization header; never enter one here.','POST /json/2/res.lang/search_read avec un domaine vide et les champs code et name. Une vraie requête requiert une clé API dans Authorization ; ne saisissez aucune clé ici.'),
    starter:rpcOld,solution:rpcNew,references:[{label:'Odoo 20 · JSON-2 API / migration',url:docs(version,'reference/external_api')}]
  })
  return exercises
}
const result=(checks:ExerciseCheck[],columns:string[]=[]):ExerciseResult=>({checks,columns,passed:checks.every(c=>c.pass)})
const c=(en:string,fr:string,pass:boolean):ExerciseCheck=>({label:l(en,fr),pass})
/** Deliberately restricted exercise grammar, not a full Odoo or XML parser. Only the shown fields/record schema is recognized. */
function xmlCheck(version:TechnicalVersion,source:string):ExerciseResult {
  const root=oldXml(version)?'tree':'list'
  const expectedMode=`${root},form`
  // Parse a bounded subset with balanced tag nesting, quoted attribute values, and no external declarations.
  const tokens=source.trim().match(/<\/?[A-Za-z_][\w.:-]*(?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))*\s*\/?>|[^<>]+/g)??[]
  type Node={tag:string;attrs:Record<string,string>;children:Node[];text:string}
  const roots:Node[]=[]; const stack:Node[]=[]
  let valid=tokens.join('')===source.trim()
  for(const token of tokens){
    if(!valid) break
    if(token.startsWith('</')){
      const end=token.match(/^<\/([\w.:-]+)\s*>$/)
      if(!end||stack.pop()?.tag!==end[1]) valid=false
    } else if(token.startsWith('<')){
      const match=token.match(/^<([\w.:-]+)([\s\S]*?)(\/?)>$/)
      if(!match){valid=false;break}
      const attrs:Record<string,string>=Object.create(null)
      for(const a of match[2].matchAll(/([\w.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)){
        if(Object.hasOwn(attrs,a[1])) valid=false
        attrs[a[1]]=a[2]??a[3]
      }
      const node:Node={tag:match[1],attrs,children:[],text:''}
      if(stack.length) stack.at(-1)!.children.push(node); else roots.push(node)
      if(!match[3]) stack.push(node)
    } else if(stack.length) stack.at(-1)!.text+=token
    else if(token.trim()) valid=false
  }
  valid=valid&&!stack.length&&roots.length===1&&roots[0].tag==='odoo'
  const od=valid?roots[0]:undefined
  const view=od?.children.find(n=>n.tag==='record'&&n.attrs.model==='ir.ui.view')
  const action=od?.children.find(n=>n.tag==='record'&&n.attrs.model==='ir.actions.act_window')
  const field=(n:Node|undefined,name:string)=>n?.children.find(f=>f.tag==='field'&&f.attrs.name===name)
  const arch=field(view,'arch')
  const list=arch?.children[0]
  const columns=list?.children.map(f=>f.attrs.name??'')??[]
  const onlyAttrs=(node:Node|undefined,keys:string[])=>!!node&&Object.keys(node.attrs).sort().join(',')===[...keys].sort().join(',')
  const textField=(node:Node|undefined,name:string)=>{const f=field(node,name);return f&&onlyAttrs(f,['name'])&&!f.children.length?f.text.trim():undefined}
  const viewRef=field(action,'view_id')
  const structure=!!(od&&view&&action&&od.children.length===2&&view.children.length===3&&action.children.length===4
    &&[od,view,action,arch,list].every(n=>n&&!n.text.trim())
    &&onlyAttrs(od,[])&&onlyAttrs(view,['id','model'])&&onlyAttrs(action,['id','model'])&&onlyAttrs(list,[])
    &&view.attrs.id&&action.attrs.id&&view.attrs.id!==action.attrs.id&&textField(view,'name')&&textField(action,'name')
    &&textField(view,'model')==='purchase.order.line'&&textField(action,'res_model')==='purchase.order.line'
    &&textField(action,'view_mode')&&onlyAttrs(viewRef,['name','ref'])&&viewRef?.attrs.ref===view.attrs.id&&!viewRef.children.length&&!viewRef.text.trim()
    &&arch?.attrs.type==='xml'&&onlyAttrs(arch,['name','type'])&&arch.children.length===1
    &&list?.children.every(f=>f.tag==='field'&&onlyAttrs(f,['name'])&&!f.children.length&&!f.text.trim()))
  return result([
    c('Balanced XML document','Document XML équilibré',valid),
    c('View and action records match the purchase-line model','Vue et action du modèle de ligne d’achat',structure),
    c(`Correct <${root}> view root`,`Racine <${root}> correcte`,list?.tag===root),
    c(`Action mode is ${expectedMode}`,`Mode d’action ${expectedMode}`,field(action,'view_mode')?.text.trim()===expectedMode),
    c('Exactly the three required columns','Exactement les trois colonnes requises',columns.length===3&&fieldNames.every(f=>columns.includes(f)))
  ],columns)
}
function constraintCheck(version:TechnicalVersion,source:string):ExerciseResult {
  const quote=(value:string)=>`(?:"${value}"|'${value}')`
  const check=quote('CHECK\\s*\\(\\s*product_qty\\s*(?:>=|<=|<>|>|<|=)\\s*-?\\d+\\s*\\)')
  const message=quote('[^"\'\\n]+')
  const name=quote('[A-Za-z_][A-Za-z0-9_]*')
  const legacy=oldConstraint(version)
  const declaration=legacy
    ?new RegExp(`^_sql_constraints\\s*=\\s*\\[\\s*\\(\\s*${name}\\s*,\\s*${check}\\s*,\\s*${message}\\s*,?\\s*\\)\\s*,?\\s*\\]$`)
    :new RegExp(`^_[A-Za-z_][A-Za-z0-9_]*\\s*=\\s*models\\.Constraint\\(\\s*${check}\\s*,\\s*${message}\\s*,?\\s*\\)$`)
  const typed=declaration.test(source.trim())
  const parts=source.match(/CHECK\s*\(\s*product_qty\s*(>=|<=|<>|>|<|=)\s*(-?\d+)\s*\)/)
  const threshold=Number(parts?.[2])
  const evaluate=(qty:number)=>{
    if(!typed||!parts||!Number.isSafeInteger(threshold)) return null
    switch(parts[1]){
      case '>':return qty>threshold
      case '>=':return qty>=threshold
      case '<':return qty<threshold
      case '<=':return qty<=threshold
      case '=':return qty===threshold
      case '<>':return qty!==threshold
      default:return null
    }
  }
  return result([
    c('Valid bounded declaration for this version','Déclaration limitée valide pour cette version',typed),
    c('Strict positivity predicate: product_qty > 0','Condition de positivité stricte : product_qty > 0',typed&&parts?.[1]==='>'&&threshold===0),
    c('Simulation: +5 accepted','Simulation : +5 accepté',evaluate(5)===true),
    c('Simulation: +1 accepted','Simulation : +1 accepté',evaluate(1)===true),
    c('Simulation: zero rejected','Simulation : zéro rejeté',evaluate(0)===false),
    c('Simulation: −2 rejected','Simulation : −2 rejeté',evaluate(-2)===false)
  ])
}
function rpcCheck(source:string):ExerciseResult{
  let r:unknown
  try {r=JSON.parse(source)} catch {return result([c('Valid JSON request','Requête JSON valide',false)])}
  const isObject=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x)
  const body=isObject(r)&&isObject(r.body)?r.body:null
  const fields=body?.fields
  return result([
    c('POST method','Méthode POST',isObject(r)&&r.method==='POST'),
    c('JSON-2 res.lang/search_read route','Route JSON-2 res.lang/search_read',isObject(r)&&r.path==='/json/2/res.lang/search_read'),
    c('Empty domain queries all languages','Domaine vide pour toutes les langues',Array.isArray(body?.domain)&&body.domain.length===0),
    c('Only code and name requested','Uniquement code et name demandés',Array.isArray(fields)&&fields.length===2&&fields.includes('code')&&fields.includes('name')),
    c('Only mock request fields, no credentials','Uniquement les champs simulés, sans identifiants',isObject(r)&&Object.keys(r).sort().join(',')==='body,method,path'&&!!body&&Object.keys(body).sort().join(',')==='domain,fields')
  ])
}
export function checkVersionExercise(version:TechnicalVersion,kind:ExerciseKind,source:string):ExerciseResult {
  if(source.length>8000) return result([c('Maximum 8,000 characters','Maximum 8 000 caractères',false)])
  if(kind==='xml') return xmlCheck(version,source)
  if(kind==='constraint') return constraintCheck(version,source)
  if(version==='20') return rpcCheck(source)
  return result([c('Exercise not available for this version','Exercice indisponible pour cette version',false)])
}
