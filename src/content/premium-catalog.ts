import type {PremiumCatalogEntry} from '../lib/premiumContent'
// Public preview metadata ONLY. No protected step text, answer keys or expected values.
export const premiumCatalog: readonly PremiumCatalogEntry[] = [
  {
    "id": "odoo-advanced-studio-approval",
    "vendor": "odoo",
    "kind": "advanced",
    "title": {
      "en": "Studio without code: conditional purchase approval",
      "fr": "Studio sans code : approbation d’achat conditionnelle"
    },
    "durationMinutes": 20,
    "summary": {
      "en": "Configure a button approval for large purchases, test its threshold and audit the decisions by role.",
      "fr": "Configurez une approbation sur bouton pour les gros achats, testez le seuil et auditez les décisions par rôle."
    }
  },
  {
    "id": "odoo-advanced-studio-report",
    "vendor": "odoo",
    "kind": "advanced",
    "title": {
      "en": "Studio without code: build a clean quotation PDF",
      "fr": "Studio sans code : créer un devis PDF propre"
    },
    "durationMinutes": 20,
    "summary": {
      "en": "Duplicate a quotation report, add dynamic delivery details and validate PDF output using two orders.",
      "fr": "Dupliquez un rapport de devis, ajoutez des détails de livraison dynamiques et validez le PDF via deux commandes."
    }
  },
  {
    "id": "odoo-advanced-studio-views",
    "vendor": "odoo",
    "kind": "advanced",
    "title": {
      "en": "Studio without code: sales form, list and search",
      "fr": "Studio sans code : formulaire, liste et recherche des ventes"
    },
    "durationMinutes": 20,
    "summary": {
      "en": "Design a consistent custom delivery-service field across three views, then verify it against actual records.",
      "fr": "Concevez un champ personnalisé de service de livraison cohérent dans trois vues, puis vérifiez-le sur des fiches."
    }
  },
  {
    "id": "odoo-solution-full-erp-capstone",
    "vendor": "odoo",
    "kind": "solution",
    "title": {
      "en": "From opportunity to payment: complete solution",
      "fr": "De l’opportunité à l’encaissement : solution complète"
    },
    "durationMinutes": 25,
    "summary": {
      "en": "Follow the five-module assessment, verify every document and reconcile all 21 criteria.",
      "fr": "Suivez l’évaluation des cinq modules, contrôlez chaque document et rapprochez les 21 critères."
    },
    "missionId": "full-erp-capstone"
  },
  {
    "id": "odoo-solution-production-capstone",
    "vendor": "odoo",
    "kind": "solution",
    "title": {
      "en": "Manufacturing, quality and maintenance: complete solution",
      "fr": "Production, qualité et maintenance : solution complète"
    },
    "durationMinutes": 22,
    "summary": {
      "en": "A four-desk manufacturing order with component planning, corrective maintenance and mandatory reinspection.",
      "fr": "Un ordre de fabrication de quatre bureaux, avec planification composants, maintenance corrective et nouveau contrôle obligatoire."
    },
    "missionId": "production-capstone"
  },
  {
    "id": "sf-advanced-flow-followup",
    "vendor": "salesforce",
    "kind": "advanced",
    "title": {
      "en": "Automate a won-deal handoff with Flow",
      "fr": "Automatiser la transmission d’une vente avec Flow"
    },
    "durationMinutes": 28,
    "summary": {
      "en": "Build a declarative after-save automation that creates a handoff task only when a qualifying deal enters the won state.",
      "fr": "Construisez une automatisation déclarative après sauvegarde créant une tâche de transmission quand une affaire admissible devient gagnée."
    }
  },
  {
    "id": "sf-advanced-lightning-page",
    "vendor": "salesforce",
    "kind": "advanced",
    "title": {
      "en": "Customize a Lightning opportunity workspace",
      "fr": "Personnaliser un espace opportunité Lightning"
    },
    "durationMinutes": 24,
    "summary": {
      "en": "Configure a role-focused record page, with no Apex and no changes to data access.",
      "fr": "Configurez une page de fiche adaptée à un rôle, sans Apex ni modification des droits d’accès."
    }
  },
  {
    "id": "sf-advanced-pipeline-dashboard",
    "vendor": "salesforce",
    "kind": "advanced",
    "title": {
      "en": "Build a trustworthy pipeline dashboard",
      "fr": "Construire un tableau de bord de pipeline fiable"
    },
    "durationMinutes": 24,
    "summary": {
      "en": "Turn fictional opportunities into a grouped, filtered sales report with independently checked totals and a dashboard chart.",
      "fr": "Transformez des opportunités fictives en rapport commercial filtré et regroupé, avec vérification indépendante des totaux et graphique."
    }
  },
  {
    "id": "sf-solution-final-assessment",
    "vendor": "salesforce",
    "kind": "solution",
    "title": {
      "en": "Solve the full customer lifecycle",
      "fr": "Corrigé complet du cycle client"
    },
    "durationMinutes": 24,
    "summary": {
      "en": "A guided path from an unqualified lead to a verified €3,000 sale, with all nine criteria explained.",
      "fr": "Un parcours guidé d’une piste non qualifiée à une vente vérifiée de 3 000 €, avec les neuf critères expliqués."
    },
    "missionId": "sf-final-assessment"
  },
  {
    "id": "sap-advanced-flexible-workflow",
    "vendor": "sap",
    "kind": "advanced",
    "title": {
      "en": "Configure purchase-order approval without ABAP",
      "fr": "Configurer la validation des commandes sans ABAP"
    },
    "durationMinutes": 30,
    "summary": {
      "en": "Build and test a two-level purchase approval policy, including boundary values, rejection and rule priority.",
      "fr": "Construisez et testez une politique de validation à deux niveaux, avec seuils, refus et priorité des règles."
    }
  },
  {
    "id": "sap-advanced-invoice-block",
    "vendor": "sap",
    "kind": "advanced",
    "title": {
      "en": "Invoice tolerances and payment-block resolution",
      "fr": "Tolérances de facturation et levée du blocage de paiement"
    },
    "durationMinutes": 25,
    "summary": {
      "en": "Investigate a posted but blocked invoice, trace the three-way discrepancy, and decide when release is justified.",
      "fr": "Analysez une facture comptabilisée mais bloquée, retracez l’écart du rapprochement à trois voies, puis décidez quand la libération est justifiée."
    }
  },
  {
    "id": "sap-advanced-stock-valuation",
    "vendor": "sap",
    "kind": "advanced",
    "title": {
      "en": "Stock valuation: standard versus moving average",
      "fr": "Valorisation du stock : prix standard et prix moyen mobile"
    },
    "durationMinutes": 25,
    "summary": {
      "en": "Reconcile the same purchase under two valuation methods.",
      "fr": "Rapprochez le même achat selon deux méthodes de valorisation."
    }
  },
  {
    "id": "sap-solution-final-assessment",
    "vendor": "sap",
    "kind": "solution",
    "title": {
      "en": "Final assessment: resolve procurement exceptions",
      "fr": "Évaluation finale : résoudre les aléas d’achat"
    },
    "durationMinutes": 25,
    "summary": {
      "en": "Complete the exact free mission, with an annotated document and stock reconciliation at every decision.",
      "fr": "Terminez la mission gratuite exacte, avec rapprochement des documents et du stock à chaque décision."
    },
    "missionId": "sap-final-assessment"
  }
]
