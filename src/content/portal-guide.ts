export type PortalLanguage = 'en' | 'fr'
export type PortalView = 'home' | 'progress' | 'guide' | 'odoo'
export type Translation = { en: string; fr: string }
export type GuideScene = {
  layout: 'home' | 'preferences' | 'progress' | 'tracks' | 'workspace' | 'record' | 'coding' | 'versions'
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
        description: t('Each platform has its own learning area, interface and exercises. Odoo is available now.', 'Chaque plateforme dispose de son propre espace, de son interface et de ses exercices. Odoo est disponible.'),
        steps: [
          t('Press Start learning to open the Odoo learning paths.', 'Appuyez sur Commencer à apprendre pour ouvrir les parcours Odoo.'),
          t('Open a module heading to reveal its missions. Expand or collapse all modules, or search by mission name.', 'Dépliez un titre de module pour voir ses missions. Dépliez ou repliez tout, ou recherchez une mission par son nom.'),
          t('SAP and Salesforce will become available as their courses are built.', 'SAP et Salesforce seront disponibles lorsque leurs parcours seront prêts.')
        ],
        destination: 'odoo'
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
  }
]
