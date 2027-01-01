/**
 * The French curriculum is a presentation-only overlay. Business records,
 * IDs, reference action paths, revisions, roles and criterion values remain
 * canonical in lessons.ts, so language switching never changes progress.
 */
import { lessons, tracks, type Track } from './lessons'
import type { Lesson } from '../lib/contracts'
import type { Language } from '../lib/i18n'

type Translation = Pick<Lesson, 'title' | 'module' | 'businessContext' | 'ticket' | 'objective' | 'hints' | 'solution' | 'recap'> & {
  criteria: Record<string, string>
  steps: string[]
  assumptions: string[]
  vocabulary: NonNullable<Lesson['vocabulary']>
}
const vocab = (term: string, meaning: string) => ({ term, meaning })
const common = [
  'Simulation indépendante dans le navigateur : listes, formulaires et navigation inspirés de la documentation Odoo 20.0. Aucune instance Odoo réelle, aucun envoi d’e-mail, aucune donnée client réelle, aucun mouvement de stock ni d’argent.',
  'Atlas Seating et ses clients sont fictifs : une devise (EUR), un produit suivi, un entrepôt, sans taxes ni frais de livraison.',
  'Chaque mission démarre à l’état attendu à l’issue de la précédente et peut être réinitialisée indépendamment.',
]
const pricing = 'Le seuil de remise de 10 %, les droits par rôle et les statuts d’approbation sont une personnalisation fictive d’Atlas Seating, pas le comportement standard d’Odoo. Un responsable peut autoriser une remise supérieure en confirmant directement un devis envoyé ; une demande en attente d’un commercial doit être approuvée explicitement.'
const stock = 'La réservation manuelle et les mouvements de stock en une étape sont configurés. Le stock physique comprend les unités réservées ; une réservation ne déplace pas les marchandises.'
const crm = 'La simulation précharge une opportunité, utilise Nouveau → Qualifié → Gagné et exige un devis lié avant les opérations commerciales, puis une vente confirmée avant de marquer l’opportunité comme gagnée. Les équipes peuvent configurer d’autres étapes dans Odoo.'
const purchase = 'L’acheteur envoie et confirme une demande de prix préexistante au coût convenu. Un bon de commande fournisseur confirmé est nécessaire avant toute réception dans l’évaluation finale. La facturation fournisseur, les niveaux d’approbation des achats, les taxes et le réapprovisionnement automatique sont exclus.'
const payment = 'Pour se concentrer sur la facturation des quantités livrées, une facture unique est comptabilisée après livraison complète et le règlement est simplifié. Odoo peut facturer les livraisons partielles ou exiger un rapprochement bancaire.'

const productionAssumptions = [
  'Simulation pédagogique Odoo 20 dans le navigateur avec des données fictives d’Atlas Seating, et non une installation Odoo réelle. Chaque mission possède son état de stock indépendant.',
  'Un ordre préexistant, un produit, un poste de travail, une recette fixe de deux panneaux et quatre unités de quincaillerie par bureau, et fabrication en une étape. Réserver ne consomme pas les matières. L’assemblage consomme la réservation et Produire enregistre le stock fini une seule fois.',
  'Autorisations par rôle, noms des étapes et contrôles simplifiés pour l’apprentissage. Modèle discret en unités entières ; routes, coût de main-d’œuvre et valorisation sont exclus.',
]

