export type Platform = 'odoo' | 'sap' | 'salesforce'
export type Role = 'salesperson' | 'manager' | 'warehouse' | 'accountant' | 'buyer'
export type LessonSection = 'crm' | 'sales' | 'purchase' | 'inventory' | 'accounting' | 'capstone'
export type CrmStage = 'new' | 'qualified' | 'won'
export type PurchaseStatus = 'draft' | 'sent' | 'confirmed'
export type Mode = 'guided' | 'challenge' | 'technical'
export type QuoteStatus = 'draft' | 'sent' | 'approval' | 'approved' | 'confirmed'
export interface BusinessState {
  role: Role; customer: string; product: string; quantity: number; unitPrice: number;
  discount: number; threshold: number; stock: number; reserved: number; delivered: number;
  replenished: number;
  /** Delivered quantity at the first receipt; absent until first receipt (or in legacy snapshots). */
  deliveredBeforeReceipt?: number; quoteStatus: QuoteStatus; invoiceStatus: 'none' | 'draft' | 'posted' | 'paid';
  invoiceQuantity: number; invoiceTotal: number; payment: number; currency: string;
  notes: string[]; history: HistoryEvent[];
  /** Optional, atomic CRM module snapshot; absent on existing lessons. */
  crmStage?: CrmStage; crmQuotationCreated?: boolean;
  /** Optional, atomic purchase RFQ/order snapshot; absent on legacy direct-receipt lessons. */
  purchaseStatus?: PurchaseStatus; purchaseSupplier?: string; purchaseQuantity?: number; purchaseUnitPrice?: number;
}
export interface HistoryEvent { action: string; role: Role; message: string }
export type Action =
 | {type:'role'; role:Role}
 | {type:'qualifyOpportunity'} | {type:'createQuotationFromOpportunity'} | {type:'markOpportunityWon'}
 | {type:'editPurchase'; supplier?:string; quantity?:number; unitPrice?:number}
 | {type:'sendRfq'} | {type:'confirmPurchase'}
 | {type:'editQuote'; customer?:string; quantity?:number; unitPrice?:number; discount?:number}
 | {type:'sendQuote'} | {type:'confirmQuote'} | {type:'approveDiscount'}
 | {type:'reserveStock'} | {type:'deliverStock'; quantity:number}
 | {type:'replenish'; quantity:number} | {type:'createInvoice'}
 | {type:'postInvoice'} | {type:'registerPayment'; amount:number}
export interface Criterion { id:string; label:string; field:keyof BusinessState; op:'eq'|'gte'|'lte'|'includes'; value:string|number|boolean }
export interface CheckResult { id:string; label:string; passed:boolean; expected:string; actual:string }
export interface Lesson {
 id:string; revision:number; platform:Platform; productVersion:string; edition:string; title:string; module:string;
 level:'Beginner'|'Intermediate'; minutes:number; role:Role; prerequisites:string[]; businessContext:string; ticket:string;
 section?:LessonSection; steps?:string[];
 objective:string; seed:BusinessState; actions:Action['type'][]; criteria:Criterion[]; hints:string[]; solution:string[];
 sources:{title:string;url:string;note:string}[]; verification:'simulation'|'documentation-checked'|'real-tested';
 assumptions:string[]; technical?:boolean; recap:string; vocabulary?:{term:string;meaning:string}[];
}
export interface ActionResult { state:BusinessState; ok:boolean; message:string }
export interface ProgressRecord { lessonId:string; revision:number; mode:Mode; state:BusinessState; completed:boolean; hintsUsed:number; solutionRevealed:boolean; updatedAt:number }
export interface ProgressData { version:1; records:ProgressRecord[] }
