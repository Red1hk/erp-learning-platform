export type PortalLanguage = 'en' | 'fr'
export type PortalView = 'home' | 'progress' | 'guide' | 'odoo'
export type Translation = { en: string; fr: string }
export type GuideScene = {
  layout: 'home' | 'preferences' | 'progress' | 'tracks' | 'workspace' | 'record' | 'coding'
  area: Translation
  target: Translation
  message: Translation
  title?: Translation
  actions?: Translation[]
  fields?: [Translation, Translation][]
  focus?: 'navigation' | 'action' | 'coach' | 'record'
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
          t('Choose a module and open a mission; begin with guided practice.', 'Choisissez un module, ouvrez une mission et commencez par la pratique guidée.'),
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
        scene: {layout:'record',area:t('Odoo · Mission','Odoo · Mission'),title:t('Quotation','Devis'),target:t('Business request','Énoncé métier'),message:t('Read the bold request first. Guided practice gives numbered steps; challenges leave the approach to you.','Lisez d’abord l’énoncé en gras. Le mode guidé fournit les étapes numérotées ; le défi vous laisse choisir la méthode.'),actions:[t('Send by Email','Envoyer par e-mail'),t('Confirm','Confirmer')],fields:[[t('Customer','Client'),t('Atlas Seating','Atlas Seating')],[t('Quantity','Quantité'),t('10','10')]],focus:'coach'},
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
        scene: {layout:'workspace',area:t('Odoo · Applications','Odoo · Applications'),target:t('App launcher','Lanceur d’applications'),message:t('Switch modules with this menu. Choose the role required by your current task.','Changez de module avec ce menu. Sélectionnez le rôle nécessaire à la mission.'),focus:'navigation'},
        title: t('Explore the Odoo workspace', 'Explorer l’espace Odoo'),
        description: t('The workspace reproduces essential Odoo patterns without the complexity of a full company installation.', 'L’espace reproduit les principaux repères d’Odoo sans la complexité d’une installation complète.'),
        steps: [
          t('Use the application launcher to switch between CRM, Sales, Purchase, Inventory and Accounting.', 'Utilisez le lanceur pour naviguer entre CRM, Ventes, Achats, Inventaire et Comptabilité.'),
          t('Change the role when the request needs a manager, buyer, warehouse operator or accountant.', 'Changez de rôle lorsque la mission nécessite un responsable, un acheteur, un magasinier ou un comptable.'),
          t('Use the record status, related-document buttons and activity history to check the consequences of an action.', 'Utilisez le statut, les boutons des documents associés et l’historique pour vérifier les conséquences d’une action.')
        ],
        destination: 'odoo'
      },
      {
        id: 'evaluate',
        scene: {layout:'record',area:t('Odoo · Mission','Odoo · Mission'),title:t('Sales order','Commande client'),target:t('Check results','Vérifier les résultats'),message:t('Check actual outcomes against the mission criteria. Review unmet items and try again.','Vérifiez les résultats réels selon les critères de la mission. Corrigez les points manquants et réessayez.'),actions:[t('Business record','Document métier')],fields:[[t('Customer','Client'),t('Atlas Seating','Atlas Seating')],[t('Status','Statut'),t('Sales Order','Commande client')]],focus:'action'},
        title: t('Check your work', 'Vérifier son travail'),
        description: t('Success means the required business outcomes are met, not simply that a particular button was clicked.', 'La réussite repose sur les résultats métier demandés, et non sur le simple clic d’un bouton.'),
        steps: [
          t('Use Check work to see which expected outcomes have been achieved.', 'Utilisez Vérifier le travail pour voir les résultats atteints.'),
          t('Review unmet criteria, correct the records and check again.', 'Consultez les critères non atteints, corrigez les documents et vérifiez à nouveau.'),
          t('Reset mission restores the current exercise and mode without erasing your other missions.', 'Réinitialiser la mission restaure l’exercice et le mode actuels sans effacer vos autres missions.')
        ]
      },
      {
        id: 'technical',
        scene: {layout:'tracks',area:t('Odoo · Learning paths','Odoo · Parcours'),target:t('Coding','Développement'),message:t('Choose coding to reproduce a rule bug, edit a Python function and test its effect in the browser simulation.','Choisissez le développement pour reproduire un défaut métier, modifier une fonction Python et tester son effet dans la simulation.'),focus:'action'},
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
        scene: {layout:'record',area:t('CRM · Pipeline','CRM · Pipeline'),title:t('Opportunity','Opportunité'),target:t('New Quotation','Nouveau devis'),message:t('Qualify the opportunity, then create its linked quotation. The link follows the same business record.','Qualifiez l’opportunité puis créez le devis associé. Le lien suit le même document métier.'),actions:[t('Qualify','Qualifier')],fields:[[t('Opportunity','Opportunité'),t('Atlas Seating','Atlas Seating')],[t('Stage','Étape'),t('Qualified','Qualifié')]],focus:'action'},
        title: t('CRM', 'CRM'),
        description: t('Follow opportunities through a sales pipeline.', 'Suivez les opportunités dans le pipeline commercial.'),
        steps: [t('Qualify an opportunity.', 'Qualifiez une opportunité.'), t('Create its linked quotation and track the opportunity’s status.', 'Créez le devis associé et suivez le statut de l’opportunité.')]
      },
      {
        id: 'sales',
        scene: {layout:'record',area:t('Sales · Quotations','Ventes · Devis'),title:t('Quotation','Devis'),target:t('Confirm','Confirmer'),message:t('Prepare quantities, prices and discounts. Send the quotation, obtain any required approval, then confirm.','Préparez quantités, prix et remises. Envoyez le devis, obtenez l’approbation requise puis confirmez.'),actions:[t('Send by Email','Envoyer par e-mail')],fields:[[t('Quantity','Quantité'),t('10','10')],[t('Discount','Remise'),t('10%','10%')]],focus:'action'},
        title: t('Sales', 'Ventes'),
        description: t('Turn customer requests into quotations and orders.', 'Transformez les demandes clients en devis et commandes.'),
        steps: [t('Prepare lines, quantities, prices and discounts.', 'Préparez les lignes, quantités, prix et remises.'), t('Send the quotation, obtain any required approval, and confirm the order.', 'Envoyez le devis, obtenez l’approbation requise et confirmez la commande.')]
      },
      {
        id: 'purchase',
        scene: {layout:'record',area:t('Purchase · Requests for Quotation','Achats · Demandes de prix'),title:t('Request for Quotation','Demande de prix'),target:t('Confirm Order','Confirmer la commande'),message:t('Enter supplier, quantity and unit price; send the request, then confirm the purchase order.','Saisissez le fournisseur, la quantité et le prix unitaire ; envoyez la demande puis confirmez la commande.'),actions:[t('Send by Email','Envoyer par e-mail')],fields:[[t('Supplier','Fournisseur'),t('Cedar Components','Cedar Components')],[t('Quantity','Quantité'),t('18','18')]],focus:'action'},
        title: t('Purchase', 'Achats'),
        description: t('Acquire products from a supplier.', 'Approvisionnez l’entreprise auprès d’un fournisseur.'),
        steps: [t('Create a request for quotation with the correct supplier, quantity and unit price.', 'Créez une demande de prix avec le bon fournisseur, la quantité et le prix unitaire.'), t('Send the request and confirm the purchase order.', 'Envoyez la demande puis confirmez la commande d’achat.')]
      },
      {
        id: 'inventory',
        scene: {layout:'record',area:t('Inventory · Delivery Orders','Inventaire · Bons de livraison'),title:t('Delivery Order','Bon de livraison'),target:t('Reserve','Réserver'),message:t('Reserve stock before validating a delivery. Receive new stock and complete any remaining quantities.','Réservez le stock avant de valider la livraison. Réceptionnez le nouveau stock puis complétez les quantités restantes.'),actions:[t('Validate','Valider')],fields:[[t('On Hand','Stock disponible'),t('12','12')],[t('Reserved','Réservé'),t('0','0')]],focus:'action'},
        title: t('Inventory', 'Inventaire'),
        description: t('Track physical stock movements, reservations, deliveries and receipts.', 'Suivez les mouvements physiques, réservations, livraisons et réceptions.'),
        steps: [t('Reserve available stock before delivering.', 'Réservez le stock disponible avant de livrer.'), t('Receive confirmed purchases; handle partial deliveries and backorders as needed.', 'Réceptionnez les achats confirmés ; traitez les livraisons partielles et les reliquats au besoin.')]
      },
      {
        id: 'accounting',
        scene: {layout:'record',area:t('Accounting · Invoices','Comptabilité · Factures'),title:t('Customer Invoice','Facture client'),target:t('Register Payment','Enregistrer le paiement'),message:t('Post the customer invoice first, then register the simulated payment against it.','Comptabilisez la facture client puis enregistrez le règlement simulé sur cette facture.'),actions:[t('Confirm','Confirmer')],fields:[[t('Status','Statut'),t('Posted','Comptabilisé')],[t('Amount','Montant'),t('1 350 €','1 350 €')]],focus:'action'},
        title: t('Accounting', 'Comptabilité'),
        description: t('Follow customer invoices and payments.', 'Suivez les factures clients et règlements.'),
        steps: [t('Create and post the customer invoice.', 'Créez et comptabilisez la facture client.'), t('Register the simulated payment for the correct posted invoice.', 'Enregistrez le règlement simulé de la bonne facture comptabilisée.')]
      },
      {
        id: 'capstone',
        scene: {layout:'record',area:t('Odoo · Final assessment','Odoo · Évaluation finale'),title:t('Integrated assessment','Évaluation intégrée'),target:t('Assessment criteria','Critères d’évaluation'),message:t('Read the business case and coordinate all five modules. Complete the final outcome checks without a fixed click sequence.','Lisez le cas métier et coordonnez les cinq modules. Validez les résultats finaux sans suite de clics imposée.'),actions:[t('Check results','Vérifier les résultats')],fields:[[t('Sales order','Commande client'),t('Confirmed','Confirmée')],[t('Payment','Règlement'),t('Pending','En attente')]],focus:'coach'},
        title: t('Integrated assessment', 'Évaluation intégrée'),
        description: t('Apply the five modules to one connected business case.', 'Appliquez les cinq modules à un même cas métier.'),
        steps: [t('Read the full business request before acting.', 'Lisez l’énoncé complet avant d’agir.'), t('Coordinate the sales, purchasing, warehouse and accounting work.', 'Coordonnez les opérations de vente, d’achat, de stock et de comptabilité.'), t('Use the final criteria to assess the whole business flow.', 'Utilisez les critères finaux pour évaluer l’ensemble du processus.')]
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
        scene:{layout:'coding',area:t('Coding · Sandbox','Développement · Bac à sable'),target:t('Reproduce','Reproduire'),message:t('Run the starting example, see what is wrong, then reset before editing.','Exécutez l’exemple initial, observez le défaut puis réinitialisez avant de modifier.'),focus:'action'}
      },
      {
        id: 'code-test',
        title:t('Edit and test','Modifier et tester'),
        description:t('Write the rule and check the cases.','Écrivez la règle et vérifiez les cas.'),
        steps:[t('Edit the Python function.','Modifiez la fonction Python.'),t('Run the provided boundary cases.','Exécutez les cas limites proposés.')],
        scene:{layout:'coding',area:t('Coding · Sandbox','Développement · Bac à sable'),target:t('Run tests','Exécuter les tests'),message:t('Edit the function, then execute the cases. Compare expected and actual outputs to see what needs correction.','Modifiez la fonction, puis exécutez les cas. Comparez les résultats attendus et obtenus pour identifier les corrections.'),focus:'action'}
      },
      {
        id: 'code-deploy',
        title:t('Deploy and retest','Déployer et retester'),
        description:t('Observe the effect on a simulated business record.','Observez l’effet sur un document métier simulé.'),
        steps:[t('Deploy the tested rule within the simulation only.','Déployez la règle testée uniquement dans la simulation.'),t('Retry the action on the simulated business record.','Réessayez l’action sur le document métier simulé.')],
        scene:{layout:'coding',area:t('Coding · Sandbox','Développement · Bac à sable'),target:t('Deploy to simulation','Déployer dans la simulation'),message:t('Deploy a passing version and retry the business action. It changes the training record only, not a real Odoo server.','Déployez une version validée et réessayez l’action métier. Seul le document de formation change, jamais un serveur Odoo réel.'),focus:'action'}
      }
    ]
  }
]