const sourceText: Record<string, { title:string; note:string }> = {
  'Odoo 20 — Bill of materials':{title:'Odoo 20 : nomenclature',note:'Une nomenclature décrit les composants et les opérations facultatives des produits fabriqués. La simulation utilise une recette fixe à deux composants.'},
  'Odoo 20 — One-step manufacturing':{title:'Odoo 20 : fabrication en une étape',note:'L’ordre de fabrication utilise une nomenclature et une quantité. Produire clôture et enregistre le stock fini ; la simulation simplifie mouvements intermédiaires et délais.'},
  'Odoo 20 — Shop Floor overview':{title:'Odoo 20 : présentation de l’atelier',note:'Les ordres de travail sont exécutés et terminés sur un poste ; l’atelier permet aussi de demander une maintenance. Un seul ordre d’assemblage est fourni ici.'},
  'Odoo 20 — Quality control points':{title:'Odoo 20 : points de contrôle qualité',note:'Les points de contrôle déclenchent des inspections pour des opérations et produits, notamment un ordre de travail en production.'},
  'Odoo 20 — Pass-Fail quality check':{title:'Odoo 20 : contrôle Réussite-Échec',note:'Une réussite ou un échec consigne le résultat face à une condition ; les échecs peuvent entraîner des alertes. La simulation ajoute un blocage obligatoire et un nouveau contrôle.'},
  'Odoo 20 — Maintenance requests':{title:'Odoo 20 : demandes de maintenance',note:'Les demandes correctives suivent les pannes ; une option de blocage du poste peut empêcher la planification durant la maintenance.'},
  'Odoo 20 — Work centers':{title:'Odoo 20 : postes de travail',note:'Les opérations sont affectées à des postes auxquels équipements et maintenance peuvent être associés.'},

  'Odoo 20 — Contacts':{title:'Odoo 20 : contacts',note:'Le formulaire société et l’onglet Contacts permettent de relier des personnes, adresses de facturation et adresses de livraison.'},
  'Odoo 20 — Creating tasks':{title:'Odoo 20 : création de tâches',note:'Création de tâche, projet, assignation et entrée dans le Kanban.'},
  'Odoo 20 — Task dependencies':{title:'Odoo 20 : dépendances de tâches',note:'La relation Bloqué par entraîne le statut En attente jusqu’à ce que le prédécesseur soit approuvé, annulé ou terminé.'},
  'Odoo 20 — Task stages and statuses':{title:'Odoo 20 : étapes et statuts des tâches',note:'Les étapes Kanban sont configurables et indépendantes des statuts.'},
  'Odoo 20 — CRM overview': { title:'Odoo 20 : présentation du CRM', note:'Suivre les opportunités dans le pipeline ; la simulation fournit une opportunité préexistante.' },
  'Odoo 20.1 — Create and send quotations (supplementary SaaS documentation)': { title:'Odoo 20.1 : créer et envoyer des devis (documentation SaaS complémentaire)', note:'Créer un devis lié à une opportunité et enregistrer son résultat Gagné/Perdu. Les étapes de qualification et la condition de confirmation sont simplifiées.' },
  'Odoo 20 — Requests for quotation': { title:'Odoo 20 : demandes de prix', note:'Fournisseur, lignes de produit, demande envoyée, confirmation et réception liée. Un seul bon de commande fournisseur, sans facture fournisseur.' },
  'Odoo 20 — Replenish on order': { title:'Odoo 20 : réapprovisionner sur commande', note:'Lier des commandes fournisseur confirmées aux réceptions et aux livraisons client. Ici, la demande de prix est manuelle et non générée automatiquement par la route MTO.' },
  'Odoo 20 — Create quotations': { title:'Odoo 20 : créer des devis', note:'Client, lignes de commande, quantité, envoi et confirmation des devis ; le catalogue et l’acceptation client sont simplifiés.' },
  'Odoo 20 — Discounts': { title:'Odoo 20 : remises', note:'Remises en pourcentage sur les lignes de devis et de commandes. Le seuil d’approbation de 10 % est propre à l’entreprise fictive et non un réglage Odoo par défaut.' },
  'Odoo 20 — Restrict access to data': { title:'Odoo 20 : restreindre l’accès aux données', note:'Les groupes d’utilisateurs et les contrôles d’accès existent dans Odoo. Le changement de rôle et l’approbation sont simulés.' },
  'Odoo 20 — ORM API': { title:'Odoo 20 : API ORM', note:'Référence pour étendre les modèles Odoo et leurs contraintes. L’exercice Python dans le navigateur est une fonction de logique métier, pas un vrai module Odoo.' },
  'Odoo 20 — Reservation methods': { title:'Odoo 20 : méthodes de réservation', note:'La réservation manuelle sépare la confirmation d’une commande client de la réservation des marchandises disponibles, comme dans les exercices.' },
  'Odoo 20 — Manual reservation (official French documentation)': { title:'Odoo 20 : réservation manuelle (documentation officielle en français)', note:'Les commandes confirmées ne réservent pas automatiquement les stocks lorsque la réservation manuelle est configurée.' },
  'Odoo 20 — One-step receipt and delivery': { title:'Odoo 20 : réception et livraison en une étape', note:'Réception et validation des livraisons en une étape ; la simulation utilise un entrepôt et un produit suivi.' },
  'Odoo 20 — Multi-package shipments': { title:'Odoo 20 : expédition de plusieurs colis', note:'Quantités partielles et commandes de livraison restantes. La simulation représente numériquement la quantité à livrer sans modéliser les colis.' },
  'Odoo 20 — Replenishment': { title:'Odoo 20 : réapprovisionnement', note:'Les routes réelles peuvent générer des commandes d’achat ou de fabrication. Les missions de stock initiales supposent des réceptions autorisées ; l’évaluation finale exige un bon de commande fournisseur confirmé.' },
  'Odoo 20 — Invoicing policies': { title:'Odoo 20 : politiques de facturation', note:'Facturation des quantités commandées ou livrées ; ces missions facturent les quantités livrées après livraison complète.' },
  'Odoo 20 — Customer invoices': { title:'Odoo 20 : factures clients', note:'Brouillons, confirmation et règlement des factures. Dans Odoo, l’état payé dépend du paramétrage des paiements et du rapprochement comptable.' },
}
const translations: Record<string, Translation> = {
  'crm-opportunity': {
    module: 'CRM',
    title: '01 · Qualifier une opportunité client',
    businessContext: 'Mosaic Offices a contacté Atlas Seating pour aménager un nouvel espace de travail. Ses besoins sont compris, mais aucune offre n’a été acceptée.',
    ticket: 'Qualifiez l’opportunité Mosaic Offices et créez le devis associé en brouillon. Laissez l’opportunité ouverte et la commande non confirmée.',
    objective: 'Reconnaître le pipeline CRM et relier une opportunité qualifiée aux ventes.',
    criteria: { customer:'Mosaic Offices est le client potentiel', qualified:'Opportunité qualifiée', linked:'Devis brouillon lié à l’opportunité', draft:'Le devis reste en brouillon', stock:'Le stock reste à 30' },
    steps: [
      'Ouvrez CRM → Pipeline et sélectionnez la carte Mosaic Offices.',
      'Vérifiez le client et passez l’opportunité à l’étape Qualifié.',
      'Utilisez Nouveau devis pour ouvrir le brouillon de vente lié. Arrêtez-vous ici.',
    ],
    hints: [
      'Une opportunité représente une vente potentielle, pas encore une commande.',
      'Le bouton Qualifier enregistre l’avancement du pipeline ; Nouveau devis lie le document commercial.',
    ],
    solution: [
      'En tant que commercial, ouvrez l’opportunité Mosaic Offices puis sélectionnez Qualifier.',
      'Sélectionnez Nouveau devis et vérifiez le client du brouillon dans Ventes. Ne marquez pas l’opportunité comme gagnée.',
    ],
    assumptions: [...common, crm],
    recap:'Le CRM enregistre les ventes potentielles et leur avancement. Le devis lié fait la transition vers Ventes, mais ni la qualification ni le brouillon ne constituent un engagement du client.',
    vocabulary:[vocab('Opportunité','Vente potentielle à un client dont le besoin est identifié.'), vocab('Pipeline','Étapes visuelles de suivi des ventes potentielles.'), vocab('Qualifié','Étape où l’opportunité est suffisamment comprise pour être poursuivie.')],
  },
  quotation: {
    module: 'Ventes',
    title: '02 · Préparer un devis client',
    businessContext: 'Mosaic Offices a besoin de chaises pour aménager son espace de travail. Atlas Seating dispose de 30 chaises en stock. Un devis est une offre, pas une commande.',
    ticket: 'Mosaic Offices demande un devis de 50 chaises Atlas Task Chair à 120 € l’unité, avec une remise de bienvenue de 8 %. Envoyez le devis correct pour examen. Ne confirmez pas la vente et ne déplacez aucun stock.',
    objective: 'Préparer et envoyer un devis au prix correct sans modifier les stocks ni l’état de la facturation.',
    criteria:{ customer:'Client : Mosaic Offices', quantity:'Quantité demandée : 50', 'unit-price':'Prix unitaire : 120 €', discount:'Remise de bienvenue : 8 %', sent:'Devis envoyé (non confirmé)', 'stock-preserved':'Le stock physique reste à 30', 'no-invoice':'Aucune facture créée' },
    steps:['Ouvrez Ventes → Commandes → Devis et sélectionnez le brouillon.', 'Dans Lignes de commande, saisissez 50 chaises à 120 € et 8 % de remise.', 'Enregistrez, vérifiez le total de 5 520 €, puis Envoyer par e-mail. Ne confirmez pas.'],
    hints:['Ouvrez Ventes → Commandes → Devis et choisissez le document. Les champs Client et Lignes de commande contiennent les conditions commerciales.', 'Utilisez Quantité, Prix unitaire et Remise % dans Lignes de commande. La remise est un pourcentage, pas un montant en euros. Multipliez 120 € × 50 × 0,92.', 'Saisissez 50 et 8 %, enregistrez, vérifiez 5 520 €, puis Envoyer par e-mail. La confirmation intervient plus tard.'],
    solution:['Depuis le sélecteur d’applications, ouvrez Ventes → Commandes → Devis et sélectionnez le devis. Vérifiez le client Mosaic Offices et le produit Atlas Task Chair.', 'Dans Lignes de commande, saisissez 50, 120 € et 8 % de remise ; enregistrez. Le montant avant remise est de 6 000 €, le total de 5 520 €.', 'Cliquez sur Envoyer par e-mail puis sur Envoyer dans la boîte de dialogue simulée. Le statut devient Devis envoyé. Ne confirmez pas la vente : le client examine encore le devis.'],
    assumptions:[...common, pricing, 'La boîte de dialogue d’envoi par e-mail enregistre uniquement une transition locale ; aucun e-mail n’est transmis. Un devis préexistant remplace le processus complet de création de document.'],
    recap:'Un devis indique les conditions commerciales proposées. Son envoi ne crée ni commande ferme, ni réservation, ni écriture comptable. Le client peut encore négocier.',
    vocabulary:[vocab('Devis','Offre chiffrée en attente d’acceptation.'),vocab('Ligne de commande','Produit, quantité, prix et remise sur un document commercial.'),vocab('Remise de ligne','Réduction en pourcentage appliquée au montant d’une ligne de produit.')],
  },
  'discount-approval': {
    module:'Ventes / Approbations',
    title:'03 · Traiter une remise exceptionnelle',
    businessContext:'Le client demande 12 % de remise. Atlas Seating autorise les commerciaux à confirmer jusqu’à 10 % inclus ; au-delà, il faut l’autorisation d’un responsable.',
    ticket:'Révisez le devis envoyé avec 12 % de remise, demandez sa confirmation et obtenez l’approbation du responsable. Conservez 50 chaises et 120 € l’unité. Rendez le devis approuvé au commercial sans le confirmer.',
    objective:'Distinguer négociation commerciale, droits et approbation du responsable. Dans l’exercice technique facultatif, comparez 8 %, exactement 10 % et 12 % au seuil.',
    criteria:{'same-customer':'Mosaic Offices reste le client','same-quantity':'La quantité initiale reste à 50','same-price':'Le prix unitaire reste à 120 €',discount:'Remise révisée : 12 %',approved:'Approbation du responsable enregistrée',handoff:'Retour au commercial','stock-preserved':'Le stock reste à 30'},
    steps:['Ouvrez le devis envoyé, passez la remise à 12 % et enregistrez.', 'Envoyez-le de nouveau puis demandez sa confirmation en tant que commercial.', 'Passez au rôle Responsable des ventes et approuvez la remise.', 'Revenez au rôle Commercial. La confirmation finale est pour la prochaine mission.'],
    hints:['Le seuil de 10 % est inclusif. La remise révisée le dépasse ; le commercial ne peut pas l’approuver.', 'Dans Ventes → Commandes → Devis, modifiez Remise % dans Lignes de commande et enregistrez ; le devis redevient un brouillon. Envoyez-le de nouveau avant de demander la confirmation.', 'En tant que commercial, saisissez 12 %, enregistrez, envoyez et confirmez. Dans la barre de navigation, choisissez Responsable des ventes, approuvez la remise puis revenez au commercial ; arrêtez-vous à Approuvé.'],
    solution:['Ouvrez le devis dans Ventes → Commandes → Devis. Remplacez 8 % par 12 % dans Lignes de commande, enregistrez et vérifiez 5 280 €. Utilisez Envoyer par e-mail puis Envoyer.', 'Cliquez sur Confirmer en tant que commercial. La règle personnalisée envoie le devis en approbation au lieu de le confirmer.', 'Passez au rôle Responsable des ventes et cliquez sur Approuver la remise du devis en attente. Revenez ensuite au commercial ; la confirmation finale appartient à la mission suivante.', 'Extension technique : exprimez la logique du seuil et des rôles par une petite fonction pure ; testez les cas normaux, à la limite, exceptionnels et responsable.'],
    assumptions:[...common,pricing,'Le changement de rôle représente le transfert entre collaborateurs. L’exercice Python n’est pas installé dans Odoo ni exécuté sur un serveur ERP.'],
    recap:'Les règles métier dépendent des valeurs et des autorisations. Une comparaison strictement supérieure plutôt que supérieure ou égale évite de bloquer le cas autorisé de 10 %. Approbation et confirmation restent distinctes.',
    vocabulary:[vocab('Circuit d’approbation','Décision configurée exigeant un collaborateur autorisé avant une étape métier.'),vocab('Seuil','Pourcentage maximal autorisé sans approbation supplémentaire.'),vocab('Rôle','Ensemble d’opérations autorisées ; ce n’est pas un compte utilisateur réel dans la simulation.')],
  },
  'purchase-rfq': {
    module:'Achats',
    title:'04 · Demander un prix et confirmer une commande fournisseur',
    businessContext:'Atlas Seating a besoin de 20 chaises supplémentaires pour Mosaic Offices. Cedar Components propose un prix d’achat convenu de 80 € par chaise.',
    ticket:'Demandez 20 Atlas Task Chair à Cedar Components, à 80 € l’unité. Envoyez la demande de prix, puis confirmez la commande fournisseur. Ne réceptionnez pas encore les marchandises.',
    objective:'Distinguer demande de prix, bon de commande fournisseur et réception physique.',
    criteria:{vendor:'Fournisseur correct : Cedar Components',quantity:'20 chaises commandées au fournisseur',cost:'Coût unitaire convenu : 80 €',confirmed:'Commande fournisseur confirmée',stock:'Le stock physique reste à 30','no-receipt':'Aucune marchandise reçue'},
    steps:['Ouvrez Achats → Commandes → Demandes de prix et sélectionnez le brouillon.', 'Vérifiez le fournisseur, saisissez 20 chaises à 80 € l’unité et enregistrez.', 'Vérifiez le total d’achat de 1 600 €, puis Envoyer par e-mail.', 'Confirmez la commande. Laissez la réception physique au magasinier.'],
    hints:['Le prix d’achat et le prix de vente au client sont deux valeurs distinctes.', 'L’envoi d’une demande de prix n’augmente pas le stock. Confirmez-la en commande fournisseur avant toute réception liée.'],
    solution:['En tant qu’acheteur, ouvrez la demande de prix et saisissez Cedar Components, 20 unités et 80 € l’unité.', 'Enregistrez la demande et envoyez-la avec la boîte de dialogue d’e-mail simulée.', 'Sélectionnez Confirmer la commande. Le bon de commande fournisseur constitue un engagement d’approvisionnement ; aucun mouvement de stock n’a eu lieu.'],
    assumptions:[...common,purchase,'L’acceptation du fournisseur est supposée lors de la confirmation ; la demande de prix de formation est préexistante.'],
    recap:'L’approvisionnement suit une séquence : demander et convenir des conditions, s’engager auprès du fournisseur, puis réceptionner les marchandises physiques. Ni la demande de prix ni la commande n’augmentent le stock.',
    vocabulary:[vocab('Demande de prix (RFQ)','Demande envoyée à un fournisseur pour obtenir ses conditions commerciales.'),vocab('Bon de commande fournisseur','Commande confirmée auprès du fournisseur, distincte de la commande client.'),vocab('Coût unitaire','Prix fournisseur par unité, et non prix de vente au client.')],
  },
  reservation: {
    module:'Ventes / Inventaire',
    title:'05 · Confirmer et réserver le stock disponible',
    businessContext:'Mosaic Offices accepte l’offre de 5 280 € approuvée. La réservation manuelle est activée : confirmation de la demande et réservation du stock sont deux actions distinctes.',
    ticket:'Confirmez la commande approuvée de 50 chaises. Transférez-la à l’entrepôt et réservez les 30 chaises physiquement disponibles. Ne livrez et ne réapprovisionnez rien pour l’instant.',
    objective:'Distinguer demande confirmée, stock disponible et stock réservé. Comprendre qu’une réservation de 30 laisse 20 unités à satisfaire.',
    criteria:{confirmed:'Commande client confirmée',reserve:'30 chaises en stock réservées',stock:'Le stock physique reste à 30 jusqu’à la livraison','no-delivery':'Aucune expédition'},
    steps:['Dans Ventes, ouvrez le devis approuvé et confirmez.', 'Passez au rôle de magasinier et ouvrez le raccourci Livraison.', 'Réservez le stock disponible ; vérifiez 30 réservées et zéro livrée.'],
    hints:['Une remise approuvée ne crée pas à elle seule une commande confirmée.', 'La réservation relève de l’Inventaire. Après confirmation de la commande, passez au rôle de magasinier ; utilisez le raccourci Livraison ou Inventaire → Opérations → Livraisons.', 'Confirmez le devis approuvé en tant que commercial. Passez au rôle de magasinier et réservez le stock sur le formulaire de livraison : 30 réservées, aucune livrée.'],
    solution:['Ouvrez le devis approuvé dans Ventes → Commandes → Devis. Cliquez sur Confirmer en tant que commercial, représentant l’acceptation client.', 'Passez au rôle de magasinier ; utilisez le raccourci Livraison de la commande confirmée (ou Inventaire → Opérations → Livraisons et sélectionnez la livraison). Réservez le stock.', 'Dans l’onglet Opérations de la livraison, vérifiez 30 en stock, 30 réservées, zéro livrée et une demande de 50. Il reste 20 unités non réservées.'],
    assumptions:[...common,pricing,stock],
    recap:'La réservation affecte le stock à une commande sans le sortir de l’entrepôt. Odoo peut aussi réserver à la confirmation ou avant une date prévue ; l’exercice choisit volontairement la méthode manuelle.',
    vocabulary:[vocab('Commande client','Engagement d’achat confirmé du client.'),vocab('Stock physique','Quantité physique actuellement enregistrée dans l’entrepôt.'),vocab('Réservation','Affectation du stock disponible à une demande précise.')],
  },
  'partial-delivery': {
    module:'Inventaire',
    title:'06 · Expédier une livraison partielle',
    businessContext:'Le client accepte les 30 chaises disponibles maintenant et les 20 restantes plus tard. La demande initiale reste de 50.',
    ticket:'Validez la première expédition de 30 chaises grâce à la réservation existante. Laissez 20 unités à livrer ; ne créez pas de facture, ne réceptionnez pas de stock et ne marquez pas toute la demande comme livrée.',
    objective:'Enregistrer une livraison partielle fidèle aux faits et préserver la demande restante ainsi que la cohérence du stock physique.',
    criteria:{ordered:'La quantité commandée reste à 50',delivered:'Exactement 30 chaises expédiées',reserved:'Réservation existante consommée',stock:'Stock physique à zéro','no-invoice':'Aucune facture créée dans cette mission'},
    steps:['Ouvrez Inventaire → Opérations → Livraisons et sélectionnez la commande.', 'Dans Opérations, fixez la quantité réellement livrée à 30.', 'Validez ; vérifiez qu’il reste 20 à livrer et que le stock est à zéro.'],
    hints:['Ouvrez Inventaire → Opérations → Livraisons et choisissez la livraison. Ne confondez pas demande (50) et quantité réellement disponible (30).', 'La livraison consomme à la fois le stock physique et sa réservation.', 'Dans Opérations, saisissez 30 pour la quantité livrée puis cliquez sur Valider. Vérifiez que 50 commandées moins 30 livrées laissent 20 restantes.'],
    solution:['Avec le rôle magasinier, ouvrez Inventaire → Opérations → Livraisons et choisissez le document lié. Fixez la quantité à 30 dans Opérations et validez contre la réservation existante.', 'Vérifiez que le stock et la réservation tombent à zéro et que la quantité livrée atteint 30.', 'La commande n’est pas modifiée. Une livraison partielle peut créer un reliquat distinct dans Odoo ; ici, la quantité restante de 20 est affichée numériquement.'],
    assumptions:[...common,stock,'La demande restante représente le reliquat ; il n’existe pas de document de transfert ou de colis distinct dans cet exercice.'],
    recap:'Une livraison partielle change les stocks et la quantité livrée sans modifier la quantité initialement commandée. La différence représente l’engagement restant.',
    vocabulary:[vocab('Bon de livraison','Instruction ou document permettant d’expédier les marchandises.'),vocab('Livraison partielle','Expédition couvrant moins que la quantité initialement commandée.'),vocab('Reliquat','Quantité restant à livrer.')],
  },
  backorder: {
    module:'Inventaire / Réapprovisionnement',
    title:'07 · Réceptionner le stock et livrer le reliquat',
    businessContext:'Le fournisseur livre 20 chaises après l’expédition des 30 premières. Enregistrez le nouvel approvisionnement avant de satisfaire le reste de la commande.',
    ticket:'Enregistrez la réception d’exactement 20 chaises, réservez-les pour Mosaic Offices puis validez la deuxième livraison. Ne laissez aucune réservation ni quantité à livrer.',
    objective:'Achever la commande initiale en enregistrant séparément réception physique, réservation et livraison.',
    criteria:{receipt:'Exactement 20 chaises supplémentaires reçues','full-delivery':'Les 50 chaises ont été livrées',reserved:'Aucune réservation en attente',stock:'Plus aucune chaise en stock physique'},
    steps:['Ouvrez Inventaire → Opérations → Réceptions et validez 20 chaises.', 'Retournez à Livraisons et réservez les 20 disponibles.', 'Validez la livraison restante ; vérifiez que les 50 ont été expédiées.'],
    hints:['La demande restante est 50 − 30 = 20. Une nouvelle réservation n’est possible qu’après l’arrivée du stock.', 'Inventaire → Opérations sépare Réceptions et Livraisons. Validez la réception d’abord, revenez à la livraison puis réservez le stock restant.', 'Dans Réceptions, fixez 20 et validez. Dans Livraisons, réservez les 20 disponibles puis validez leur livraison. Vérifiez que le total livré est 50, pas 20.'],
    solution:['Ouvrez Inventaire → Opérations → Réceptions, sélectionnez la réception en attente, saisissez 20 dans Opérations et validez. Le stock passe à 20.', 'Ouvrez Inventaire → Opérations → Livraisons et choisissez la livraison restante. Réservez les 20 unités pour la demande de la même commande client.', 'Saisissez 20 en quantité livrée et validez. Le total livré devient 50 ; le stock et la réservation reviennent à zéro.'],
    assumptions:[...common,stock,'La réception préexistante représente une livraison fournisseur déjà autorisée. Sa validation enregistre seulement l’arrivée physique des marchandises ; ni le processus d’achat complet, ni la facture fournisseur, ni les délais ne sont modélisés.'],
    recap:'Une suggestion d’achat, une réception physique et une affectation des marchandises à une commande sont des événements distincts. Les réceptions supplémentaires permettent de satisfaire la demande restante sans changer la commande client.',
    vocabulary:[vocab('Réception','Validation des marchandises physiquement entrées en stock.'),vocab('Réapprovisionnement','Processus de restauration du stock pour satisfaire la demande.'),vocab('Demande restante','Quantité commandée moins quantité livrée.')],
  },
  'invoice-payment': {
    module:'Comptabilité',
    title:'08 · Facturer les biens livrés et enregistrer le règlement',
    businessContext:'Les 50 chaises ont été expédiées avec la remise approuvée de 12 %. Atlas Seating facture les quantités livrées.',
    ticket:'Créez et comptabilisez une facture unique pour les 50 chaises livrées au prix convenu, remise de 12 % comprise. Enregistrez le paiement intégral de 5 280 € sans dépasser le solde dû.',
    objective:'Relier l’accord commercial et les livraisons validées à la facturation et au règlement final.',
    criteria:{'invoiced-qty':'Exactement 50 chaises facturées','invoice-total':'Montant net de la facture : 5 280 €',settlement:'5 280 € réglés au total','invoice-status':'Facture intégralement réglée'},
    steps:['Ouvrez la commande client confirmée et choisissez Créer une facture.', 'Vérifiez les lignes et le total net de 5 280 € ; confirmez pour comptabiliser.', 'Sélectionnez Payer, saisissez les 5 280 € dus et enregistrez le paiement.'],
    hints:['Facturez la quantité livrée en appliquant la remise convenue. Montant = quantité × prix unitaire × (1 − remise/100).', 'Depuis Ventes → Commandes → Commandes, Créer une facture ouvre un brouillon. Vérifiez Lignes de facture et confirmez pour comptabiliser avant le paiement. Ne saisissez pas 6 000 € sans remise.', 'Créez la facture depuis la commande, vérifiez 50 × 120 € × 0,88 = 5 280 €, confirmez la facture, puis payez 5 280 € (en un seul paiement ou plusieurs dont la somme couvre le solde).'],
    solution:['Dans Ventes → Commandes → Commandes, ouvrez la commande confirmée et cliquez sur Créer une facture après livraison des 50 chaises. Le brouillon de facture client s’ouvre.', 'Dans le formulaire de facture, vérifiez 50 chaises et 5 280 € dans Lignes de facture puis confirmez. La facture est aussi accessible depuis Comptabilité → Clients → Factures ou le raccourci Factures de la commande.', 'Cliquez sur Payer pour ouvrir Enregistrer le paiement, saisissez 5 280 € puis enregistrez le paiement. Vérifiez que la facture simulée est Payée et que le solde est nul.'],
    assumptions:[...common,payment,'Aucune taxe, détail de journal, relevé bancaire, transaction financière réelle, note de crédit ni perte n’est modélisé.'],
    recap:'Les quantités commandées et livrées correspondent à deux politiques de facturation distinctes. Ici, l’entreprise facture les quantités livrées avec règlement simplifié. La vraie comptabilité exige le bon paramétrage fiscal et le rapprochement des paiements.',
    vocabulary:[vocab('Facture brouillon','Facture modifiable, non comptabilisée.'),vocab('Facture comptabilisée','Facture confirmée dans les écritures comptables.'),vocab('Solde dû','Montant restant à payer : total facturé moins paiements enregistrés.'),vocab('Rapprochement','Correspondance entre paiements enregistrés et écritures comptables ou bancaires.')],
  },
  'independent-challenge': {
    module:'De la commande à l’encaissement',
    title:'09 · Défi : de la commande à l’encaissement',
    businessContext:'Harbor Coworking veut 24 chaises à 125 € chacune avec exactement 10 % de remise. Le stock est de 14 ; les dix chaises supplémentaires arrivent après la première expédition.',
    ticket:'Traitez cette nouvelle commande du devis au paiement. Expédiez d’abord les 14 chaises disponibles, réceptionnez les dix restantes et terminez la commande sans approbation inutile. Facturez le montant net correct et enregistrez son règlement.',
    objective:'Transférer le processus appris à un nouveau cas avec d’autres valeurs et une condition limite, sans suivre une séquence de clics imposée.',
    criteria:{customer:'Harbor Coworking est le client',quantity:'24 chaises commandées initialement',price:'Prix unitaire convenu : 125 €',discount:'Remise convenue : exactement 10 %',confirmed:'Commande client confirmée',receipt:'10 chaises supplémentaires reçues','first-shipment':'14 chaises expédiées avant la première réception',delivery:'Les 24 chaises livrées',stock:'Aucun stock physique restant',reservation:'Aucune réservation restante',invoiced:'La facture couvre les 24 chaises livrées','invoice-total':'Facture correcte : 2 700 €',paid:'Facture intégralement réglée','paid-total':'Paiement total de 2 700 € enregistré'},
    steps:['Préparez le devis et confirmez conformément à la politique de remise.', 'Expédiez le stock disponible, puis réceptionnez et livrez la quantité restante.', 'Créez, comptabilisez et réglez la facture client.'],
    hints:['Utilisez le sélecteur d’applications et les documents liés en appliquant le seuil inclusif de remise et les distinctions entre vente, inventaire et comptabilité.', 'À exactement 10 %, aucune approbation exceptionnelle n’est nécessaire. Planifiez deux expéditions selon les stocks réellement disponibles.', 'Dans Ventes, confirmez 24 × 125 € moins 10 % ; dans Inventaire, expédiez 14, réceptionnez et expédiez 10 ; créez ensuite la facture depuis la commande et réglez les 2 700 € en Comptabilité.'],
    solution:['En tant que commercial, ouvrez Ventes → Commandes → Devis et modifiez le document Harbor Coworking : 24 unités, prix unitaire 125 €, remise 10 %. Enregistrez, envoyez par e-mail et confirmez ; aucune approbation ne doit être demandée.', 'Passez au rôle de magasinier. Ouvrez la livraison liée via le raccourci Livraison ou Inventaire → Opérations → Livraisons, réservez puis validez les 14 disponibles. Il en reste dix à livrer.', 'Dans Inventaire → Opérations → Réceptions, validez la réception de dix ; retournez dans Livraisons, réservez le reste et validez la livraison de dix. Quantité commandée et livrée : 24.', 'Passez au rôle comptable, revenez à la commande client et sélectionnez Créer une facture. Vérifiez le brouillon, confirmez la facture de 2 700 € et enregistrez le règlement complet avec Payer.'],
    assumptions:[...common,pricing,stock,payment,'La première réception enregistre la quantité déjà expédiée : 14 chaises doivent être livrées avant toute réception. Une ou plusieurs expéditions totalisant 14 sont acceptées. En cas de réception trop précoce, réinitialisez la mission.'],
    recap:'Le même processus s’applique malgré des quantités, stocks et prix différents. Au seuil exact, aucune approbation n’est nécessaire. Réussir le transfert signifie atteindre seul les bons états commercial, logistique et comptable, et comprendre pourquoi.',
    vocabulary:[vocab('De la commande à l’encaissement','Processus reliant vente, exécution, facturation et règlement.'),vocab('Circuit d’exception','Processus déclenché lorsque les règles métier ordinaires ne sont pas satisfaites.'),vocab('Défi de transfert','Application des acquis à une situation réaliste différente.')],
  },
  'full-erp-capstone': {
    module:'Processus ERP complet',
    title:'10 · Évaluation finale : de l’opportunité au paiement',
    businessContext:'Riverside Labs souhaite 30 chaises à 150 € chacune avec une remise négociée de 12 %. Atlas Seating dispose de 12 chaises. Cedar Components propose les 18 restantes à 80 € l’unité. Le fournisseur arrive après la première expédition.',
    ticket:'Traitez tout le dossier : qualifiez l’opportunité, liez le devis, demandez et obtenez l’approbation explicite du responsable, confirmez et marquez l’opportunité gagnée, expédiez d’abord les chaises disponibles, achetez et réceptionnez les autres, terminez la livraison, facturez la commande complète et réglez le solde.',
    objective:'Relier indépendamment CRM, Ventes, Achats, Inventaire et Comptabilité en respectant quantités, autorisations et valeurs financières.',
    criteria:{customer:'Riverside Labs reste le client','crm-link':'Devis lié à l’opportunité CRM','crm-won':'Opportunité marquée Gagné','sales-quantity':'30 chaises commandées par le client','sales-price':'Prix de vente : 150 € par chaise','sales-discount':'Remise convenue : 12 %','sales-confirmed':'Commande client confirmée','manager-review':'Approbation explicite de la remise enregistrée','first-shipment':'12 chaises expédiées avant réception','purchase-vendor':'Fournisseur : Cedar Components','purchase-quantity':'18 chaises commandées au fournisseur','purchase-cost':'Coût d’achat : 80 € par chaise','purchase-confirmed':'Commande fournisseur confirmée',received:'18 chaises achetées réceptionnées',delivered:'Les 30 chaises ont été livrées',stock:'Aucun stock restant',reserved:'Aucune réservation en attente','invoice-quantity':'La facture couvre les 30 chaises livrées','invoice-total':'Facture avec remise correcte : 3 960 €','invoice-paid':'Facture intégralement réglée',payment:'3 960 € reçus'},
    steps:['CRM : qualifiez l’opportunité et créez son devis lié.', 'Ventes : saisissez les conditions convenues ; obtenez l’autorisation du responsable puis confirmez et marquez l’opportunité Gagné.', 'Inventaire : réservez et livrez uniquement les 12 chaises disponibles.', 'Achats : envoyez et confirmez une demande de prix à Cedar Components pour les 18 chaises manquantes.', 'Inventaire : validez la réception, réservez le solde puis terminez la livraison.', 'Comptabilité : créez et comptabilisez la facture sur quantités livrées puis réglez-la.'],
    hints:['Partez de l’opportunité et non d’un brouillon indépendant. La remise de 12 % dépasse le seuil de l’entreprise.', 'Distinguez le prix de vente (150 €) du coût fournisseur (80 €). Livrez d’abord le stock existant : une quantité commandée n’est pas physiquement reçue.', 'Un bon de commande fournisseur doit être confirmé avant réception ; ne facturez qu’après livraison client complète.', 'Calculez le chiffre d’affaires net : 30 × 150 € × (1 − 0,12).'],
    solution:['Ouvrez CRM → Pipeline ; qualifiez Riverside Labs et sélectionnez Nouveau devis. Saisissez 30 chaises à 150 € avec 12 % de remise, enregistrez et envoyez.', 'En tant que commercial, demandez la confirmation ; passez au rôle Responsable des ventes pour approuver l’exception, revenez au commercial et confirmez. Retournez dans CRM et marquez Gagné.', 'En tant que magasinier, réservez les 12 chaises disponibles et validez leur livraison avant toute réception.', 'Passez au rôle acheteur et ouvrez Achats → Commandes → Demandes de prix. Saisissez Cedar Components, 18 unités à 80 € (1 440 € au total), enregistrez, envoyez et confirmez.', 'En tant que magasinier, ouvrez le raccourci Réception de la commande fournisseur ou Inventaire → Opérations → Réceptions ; validez les 18 chaises, puis réservez et validez la livraison restante.', 'En tant que comptable, créez le brouillon de facture depuis la commande client, confirmez la facture de 3 960 € et enregistrez son paiement intégral.'],
    assumptions:[...common,crm,pricing,purchase,stock,payment,'La première réception enregistre la quantité déjà expédiée. Exactement 12 doivent être livrées avant toute réception ; une ou plusieurs expéditions initiales totalisant 12 sont acceptées.','Bien que le moteur permette au responsable d’autoriser et de confirmer directement un devis envoyé, cette évaluation exige une demande explicite du commercial puis l’approbation du responsable.'],
    recap:'La vente commence dans CRM, engage la demande du client dans Ventes, assure l’approvisionnement manquant via Achats, déplace les biens physiques dans Inventaire et clôture la créance dans Comptabilité. Il s’agit d’un seul processus métier intégré, et non de cinq formulaires indépendants.',
    vocabulary:[vocab('Processus transversal','Processus où les documents liés transportent les informations métier entre applications.'),vocab('De l’achat au paiement','Processus fournisseur plus large ; la simulation couvre les achats et la réception, mais pas la facture ni le paiement fournisseur.'),vocab('De la commande à l’encaissement','Processus client qui s’achève avec la livraison, la facturation et le règlement.')],
  },
  'contacts-related-contact':{
    module:'Gestion des contacts',title:'11 · Créer un contact associé',
    businessContext:'Mosaic Offices possède déjà une fiche société. Sa nouvelle coordinatrice des installations, Lina Torres, doit être associée à cette société pour que les équipes identifient le bon interlocuteur sans dupliquer le compte commercial.',
    ticket:'Ajoutez Lina Torres comme contact standard associé à Mosaic Offices. Indiquez son poste Facilities Coordinator et son e-mail lina.torres@example.org. Ne modifiez ni la société ni le devis existant.',
    objective:'Distinguer une fiche organisation d’un contact individuel et enregistrer correctement leur relation.',
    criteria:{'parent-company':'La société parente reste Mosaic Offices','contact-created':'Contact associé enregistré','contact-kind':'Contact standard, pas une adresse de facturation ou de livraison','contact-name':'Nom du contact : Lina Torres','contact-position':'Poste : Facilities Coordinator','contact-email':'E-mail : lina.torres@example.org','quote-preserved':'Le devis commercial reste en brouillon'},
    steps:['Ouvrez Contacts et la fiche de la société Mosaic Offices.','Dans l’onglet Contacts, ajoutez un contact associé plutôt qu’une société indépendante.','Choisissez Contact ; saisissez le nom, le poste et l’e-mail, puis enregistrez.','Ouvrez le contact enregistré pour vérifier la société parente et lancez la vérification.'],
    hints:['Une société peut avoir plusieurs personnes. La fiche parente porte la relation commerciale.','Un contact standard représente une personne. Les adresses de facturation et de livraison ont d’autres usages.','Le contact est Lina Torres, Facilities Coordinator ; l’e-mail se termine par example.org.'],
    solution:['Ouvrez Mosaic Offices, puis Ajouter dans l’onglet Contacts. Gardez le type Contact.','Saisissez Lina Torres / Facilities Coordinator / lina.torres@example.org et enregistrez. Ouvrez la nouvelle fiche pour vérifier les valeurs et la société parente.'],
    assumptions:['Simulation indépendante basée sur la documentation Contacts d’Odoo 20 ; aucune donnée client ni aucun e-mail réel.','Une société préexistante et un emplacement modifiable pour le contact. Le poste et un e-mail valide sont obligatoires pour cet exercice, pas dans toutes les configurations Odoo. Les paramètres d’adresse et de comptabilité sont omis.','Les coordonnées sont conservées dans cette seule mission. Le domaine example.org est fictif ; aucun message n’est envoyé.'],
    recap:'Les contacts associés permettent de garder la société comme compte commercial tout en précisant les interlocuteurs et leur poste. Cette structure sert aux ventes, aux achats et aux autres modules sans créer de doublons.',
    vocabulary:[vocab('Société parente','Fiche société à laquelle appartiennent les contacts associés.'),vocab('Contact associé','Personne ou adresse reliée à cette société.'),vocab('Adresse de facturation','Adresse destinée aux factures, pas simplement un autre employé.')],
  },
  'project-task-dependency':{
    module:'Gestion de projet',title:'12 · Planifier une tâche dépendante',
    businessContext:'Atlas Seating aménage les bureaux de Mosaic Offices. Maya Chen doit réaliser la visite de site avant le début de l’installation confiée à Omar Idrissi. Le responsable examinera ensuite le travail.',
    ticket:'Créez Install workstations dans Mosaic Offices fit-out, assignez-la à Omar Idrissi et liez la tâche Site survey comme prédécesseur. Terminez la visite, puis faites passer l’installation par En cours et Révision avant de la marquer Terminée.',
    objective:'Gérer des tâches liées, distinguer les colonnes Kanban des statuts et observer la libération de la dépendance après le prédécesseur.',
    criteria:{project:'Projet correct : Mosaic Offices fit-out','task-name':'Tâche d’installation créée',assignee:'Assignée à Omar Idrissi',dependency:'Site survey liée comme prédécesseur',survey:'La visite de site est terminée',review:'L’installation a atteint la révision',done:'Tâche d’installation marquée Terminée'},
    steps:['Ouvrez le projet Mosaic Offices fit-out et observez son tableau des tâches.','Créez Install workstations, assignez-la à Omar Idrissi et sélectionnez Site survey dans Bloqué par, puis enregistrez.','Essayez de déplacer la tâche en attente. Terminez la visite de site pour lever le blocage.','Revenez à l’installation, passez à En cours puis Révision et marquez-la terminée.'],
    hints:['Un prédécesseur doit être terminé avant le démarrage de son successeur. Consultez le champ Bloqué par.','En attente est un statut de tâche et non une colonne. Les étapes du projet sont configurables.','Placez le successeur en Révision avant de le marquer terminé (règle pédagogique d’Atlas Seating).'],
    solution:['Depuis le projet, sélectionnez Nouveau et saisissez Install workstations. Choisissez Omar Idrissi et Site survey comme blocage ; enregistrez au statut En attente.','Retournez dans Tâches et ouvrez Site survey. Marquez-la terminée : l’installation passe du statut En attente à En cours mais reste dans sa colonne À faire.','Ouvrez Install workstations ; choisissez l’étape En cours puis Révision et Marquer terminée. Retournez dans Tâches : les deux cartes sont terminées.'],
    assumptions:['Simulation indépendante basée sur la documentation Projet d’Odoo 20 ; aucune instance réelle.','Le projet possède une visite de site et un emplacement pour le successeur. Les colonnes sont personnalisées ; dans cet exercice, seul le statut Terminé libère le blocage et la révision précède la clôture.','Facturation, droits réels des employés, feuilles de temps, pièces jointes, courriels automatisés, annulation et approbation sont hors périmètre.'],
    recap:'Les dépendances indiquent ce qui doit être terminé avant une autre tâche. Une étape organise le tableau ; le statut indique si la tâche est en attente, active ou terminée. Les deux peuvent différer.',
    vocabulary:[vocab('Assignataire','Membre de l’équipe responsable de la tâche.'),vocab('Prédécesseur','Tâche qui bloque une autre jusqu’à satisfaction de sa condition.'),vocab('Étape Kanban','Colonne configurable dans le flux du projet.'),vocab('Statut de tâche','État d’activité indépendant de l’étape.')],
  },

  'mrp-manufacture':{
    module:'Production / MRP',title:'13 · Fabriquer un lot de bureaux',
    businessContext:'Atlas Seating fabrique désormais des bureaux Office Desk sur un seul poste d’assemblage. Dix panneaux et vingt-quatre unités de quincaillerie sont en stock. Le planificateur demande trois bureaux finis.',
    ticket:'Créez la nomenclature avec 2 panneaux et 4 unités de quincaillerie par bureau. Confirmez un ordre de fabrication de 3 bureaux, réservez ses composants, terminez l’assemblage et enregistrez les produits finis. Laissez 4 panneaux et 12 unités de quincaillerie en stock.',
    objective:'Lire les besoins en composants d’une nomenclature, distinguer réservation et consommation et enregistrer le stock fabriqué.',
    criteria:{
      'mrp-bom-panels':'Nomenclature : 2 panneaux par bureau','mrp-bom-hardware':'Nomenclature : 4 unités de quincaillerie par bureau',
      'mrp-quantity':'3 bureaux en ordre de fabrication','mrp-order-done':'Ordre de fabrication terminé',
      'stock-panels':'4 panneaux en stock physique','stock-hardware':'12 unités de quincaillerie en stock physique',
      'stock-panel-use':'6 panneaux consommés','stock-hardware-use':'12 unités de quincaillerie consommées',
      'stock-panels-reserved':'Aucun panneau réservé','stock-hardware-reserved':'Aucune quincaillerie réservée','stock-finished':'3 bureaux finis entrés en stock',
    },
    steps:[
      'Ouvrez Production → Nomenclatures. Enregistrez la recette Office Desk : 2 panneaux et 4 unités de quincaillerie.',
      'Ouvrez l’ordre de fabrication, saisissez la quantité 3, enregistrez et confirmez.',
      'Passez au rôle Magasinier ; cliquez sur Vérifier la disponibilité dans l’ordre pour réserver 6 panneaux et 12 unités de quincaillerie.',
      'Reprenez le rôle Opérateur de production. Ouvrez les ordres de travail, démarrez et terminez ; revenez à l’ordre de fabrication et produisez.',
      'Comparez les composants consommés, le stock restant et les bureaux finis avant de vérifier votre travail.',
    ],
    hints:[
      'La nomenclature exprime une recette par unité. Multipliez chaque besoin par la quantité à fabriquer.',
      'Le magasinier réserve les composants avant l’assemblage ; réserver ne diminue pas le stock physique.',
      'Trois bureaux nécessitent 6 panneaux et 12 unités de quincaillerie. Après assemblage, produisez les 3 bureaux et contrôlez les soldes.',
    ],
    solution:[
      'En tant qu’opérateur de production, enregistrez la recette de 2 panneaux et 4 unités de quincaillerie ; saisissez la quantité 3 et confirmez.',
      'Passez au magasinier et réservez intégralement les 6 panneaux et 12 unités de quincaillerie. Reprenez le rôle de production.',
      'Démarrez et terminez l’assemblage. Produisez le lot : ordre terminé et 3 bureaux en stock. Il reste 4 panneaux et 12 unités de quincaillerie.',
    ],
    assumptions:[...productionAssumptions,'Ce lot d’initiation ne nécessite pas de contrôle qualité et le poste est opérationnel. Consignes de travail, temps, coût de main-d’œuvre et rebuts sont exclus.'],
    recap:'La nomenclature définit les entrées par unité. La réservation les affecte, l’assemblage les consomme et la clôture de l’ordre augmente le stock fini une seule fois.',
    vocabulary:[vocab('Nomenclature (BoM)','Types et quantités de composants nécessaires à la fabrication.'),vocab('Ordre de fabrication (OF)','Document autorisant une quantité précise à produire.'),vocab('Ordre de travail','Opération à exécuter sur un poste de travail.'),vocab('Consommation des composants','Sortie physique du stock de matières vers la fabrication.')],
  },
  'quality-rework':{
    module:'Qualité / Production',title:'14 · Bloquer, retoucher et contrôler un lot',
    businessContext:'Deux bureaux ont été assemblés, mais attendent leur libération. Le premier contrôle révèle une fixation desserrée. Le lot doit rester indisponible en stock fini jusqu’à la correction et sa vérification.',
    ticket:'Enregistrez l’échec du contrôle qualité. Demandez à l’opérateur de retoucher la fixation et présentez de nouveau le lot au contrôle. Enregistrez la réussite seulement après correction, puis libérez les deux bureaux en stock sans consommer de nouveau jeu de composants.',
    objective:'Traiter un contrôle non conforme, faire passer le lot par une retouche et le libérer uniquement après un nouveau contrôle réussi.',
    criteria:{
      'quality-failure':'Un contrôle échoué enregistré','quality-rework':'Une retouche effectuée','quality-pass':'Nouveau contrôle réussi',
      'mrp-order-done':'Ordre de fabrication terminé','stock-panel-use':'4 panneaux consommés au total, sans double consommation',
      'stock-hardware-use':'8 unités de quincaillerie consommées au total, sans double consommation','stock-panels':'4 panneaux restants',
      'stock-hardware':'12 unités de quincaillerie restantes','stock-finished':'Exactement 2 bureaux libérés en stock',
    },
    steps:[
      'Ouvrez Qualité → Contrôles qualité et sélectionnez Échec car la fixation est desserrée.',
      'Passez au rôle Opérateur de production ; ouvrez l’ordre de fabrication lié et sélectionnez Retoucher. Le lot reste bloqué.',
      'Reprenez le rôle Contrôleur qualité et enregistrez la réussite du nouveau contrôle après correction.',
      'En tant qu’opérateur de production, retournez à l’ordre et produisez les deux bureaux. Vérifiez les soldes des composants.',
    ],
    hints:[
      'Exécution d’une opération et libération qualité sont deux événements différents. La fabrication ne signifie pas automatiquement acceptation.',
      'Le premier contrôle contient un défaut connu : enregistrer une réussite initiale serait incorrect.',
      'La retouche de cette fixation ne nécessite aucun composant supplémentaire. Libérez seulement après réussite du nouveau contrôle.',
    ],
    solution:[
      'Ouvrez le contrôle du lot en tant que contrôleur qualité et enregistrez Échec. Le stock fini doit rester nul.',
      'Passez à l’opérateur de production et effectuez Retoucher. Reprenez le rôle Contrôleur qualité et saisissez Réussite au nouveau contrôle en attente.',
      'Redevenez opérateur de production, ouvrez l’ordre et sélectionnez Produire. Deux bureaux sont libérés ; la consommation reste de 4 panneaux et 8 unités de quincaillerie.',
    ],
    assumptions:[...productionAssumptions,'Atlas Seating impose un contrôle réussi avant la libération des produits finis : règle pédagogique configurée, pas un comportement universel d’Odoo. La fixation desserrée est le défaut initial déterministe ; la retouche le corrige sans remplacer de composant. En réalité, une retouche peut nécessiter un ordre distinct, des rebuts ou d’autres mouvements.'],
    recap:'Un contrôle qualité enregistre une preuve. L’échec bloque le lot dans ce flux pédagogique ; la correction suivie d’une réussite permet sa libération sans doubler la consommation de matières.',
    vocabulary:[vocab('Point de contrôle qualité (PCQ)','Condition configurée qui déclenche une inspection.'),vocab('Contrôle Réussite / Échec','Enregistrement du respect d’une condition qualité.'),vocab('Retouche','Correction d’un produit non conforme avant son acceptation.'),vocab('Blocage qualité','Empêchement de libérer un lot non accepté.')],
  },
  'maintenance-recovery':{
    module:'Maintenance / Production',title:'15 · Rétablir un poste de travail arrêté',
    businessContext:'Les composants de trois bureaux sont déjà réservés. Le poste d’assemblage présente une panne avant le début de la première opération. La production est bloquée jusqu’à la clôture d’une demande de maintenance corrective par un technicien.',
    ticket:'Créez une demande corrective pour le poste défaillant. Passez au technicien, démarrez la réparation et enregistrez sa fin. Retournez en production, terminez le lot de trois bureaux et enregistrez le stock fini. Ne réservez ni ne consommez deux fois les composants.',
    objective:'Relier une intervention corrective à la disponibilité d’une opération de production en conservant la réservation existante.',
    criteria:{
      'maintenance-done':'Demande de maintenance corrective clôturée','maintenance-ready':'Poste de travail à nouveau opérationnel',
      'mrp-order-done':'Ordre de fabrication terminé','stock-panel-use':'6 panneaux consommés','stock-hardware-use':'12 unités de quincaillerie consommées',
      'stock-panels':'2 panneaux en stock physique','stock-hardware':'4 unités de quincaillerie en stock physique',
      'stock-panels-reserved':'Aucun panneau réservé restant','stock-hardware-reserved':'Aucune réservation de quincaillerie restante','stock-finished':'3 bureaux finis entrés en stock',
    },
    steps:[
      'Consultez l’ordre de fabrication : les matières sont réservées mais le poste de travail est en panne.',
      'Ouvrez Maintenance → Demandes de maintenance et sélectionnez Nouvelle demande pour une maintenance corrective.',
      'Passez au rôle Technicien de maintenance ; cliquez sur Démarrer la maintenance puis Marquer réparé.',
      'Reprenez le rôle Opérateur de production ; démarrez et terminez l’ordre de travail, puis sélectionnez Produire dans l’ordre de fabrication.',
    ],
    hints:[
      'La maintenance corrective traite une panne existante ; la maintenance préventive prévoit une intervention avant la panne.',
      'Conservez le même ordre de fabrication et sa réservation. Une réparation lève le blocage sans créer un nouveau lot.',
      'Le technicien répare le poste, pas les bureaux finis. Reprenez le rôle de production pour clôturer l’ordre.',
    ],
    solution:[
      'En tant qu’opérateur de production, créez une demande corrective pour le poste Assemblage défaillant dans Demandes de maintenance.',
      'En tant que technicien de maintenance, démarrez la maintenance et enregistrez la réparation ; vérifiez la disponibilité du poste.',
      'Reprenez le rôle de production, démarrez puis terminez le même ordre de travail et produisez. Les matières réservées sont consommées une seule fois, trois bureaux entrent en stock fini.',
    ],
    assumptions:[...productionAssumptions,'La mission modélise une panne bloquante et une seule demande corrective. L’opération est bloquée jusqu’à la réparation ; dans Odoo, le blocage dépend de la configuration et de la planification du poste. Stocks de maintenance, coûts et durée de réparation sont exclus.'],
    recap:'La maintenance corrective rétablit un poste indisponible. Lever le blocage permet de reprendre l’ordre déjà alimenté ; la réparation ne génère ni ne consomme de composants à elle seule.',
    vocabulary:[vocab('Poste de travail','Ressource sur laquelle une opération est planifiée et exécutée.'),vocab('Maintenance corrective','Réparation après constat d’un problème.'),vocab('Maintenance préventive','Intervention planifiée visant à éviter les pannes.'),vocab('Disponibilité des équipements','Capacité du poste à exécuter la production.')],
  },
  'production-capstone':{
    module:'Production intégrée / MRP',title:'16 · Évaluation : production, qualité et maintenance',
    businessContext:'Atlas Seating doit fabriquer en urgence quatre bureaux Office Desk. Douze panneaux et vingt unités de quincaillerie sont disponibles. Le poste d’assemblage est en panne et le premier contrôle après assemblage révélera une fixation desserrée.',
    ticket:'Fabriquez exactement 4 bureaux Office Desk avec la nomenclature standard (2 panneaux et 4 unités de quincaillerie par bureau). Résolvez la panne par maintenance corrective, enregistrez le défaut, réalisez la retouche et réussissez le nouveau contrôle avant de libérer le lot. Laissez 4 panneaux et 4 unités de quincaillerie en stock, aucune réservation et exactement 4 bureaux finis.',
    objective:'Combiner de façon autonome planification des matières, magasinage, maintenance, fabrication et qualité dans un résultat de production traçable.',
    criteria:{
      'mrp-bom-panels':'Nomenclature standard : 2 panneaux par bureau','mrp-bom-hardware':'Nomenclature standard : 4 unités de quincaillerie par bureau',
      'mrp-quantity':'Demande de fabrication : exactement 4 bureaux','maintenance-done':'Demande corrective clôturée',
      'maintenance-ready':'Poste d’assemblage opérationnel','quality-failure':'Non-conformité initiale enregistrée','quality-rework':'Une retouche corrective effectuée',
      'quality-pass':'Nouveau contrôle du lot réussi','mrp-order-done':'Ordre terminé après les contrôles maintenance et qualité',
      'stock-panel-use':'8 panneaux consommés','stock-hardware-use':'16 unités de quincaillerie consommées','stock-panels':'4 panneaux en stock physique',
      'stock-hardware':'4 unités de quincaillerie en stock physique','stock-panels-reserved':'Aucun panneau réservé restant',
      'stock-hardware-reserved':'Aucune réservation de quincaillerie restante','stock-finished':'Exactement 4 bureaux libérés en stock',
    },
    steps:[
      'Définissez la nomenclature standard, confirmez l’ordre de quatre unités et réservez ses composants.',
      'Levez la panne du poste via une demande corrective avant d’entamer la production.',
      'Exécutez l’assemblage, enregistrez l’échec du contrôle, corrigez le défaut et réussissez le nouveau contrôle.',
      'Libérez le lot et vérifiez les soldes des stocks de matières et produits finis.',
    ],
    hints:[
      'Calculez le besoin exact avant réservation : 4 × 2 panneaux et 4 × 4 unités de quincaillerie.',
      'La disponibilité de l’équipement bloque la production ; choisissez les bons rôles pour demander puis réaliser la maintenance.',
      'Une fixation desserrée impose un échec au contrôle initial. Retouchez puis réussissez le nouveau contrôle avant libération.',
      'Les soldes de composants traduisent la consommation physique et non la réservation préalable. Contrôlez stocks de matières et bureaux finis.',
    ],
    solution:[
      'En tant qu’opérateur, enregistrez la recette, fixez la quantité à 4 et confirmez. En tant que magasinier, réservez 8 panneaux et 16 unités de quincaillerie.',
      'Comme opérateur, créez la demande corrective. Le technicien démarre puis termine la maintenance pour rétablir le poste.',
      'Comme opérateur, démarrez et terminez l’assemblage ; les 8 panneaux et 16 unités de quincaillerie sont consommés, le lot reste bloqué.',
      'Comme contrôleur qualité, enregistrez Échec. L’opérateur effectue Retoucher ; le contrôleur enregistre Réussite. L’opérateur produit enfin les quatre bureaux.',
      'Vérifiez les stocks : 4 panneaux, 4 unités de quincaillerie, aucune réservation, 4 bureaux finis, poste réparé et nouveau contrôle réussi.',
    ],
    assumptions:[...productionAssumptions,'Le cas final combine un contrôle qualité obligatoire et une maintenance corrective bloquante configurés pour cette simulation. Sont exclus : réapprovisionnement automatique, routes à étapes multiples, coûts, sorties de rebut et mouvements distincts de retouche. L’évaluation commande-encaissement reste indépendante.'],
    recap:'L’ordre de fabrication relie disponibilité des composants, disponibilité de la machine, transformation physique et libération qualité. Un stock fini équilibré est indispensable mais ne suffit pas : les preuves de maintenance et de contrôle doivent aussi être correctes.',
    vocabulary:[vocab('Planification des besoins en composants (MRP)','Préparation des quantités de composants nécessaires à la fabrication.'),vocab('Solde de stock','Stock initial moins composants consommés, plus éventuels produits finis enregistrés.'),vocab('Production traçable','Fabrication reliée aux décisions opérationnelles et de qualité requises.'),vocab('Contrôle de libération','Vérification configurée à satisfaire avant l’entrée des produits acceptés en stock.')],
  },
}

