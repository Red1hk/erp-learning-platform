export type PortalLanguage = 'en' | 'fr'
export type PortalView = 'home' | 'progress' | 'guide' | 'odoo'
export type Translation = { en: string; fr: string }
type GuideBrick = {
  id: string
  title: Translation
  description: Translation
  steps: Translation[]
  destination?: PortalView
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
        title: t('Choose your ERP', 'Choisir son ERP'),
        description: t('Each platform has its own learning area, interface and exercises. Odoo is available now.', 'Chaque plateforme dispose de son propre espace, de son interface et de ses exercices. Odoo est disponible.'),
        steps: [
          t('Open Learn and select Odoo.', 'Ouvrez Apprendre, puis sélectionnez Odoo.'),
          t('Choose a module and open a mission; begin with guided practice.', 'Choisissez un module, ouvrez une mission et commencez par la pratique guidée.'),
          t('SAP and Salesforce will become available as their courses are built.', 'SAP et Salesforce seront disponibles lorsque leurs parcours seront prêts.')
        ],
        destination: 'odoo'
      },
      {
        id: 'preferences',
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
        title: t('Technical preview', 'Aperçu technique'),
        description: t('The Sales discount lab includes an optional local Python rule exercise. A full development course is planned.', 'Le laboratoire de remise des ventes comporte un exercice Python local facultatif. Un parcours de développement complet est prévu.'),
        steps: [
          t('Open the discount approval mission and choose its Technical lab mode.', 'Ouvrez la mission de validation des remises et choisissez le mode Laboratoire technique.'),
          t('Complete the small function, run its tests and try a custom input.', 'Complétez la fonction, exécutez les tests puis essayez une entrée personnalisée.'),
          t('This preview does not execute the actual Odoo ORM or modify a functional practice record.', 'Cet aperçu n’exécute pas l’ORM réel d’Odoo et ne modifie pas les documents du parcours fonctionnel.')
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
        title: t('CRM', 'CRM'),
        description: t('Follow opportunities through a sales pipeline.', 'Suivez les opportunités dans le pipeline commercial.'),
        steps: [t('Qualify an opportunity.', 'Qualifiez une opportunité.'), t('Create its linked quotation and track the opportunity’s status.', 'Créez le devis associé et suivez le statut de l’opportunité.')]
      },
      {
        id: 'sales',
        title: t('Sales', 'Ventes'),
        description: t('Turn customer requests into quotations and orders.', 'Transformez les demandes clients en devis et commandes.'),
        steps: [t('Prepare lines, quantities, prices and discounts.', 'Préparez les lignes, quantités, prix et remises.'), t('Send the quotation, obtain any required approval, and confirm the order.', 'Envoyez le devis, obtenez l’approbation requise et confirmez la commande.')]
      },
      {
        id: 'purchase',
        title: t('Purchase', 'Achats'),
        description: t('Acquire products from a supplier.', 'Approvisionnez l’entreprise auprès d’un fournisseur.'),
        steps: [t('Create a request for quotation with the correct supplier, quantity and unit price.', 'Créez une demande de prix avec le bon fournisseur, la quantité et le prix unitaire.'), t('Send the request and confirm the purchase order.', 'Envoyez la demande puis confirmez la commande d’achat.')]
      },
      {
        id: 'inventory',
        title: t('Inventory', 'Inventaire'),
        description: t('Track physical stock movements, reservations, deliveries and receipts.', 'Suivez les mouvements physiques, réservations, livraisons et réceptions.'),
        steps: [t('Reserve available stock before delivering.', 'Réservez le stock disponible avant de livrer.'), t('Receive confirmed purchases; handle partial deliveries and backorders as needed.', 'Réceptionnez les achats confirmés ; traitez les livraisons partielles et les reliquats au besoin.')]
      },
      {
        id: 'accounting',
        title: t('Accounting', 'Comptabilité'),
        description: t('Follow customer invoices and payments.', 'Suivez les factures clients et règlements.'),
        steps: [t('Create and post the customer invoice.', 'Créez et comptabilisez la facture client.'), t('Register the simulated payment for the correct posted invoice.', 'Enregistrez le règlement simulé de la bonne facture comptabilisée.')]
      },
      {
        id: 'capstone',
        title: t('Integrated assessment', 'Évaluation intégrée'),
        description: t('Apply the five modules to one connected business case.', 'Appliquez les cinq modules à un même cas métier.'),
        steps: [t('Read the full business request before acting.', 'Lisez l’énoncé complet avant d’agir.'), t('Coordinate the sales, purchasing, warehouse and accounting work.', 'Coordonnez les opérations de vente, d’achat, de stock et de comptabilité.'), t('Use the final criteria to assess the whole business flow.', 'Utilisez les critères finaux pour évaluer l’ensemble du processus.')]
      }
    ]
  }
]
