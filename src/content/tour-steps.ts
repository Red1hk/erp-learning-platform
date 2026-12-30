import type { TourStep } from '../lib/tourProgress'

export type TourArea = 'home' | 'platforms' | 'sap' | 'salesforce' | 'odoo' | 'catalog' | 'functional' | 'production' | 'coding' | 'coding-ticket' | 'progress' | 'guide'
export type TourPage = 'home' | 'platforms' | 'sap' | 'salesforce' | 'odoo' | 'catalog' | 'lesson' | 'coding' | 'coding-ticket' | 'progress' | 'guide'

/** A route-level visit, not a lesson ID. Changing a mission must not repeat the tour. */
export function tourAreaFor(page: TourPage, workspace: 'functional' | 'production' | 'technical' | null = null): TourArea | null {
  if (page === 'lesson') return workspace === 'functional' || workspace === 'production' ? workspace : null
  return page
}

const test = (id:string) => `[data-testid="${id}"]`
const anchor = (id:string) => `[data-tour="${id}"]`
const step = (id:string, target:string|readonly string[], enTitle:string, frTitle:string, enBody:string, frBody:string): TourStep => ({
  id, target, title:{en:enTitle,fr:frTitle}, body:{en:enBody,fr:frBody}
})

/** Real controls in reading order. Ordered alternatives cover mobile layouts and module variation. */
export const tourSteps: Record<TourArea, readonly TourStep[]> = {
  home: [
    step('start', test('portal-nav-odoo'), 'Start learning', 'Commencer à apprendre',
      'Open the platform selector, then choose functional missions or coding workshops.',
      'Ouvrez le choix des plateformes, puis sélectionnez des missions fonctionnelles ou des ateliers de code.'),
    step('platforms', [test('platform-card-odoo'), '.portal-card-stage'], 'ERP platforms', 'Plateformes ERP',
      'Odoo, SAP S/4HANA and Salesforce Sales Cloud each have their own separate training area.',
      'Odoo, SAP S/4HANA et Salesforce Sales Cloud disposent chacun de leur espace de formation.'),
    step('preferences', '.portal-preferences', 'Make yourself comfortable', 'Personnalisez votre espace',
      'Choose your language and light or dark appearance. Your choices stay on this device.',
      'Choisissez votre langue et le thème clair ou sombre. Vos préférences restent sur cet appareil.'),
    step('guide', test('portal-nav-guide'), 'Keep the guide handy', 'Gardez le guide à portée de main',
      'The full Guide remains available whenever you need it. Use the lightbulb icon to replay the tour of the current page.',
      'Le Guide complet reste accessible à tout moment. Utilisez l’icône ampoule pour revoir la visite de la page actuelle.'),
  ],
  platforms: [
    step('odoo',test('choose-platform-odoo'),'Odoo','Odoo','Practise connected ERP processes and Python customization.','Pratiquez les processus ERP liés et la personnalisation Python.'),
    step('sap',test('choose-platform-sap'),'SAP S/4HANA','SAP S/4HANA','Explore the Fiori-inspired navigation, linked procurement records and small ABAP rules.','Explorez la navigation inspirée de Fiori, les documents d’achat liés et de petites règles ABAP.'),
    step('salesforce',test('choose-platform-salesforce'),'Salesforce Sales Cloud','Salesforce Sales Cloud','Learn CRM navigation, lead conversion, opportunity management, Apex and SOQL.','Découvrez la navigation CRM, la conversion des pistes, la gestion des opportunités, Apex et SOQL.'),
  ],
  sap: [
    step('functional',[test('sap-functional-path'),test('sap-nav-functional')],'Functional practice','Pratique fonctionnelle','Choose a procurement mission and work with linked business documents using the simplified Fiori-inspired workspace.','Choisissez une mission d’achat et travaillez sur les documents métier liés dans l’espace inspiré de Fiori.'),
    step('coding',[test('sap-coding-path'),test('sap-nav-coding')],'ABAP practice','Pratique ABAP','Edit a small conditional rule, test the expected and actual outputs and apply it to a simulated business record. This is not a full ABAP runtime.','Modifiez une petite règle conditionnelle, testez les résultats attendus et obtenus, puis appliquez-la à un document simulé. Ce n’est pas un moteur ABAP complet.'),
  ],
  salesforce: [
    step('functional',[test('salesforce-functional-path'),test('salesforce-lab')],'CRM functional practice','Pratique fonctionnelle CRM','Choose a business mission, use the object navigation and move between lead, account, contact and opportunity records.','Choisissez une mission métier, puis naviguez entre les fiches piste, compte, contact et opportunité.'),
    step('coding',[test('salesforce-coding-path'),test('salesforce-lab')],'Apex and SOQL practice','Pratique Apex et SOQL','Edit a short rule or query and test it on local fixtures. Results are simulated; no real Salesforce tenant or Apex runtime is used.','Modifiez une courte règle ou requête et testez-la sur les données locales. Aucun environnement Salesforce ni moteur Apex réel n’est utilisé.'),
  ],
  odoo: [
    step('version', test('odoo-version-selector'), 'Choose your Odoo version', 'Choisissez votre version Odoo',
      'Choose 17, 18, 19 or 20. Only version-specific exercises and documented differences change. Shared work and progress stay the same.',
      'Choisissez 17, 18, 19 ou 20. Seuls les exercices par version et les différences documentées changent. Le tronc commun reste inchangé.'),
    step('functional-path', test('start-functional'), 'Functional path', 'Parcours fonctionnel',
      'Practise business processes in an Odoo-style training database, from CRM to production and finance.',
      'Pratiquez les processus métier dans une base pédagogique de type Odoo, du CRM à la production et la finance.'),
    step('coding-path', test('start-coding'), 'Coding path', 'Parcours programmation',
      'Fix a business rule using Python, test it, then deploy it into a separate simulation.',
      'Corrigez une règle métier en Python, testez-la puis déployez-la dans une simulation distincte.'),
    step('independent', '.learning-path-note', 'Learn at your pace', 'Apprenez à votre rythme',
      'Start with Functional if you are new to ERP. Each path tracks completion independently.',
      'Commencez par le fonctionnel si vous débutez en ERP. Chaque parcours suit sa progression séparément.'),
  ],
  catalog: [
    step('version', test('odoo-version-selector'), 'Choose your Odoo version', 'Choisissez votre version Odoo',
      'Choose 17, 18, 19 or 20. Only version-specific exercises and documented differences change. Shared work and progress stay the same.',
      'Choisissez 17, 18, 19 ou 20. Seuls les exercices par version et les différences documentées changent. Le tronc commun reste inchangé.'),
    step('continue', '.course-continue button', 'Pick up where you left off', 'Reprenez votre parcours',
      'Start the next unfinished mission or review the entire course if you have finished.',
      'Commencez la prochaine mission non terminée ou revoyez le parcours après l’avoir achevé.'),
    step('filter', [test('module-filter'), '.catalog-toolbar'], 'Find a module', 'Trouvez un module',
      'Open a module heading to reveal its missions, or filter by business area or mission name.',
      'Dépliez un titre de module pour voir ses missions, ou filtrez par domaine métier ou nom de mission.'),
    step('missions', ['.module-toggle[aria-expanded="true"]', '.module-toggle', '.catalog-results'], 'Choose a mission', 'Choisissez une mission',
      'Expand the module to see estimated time, role, prerequisites and completion. Open a mission to practise; assessments combine modules.',
      'Dépliez le module pour voir la durée, le rôle, les prérequis et l’état des missions. Ouvrez une mission pour pratiquer.'),
  ],
  functional: [
    step('apps', test('nav-apps'), 'Find your application', 'Trouvez votre application',
      'Open the application launcher and choose the module needed for your mission. The training database keeps its connected records.',
      'Ouvrez le lanceur d’applications et choisissez le module nécessaire. La base pédagogique conserve ses documents liés.'),
    step('role', test('role-select'), 'Check your role', 'Vérifiez votre rôle',
      'Your role controls which operations you can perform. Change roles only when the mission allows it.',
      'Votre rôle détermine les opérations autorisées. Changez de rôle uniquement si la mission le permet.'),
    step('record', ['.erp-surface .erp-control', '.erp-surface .erp-launcher-head', anchor('business-record-shortcut')], 'Work with the ERP record', 'Travaillez sur le document ERP',
      'Open a document, fill the business fields and use its available actions. Records change only when you perform an operation.',
      'Ouvrez un document, remplissez ses champs et utilisez ses actions disponibles. Les documents changent uniquement lorsque vous effectuez une opération.'),
    step('coach', [test('coach-toggle'), test('instructions-shortcut')], 'Read the business request', 'Lisez l’énoncé métier',
      'The Coach contains the request and success criteria. Guided practice has steps; independent challenges let you find the route.',
      'Le Coach contient l’énoncé et les critères de réussite. La pratique guidée propose des étapes ; le défi autonome vous laisse trouver la démarche.'),
    step('check', anchor('check-shortcut'), 'Check results', 'Vérifiez le résultat',
      'When you are ready, check your work against every business criterion. This tour does not change your record or complete the mission.',
      'Lorsque vous êtes prêt, vérifiez votre travail selon les critères métier. Cette visite ne modifie pas votre document et ne termine pas la mission.'),
  ],
  production: [
    step('apps', test('nav-apps'), 'Connected production apps', 'Applications de production liées',
      'Manufacturing, Quality, Maintenance and Inventory share the same production case. Use the launcher to move between them.',
      'Production, Qualité, Maintenance et Inventaire partagent le même cas. Utilisez le lanceur pour passer de l’un à l’autre.'),
    step('role', test('role-select'), 'Choose the right role', 'Choisissez le bon rôle',
      'Operator, warehouse, quality inspector and maintenance technician have different responsibilities. The mission determines which role changes are allowed.',
      'Opérateur, magasinier, contrôleur qualité et technicien ont des responsabilités distinctes. La mission détermine les changements de rôle autorisés.'),
    step('records', ['.mrp-workspace .erp-control', '.erp-launcher-head', anchor('business-record-shortcut')], 'Follow the production records', 'Suivez les documents de production',
      'Open the relevant order, inspection or maintenance request. Component availability, equipment and quality affect what can happen next.',
      'Ouvrez l’ordre, le contrôle ou la demande de maintenance pertinent. Les composants, équipements et contrôles influencent la suite.'),
    step('coach', [test('coach-toggle'), test('instructions-shortcut')], 'Read the production request', 'Lisez l’énoncé de production',
      'The Coach explains the current business request. In guided practice, follow its steps; independent cases only give the request and expected outcomes.',
      'Le Coach explique l’énoncé actuel. En pratique guidée, suivez ses étapes ; les cas autonomes indiquent l’énoncé et les résultats attendus.'),
    step('check', anchor('check-shortcut'), 'Validate the connected outcomes', 'Validez les résultats liés',
      'Check results when ready. Integrated production assessments group criteria by module; completing a tour does not validate a production order.',
      'Vérifiez les résultats lorsque vous êtes prêt. Les évaluations intégrées regroupent les critères par module ; cette visite ne valide aucun ordre de fabrication.'),
  ],
  coding: [
    step('version', test('odoo-version-selector'), 'Choose your Odoo version', 'Choisissez votre version Odoo',
      'Choose 17, 18, 19 or 20. Only version-specific exercises and documented differences change. Shared work and progress stay the same.',
      'Choisissez 17, 18, 19 ou 20. Seuls les exercices par version et les différences documentées changent. Le tronc commun reste inchangé.'),
    step('resume', anchor('coding-resume'), 'Start a coding workshop', 'Commencez un atelier de code',
      'Open the first unfinished coding ticket. Your coding completion is separate from functional missions.',
      'Ouvrez le premier ticket de code non terminé. Votre progression en programmation est indépendante des missions fonctionnelles.'),
    step('ticket', '.coding-ticket-card', 'Choose a business ticket', 'Choisissez un ticket métier',
      'Each workshop shows a business requirement and test cases. You will fix a rule and see its effect on a simulated ERP record.',
      'Chaque atelier présente un besoin métier et des cas de test. Vous corrigerez une règle et verrez son effet sur un document ERP simulé.'),
    step('local', '.coding-catalog .learning-path-note:not(.legacy-preview)', 'Safe practice', 'Pratique sans risque',
      'These browser exercises run restricted Python; they are not an Odoo server or real ORM, and they cannot change your functional records.',
      'Ces exercices utilisent un Python limité dans le navigateur ; ils ne sont ni un serveur Odoo ni son ORM et ne modifient pas vos documents fonctionnels.'),
  ],
  'coding-ticket': [
    step('stages', test('coding-stage'), 'Follow the ticket stages', 'Suivez les étapes du ticket',
      'Reproduce the issue, reset the record, edit the rule, test, deploy and retest. The stage bar shows where you are.',
      'Reproduisez le problème, réinitialisez le document, modifiez la règle, testez, déployez et revérifiez. La barre indique votre étape.'),
    step('record', [test('coding-reproduce'), test('coding-reset'), test('coding-retest'), test('coding-record')], 'Observe the ERP record', 'Observez le document ERP',
      'Use the business action to reproduce the issue and later verify your correction. The record shows the effect of the rule.',
      'Utilisez l’action métier pour reproduire le problème puis vérifier votre correction. Le document montre l’effet de la règle.'),
    step('editor', [test('coding-editor'), test('coding-file-patch'), '#coding-editor-heading'], 'Edit your rule', 'Modifiez votre règle',
      'After reproducing and resetting the record, edit the Python patch. The surrounding add-on files are for context.',
      'Après reproduction et réinitialisation du document, modifiez le correctif Python. Les autres fichiers du module donnent le contexte.'),
    step('tests', [test('coding-run-tests'), test('coding-deploy')], 'Test, deploy, retest', 'Testez, déployez, revérifiez',
      'Run tests. Deploy only the tested passing version, then retest the original and another business case in the simulation.',
      'Lancez les tests. Déployez uniquement la version testée et réussie, puis revérifiez le cas initial et un autre cas métier dans la simulation.'),
    step('hint', test('coding-hint'), 'Use a hint if needed', 'Utilisez un indice si nécessaire',
      'Hints and the reference solution are available here. Try solving the ticket first and compare your business outcome afterward.',
      'Les indices et la solution de référence sont disponibles ici. Essayez d’abord de résoudre le ticket, puis comparez votre résultat métier.'),
  ],
  progress: [
    step('functional', '.portal-progress-overview:not(.portal-coding-overview) .portal-progress-meter', 'Functional completion', 'Progression fonctionnelle',
      'Completed missions count once across guided and challenge modes. Resume a mission or view the detailed module breakdown.',
      'Les missions terminées comptent une seule fois, en mode guidé ou défi. Reprenez une mission ou consultez le détail par module.'),
    step('coding', test('portal-coding-progress')+' .portal-progress-meter', 'Separate coding progress', 'Progression de code séparée',
      'Coding tickets are tracked separately. Passing a coding ticket does not complete a functional mission.',
      'Les tickets de programmation sont suivis séparément. Réussir un ticket de code ne termine pas une mission fonctionnelle.'),
    step('backup', test('export-progress'), 'Back up your progress', 'Sauvegardez votre progression',
      'Progress stays in this browser. Export or import your functional backup here; coding, version exercises and SAP/Salesforce completions are separate and are not part of that backup.',
      'La progression reste dans ce navigateur. Exportez ou importez ici votre sauvegarde fonctionnelle ; la programmation, les exercices par version et les réussites SAP/Salesforce sont conservés séparément.'),
  ],
  guide: [
    step('topics', ['.guide-mobile-selector', '.guide-topic-nav button.selected'], 'Find the topic you need', 'Trouvez le sujet nécessaire',
      'Choose a topic from the list. The full guide covers navigation, missions, modules and development.',
      'Choisissez un sujet dans la liste. Le guide complet couvre la navigation, les missions, les modules et le développement.'),
    step('topic', test('guide-current-topic'), 'Read the illustrated explanation', 'Lisez l’explication illustrée',
      'Each topic explains a specific control or workflow. Use the highlighted example to understand what it does.',
      'Chaque sujet explique une commande ou un processus précis. L’exemple mis en évidence montre son fonctionnement.'),
    step('navigate', test('guide-next'), 'Browse the guide at your pace', 'Parcourez le guide à votre rythme',
      'Use Previous and Next for more topics. The page tour is separate and can be reopened with the lightbulb icon.',
      'Utilisez Précédent et Suivant pour parcourir les sujets. La visite de page est distincte et peut être relancée avec l’icône ampoule.'),
  ],
}