const frenchLessons: Lesson[] = lessons.map(lesson => {
  const localized = translations[lesson.id]
  if (!localized) return lesson
  const { criteria, ...presentation } = localized
  return {
    ...lesson, ...presentation,
    edition:'Simulation pédagogique inspirée d’Odoo (cible sur site)',
    criteria:lesson.criteria.map(item => ({ ...item, label:criteria[item.id] ?? item.label })),
    sources:lesson.sources.map(item => ({ ...item, ...sourceText[item.title] })),
  }
})
export function localizedLessons(language: Language): Lesson[] {
  return language === 'fr' ? frenchLessons : lessons
}

export function localizedTracks(language: Language): Track[] {
  if (language !== 'fr') return tracks
  const descriptions: Record<Track['id'], Pick<Track,'description'|'productVersion'>> = {
    odoo:{ description:'Seize missions interactives dans dix modules inspirés d’Odoo, dont Production, Qualité et Maintenance. Pratiquez deux évaluations distinctes : commande-encaissement et production.', productVersion:'20.0 · simulation pédagogique' },
    sap:{ description:'Pratique indépendante inspirée de Fiori : achats, stocks, factures fournisseur et exercices ABAP séparés. Aucune instance SAP réelle.', productVersion:'Simulation pédagogique locale inspirée de S/4HANA' },
    salesforce:{ description:'Pratique indépendante inspirée de Lightning : pistes, comptes, contacts, opportunités et exercices Apex/SOQL séparés. Le CRM ne couvre pas les stocks ni la comptabilité d’un ERP.', productVersion:'Simulation pédagogique locale inspirée de Sales Cloud' },
  }
  return tracks.map(track => ({ ...track, ...descriptions[track.id] }))
}
