export type SfLanguage = 'en'|'fr'
export type SfText = Record<SfLanguage,string>
export const sfText=(en:string,fr:string):SfText=>({en,fr})
export const salesforceMissions = [
 {id:'sf-lead-conversion',module:sfText('Lead management','Gestion des pistes'),title:sfText('Qualify and convert a lead','Qualifier et convertir une piste'),minutes:7,
 request:sfText('Atlas Workspaces requested a demonstration. Confirm the prospect’s needs and convert the qualified lead into linked CRM records.','Atlas Workspaces souhaite une démonstration. Confirmez les besoins de la piste qualifiée et convertissez-la en fiches CRM liées.'),
 steps:[sfText('Open Leads and the Atlas Workspaces prospect.','Ouvrez Pistes puis la fiche Atlas Workspaces.'),sfText('Log the discovery call and mark the lead Qualified.','Consignez l’appel de découverte et qualifiez la piste.'),sfText('Convert the lead with a descriptive opportunity name. Check the Account, Contact and Opportunity links.','Convertissez la piste en nommant l’opportunité. Vérifiez les liens Compte, Contact et Opportunité.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/create-and-convert-leads-lightning'},
 {id:'sf-opportunity-proposal',module:sfText('Opportunity pipeline','Pipeline des opportunités'),title:sfText('Build a sales proposal','Préparer une proposition commerciale'),minutes:8,
 request:sfText('Atlas needs 12 ergonomic chairs at €250 each. Create a €3,000 opportunity proposal and progress the deal to Proposal/Price Quote.','Atlas a besoin de 12 chaises ergonomiques à 250 € chacune. Préparez une proposition de 3 000 € et passez l’affaire en Proposition/Devis.'),
 steps:[sfText('Open Opportunities and select the converted deal.','Ouvrez Opportunités et sélectionnez l’affaire convertie.'),sfText('Use Related Products to add 12 chairs from the price book.','Ajoutez 12 chaises via Produits associés dans le catalogue.'),sfText('Advance through Needs Analysis to Proposal/Price Quote using the Path.','Passez de l’Analyse des besoins à Proposition/Devis via le parcours.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/work-your-opportunities'},
 {id:'sf-close-won',module:sfText('Sales execution','Exécution commerciale'),title:sfText('Close a confirmed deal','Clôturer une affaire confirmée'),minutes:8,
 request:sfText('The customer has verbally accepted the €3,000 offer. Confirm the decision maker, record acceptance, and close the deal as won.','Le client a accepté oralement l’offre de 3 000 €. Confirmez le décideur, consignez son accord et clôturez l’affaire gagnée.'),
 steps:[sfText('Open the existing opportunity in Proposal/Price Quote.','Ouvrez l’opportunité existante en Proposition/Devis.'),sfText('Add the linked contact as Decision Maker and log customer acceptance.','Ajoutez le contact lié comme Décideur et consignez l’accord du client.'),sfText('Advance to Negotiation/Review, then Closed Won. Verify the pipeline outcome.','Passez en Négociation/Révision, puis Affaire gagnée. Vérifiez le résultat du pipeline.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/work-your-opportunities'},
 {id:'sf-integrated',module:sfText('Integrated assessment','Évaluation intégrée'),title:sfText('From first contact to closed sale','Du premier contact à la vente gagnée'),minutes:12,
 request:sfText('Manage Atlas from its first contact to a €3,000 confirmed sale. Create linked CRM records, build the proposal, evidence acceptance and close the deal.','Gérez Atlas depuis le premier contact jusqu’à une vente confirmée de 3 000 €. Créez les fiches liées, préparez la proposition, consignez l’accord et clôturez l’affaire.'),
 steps:[sfText('Qualify and convert the lead, preserving its linked records.','Qualifiez et convertissez la piste en conservant les fiches liées.'),sfText('Prepare the opportunity with 12 chairs and advance through the proposal.','Préparez l’opportunité avec 12 chaises et passez par la proposition.'),sfText('Record the decision maker and acceptance. Close the opportunity as won, then check the full outcome.','Consignez le décideur et l’accord. Clôturez l’opportunité gagnée et vérifiez le résultat complet.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/leads_opportunities_lightning_experience/work-your-opportunities'},
] as const
export const salesforceCoding = [
 {id:'sf-soql-pipeline',title:sfText('SOQL · Find active proposals','SOQL · Trouver les propositions actives'),module:sfText('Query Editor','Éditeur de requête'),minutes:5,
 request:sfText('The sales manager needs only opportunities in Proposal/Price Quote. Return Name and Amount from Opportunity, filtering StageName.','Le responsable veut les opportunités en Proposition/Devis uniquement. Retournez Name et Amount de Opportunity, en filtrant StageName.'),
 starter:"SELECT Name, Amount FROM Opportunity",solution:"SELECT Name, Amount FROM Opportunity WHERE StageName = 'Proposal/Price Quote'",
 steps:[sfText('Use SELECT with API field names, FROM Opportunity, then WHERE.','Utilisez SELECT avec les noms API, FROM Opportunity puis WHERE.'),sfText('Filter StageName to the exact stored value (English API picklist value).','Filtrez StageName sur la valeur stockée exacte (valeur API anglaise).'),sfText('Run the query and inspect matching record rows.','Exécutez la requête et inspectez les lignes correspondantes.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/apex_database/apex_database_soql'},
 {id:'sf-apex-discount',title:sfText('Apex · Discount review rule','Apex · Règle de remise'),module:sfText('Apex method','Méthode Apex'),minutes:6,
 request:sfText('A custom sales rule requires manager review for discounts strictly above 15%. Return a Boolean from the method. A discount of exactly 15% must not require review.','Une règle commerciale personnalisée exige une validation au-delà de 15 %. Retournez un Boolean depuis la méthode. Une remise de 15 % exactement ne doit pas exiger de validation.'),
 starter:"public static Boolean needsReview(Decimal discount) {\n    return discount >= 10;\n}",solution:"public static Boolean needsReview(Decimal discount) {\n    return discount > 15;\n}",
 steps:[sfText('Edit only the Boolean comparison in the Apex method.','Modifiez uniquement la comparaison booléenne de la méthode Apex.'),sfText('Run the boundary cases 0, 15, 15.01 and 20.','Testez les cas limites 0, 15, 15,01 et 20.'),sfText('Review the simulated approval result; no Salesforce org is connected.','Consultez la validation simulée ; aucune organisation Salesforce n’est connectée.')],
 source:'https://trailhead.salesforce.com/content/learn/modules/apex_basics_dotnet'}
] as const
export const salesforceFunctionalIds:readonly string[]=salesforceMissions.map(m=>m.id)
export const salesforceCodingIds:readonly string[]=salesforceCoding.map(m=>m.id)
export const salesforceExerciseIds:readonly string[]=[...salesforceFunctionalIds,...salesforceCodingIds]
export type SfMissionId=typeof salesforceMissions[number]['id']
export type SfCodingId=typeof salesforceCoding[number]['id']
