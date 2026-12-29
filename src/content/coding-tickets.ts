/**
 * Coding tickets are fictional, isolated practice cases, not Odoo modules.
 * Fixed expected outcomes are independent of learner code; the worker runs
 * the learner's actual Python function against every input.
 */
export type LocalText = {en:string;fr:string}
export type CodingPrimitive = string | number | boolean
export type CodingTicketId = 'sales-discount'|'crm-required'|'purchase-minimum'|'inventory-low-stock'|'accounting-overdue'
export type CodingModule = 'Sales'|'CRM'|'Purchase'|'Inventory'|'Accounting'
export interface CodingCase {
  id:string
  label:LocalText
  inputs:CodingPrimitive[]
  expected:boolean
}
export interface CodingTicket {
  id:CodingTicketId
  module:CodingModule
  moduleLabel:LocalText
  title:LocalText
  brief:LocalText
  description:LocalText
  steps:LocalText[]
  hint:LocalText
  explanation:LocalText
  reference:{title:string;url:string}
  starterCode:string
  solutionCode:string
  functionName:string
  parameters:string[]
  cases:CodingCase[]
  reproduceCaseId:string
  outcomeLabels:{true:LocalText;false:LocalText}
  action:LocalText
  recordTitle:LocalText
  initialStatus:LocalText
  parameterLabels:LocalText[]
}
const l=(en:string,fr:string):LocalText=>({en,fr})
const c=(id:string,en:string,fr:string,inputs:CodingPrimitive[],expected:boolean):CodingCase=>({id,label:l(en,fr),inputs,expected})
const steps:LocalText[]=[
  l('Run the faulty rule on the highlighted business case and inspect the record.','Exécutez la règle défectueuse sur le cas indiqué et inspectez le document.'),
  l('Reset the isolated record, then edit the Python function.','Réinitialisez le document isolé, puis modifiez la fonction Python.'),
  l('Run all tests. A correct rule must handle both allowed and blocked or negative cases.','Exécutez tous les tests. Une règle correcte doit traiter les cas autorisés et les cas bloqués ou négatifs.'),
  l('Deploy the tested rule to this simulation and retry the business action.','Déployez la règle testée dans cette simulation et réessayez l’action métier.')
]
export const codingTickets: CodingTicket[] = [
  {
    id:'sales-discount',module:'Sales',moduleLabel:l('Sales','Ventes'),
    action:l("Confirm quotation","Confirmer le devis"),recordTitle:l("Quotation SO-TECH-01","Devis SO-TECH-01"),initialStatus:l("Quotation","Devis"),
    parameterLabels:[l("Discount (%)","Remise (%)"),l("Role","Rôle"),l("Threshold (%)","Seuil (%)")],
    title:l('Control quotation discounts','Contrôler les remises des devis'),
    brief:l('A salesperson confirmed a ten-chair quotation with a 50% discount. Fix the confirmation rule: a salesperson may confirm up to and including 20%; a manager may confirm above that limit.','Un commercial a confirmé un devis de dix chaises avec une remise de 50 %. Corrigez la règle : un commercial peut confirmer jusqu’à 20 % inclus ; un responsable peut confirmer au-delà.'),
    description:l('Return True if the current role can confirm this quotation. This example uses a separate fictional 20% training policy, not the functional capstone’s 10% approval workflow.','Renvoyez True si le rôle courant peut confirmer ce devis. Cet exemple utilise une règle pédagogique fictive de 20 %, distincte du circuit d’approbation à 10 % de l’évaluation fonctionnelle.'),
    steps,hint:l('Compare discount <= threshold, then use or to allow the manager exception.','Comparez discount <= threshold, puis utilisez or pour autoriser l’exception du responsable.'),
    explanation:l('In a real Odoo module, inherit the sale model and keep its normal confirmation behavior via super() after enforcing your permission rule. Here a restricted Python function controls an isolated simulated record, not the ORM.','Dans un vrai module Odoo, héritez du modèle de vente et conservez son comportement normal de confirmation via super() après la vérification de la règle. Ici, une fonction Python restreinte contrôle un document simulé isolé et non l’ORM.'),
    reference:{title:'Odoo 20 · Inheritance',url:'https://www.odoo.com/documentation/20.0/developer/tutorials/getting_started/13_inheritance.html'},
    functionName:'can_confirm',parameters:['discount','role','threshold'],
    starterCode:'def can_confirm(discount, role, threshold):\n    # TODO: enforce the discount limit and role.\n    return True\n',
    solutionCode:'def can_confirm(discount, role, threshold):\n    return discount <= threshold or role == "manager"\n',
    cases:[
      c('standard','10% · salesperson','10 % · commercial',[10,'salesperson',20],true),
      c('boundary','20% · exactly at the limit','20 % · à la limite',[20,'salesperson',20],true),
      c('excess-salesperson','50% · salesperson','50 % · commercial',[50,'salesperson',20],false),
      c('manager-exception','50% · manager','50 % · responsable',[50,'manager',20],true),
      c('zero','No discount','Sans remise',[0,'salesperson',20],true),
      c('alternate-threshold','21% · changed limit of 15%','21 % · limite modifiée à 15 %',[21,'salesperson',15],false),
      c('alternate-boundary','15% · changed limit of 15%','15 % · limite modifiée à 15 %',[15,'salesperson',15],true)
    ],reproduceCaseId:'excess-salesperson',outcomeLabels:{true:l('Confirmed','Confirmé'),false:l('Blocked','Bloqué')}
  },
  {
    id:'crm-required',module:'CRM',moduleLabel:l('CRM','CRM'),
    action:l("Create opportunity","Créer l’opportunité"),recordTitle:l("CRM opportunity OP-TECH-01","Opportunité CRM OP-TECH-01"),initialStatus:l("Draft opportunity","Brouillon"),
    parameterLabels:[l("Customer name","Nom du client"),l("Email","E-mail")],
    title:l('Require opportunity contact details','Exiger les coordonnées de l’opportunité'),
    brief:l('A sales opportunity was created with no email address. Require both a customer name and an email address before saving an opportunity.','Une opportunité commerciale a été créée sans adresse e-mail. Exigez le nom du client et une adresse e-mail avant l’enregistrement.'),
    description:l('Return True only when both provided strings are non-empty. This lesson checks required values, not email syntax or identity.','Renvoyez True uniquement lorsque les deux chaînes fournies ne sont pas vides. L’exercice vérifie les champs obligatoires, pas la syntaxe de l’adresse ou l’identité.'),
    steps,hint:l('Use name != "" and email != "". Both conditions must hold.','Utilisez name != "" et email != "". Les deux conditions doivent être vraies.'),
    explanation:l('A real Odoo implementation can use required fields or a model constraint. This sandbox evaluates a boolean rule before simulating record creation.','Une vraie implémentation Odoo peut utiliser des champs obligatoires ou une contrainte du modèle. Ce bac à sable évalue une règle booléenne avant de simuler la création du document.'),
    reference:{title:'Odoo 20 · Constraints',url:'https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/10_constraints.html'},
    functionName:'can_create',parameters:['name','email'],
    starterCode:'def can_create(name, email):\n    # TODO: require both fields.\n    return name != ""\n',
    solutionCode:'def can_create(name, email):\n    return name != "" and email != ""\n',
    cases:[
      c('complete','Name and email','Nom et e-mail',['Atlas Studio','buyer@example.invalid'],true),
      c('missing-email','Email missing','E-mail manquant',['Atlas Studio',''],false),
      c('missing-name','Name missing','Nom manquant',['','buyer@example.invalid'],false),
      c('both-missing','Both fields missing','Deux champs manquants',['',''],false),
      c('other-customer','Another complete contact','Autre contact complet',['Cedar Office','hello@example.invalid'],true)
    ],reproduceCaseId:'missing-email',outcomeLabels:{true:l('Created','Créée'),false:l('Blocked','Bloquée')}
  },
  {
    id:'purchase-minimum',module:'Purchase',moduleLabel:l('Purchase','Achats'),
    action:l("Confirm purchase order","Confirmer la commande fournisseur"),recordTitle:l("Purchase order PO-TECH-01","Commande fournisseur PO-TECH-01"),initialStatus:l("RFQ","Demande de prix"),
    parameterLabels:[l("Order quantity","Quantité commandée"),l("Supplier minimum","Minimum fournisseur")],
    title:l('Enforce a supplier minimum quantity','Appliquer la quantité minimale fournisseur'),
    brief:l('A purchase order of four chairs was confirmed even though the supplier requires ten. Stop undersized orders while accepting the exact minimum and larger orders.','Une commande fournisseur de quatre chaises a été confirmée alors que le minimum est de dix. Bloquez les commandes trop petites, acceptez le seuil exact et les quantités supérieures.'),
    description:l('Return True when the ordered quantity is at least the supplier minimum.','Renvoyez True lorsque la quantité commandée est supérieure ou égale au minimum du fournisseur.'),
    steps,hint:l('Use >= instead of > so the exact minimum is allowed.','Utilisez >= plutôt que > pour accepter le seuil exact.'),
    explanation:l('A model constraint or overridden confirmation method can enforce a contractual supplier minimum in a real module. These are custom rules, not claims about standard Odoo behavior.','Une contrainte du modèle ou une surcharge de la confirmation peut imposer un minimum contractuel dans un vrai module. Ce sont des règles personnalisées, pas une affirmation sur le fonctionnement standard d’Odoo.'),
    reference:{title:'Odoo 20 · Constraints',url:'https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/10_constraints.html'},
    functionName:'can_order',parameters:['quantity','minimum'],
    starterCode:'def can_order(quantity, minimum):\n    # TODO: use the supplier minimum.\n    return quantity > 0\n',
    solutionCode:'def can_order(quantity, minimum):\n    return quantity >= minimum\n',
    cases:[
      c('undersized','4 units · minimum 10','4 unités · minimum 10',[4,10],false),
      c('boundary','10 units · minimum 10','10 unités · minimum 10',[10,10],true),
      c('above','15 units · minimum 10','15 unités · minimum 10',[15,10],true),
      c('zero','0 units','0 unité',[0,10],false),
      c('alternate','5 units · minimum 5','5 unités · minimum 5',[5,5],true),
      c('alternate-below','9 units · minimum 12','9 unités · minimum 12',[9,12],false)
    ],reproduceCaseId:'undersized',outcomeLabels:{true:l('Confirmed','Confirmée'),false:l('Blocked','Bloquée')}
  },
  {
    id:'inventory-low-stock',module:'Inventory',moduleLabel:l('Inventory','Inventaire'),
    action:l("Recompute stock indicator","Recalculer l’indicateur de stock"),recordTitle:l("Product: Office Chair","Produit : Chaise de bureau"),initialStatus:l("Not computed","Non calculé"),
    parameterLabels:[l("On hand","En stock"),l("Reserved","Réservées"),l("Minimum free stock","Stock libre minimum")],
    title:l('Compute a low-stock warning','Calculer une alerte de stock bas'),
    brief:l('There are 30 chairs on hand, but 24 are reserved. With a minimum free stock of ten, the product should show a warning. The faulty rule ignores reservations.','Il reste 30 chaises en stock, mais 24 sont réservées. Avec un stock libre minimum de dix, le produit doit afficher une alerte. La règle défectueuse ignore les réservations.'),
    description:l('Calculate the free stock as on_hand minus reserved, then return True when free stock is strictly below minimum. At the exact minimum, no warning is necessary.','Calculez le stock libre : on_hand moins reserved, puis renvoyez True lorsque ce stock est strictement inférieur à minimum. Au seuil exact, aucune alerte n’est nécessaire.'),
    steps,hint:l('free_stock = on_hand - reserved; compare free_stock < minimum.','free_stock = on_hand - reserved ; comparez free_stock < minimum.'),
    explanation:l('Computed fields in Odoo depend on model data and should be recomputed when dependencies change. This isolated exercise illustrates the calculation and visible status, without an ORM or automatic reorder.','Dans Odoo, les champs calculés dépendent des données du modèle et doivent être recalculés quand elles changent. Cet exercice isolé illustre le calcul et le statut visible, sans ORM ni réapprovisionnement automatique.'),
    reference:{title:'Odoo 20 · Computed fields and onchange',url:'https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/08_compute_onchange.html'},
    functionName:'is_low_stock',parameters:['on_hand','reserved','minimum'],
    starterCode:'def is_low_stock(on_hand, reserved, minimum):\n    # TODO: account for reserved inventory.\n    return on_hand < minimum\n',
    solutionCode:'def is_low_stock(on_hand, reserved, minimum):\n    free_stock = on_hand - reserved\n    return free_stock < minimum\n',
    cases:[
      c('reserved-low','30 on hand · 24 reserved · min. 10','30 en stock · 24 réservées · min. 10',[30,24,10],true),
      c('boundary','30 on hand · 20 reserved · min. 10','30 en stock · 20 réservées · min. 10',[30,20,10],false),
      c('healthy','30 on hand · 5 reserved · min. 10','30 en stock · 5 réservées · min. 10',[30,5,10],false),
      c('empty','No available stock','Aucun stock disponible',[0,0,5],true),
      c('low-gross','5 on hand · 0 reserved · min. 10','5 en stock · 0 réservée · min. 10',[5,0,10],true),
      c('alternate','12 on hand · 3 reserved · min. 8','12 en stock · 3 réservées · min. 8',[12,3,8],false)
    ],reproduceCaseId:'reserved-low',outcomeLabels:{true:l('Low stock','Stock bas'),false:l('Stock sufficient','Stock suffisant')}
  },
  {
    id:'accounting-overdue',module:'Accounting',moduleLabel:l('Accounting','Comptabilité'),
    action:l("Recompute invoice indicator","Recalculer l’indicateur de facture"),recordTitle:l("Invoice INV-TECH-01","Facture INV-TECH-01"),initialStatus:l("Not computed","Non calculé"),
    parameterLabels:[l("Days late","Jours de retard"),l("Paid","Réglée")],
    title:l('Flag unpaid overdue invoices','Signaler les factures impayées en retard'),
    brief:l('A paid invoice is still marked overdue because the current rule checks the due date but ignores payment status. Only unpaid invoices with a due date in the past should be flagged.','Une facture réglée reste signalée en retard, car la règle vérifie l’échéance mais ignore le paiement. Seules les factures impayées dont l’échéance est dépassée doivent être signalées.'),
    description:l('Return True when days_late > 0 and the invoice is not paid. A due date today (0 days late) is not overdue. Negative days mean the due date is in the future.','Renvoyez True lorsque days_late > 0 et que la facture n’est pas réglée. Une échéance aujourd’hui (0 jour de retard) n’est pas dépassée. Un nombre de jours négatif signifie une échéance future.'),
    steps,hint:l('Use days_late > 0 and not paid.','Utilisez days_late > 0 and not paid.'),
    explanation:l('Computed flags can help information display but must not rewrite posted accounting records. This sandbox only changes a simulated indicator; it never posts or pays an invoice.','Les indicateurs calculés peuvent faciliter l’affichage, mais ne doivent pas réécrire des écritures comptables validées. Ce bac à sable modifie uniquement un indicateur simulé : il ne valide ni ne règle une facture.'),
    reference:{title:'Odoo 20 · Computed fields and onchange',url:'https://www.odoo.com/documentation/20.0/developer/tutorials/server_framework_101/08_compute_onchange.html'},
    functionName:'is_overdue',parameters:['days_late','paid'],
    starterCode:'def is_overdue(days_late, paid):\n    # TODO: consider payment status.\n    return days_late > 0\n',
    solutionCode:'def is_overdue(days_late, paid):\n    return days_late > 0 and not paid\n',
    cases:[
      c('paid-past','Paid · 7 days after due date','Réglée · échéance dépassée de 7 jours',[7,true],false),
      c('unpaid-past','Unpaid · 7 days overdue','Impayée · 7 jours de retard',[7,false],true),
      c('due-today','Unpaid · due today','Impayée · échéance aujourd’hui',[0,false],false),
      c('future','Unpaid · due in 5 days','Impayée · échéance dans 5 jours',[-5,false],false),
      c('paid-today','Paid · due today','Réglée · échéance aujourd’hui',[0,true],false)
    ],reproduceCaseId:'paid-past',outcomeLabels:{true:l('Overdue','En retard'),false:l('No overdue flag','Aucune alerte de retard')}
  }
]
export function getCodingTicket(id:string):CodingTicket | undefined {
  return codingTickets.find(ticket=>ticket.id===id)
}

/**
 * Select only built-in fixtures. No free-form input, signature, or expected
 * value is accepted from the caller. The worker repeats this validation.
 */
export function codingCases(ticketId:unknown,caseIds?:unknown):{ticket:CodingTicket;cases:CodingCase[]} | undefined {
  if(typeof ticketId!=='string')return
  const ticket=getCodingTicket(ticketId)
  if(!ticket)return
  if(caseIds===undefined)return {ticket,cases:ticket.cases}
  if(!Array.isArray(caseIds)||!caseIds.length||caseIds.length>ticket.cases.length||new Set(caseIds).size!==caseIds.length)return
  if(caseIds.some(id=>typeof id!=='string'||!ticket.cases.some(c=>c.id===id)))return
  return {ticket,cases:caseIds.map(id=>ticket.cases.find(c=>c.id===id)!)}
}

