export type PortalLanguage = 'en' | 'fr'
export type PortalView = 'home' | 'platforms' | 'progress' | 'guide' | 'odoo' | 'sap' | 'salesforce' | 'premium'
export type Translation = { en: string; fr: string }
export type GuideScene = {
  layout: 'home' | 'preferences' | 'progress' | 'tracks' | 'workspace' | 'record' | 'coding' | 'versions' | 'vendor'
  vendor?: 'sap' | 'salesforce'
  area: Translation
  target: Translation
  message: Translation
  title?: Translation
  actions?: Translation[]
  fields?: [Translation, Translation][]
  focus?: 'navigation' | 'action' | 'coach' | 'record'
  recordId?: string
  stages?: Translation[]
  activeStage?: number
  table?: { columns: Translation[]; rows: Translation[][] }
  role?: Translation
  detail?: Translation
}
export type GuideBrick = {
  id: string
  title: Translation
  description: Translation
  steps: Translation[]
  destination?: PortalView
  scene: GuideScene
}
type GuideGroup = { id: string; title: Translation; intro: Translation; bricks: GuideBrick[] }

// Extend this registry as new interfaces and exercises ship.
// Guides describe only capabilities that exist today.
const t = (en: string, fr: string): Translation => ({ en, fr })
export const guideGroups: GuideGroup[] = [
  {
    id: 'getting-started',
    title: t('Start here', 'Pour commencer'),
    intro: t('Get comfortable with the learning portal.', 'Familiarisez-vous avec le portail de formation.'),
    bricks: [
      {
        id: 'choose-platform',
        scene: {layout:'home',area:t('Learning portal','Portail de formation'),target:t('Start learning','Commencer à apprendre'),message:t('Start here to choose the functional or coding learning path.','Commencez ici pour choisir le parcours fonctionnel ou le parcours de développement.'),focus:'action'},
        title: t('Choose your ERP', 'Choisir son ERP'),
        description: t('Each platform has its own learning area, interface and exercises. Odoo, SAP and Salesforce are available.', 'Chaque plateforme possède son espace, son interface et ses exercices. Odoo, SAP et Salesforce sont disponibles.'),
        steps: [
          t('Press Start learning, then choose a platform.', 'Appuyez sur Commencer à apprendre, puis choisissez une plateforme.'),
          t('Open a module heading to reveal its missions. Expand or collapse all modules, or search by mission name.', 'Dépliez un titre de module pour voir ses missions. Dépliez ou repliez tout, ou recherchez une mission par son nom.'),
          t('Choose functional practice or coding in the selected platform.', 'Choisissez la pratique fonctionnelle ou le développement dans la plateforme sélectionnée.')
        ],
        destination: 'platforms'
      },
      {
        id: 'preferences',
        scene: {layout:'preferences',area:t('Portal header','En-tête du portail'),target:t('Language · Theme','Langue · Thème'),message:t('Switch English / French or light / dark at any time. Your choice is saved locally.','Changez la langue ou le thème à tout moment. Vos préférences sont enregistrées localement.'),focus:'navigation'},
        title: t('Language and theme', 'Langue et thème'),
        description: t('Choose how the learning interface looks and reads.', 'Personnalisez l’apparence et la langue de l’interface.'),
        steps: [
          t('Use the language selector in the header to switch between English and French.', 'Utilisez le sélecteur de langue dans l’en-tête pour choisir le français ou l’anglais.'),
          t('Press the sun or moon button to change the theme.', 'Appuyez sur le soleil ou la lune pour changer de thème.'),
          t('Your preferences are stored in this browser.', 'Vos préférences sont conservées dans ce navigateur.')
        ]
      },
      {
        id: 'progress-data',
        scene: {layout:'progress',area:t('My progress','Ma progression'),target:t('Export progress','Exporter la progression'),message:t('Review completed lessons here. Export a local backup before changing devices.','Consultez les missions terminées ici. Exportez une sauvegarde avant de changer d’appareil.'),focus:'action'},
        title: t('Progress and backups', 'Progression et sauvegardes'),
        description: t('Your learning history is separate from your practice workspace.', 'Votre historique de formation est distinct de votre espace de pratique.'),
        steps: [
          t('Open My progress to review completed missions by module.', 'Ouvrez Ma progression pour consulter vos missions terminées par module.'),
          t('Use Export to save a JSON copy and Import to restore or merge a backup.', 'Utilisez Exporter pour sauvegarder une copie JSON et Importer pour restaurer ou fusionner une sauvegarde.'),
          t('Progress stays in this browser. A different device does not automatically receive it.', 'La progression reste dans ce navigateur. Elle n’est pas synchronisée automatiquement avec un autre appareil.')
        ],
        destination: 'progress'
      }
    ]
  },
  {
    id: 'practice',
    title: t('Inside a mission', 'Dans une mission'),
    intro: t('Understand the training loop before you begin.', 'Comprenez le déroulement d’une mission avant de commencer.'),
    bricks: [
      {
        id: 'request',
        scene: {layout:'record',area:t('Odoo · Mission','Odoo · Mission'),title:t('Quotation','Devis'),target:t('Business request','Énoncé métier'),message:t('Read the bold request first. Guided practice gives numbered steps; challenges leave the approach to you.','Lisez d’abord l’énoncé en gras. Le mode guidé fournit les étapes numérotées ; le défi vous laisse choisir la méthode.'),actions:[t('Send by Email','Envoyer par e-mail'),t('Confirm','Confirmer')],recordId:'S00002',fields:[[t('Customer','Client'),t('Mosaic Offices','Mosaic Offices')],[t('Discount','Remise'),t('8%','8 %')]],table:{columns:[t('Product','Produit'),t('Quantity','Quantité'),t('Unit Price','Prix unitaire')],rows:[[t('Atlas Task Chair','Atlas Task Chair'),t('50','50'),t('€120','120 €')]]},detail:t('Prepare the quotation, send it for review.','Préparez le devis puis envoyez-le pour validation.'),focus:'coach'},
        title: t('Read the business request', 'Lire l’énoncé'),
        description: t('Each mission starts from a fictional business situation and a measurable objective.', 'Chaque mission débute par une situation professionnelle fictive et un objectif mesurable.'),
        steps: [
          t('Read the bold business request first, then the numbered guidance.', 'Lisez d’abord l’énoncé en gras, puis les étapes numérotées.'),
          t('Follow the instructions in guided practice or work independently in challenge mode.', 'Suivez les étapes en mode guidé ou travaillez en autonomie en mode défi.'),
          t('Hints and reference solutions are useful when stuck; try without them first.', 'Les indices et solutions de référence sont utiles en cas de blocage : essayez d’abord sans eux.')
        ]
      },
      {
        id: 'workspace',
        scene: {layout:'workspace',area:t('Odoo · Applications','Odoo · Applications'),target:t('Applications · ▦','Applications · ▦'),message:t('Open the app launcher here. Only the modules needed for a lesson are active.','Ouvrez le lanceur ici. Seuls les modules utiles pour la mission sont actifs.'),focus:'navigation'},
        title: t('Explore the Odoo workspace', 'Explorer l’espace Odoo'),
        description: t('The workspace reproduces essential Odoo patterns without the complexity of a full company installation.', 'L’espace reproduit les principaux repères d’Odoo sans la complexité d’une installation complète.'),
        steps: [
          t('Use the application launcher to open the modules available in the current mission.', 'Utilisez le lanceur pour ouvrir les modules disponibles dans la mission.'),
          t('Change the role when the request needs a manager, buyer, warehouse operator or accountant.', 'Changez de rôle lorsque la mission nécessite un responsable, un acheteur, un magasinier ou un comptable.'),
          t('Use the record status, related-document buttons and activity history to check the consequences of an action.', 'Utilisez le statut, les boutons des documents associés et l’historique pour vérifier les conséquences d’une action.')
        ],
        destination: 'odoo'
      },
      {
        id: 'evaluate',
        scene: {layout:'record',area:t('Odoo · Mission','Odoo · Mission'),title:t('Sales order','Commande client'),target:t('Check results','Vérifier les résultats'),message:t('Check the criteria against the current record. Correct unmet outcomes and check again.','Vérifiez les résultats réels selon les critères de la mission. Corrigez les points manquants et réessayez.'),actions:[t('Business record','Document métier')],recordId:'S00003',fields:[[t('Customer','Client'),t('Mosaic Offices','Mosaic Offices')],[t('Status','Statut'),t('Sales Order','Commande client')]],detail:t('Correct customer, amount and status.','Client, montant et statut corrects.'),focus:'action'},
        title: t('Check your work', 'Vérifier son travail'),
        description: t('Success means the required business outcomes are met, not simply that a particular button was clicked.', 'La réussite repose sur les résultats métier demandés, et non sur le simple clic d’un bouton.'),
        steps: [
          t('Use Check results to see which expected outcomes have been achieved.', 'Utilisez Vérifier les résultats pour voir les résultats atteints.'),
          t('Review unmet criteria, correct the records and check again.', 'Consultez les critères non atteints, corrigez les documents et vérifiez à nouveau.'),
          t('Reset mission restores the current exercise and mode without erasing your other missions.', 'Réinitialiser la mission restaure l’exercice et le mode actuels sans effacer vos autres missions.')
        ]
      },
      {
        id: 'technical',
        scene: {layout:'tracks',area:t('Odoo · Learning paths','Odoo · Parcours'),target:t('Open coding path','Ouvrir le parcours programmation'),message:t('Choose coding to reproduce a rule bug, edit a Python function and test its effect in the browser simulation.','Choisissez le développement pour reproduire un défaut métier, modifier une fonction Python et tester son effet dans la simulation.'),focus:'action'},
        title: t('Choose the coding path', 'Choisir le développement'),
        description: t('The technical learning path is separate from functional missions.', 'Le parcours de développement est indépendant des missions fonctionnelles.'),
        steps: [
          t('Choose Coding on the Odoo learning page.', 'Choisissez Développement sur la page de formation Odoo.'),
          t('Choose a ticket and work through its steps.', 'Choisissez un ticket et suivez ses étapes.'),
          t('Coding tickets execute a Python rule in an isolated local simulation, not on a real Odoo server or functional mission record.', 'Les tickets exécutent une règle Python dans une simulation locale isolée, jamais sur un serveur Odoo réel ni un document fonctionnel.')
        ]
      }
    ]
  },
  {
    id: 'odoo-modules',
    title: t('Odoo module guide', 'Guide des modules Odoo'),
    intro: t('Explore the distinct business responsibilities; then combine them.', 'Explorez les responsabilités de chaque module, puis combinez-les.'),
    bricks: [
      {
        id: 'crm',
        scene: {layout:'record',area:t('CRM · Pipeline','CRM · Pipeline'),title:t('Opportunity','Opportunité'),target:t('New Quotation','Nouveau devis'),message:t('Qualify the opportunity, then create its linked quotation. The link follows the same business record.','Qualifiez l’opportunité puis créez le devis associé. Le lien suit le même document métier.'),recordId:'Mosaic Offices — Atlas Task Chair',role:t('Salesperson','Commercial'),stages:[t('New','Nouveau'),t('Qualified','Qualifié'),t('Won','Gagné')],activeStage:1,fields:[[t('Customer','Client'),t('Mosaic Offices','Mosaic Offices')],[t('Product','Produit'),t('Atlas Task Chair','Atlas Task Chair')],[t('Stage','Étape'),t('Qualified','Qualifié')]],focus:'action'},
        title: t('CRM', 'CRM'),
        description: t('Follow opportunities through a sales pipeline.', 'Suivez les opportunités dans le pipeline commercial.'),
        steps: [t('Qualify an opportunity.', 'Qualifiez une opportunité.'), t('Create its linked quotation and track the opportunity’s status.', 'Créez le devis associé et suivez le statut de l’opportunité.')]
      },
      {
        id: 'sales',
        scene: {layout:'record',area:t('Sales · Quotations','Ventes · Devis'),title:t('Quotation','Devis'),target:t('Confirm','Confirmer'),message:t('Prepare quantities, prices and discounts. Send the quotation, obtain any required approval, then confirm.','Préparez quantités, prix et remises. Envoyez le devis, obtenez l’approbation requise puis confirmez.'),actions:[t('Send by Email','Envoyer par e-mail')],recordId:'S00003',role:t('Sales manager','Responsable des ventes'),stages:[t('Quotation','Devis'),t('Quotation Sent','Devis envoyé'),t('Sales Order','Commande client')],activeStage:1,fields:[[t('Customer','Client'),t('Mosaic Offices','Mosaic Offices')],[t('Discount','Remise'),t('12%','12 %')]],table:{columns:[t('Product','Produit'),t('Quantity','Quantité'),t('Unit Price','Prix unitaire'),t('Discount','Remise')],rows:[[t('Atlas Task Chair','Atlas Task Chair'),t('50','50'),t('€120','120 €'),t('12%','12 %')]]},focus:'action'},
        title: t('Sales', 'Ventes'),
        description: t('Turn customer requests into quotations and orders.', 'Transformez les demandes clients en devis et commandes.'),
        steps: [t('Prepare lines, quantities, prices and discounts.', 'Préparez les lignes, quantités, prix et remises.'), t('Send the quotation, obtain any required approval, and confirm the order.', 'Envoyez le devis, obtenez l’approbation requise et confirmez la commande.')]
      },
      {
        id: 'purchase',
        scene: {layout:'record',area:t('Purchase · Requests for Quotation','Achats · Demandes de prix'),title:t('Request for Quotation','Demande de prix'),target:t('Confirm Order','Confirmer la commande'),message:t('Enter supplier, quantity and unit price; send the request, then confirm the purchase order.','Saisissez le fournisseur, la quantité et le prix unitaire ; envoyez la demande puis confirmez la commande.'),actions:[t('Send by Email','Envoyer par e-mail')],recordId:'P00004',role:t('Purchase buyer','Acheteur'),stages:[t('RFQ','Demande de prix'),t('RFQ Sent','Demande de prix envoyée'),t('Purchase Order','Commande d’achat')],activeStage:1,fields:[[t('Vendor','Fournisseur'),t('Cedar Components','Cedar Components')],[t('Total','Total'),t('€1,600','1 600 €')]],table:{columns:[t('Product','Produit'),t('Quantity','Quantité'),t('Unit Price','Prix unitaire')],rows:[[t('Atlas Task Chair','Atlas Task Chair'),t('20','20'),t('€80','80 €')]]},focus:'action'},
        title: t('Purchase', 'Achats'),
        description: t('Acquire products from a supplier.', 'Approvisionnez l’entreprise auprès d’un fournisseur.'),
        steps: [t('Create a request for quotation with the correct supplier, quantity and unit price.', 'Créez une demande de prix avec le bon fournisseur, la quantité et le prix unitaire.'), t('Send the request and confirm the purchase order.', 'Envoyez la demande puis confirmez la commande d’achat.')]
      },
      {
        id: 'inventory',
        scene: {layout:'record',area:t('Inventory · Delivery Orders','Inventaire · Bons de livraison'),title:t('Delivery Order','Bon de livraison'),target:t('Reserve','Réserver'),message:t('Reserve stock before validating a delivery. Receive new stock and complete any remaining quantities.','Réservez le stock avant de valider la livraison. Réceptionnez le nouveau stock puis complétez les quantités restantes.'),actions:[t('Validate','Valider')],recordId:'WH/OUT/00005',role:t('Warehouse operator','Magasinier'),stages:[t('Waiting','En attente'),t('Ready','Prêt'),t('Done','Terminé')],activeStage:0,fields:[[t('On Hand','Stock disponible'),t('30','30')],[t('Reserved','Réservé'),t('0','0')]],table:{columns:[t('Product','Produit'),t('Demand','Demande'),t('Reserved','Réservé')],rows:[[t('Atlas Task Chair','Atlas Task Chair'),t('50','50'),t('0','0')]]},focus:'action'},
        title: t('Inventory', 'Inventaire'),
        description: t('Track physical stock movements, reservations, deliveries and receipts.', 'Suivez les mouvements physiques, réservations, livraisons et réceptions.'),
        steps: [t('Reserve available stock before delivering.', 'Réservez le stock disponible avant de livrer.'), t('Receive confirmed purchases; handle partial deliveries and backorders as needed.', 'Réceptionnez les achats confirmés ; traitez les livraisons partielles et les reliquats au besoin.')]
      },
      {
        id: 'accounting',
        scene: {layout:'record',area:t('Accounting · Invoices','Comptabilité · Factures'),title:t('Customer Invoice','Facture client'),target:t('Pay','Payer'),message:t('Post the customer invoice first, then register the simulated payment against it.','Comptabilisez la facture client puis enregistrez le règlement simulé sur cette facture.'),recordId:'INV/2026/00008',role:t('Accountant','Comptable'),stages:[t('Draft','Brouillon'),t('Posted','Comptabilisé')],activeStage:1,fields:[[t('Customer','Client'),t('Mosaic Offices','Mosaic Offices')],[t('Payment Status','Statut du paiement'),t('Not Paid','Non payé')],[t('Total','Total'),t('€5,280','5 280 €')]],focus:'action'},
        title: t('Accounting', 'Comptabilité'),
        description: t('Follow customer invoices and payments.', 'Suivez les factures clients et règlements.'),
        steps: [t('Create and post the customer invoice.', 'Créez et comptabilisez la facture client.'), t('Register the simulated payment for the correct posted invoice.', 'Enregistrez le règlement simulé de la bonne facture comptabilisée.')]
      },
      {
        id: 'contacts',
        scene:{layout:'record',area:t('Contacts · Mosaic Offices','Contacts · Mosaic Offices'),title:t('Related contact','Contact associé'),target:t('Save','Enregistrer'),message:t('Save the related contact from the company’s Contacts tab. Check that the new person stays linked to Mosaic Offices.','Enregistrez le contact depuis l’onglet Contacts de l’entreprise. Vérifiez qu’il reste associé à Mosaic Offices.'),focus:'action',recordId:'Lina Torres',fields:[[t('Parent Company','Société parente'),t('Mosaic Offices','Mosaic Offices')],[t('Name','Nom'),t('Lina Torres','Lina Torres')],[t('Contact Type','Type de contact'),t('Contact','Contact')],[t('Job Position','Poste'),t('Facilities Coordinator','Facilities Coordinator')],[t('Email','E-mail'),t('lina.torres@example.org','lina.torres@example.org')]],detail:t('Contacts → Add','Contacts → Ajouter')},
        title:t('Contacts','Contacts'),description:t('Create a person linked to an existing company.','Créez une personne associée à une entreprise existante.'),
        steps:[t('Open the Mosaic Offices company card and select Contacts → Add.','Ouvrez la fiche Mosaic Offices puis Contacts → Ajouter.'),t('Enter Lina Torres, Facilities Coordinator and lina.torres@example.org; save and check the company link.','Saisissez Lina Torres, Facilities Coordinator et lina.torres@example.org ; enregistrez puis vérifiez le lien avec l’entreprise.')]
      },
      {
        id: 'project',
        scene:{layout:'record',area:t('Project · Tasks','Projet · Tâches'),title:t('Project task','Tâche de projet'),target:t('Mark Done','Marquer terminée'),message:t('Complete Site survey first. Advance Install workstations through In Progress and Review; then mark it done.','Terminez d’abord Site survey. Faites passer Install workstations par En cours et Révision avant de la terminer.'),focus:'action',recordId:'Install workstations',stages:[t('To Do','À faire'),t('In Progress','En cours'),t('Review','Révision'),t('Done','Terminé')],activeStage:2,fields:[[t('Project','Projet'),t('Mosaic Offices fit-out','Mosaic Offices fit-out')],[t('Assignees','Assignataires'),t('Omar Idrissi','Omar Idrissi')],[t('Blocked by','Bloqué par'),t('Site survey','Site survey')]],detail:t('Site survey complete','Site survey terminée')},
        title:t('Project','Projet'),description:t('Create, assign and advance a dependent task.','Créez, assignez et faites avancer une tâche dépendante.'),
        steps:[t('Open the project card. Create the Install workstations task, assign Omar Idrissi and set Site survey as its predecessor.','Ouvrez le projet. Créez Install workstations, assignez Omar Idrissi et choisissez Site survey comme prédécesseur.'),t('Complete Site survey, advance the task through In Progress and Review, then mark it done.','Terminez Site survey, faites avancer la tâche par En cours et Révision puis terminez-la.')]
      },
      {
        id: 'capstone',
        scene: {layout:'record',area:t('Odoo · Final assessment','Odoo · Évaluation finale'),title:t('Integrated assessment','Évaluation intégrée'),target:t('Assessment criteria','Critères d’évaluation'),message:t('Read the business case and coordinate all five modules. Complete the final outcome checks without a fixed click sequence.','Lisez le cas métier et coordonnez les cinq modules. Validez les résultats finaux sans suite de clics imposée.'),actions:[t('Check results','Vérifier les résultats')],recordId:'S00010',fields:[[t('Customer','Client'),t('Riverside Labs','Riverside Labs')],[t('Sales order','Commande client'),t('Confirmed','Confirmée')],[t('Payment','Règlement'),t('Pending','En attente')]],detail:t('CRM · Sales · Purchase · Inventory · Accounting','CRM · Ventes · Achats · Inventaire · Comptabilité'),focus:'coach'},
        title: t('Integrated assessment', 'Évaluation intégrée'),
        description: t('Apply the five modules to one connected business case.', 'Appliquez les cinq modules à un même cas métier.'),
        steps: [t('Read the full business request before acting.', 'Lisez l’énoncé complet avant d’agir.'), t('Coordinate the sales, purchasing, warehouse and accounting work.', 'Coordonnez les opérations de vente, d’achat, de stock et de comptabilité.'), t('Use the final criteria to assess the whole business flow.', 'Utilisez les critères finaux pour évaluer l’ensemble du processus.')]
      }
    ]
  },
  {
    id: 'production',
    title: t('Production workflows', 'Flux de production'),
    intro: t('Connect components, work orders, inspection and equipment readiness.', 'Reliez composants, ordres de travail, contrôles et disponibilité des équipements.'),
    bricks: [
      {
        id:'manufacturing',
        title:t('Manufacturing','Production'),
        description:t('Reserve components and follow the manufacturing order into the shop floor.','Réservez les composants et suivez l’ordre de fabrication vers l’atelier.'),
        steps:[t('Save the bill of materials, set the order quantity and confirm the order.','Enregistrez la nomenclature, définissez la quantité puis confirmez l’ordre.'),t('Switch to Warehouse operator and use Check Availability. Return to the manufacturer to start and finish the work order. Produce when all gates are satisfied.','Passez au rôle Magasinier et vérifiez la disponibilité. Revenez à l’opérateur pour démarrer et terminer l’ordre de travail. Produisez lorsque les conditions sont remplies.')],
        scene:{layout:'record',area:t('Manufacturing · Manufacturing Orders','Production · Ordres de fabrication'),title:t('Manufacturing order','Ordre de fabrication'),recordId:'WH/MO/00013',target:t('Check Availability','Vérifier la disponibilité'),message:t('Reserve only the required components. Work orders use the same reserved stock; finished goods are posted on Produce.','Réservez uniquement les composants requis. Les ordres de travail utilisent ce stock ; les produits finis entrent en stock lors de Produire.'),actions:[t('Confirm','Confirmer'),t('Work Orders','Ordres de travail')],fields:[[t('Product','Produit'),t('Office Desk','Office Desk')],[t('Bill of Materials','Nomenclature'),t('2 desk panels + 4 hardware kits per desk','2 panneaux de bureau + 4 kits de quincaillerie par bureau')],[t('Role','Rôle'),t('Warehouse operator','Magasinier')]],table:{columns:[t('Component','Composant'),t('Per unit','Par unité'),t('Reserved','Réservé')],rows:[[t('Desk panel','Panneau de bureau'),t('2','2'),t('0','0')],[t('Hardware kit','Kit de quincaillerie'),t('4','4'),t('0','0')]]},focus:'action'}
      },
      {
        id:'quality',
        title:t('Quality','Qualité'),
        description:t('Record an inspection result, rework failed production and check again.','Enregistrez le résultat du contrôle, retouchez la production non conforme puis contrôlez à nouveau.'),
        steps:[t('Open the Quality Checks record as Quality inspector. Record Fail when the observed inspection is defective.','Ouvrez le contrôle qualité avec le rôle Contrôleur qualité. Enregistrez Échec si le contrôle constaté révèle un défaut.'),t('Return to Manufacturing as Manufacturer, select Rework, then reopen the inspection and record Pass once the fitting is secure.','Revenez en Production avec le rôle Opérateur, sélectionnez Retoucher puis rouvrez le contrôle et enregistrez Réussite une fois la fixation solide.')],
        scene:{layout:'record',area:t('Quality · Quality Checks','Qualité · Contrôles qualité'),title:t('Quality check','Contrôle qualité'),recordId:'QC/00014',target:t('Fail','Échec'),message:t('Record the observed loose fitting as Fail. Rework the order and inspect again before posting finished goods.','Enregistrez Échec pour la fixation desserrée observée. Retouchez l’ordre et contrôlez à nouveau avant l’entrée des produits finis.'),actions:[t('Pass','Réussite')],role:t('Quality inspector','Contrôleur qualité'),fields:[[t('Inspection','Contrôle'),t('Inspect fittings','Contrôle des fixations')],[t('Observed result','Résultat constaté'),t('Loose fitting','Fixation desserrée')]],focus:'action'}
      },
      {
        id:'maintenance',
        title:t('Maintenance','Maintenance'),
        description:t('Recover an unavailable work center before starting production.','Remettez en service un poste indisponible avant de démarrer la production.'),
        steps:[t('Open Maintenance Requests and create a corrective request for the faulty equipment.','Ouvrez les demandes de maintenance et créez une demande corrective pour l’équipement en panne.'),t('As Maintenance technician, start maintenance and mark repaired. Return to Manufacturing and verify the work center is ready.','En tant que technicien de maintenance, démarrez la maintenance puis marquez réparé. Revenez en Production et vérifiez la disponibilité.')],
        scene:{layout:'record',area:t('Maintenance · Maintenance Requests','Maintenance · Demandes de maintenance'),title:t('Corrective request','Demande corrective'),recordId:'MT/00015',target:t('Mark Repaired','Marquer réparé'),message:t('Start maintenance as technician, then mark repaired. The same equipment becomes ready for the work order.','Démarrez la maintenance en tant que technicien, puis marquez réparé. Le même équipement redevient disponible pour l’ordre de travail.'),actions:[t('Start Maintenance','Démarrer la maintenance')],role:t('Maintenance technician','Technicien de maintenance'),fields:[[t('Equipment','Équipement'),t('Desk assembly station','Poste de montage des bureaux')],[t('Status','Statut'),t('Under maintenance','En maintenance')]],focus:'action'}
      },
      {
        id:'production-capstone',
        title:t('Integrated production assessment','Évaluation intégrée de production'),
        description:t('Combine manufacturing, quality, maintenance and inventory in one business case.','Combinez production, qualité, maintenance et inventaire dans un même cas métier.'),
        steps:[t('Read the integrated business request and use the module launcher to move among the production records.','Lisez l’énoncé intégré et utilisez le lanceur pour naviguer entre les documents de production.'),t('Verify inventory movements and quality approval, then use Check results to assess the final outcomes.','Vérifiez les mouvements de stock et la validation qualité, puis utilisez Vérifier les résultats pour évaluer les résultats finaux.')],
        scene:{layout:'record',area:t('Odoo · Production assessment','Odoo · Évaluation de production'),title:t('Production order','Ordre de production'),recordId:'WH/MO/00016',target:t('Assessment criteria','Critères d’évaluation'),message:t('Coordinate the production apps and inspect the final stock ledger. Judge success by actual records and the outcome checks.','Coordonnez les applications de production, puis consultez le stock final. Évaluez la réussite d’après les documents et les résultats.'),actions:[t('Check results','Vérifier les résultats')],fields:[[t('Equipment','Équipement'),t('Ready','Prêt')],[t('Inspection','Contrôle'),t('Passed','Réussi')]],detail:t('Manufacturing · Quality · Maintenance · Inventory','Production · Qualité · Maintenance · Inventaire'),focus:'coach'}
      }
    ]
  },
  {
    id: 'coding',
    title: t('Inside a coding ticket', 'Dans un ticket de développement'),
    intro: t('Fix a small business rule and observe the simulated result.', 'Corrigez une règle métier et observez le résultat simulé.'),
    bricks: [
      {
        id: 'code-reproduce',
        title:t('Reproduce the issue','Reproduire le défaut'),
        description:t('Observe the defective behavior before editing.','Observez le comportement défectueux avant de modifier le code.'),
        steps:[t('Run the example that exposes the defect.','Exécutez l’exemple qui expose le défaut.'),t('Reset the ticket before editing.','Réinitialisez le ticket avant la modification.')],
        scene:{layout:'coding',area:t('Sales · Development','Ventes · Développement'),target:t('Confirm quotation','Confirmer le devis'),message:t('Confirm the quotation with the starter rule. Observe the wrong result, then reset the record.','Confirmez le devis avec la règle initiale. Observez le résultat erroné, puis réinitialisez.'),focus:'action'}
      },
      {
        id: 'code-test',
        title:t('Edit and test','Modifier et tester'),
        description:t('Write the rule and check the cases.','Écrivez la règle et vérifiez les cas.'),
        steps:[t('Edit the Python function.','Modifiez la fonction Python.'),t('Run the provided boundary cases.','Exécutez les cas limites proposés.')],
        scene:{layout:'coding',area:t('Sales · Development','Ventes · Développement'),target:t('Run tests','Exécuter les tests'),message:t('Edit only rules.py, then run the tests. Check expected and actual outputs before deploying.','Modifiez uniquement rules.py puis lancez les tests. Comparez les résultats attendus et obtenus avant de déployer.'),focus:'action'}
      },
      {
        id: 'code-deploy',
        title:t('Deploy and retest','Déployer et retester'),
        description:t('Observe the effect on a simulated business record.','Observez l’effet sur un document métier simulé.'),
        steps:[t('Deploy the tested rule within the simulation only.','Déployez la règle testée uniquement dans la simulation.'),t('Retry the action on the simulated business record.','Réessayez l’action sur le document métier simulé.')],
        scene:{layout:'coding',area:t('Sales · Development','Ventes · Développement'),target:t('Deploy to simulation','Déployer dans la simulation'),message:t('Deploy the passing rule. Retest the original and an opposite case on the ERP record; the change stays in the simulation.','Déployez la règle validée. Retestez le cas initial et un cas opposé sur le document ; tout reste dans la simulation.'),focus:'action'}
      }
    ]
  },
  {
    id:'versions',
    title:t('Odoo versions','Versions Odoo'),
    intro:t('Practise the shared workflows once, then explore documented differences.','Pratiquez les processus communs une fois, puis explorez les différences documentées.'),
    bricks:[
      {
        id:'version-selection',
        title:t('Select a version','Choisir une version'),
        description:t('The selected version controls the relevant exercises and documented interface differences.','La version sélectionnée détermine les exercices pertinents et les différences documentées de l’interface.'),
        steps:[t('Choose Odoo 17, 18, 19 or 20 on the learning paths or either catalog.','Choisissez Odoo 17, 18, 19 ou 20 dans les parcours ou l’un des catalogues.'),t('Open the version-specific practice panel. Complete the variant that matches your version.','Ouvrez le panneau des exercices par version. Réalisez la variante correspondante.'),t('Use the shared functional missions and coding tickets only once. Their progress is not duplicated.','Réalisez les missions et tickets communs une seule fois. Leur progression n’est pas dupliquée.')],
        scene:{layout:'versions',area:t('Odoo · Learning paths','Odoo · Parcours'),target:t('Odoo version','Version Odoo'),message:t('Switch versions to compare real changes. Shared missions keep the same progress, and the selected context is saved on this device.','Changez de version pour comparer les évolutions réelles. Le tronc commun conserve sa progression et la version reste sélectionnée.'),focus:'navigation'},
        destination:'odoo'
      }
    ]
  },
  {
    id:'sap-learning',
    title:t('SAP S/4HANA','SAP S/4HANA'),
    intro:t('Familiarise yourself with Fiori-style navigation and connected procurement records.','Familiarisez-vous avec la navigation de type Fiori et les documents d’achat liés.'),
    bricks:[
      {
        id:'sap-purchase-receipt',
        title:t('Purchase order and goods receipt','Commande d’achat et réception'),
        description:t('Use the SAP practice workspace to order stock, then post its receipt.','Utilisez l’espace SAP pour commander du stock, puis comptabiliser sa réception.'),
        steps:[t('Choose Functional, then open the purchase-order mission.','Choisissez Fonctionnel, puis la mission de commande d’achat.'),t('Create the order with the requested supplier, quantity and price.','Créez la commande avec le fournisseur, la quantité et le prix demandés.'),t('Open the goods-receipt app and post the correct quantity to stock.','Ouvrez l’application de réception et comptabilisez la quantité correcte.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · Procurement','Pratique SAP · Achats'),target:t('Manage Purchase Orders','Gérer les commandes fournisseur'),message:t('Open the document, complete its business fields and save. The goods receipt must reference the order.','Ouvrez le document, complétez ses champs métier et enregistrez. La réception se réfère à la commande.'),fields:[[t('Supplier','Fournisseur'),t('Northline','Northline')],[t('Order quantity','Quantité commandée'),t('40 units','40 unités')]],actions:[t('Goods receipt','Réception'),t('Stock overview','Aperçu du stock')]},destination:'sap'
      },
      {
        id:'sap-invoice',
        title:t('Three-way invoice match','Rapprochement de facture'),
        description:t('Compare the purchase order, posted receipt and supplier invoice before posting.','Comparez la commande, la réception comptabilisée et la facture fournisseur.'),
        steps:[t('Select the supplier-invoice mission and open its linked records.','Choisissez la mission de facture fournisseur et ouvrez les documents liés.'),t('Enter a quantity and amount consistent with the received order.','Saisissez une quantité et un montant cohérents avec la commande réceptionnée.'),t('Simulate the invoice, then post it if the matching checks pass.','Simulez la facture, puis comptabilisez-la si le rapprochement est correct.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · Supplier invoice','Pratique SAP · Facture fournisseur'),target:t('Simulate','Simuler'),message:t('Compare the order, receipt and invoice. Resolve differences before posting.','Comparez commande, réception et facture. Corrigez les écarts avant comptabilisation.'),fields:[[t('Purchase order','Commande'),t('Linked','Liée')],[t('Goods receipt','Réception'),t('Posted','Comptabilisée')],[t('Invoice status','Statut facture'),t('Draft','Brouillon')]],actions:[t('Post invoice','Comptabiliser')]},destination:'sap'
      },
      {
        id:'sap-delivery-exceptions',
        title:t('Partial receipt and supplier return','Réception partielle et retour fournisseur'),
        description:t('Distinguish the ordered quantity from the net accepted stock.','Distinguez la quantité commandée du stock net accepté.'),
        steps:[t('Post only the quantities actually received.','Comptabilisez uniquement les quantités réellement reçues.'),t('Check the order history and remaining quantity.','Vérifiez l’historique de commande et le reliquat.'),t('Record a supplier return and follow the replacement receipt.','Enregistrez un retour fournisseur et suivez la réception de remplacement.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · Goods receipt','Pratique SAP · Réception'),target:t('Goods receipt and return','Réception et retour'),message:t('A receipt adds to stock; a supplier return removes it. Reconcile the net received amount with the purchase order.','La réception ajoute au stock ; le retour fournisseur en retire. Rapprochez la quantité nette réceptionnée et la commande.'),fields:[[t('Ordered quantity','Quantité commandée'),t('40','40')],[t('Net received','Réception nette'),t('Check actual stock','Vérifier le stock réel')]],actions:[t('Stock overview','Aperçu du stock')]},destination:'sap'
      },
      {
        id:'sap-discrepancy',
        title:t('Invoice discrepancies','Écarts de facture'),
        description:t('Prevent a mismatched supplier invoice from being posted.','Empêchez la comptabilisation d’une facture fournisseur non conforme.'),
        steps:[t('Compare the order price, delivered quantity and invoice amount.','Comparez le prix de commande, la quantité livrée et le montant facturé.'),t('Simulate the invoice before posting.','Simulez la facture avant la comptabilisation.'),t('Resolve the discrepancy and simulate again; only a matching invoice can post in this training workflow.','Corrigez l’écart et simulez de nouveau ; seule une facture conforme peut être comptabilisée dans ce parcours.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · Invoice verification','Pratique SAP · Contrôle de facture'),target:t('Simulate','Simuler'),message:t('A mismatch is a reason to stop and check the supplier documents, not to force a posting.','Un écart exige de vérifier les documents fournisseur, pas de forcer la comptabilisation.'),fields:[[t('Order and receipt','Commande et réception'),t('Compare net values','Comparer les valeurs nettes')],[t('Posting','Comptabilisation'),t('Check first','Vérifier avant')]],actions:[t('Post invoice','Comptabiliser')]},destination:'sap'
      },
      {
        id:'sap-final',
        title:t('Final procurement assessment','Évaluation finale des achats'),
        description:t('Apply purchasing, deliveries, returns and invoice matching together.','Combinez achats, réceptions, retours et rapprochement de facture.'),
        steps:[t('Open the final assessment and read the business objectives.','Ouvrez l’évaluation finale et lisez les objectifs métier.'),t('Use the linked apps to handle delivery exceptions and settle the invoice discrepancy.','Utilisez les applications liées pour traiter les exceptions de réception et l’écart de facture.'),t('Review all criteria; a correct invoice alone is not sufficient.','Vérifiez tous les critères ; une facture correcte ne suffit pas.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · Final assessment','Pratique SAP · Évaluation finale'),target:t('Check results','Vérifier les résultats'),message:t('Follow the entire purchase-to-invoice process. Check the net stock, document history and matching supplier invoice.','Suivez tout le processus de la commande à la facture. Vérifiez le stock net, l’historique et la facture conforme.'),fields:[[t('Purchasing','Achats'),t('Order','Commande')],[t('Inventory','Stocks'),t('Net receipts','Réceptions nettes')],[t('Finance','Finance'),t('Matching invoice','Facture conforme')]]},destination:'sap'
      },
      {
        id:'sap-code',
        title:t('ABAP business rules','Règles métier ABAP'),
        description:t('Practise focused ABAP-style conditionals using a bounded local evaluator.','Pratiquez de petites conditions de style ABAP avec un évaluateur local limité.'),
        steps:[t('Choose Coding and open a rule ticket.','Choisissez Programmation et ouvrez un ticket de règle.'),t('Edit the short conditional and run its boundary tests.','Modifiez la condition et lancez les tests de valeurs limites.'),t('Apply the passing rule and inspect the simulated business decision.','Appliquez la règle validée et observez la décision métier simulée.')],
        scene:{layout:'vendor',vendor:'sap',area:t('SAP practice · ABAP','Pratique SAP · ABAP'),target:t('Run tests','Exécuter les tests'),message:t('Check expected and actual decisions before applying. This is restricted practice, not an ABAP server.','Comparez les décisions attendues et obtenues. Ce n’est pas un serveur ABAP.'),fields:[[t('Rule','Règle'),t('ABAP','ABAP')],[t('Result','Résultat'),t('Expected vs actual','Attendu / obtenu')]],actions:[t('Apply to simulation','Appliquer à la simulation')]},destination:'sap'
      },
    ]
  },
  {
    id:'salesforce-learning',
    title:t('Salesforce Sales Cloud','Salesforce Sales Cloud'),
    intro:t('Learn object navigation and the sales pipeline in a simplified Lightning-inspired environment.','Découvrez la navigation par objet et le pipeline commercial dans un espace inspiré de Lightning.'),
    bricks:[
      {
        id:'sf-convert',
        title:t('Qualify and convert a lead','Qualifier et convertir une piste'),
        description:t('Convert a qualified lead into related account, contact and opportunity records.','Convertissez une piste qualifiée en fiches compte, contact et opportunité liées.'),
        steps:[t('Choose Functional and open the lead mission.','Choisissez Fonctionnel et ouvrez la mission de piste.'),t('Open the Leads object and qualify the requested record.','Ouvrez l’objet Pistes et qualifiez la fiche demandée.'),t('Convert it and inspect the linked records.','Convertissez-la puis vérifiez les fiches liées.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Leads','Pratique commerciale · Pistes'),target:t('Convert','Convertir'),message:t('A qualified lead can become related Account, Contact and Opportunity records. Inspect the result.','Une piste qualifiée devient des fiches Compte, Contact et Opportunité liées. Vérifiez le résultat.'),fields:[[t('Lead status','Statut de la piste'),t('Qualified','Qualifiée')],[t('Related records','Fiches liées'),t('Account · Contact · Opportunity','Compte · Contact · Opportunité')]],actions:[t('Details','Détails'),t('Related','Associés')]},destination:'salesforce'
      },
      {
        id:'sf-opportunity',
        title:t('Advance the opportunity','Faire avancer une opportunité'),
        description:t('Use opportunity stages, related products and next actions to complete a realistic sales case.','Utilisez les étapes, produits associés et prochaines actions pour mener une vente à terme.'),
        steps:[t('Open an opportunity from the mission.','Ouvrez une opportunité depuis la mission.'),t('Set the required fields and inspect the business stage.','Renseignez les champs demandés et vérifiez l’étape commerciale.'),t('Advance only when the business requirements are met.','Avancez uniquement lorsque les conditions métier sont remplies.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Opportunities','Pratique commerciale · Opportunités'),target:t('Mark as current stage','Définir comme étape actuelle'),message:t('Check the amount, next action and related record before advancing the opportunity.','Vérifiez le montant, la prochaine action et les fiches liées avant de faire avancer l’opportunité.'),fields:[[t('Stage','Étape'),t('Proposal','Proposition')],[t('Next step','Prochaine étape'),t('Confirm customer decision','Confirmer la décision client')]],actions:[t('Details','Détails'),t('Related','Associés')]},destination:'salesforce'
      },
      {
        id:'sf-follow-up',
        title:t('Follow-up activities','Activités de suivi'),
        description:t('Keep a sales action visible and distinguish open from completed work.','Rendez une action commerciale visible et distinguez tâche ouverte et terminée.'),
        steps:[t('Open the opportunity Activity tab.','Ouvrez l’onglet Activité de l’opportunité.'),t('Create the follow-up task for the requested training day.','Créez la tâche de suivi au jour pédagogique demandé.'),t('Mark it complete after the fictional call; the proposal stays open.','Marquez-la terminée après l’appel fictif ; le devis reste ouvert.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Activity','Pratique commerciale · Activité'),target:t('Create task','Créer la tâche'),message:t('A completed follow-up proves a sales activity happened; it does not automatically win the deal.','Un suivi terminé prouve qu’une activité commerciale a eu lieu ; il ne gagne pas automatiquement l’affaire.'),fields:[[t('Task','Tâche'),t('Follow-up call','Appel de suivi')],[t('Due day','Échéance'),t('15','15')]],actions:[t('Mark complete','Marquer terminée')]},destination:'salesforce'
      },
      {
        id:'sf-forecast-guide',
        title:t('Review a sales forecast','Vérifier une prévision commerciale'),
        description:t('Understand the expected closing day and forecast category; a forecast is not booked revenue.','Comprenez le jour prévu de clôture et la catégorie de prévision ; une prévision n’est pas un chiffre d’affaires comptabilisé.'),
        steps:[t('Open Opportunity Details and enter the expected closing day.','Ouvrez les Détails de l’opportunité et saisissez le jour de clôture prévu.'),t('Advance to Negotiation/Review when the proposal is ready.','Passez en Négociation/Révision lorsque la proposition est prête.'),t('Review the category and amount, then confirm the forecast review.','Vérifiez la catégorie et le montant puis confirmez la vérification.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Forecast','Pratique commerciale · Prévision'),target:t('Confirm forecast review','Confirmer la vérification'),message:t('Verify the forecast against the current proposal amount and closing day; changes can invalidate the review.','Vérifiez la prévision par rapport au montant actuel du devis et au jour de clôture ; une modification peut invalider la vérification.'),fields:[[t('Close day','Jour de clôture'),t('25','25')],[t('Category (training)','Catégorie (simulation)'),t('Commit','Engagé')],[t('Amount','Montant'),t('€3,000','3 000 €')]]},destination:'salesforce'
      },
      {
        id:'sf-final',
        title:t('Final customer lifecycle assessment','Évaluation finale du cycle client'),
        description:t('Manage a lead, quote, follow-up, forecast and acceptance in a single connected record flow.','Gérez piste, devis, suivi, prévision et accord dans un seul parcours de fiches liées.'),
        steps:[t('Start the final assessment and read its requested business outcomes.','Lancez l’évaluation finale et lisez les résultats métier demandés.'),t('Link the customer records, manage the proposal and follow-up, review the forecast and capture acceptance.','Reliez les fiches client, gérez la proposition et le suivi, vérifiez la prévision et consignez l’accord.'),t('Close the opportunity only when the training criteria are satisfied.','Clôturez l’opportunité uniquement lorsque les critères pédagogiques sont satisfaits.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Final assessment','Pratique commerciale · Évaluation finale'),target:t('Check results','Vérifier les résultats'),message:t('Check all nine results, not just Closed Won. A proper deal includes linked records, activity, forecast and customer acceptance.','Vérifiez les neuf résultats, pas seulement Affaire gagnée : fiches liées, activité, prévision et accord client sont nécessaires.'),fields:[[t('Customer','Client'),t('Linked CRM records','Fiches CRM liées')],[t('Follow-up and forecast','Suivi et prévision'),t('Complete and reviewed','Terminés et vérifiés')]],actions:[t('Closed Won','Affaire gagnée')]},destination:'salesforce'
      },
      {
        id:'sf-code',
        title:t('Apex and SOQL exercises','Exercices Apex et SOQL'),
        description:t('Practise a query and a small business-rule function with local data.','Pratiquez une requête et une petite fonction métier avec des données locales.'),
        steps:[t('Choose Coding, then select a SOQL or Apex ticket.','Choisissez Programmation, puis un ticket SOQL ou Apex.'),t('Read the expected output, edit only the short supported code, and test.','Lisez le résultat attendu, modifiez le court code pris en charge, puis testez.'),t('Inspect the matching records or the evaluated sales rule.','Vérifiez les fiches correspondantes ou le résultat de la règle commerciale.')],
        scene:{layout:'vendor',vendor:'salesforce',area:t('Sales practice · Development','Pratique commerciale · Développement'),target:t('Run tests','Exécuter les tests'),message:t('Compare the actual query or rule results with expectations. No live Salesforce account or Apex runtime is involved.','Comparez les résultats de requête ou de règle avec les attentes. Aucun compte ni moteur Apex réel.'),fields:[[t('Language','Langage'),t('SOQL or Apex','SOQL ou Apex')],[t('Record result','Résultat fiche'),t('Expected vs actual','Attendu / obtenu')]],actions:[t('Reset','Réinitialiser')]},destination:'salesforce'
      }
    ]
  }
]
