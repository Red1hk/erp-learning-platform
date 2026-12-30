import type { CodingTicket } from '../content/coding-tickets'
/** The runnable patch is a restricted local rule. Every other file is a read-only
 * architectural reference, never presented to the Python worker. */
export interface CodingModuleFile {
  path:string
  kind:'patch'|'manifest'|'model'|'tests'
  content?:string
}
const moduleInfo={
  'sales-discount':{folder:'training_sale_policy',dependency:'sale_stock',model:'sale_order'},
  'crm-required':{folder:'training_crm_contact',dependency:'crm',model:'crm_lead'},
  'purchase-minimum':{folder:'training_purchase_minimum',dependency:'purchase_stock',model:'purchase_order'},
  'inventory-low-stock':{folder:'training_stock_flag',dependency:'stock',model:'stock_quant'},
  'accounting-overdue':{folder:'training_invoice_flag',dependency:'account',model:'account_move'},
} as const
const pyValue=(v: string|number|boolean)=>typeof v==='boolean'?v?'True':'False':typeof v==='number'?String(v):JSON.stringify(v)
export function codingModuleFiles(ticket:CodingTicket):{folder:string;files:CodingModuleFile[]} {
  const info=moduleInfo[ticket.id]
  const manifest=`{
    "name": "${ticket.module} Training Rule",
    "version": "1.0",
    "depends": ["${info.dependency}"],
    "installable": True,
    "license": "LGPL-3",
}`
  // Expected fixture assertions are genuine independent expectations used by
  // the harness; this read-only illustration is not the executed test file.
  const tests=ticket.cases.map(test=>`assert ${ticket.functionName}(${test.inputs.map(pyValue).join(', ')}) is ${pyValue(test.expected)}`).join('\n')
  return {folder:info.folder,files:[
    {path:'__manifest__.py',kind:'manifest',content:manifest},
    {path:`models/${info.model}.py`,kind:'model',content:ticket.odooExample},
    {path:'rules.py',kind:'patch'},
    {path:'tests/test_rules.py',kind:'tests',content:tests}
  ]}
}
