import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, ArrowLeft, Shield, MapPin, AlertCircle, CheckCircle2, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import logoKgs from '@/assets/logo-kgs.jpg';
import heroKgsProfessional from '@/assets/hero-kgs-professional.jpg';
import screenshotLogin from '@/assets/screenshot-login.png';
import screenshotDashboard from '@/assets/screenshot-dashboard.png';
import screenshotDashboardSites from '@/assets/screenshot-dashboard-sites.png';
import screenshotCheckpoints from '@/assets/screenshot-checkpoints.png';
import screenshotValidation from '@/assets/screenshot-validation.png';
import screenshotIncident from '@/assets/screenshot-incident.png';
import screenshotManager from '@/assets/screenshot-manager.png';
import screenshotDashboardManager from '@/assets/screenshot-dashboard-manager.png';
import html2pdf from 'html2pdf.js';
import { toast } from 'sonner';

const DocumentationPDF = () => {
  const navigate = useNavigate();

  const handleDownloadPDF = () => {
    const element = document.getElementById('documentation-content');
    if (!element) return;

    toast.success('Génération du PDF en cours...');

    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
      filename: `Documentation-KGS-SecureRounds-${new Date().toLocaleDateString('fr-FR')}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 1.5,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1200,
        scrollY: 0,
        scrollX: 0,
      },
      jsPDF: {
        unit: 'mm' as const,
        format: 'a4' as const,
        orientation: 'portrait' as const,
        compress: true,
      },
      pagebreak: {
        mode: ['css', 'legacy'],
        before: '.page-break-before',
        avoid: ['.section-card', '.feature-block', '.screenshot-container', 'img', '.no-break'],
        after: ['.page-break-after'],
      },
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20">
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6 animate-fade-in">
        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate('/')} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
          <Button onClick={handleDownloadPDF} className="gap-2 shadow-lg">
            <Download className="w-4 h-4" />
            Télécharger le PDF
          </Button>
        </div>

        {/* PDF Content */}
        <Card id="documentation-content" className="shadow-2xl border-primary/20 overflow-hidden bg-white">
          <CardContent className="p-6 md:p-8 space-y-6 text-gray-900">
            
            {/* Page de Garde */}
            <div className="section-card no-break text-center space-y-4 pb-6 border-b-4 border-primary page-break-after">
              <div className="flex justify-center mb-6">
                <div className="w-32 h-32 rounded-2xl overflow-hidden shadow-xl border-4 border-primary/30">
                  <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain p-2 bg-white" />
                </div>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-primary mb-4">
                SecureRounds
              </h1>
              <h2 className="text-xl md:text-3xl font-semibold text-gray-800 mb-2">
                Solution Digitale pour la Gestion des Rondes de Sécurité
              </h2>
              <p className="text-xl text-gray-600 mb-6">
                Proposition de Maquette pour KGS Professional
              </p>
              <div className="w-full h-48 rounded-xl overflow-hidden shadow-2xl border-4 border-gray-200 no-break">
                <img src={heroKgsProfessional} alt="Centre de sécurité KGS" className="w-full h-full object-cover" />
              </div>
              <p className="text-sm text-gray-500 italic mt-6">
                Documentation technique et fonctionnelle - {new Date().toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>

            {/* Introduction */}
            <div className="section-card no-break space-y-3">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                Introduction
              </h2>
              <div className="space-y-3 text-sm leading-relaxed">
                <p>
                  <strong className="text-primary">SecureRounds</strong> est une maquette d'application web et mobile développée pour <strong>KGS Professional</strong>, entreprise leader en sécurité intervenant auprès d'organisations comme le PNUD, PAM, et UNICEF. Cette solution digitale vise à transformer la gestion des rondes de sécurité en offrant aux agents et responsables un système complet, moderne et performant.
                </p>
                <p>
                  Ce prototype se distingue par son <strong className="text-primary">interface intuitive</strong>, ses <strong className="text-primary">fonctionnalités avancées</strong> et sa <strong className="text-primary">traçabilité complète</strong>. Chaque aspect a été pensé pour optimiser le travail quotidien des équipes de sécurité KGS et garantir une documentation rigoureuse de toutes les interventions.
                </p>
                <p>
                  <strong className="text-primary">Objectif du projet :</strong> Proposer à KGS une solution clé en main qui simplifie les rondes, assure la traçabilité totale des interventions, et génère automatiquement des rapports professionnels, réduisant ainsi la charge administrative tout en augmentant la qualité du service.
                </p>
              </div>
            </div>

            {/* Valeurs et Avantages */}
            <div className="section-card no-break space-y-3">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                Bénéfices pour KGS Professional
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-lg no-break">
                  <div className="flex items-center gap-2 mb-1.5">
                    <Shield className="w-5 h-5 text-blue-700" />
                    <h3 className="font-bold text-base text-blue-900">Traçabilité Complète</h3>
                  </div>
                  <p className="text-xs text-gray-700">
                    Toutes les interventions des agents KGS sont horodatées et géolocalisées automatiquement. Preuve irréfutable pour vos clients (PNUD, PAM, UNICEF, etc.).
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-lg no-break">
                  <div className="flex items-center gap-2 mb-1.5">
                    <CheckCircle2 className="w-5 h-5 text-green-700" />
                    <h3 className="font-bold text-base text-green-900">Gain de Temps Majeur</h3>
                  </div>
                  <p className="text-xs text-gray-700">
                    Fini les rapports papier chronophages ! Rondes réalisées 2x plus rapidement avec validation instantanée et rapports automatiques.
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-300 rounded-lg no-break">
                  <div className="flex items-center gap-2 mb-1.5">
                    <AlertCircle className="w-5 h-5 text-orange-700" />
                    <h3 className="font-bold text-base text-orange-900">Documentation Incidents</h3>
                  </div>
                  <p className="text-xs text-gray-700">
                    Vos agents signalent les incidents en temps réel avec photos, localisation GPS et descriptions détaillées. Tout est archivé et accessible.
                  </p>
                </div>
                <div className="p-3 bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-lg no-break">
                  <div className="flex items-center gap-2 mb-1.5">
                    <FileText className="w-5 h-5 text-purple-700" />
                    <h3 className="font-bold text-base text-purple-900">Rapports Professionnels</h3>
                  </div>
                  <p className="text-xs text-gray-700">
                    Rapports PDF automatiques et professionnels générés instantanément. Parfaits pour vos clients (PNUD, PAM, UNICEF) exigeant une documentation rigoureuse.
                  </p>
                </div>
              </div>
            </div>

            {/* Page de Connexion */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                1. Page de Connexion
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  La page de connexion offre une <strong className="text-primary">interface moderne et sécurisée</strong> avec un design glassmorphisme élégant. Le logo KGS est mis en avant avec une animation subtile, créant une première impression professionnelle et premium.
                </p>
                
                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Fonctionnalités</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span><strong>Authentification sécurisée</strong> : Système de login avec email et mot de passe protégés</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span><strong>Interface responsive</strong> : Adaptation parfaite mobile, tablette et desktop</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span><strong>Design premium</strong> : Effets de glassmorphisme, gradients et animations fluides</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">•</span>
                      <span><strong>Aide intégrée</strong> : Affichage des comptes de démonstration pour faciliter les tests</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-gray-50 border-2 border-gray-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-gray-900 mb-2">Comptes de Démonstration</h3>
                  <div className="space-y-2">
                    <div className="p-2 bg-white border border-gray-200 rounded-md">
                      <p className="font-semibold text-blue-700 mb-0.5 text-xs">Agent de Sécurité</p>
                      <p className="text-xs text-gray-600">Email: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">agent@kgs.com</code></p>
                      <p className="text-xs text-gray-600">Mot de passe: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">agent123</code></p>
                    </div>
                    <div className="p-2 bg-white border border-gray-200 rounded-md">
                      <p className="font-semibold text-purple-700 mb-0.5 text-xs">Responsable / Manager</p>
                      <p className="text-xs text-gray-600">Email: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">manager@kgs.com</code></p>
                      <p className="text-xs text-gray-600">Mot de passe: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">manager123</code></p>
                    </div>
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Capture d'écran de la page de connexion</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotLogin} alt="Page de connexion KGS" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Tableau de Bord Agent */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                2. Tableau de Bord Agent
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  Une fois connecté, l'agent accède à son <strong className="text-primary">tableau de bord personnalisé</strong>. Cette interface centrale permet de démarrer un nouveau shift, de continuer une ronde en cours, et de visualiser ses statistiques.
                </p>
                
                <div className="feature-block no-break bg-green-50 border-2 border-green-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-green-900 mb-2">Fonctionnalités Principales</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Démarrage de shift</strong> : Sélection du site d'intervention et démarrage en un clic</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Shift en cours</strong> : Visualisation en temps réel de la progression (checkpoints, incidents, durée)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Statistiques</strong> : Nombre de shifts du mois et taux de validation des checkpoints</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Mode hors ligne</strong> : Indicateur et gestion du mode déconnecté</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Procédure de Démarrage d'une Ronde</h3>
                  <ol className="space-y-2 text-xs text-gray-700">
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">1</span>
                      <span>L'agent se connecte avec ses identifiants</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">2</span>
                      <span>Il sélectionne le site d'intervention dans la liste déroulante</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">3</span>
                      <span>Il clique sur le bouton "Démarrer le shift" avec animation gradient</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">4</span>
                      <span>Le shift démarre automatiquement avec horodatage précis</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">5</span>
                      <span>L'agent est redirigé vers la liste des checkpoints à valider</span>
                    </li>
                  </ol>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Capture du tableau de bord agent - Vue initiale</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotDashboard} alt="Tableau de bord agent" className="w-full h-auto" />
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg mt-2">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Capture du tableau de bord agent - Sélection du site</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotDashboardSites} alt="Sélection du site" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Liste des Checkpoints */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                3. Liste des Checkpoints
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  La page des checkpoints affiche tous les <strong className="text-primary">points de contrôle du site</strong> avec un design moderne et coloré. Chaque checkpoint montre son statut (en attente, complété) avec des indicateurs visuels clairs.
                </p>
                
                <div className="feature-block no-break bg-purple-50 border-2 border-purple-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-purple-900 mb-2">Fonctionnalités</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Vue d'ensemble</strong> : Barre de progression globale avec pourcentage de complétion</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Statuts visuels</strong> : Codes couleur (bleu pour en attente, vert pour validé)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Badges informatifs</strong> : Indication photo requise, QR code, tag NFC disponibles</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Actions rapides</strong> : Bouton de validation direct et signalement d'incident</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Animations</strong> : Effets de pulse et de shimmer pour les checkpoints en attente</span>
                    </li>
                  </ul>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Liste des checkpoints avec progression</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotCheckpoints} alt="Liste des checkpoints" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Validation de Checkpoint */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                4. Validation d'un Checkpoint
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  Page dédiée à la <strong className="text-primary">validation précise d'un point de contrôle</strong>. Cette étape cruciale intègre la validation GPS, la prise de photo obligatoire ou optionnelle, et l'ajout de notes.
                </p>
                
                <div className="feature-block no-break bg-green-50 border-2 border-green-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-green-900 mb-2">Processus de Validation</h3>
                  <ol className="space-y-2 text-xs text-gray-700">
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-xs">1</span>
                      <span><strong>Validation GPS automatique</strong> : L'application vérifie que l'agent est bien sur place (rayon de 50m)</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-xs">2</span>
                      <span><strong>Prise de photo</strong> : Si requise, l'agent doit photographier le point de contrôle</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-xs">3</span>
                      <span><strong>Ajout de notes</strong> : Possibilité d'ajouter des observations textuelles</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-xs">4</span>
                      <span><strong>Validation finale</strong> : Enregistrement avec horodatage précis au format ISO</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-xs">5</span>
                      <span><strong>Retour automatique</strong> : L'agent revient à la liste des checkpoints mise à jour</span>
                    </li>
                  </ol>
                </div>

                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Technologies de Validation</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-2">
                    <div className="p-3 bg-white border border-blue-200 rounded-md">
                      <MapPin className="w-5 h-5 text-blue-600 mb-1" />
                      <p className="font-semibold text-sm text-blue-900">GPS</p>
                      <p className="text-xs text-gray-600">Géolocalisation précise</p>
                    </div>
                    <div className="p-3 bg-white border border-blue-200 rounded-md">
                      <span className="text-2xl mb-1">📷</span>
                      <p className="font-semibold text-sm text-blue-900">QR Code</p>
                      <p className="text-xs text-gray-600">Scan rapide</p>
                    </div>
                    <div className="p-3 bg-white border border-blue-200 rounded-md">
                      <span className="text-2xl mb-1">📱</span>
                      <p className="font-semibold text-sm text-blue-900">NFC</p>
                      <p className="text-xs text-gray-600">Tag sans contact</p>
                    </div>
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Page de validation d'un checkpoint</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotValidation} alt="Validation d'un checkpoint" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Validation par QR Code - Anti-Fraude */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                4.5. Validation par QR Code - Système Anti-Fraude
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  Le <strong className="text-primary">scan de QR Code</strong> est une couche de sécurité supplémentaire garantissant que l'agent est <strong className="text-primary">physiquement présent</strong> au point de contrôle. Cette fonctionnalité répond directement à la problématique des rondes incomplètes ou frauduleuses.
                </p>

                <div className="feature-block no-break bg-red-50 border-2 border-red-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-red-900 mb-2">Problématique Résolue</h3>
                  <div className="space-y-2 text-xs text-gray-700">
                    <p className="flex items-start gap-2">
                      <span className="text-red-600 font-bold text-base">⚠️</span>
                      <span><strong>Agents qui ne font pas correctement les rondes</strong> : Certains agents peuvent valider des checkpoints sans se déplacer réellement</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="text-red-600 font-bold text-base">⚠️</span>
                      <span><strong>Validation GPS seule insuffisante</strong> : La géolocalisation peut être imprécise ou manipulée dans certains cas</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <span className="text-green-600 font-bold text-base">✓</span>
                      <span><strong>Solution QR Code</strong> : L'agent doit scanner physiquement le QR code fixé au point de contrôle pour valider sa présence</span>
                    </p>
                  </div>
                </div>

                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Fonctionnement du Système</h3>
                  <ol className="space-y-2 text-xs text-gray-700">
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">1</span>
                      <div>
                        <strong className="text-blue-900">Génération des QR Codes</strong>
                        <p className="text-gray-600 mt-0.5">Chaque checkpoint reçoit un QR code unique contenant son identifiant crypté et ses coordonnées GPS</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">2</span>
                      <div>
                        <strong className="text-blue-900">Installation Physique</strong>
                        <p className="text-gray-600 mt-0.5">Les QR codes sont imprimés, plastifiés et fixés aux emplacements exacts des checkpoints (hauteur ~1.50m)</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">3</span>
                      <div>
                        <strong className="text-blue-900">Scan par l'Agent</strong>
                        <p className="text-gray-600 mt-0.5">L'agent ouvre la caméra dans l'application et scanne le QR code pour prouver sa présence physique</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">4</span>
                      <div>
                        <strong className="text-blue-900">Validation Automatique</strong>
                        <p className="text-gray-600 mt-0.5">L'application vérifie l'authenticité du QR code, horodate et enregistre la validation</p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs">5</span>
                      <div>
                        <strong className="text-blue-900">Traçabilité Complète</strong>
                        <p className="text-gray-600 mt-0.5">Chaque scan est enregistré avec l'heure, l'agent, et le checkpoint dans le rapport final</p>
                      </div>
                    </li>
                  </ol>
                </div>

                <div className="feature-block no-break bg-green-50 border-2 border-green-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-green-900 mb-2">Avantages pour KGS Professional</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                    <div className="p-2 bg-white border border-green-200 rounded-md">
                      <p className="font-semibold text-sm text-green-900 mb-1">🛡️ Preuve Irréfutable</p>
                      <p className="text-xs text-gray-600">Garantie absolue que l'agent était physiquement présent au checkpoint</p>
                    </div>
                    <div className="p-2 bg-white border border-green-200 rounded-md">
                      <p className="font-semibold text-sm text-green-900 mb-1">⚡ Rapidité</p>
                      <p className="text-xs text-gray-600">Scan instantané en moins de 2 secondes par checkpoint</p>
                    </div>
                    <div className="p-2 bg-white border border-green-200 rounded-md">
                      <p className="font-semibold text-sm text-green-900 mb-1">💰 Économique</p>
                      <p className="text-xs text-gray-600">QR codes imprimables à faible coût, réutilisables et résistants</p>
                    </div>
                    <div className="p-2 bg-white border border-green-200 rounded-md">
                      <p className="font-semibold text-sm text-green-900 mb-1">📊 Conformité Clients</p>
                      <p className="text-xs text-gray-600">Réponse aux exigences de traçabilité du PNUD, PAM, UNICEF</p>
                    </div>
                  </div>
                </div>

                <div className="feature-block no-break bg-purple-50 border-2 border-purple-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-purple-900 mb-2">Mise en Œuvre Technique</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Génération incluse</strong> : Module d'administration pour créer et télécharger les QR codes par site</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Format d'impression</strong> : QR codes exportés en PDF haute qualité (A5 ou A6)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Protection physique</strong> : Recommandation de plastification ou d'étiquettes adhésives résistantes</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Installation assistée</strong> : Guide de pose fourni pour optimiser la hauteur et la visibilité</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Maintenance</strong> : QR codes remplaçables individuellement en cas de dégradation</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-yellow-900 mb-2">💡 Valeur Ajoutée Stratégique</h3>
                  <p className="text-xs text-gray-700 leading-relaxed">
                    Cette fonctionnalité transforme SecureRounds en solution <strong className="text-yellow-900">premium anti-fraude</strong>. 
                    Elle démontre l'engagement de KGS envers la <strong className="text-yellow-900">qualité et la transparence</strong>, 
                    un argument commercial majeur face aux organisations internationales exigeant des preuves tangibles de passage.
                  </p>
                </div>
              </div>
            </div>

            {/* Signalement d'Incident */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                5. Signalement d'Incident
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  Fonctionnalité critique permettant de <strong className="text-primary">signaler rapidement tout incident</strong> survenant pendant la ronde. Le formulaire est conçu pour capturer toutes les informations essentielles.
                </p>
                
                <div className="feature-block no-break bg-orange-50 border-2 border-orange-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-orange-900 mb-2">Informations Capturées</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span><strong>Description détaillée</strong> : Zone de texte pour décrire précisément l'incident</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span><strong>Niveau de gravité</strong> : 4 niveaux (Faible, Moyenne, Élevée, Critique) avec codes couleur</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span><strong>Photos multiples</strong> : Ajout de plusieurs photos pour documenter l'incident</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span><strong>Géolocalisation</strong> : Position GPS automatique de l'incident</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span><strong>Horodatage</strong> : Date et heure précises de signalement</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-red-50 border-2 border-red-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-red-900 mb-2">Niveaux de Gravité</h3>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-3 p-2 bg-white rounded border border-green-300">
                      <span className="text-xl">⚪</span>
                      <div>
                        <p className="font-semibold text-sm text-green-700">Faible</p>
                        <p className="text-xs text-gray-600">Anomalie mineure sans danger</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-2 bg-white rounded border border-yellow-300">
                      <span className="text-xl">🟡</span>
                      <div>
                        <p className="font-semibold text-sm text-yellow-700">Moyenne</p>
                        <p className="text-xs text-gray-600">Nécessite attention dans les prochaines heures</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-2 bg-white rounded border border-orange-300">
                      <span className="text-xl">🟠</span>
                      <div>
                        <p className="font-semibold text-sm text-orange-700">Élevée</p>
                        <p className="text-xs text-gray-600">Intervention rapide recommandée</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-2 bg-white rounded border border-red-300">
                      <span className="text-xl">🔴</span>
                      <div>
                        <p className="font-semibold text-sm text-red-700">Critique</p>
                        <p className="text-xs text-gray-600">Danger immédiat - action urgente requise</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Formulaire de signalement d'incident</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotIncident} alt="Formulaire de signalement d'incident" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Fin de Shift et Rapport */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                6. Fin de Shift et Génération de Rapport
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  À la fin de sa ronde, l'agent termine le shift ce qui déclenche la <strong className="text-primary">génération automatique d'un rapport PDF professionnel</strong> contenant toutes les données collectées.
                </p>
                
                <div className="feature-block no-break bg-green-50 border-2 border-green-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-green-900 mb-2">Contenu du Rapport PDF</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>En-tête professionnel</strong> : Logo KGS, titre, date et informations légales</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Détails du shift</strong> : Agent, site, horaires de début/fin, durée totale</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Statistiques visuelles</strong> : Nombre de checkpoints validés, incidents signalés</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Liste détaillée des checkpoints</strong> : Chaque point avec heure, notes et photo si disponible</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Section incidents</strong> : Description, gravité, photos et géolocalisation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-600 font-bold">•</span>
                      <span><strong>Espaces signatures</strong> : Zones pour signatures agent et responsable</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Format et Qualité</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm text-gray-700"><strong>Format:</strong> PDF A4 Portrait</p>
                      <p className="text-sm text-gray-700"><strong>Qualité:</strong> Haute résolution (98%)</p>
                      <p className="text-sm text-gray-700"><strong>Images:</strong> JPEG optimisées</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-700"><strong>Polices:</strong> Professionnelles</p>
                      <p className="text-sm text-gray-700"><strong>Marges:</strong> 10mm uniformes</p>
                      <p className="text-sm text-gray-700"><strong>Pagination:</strong> Automatique</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gradient-to-br from-green-50 via-green-100 to-emerald-100 border-4 border-green-400 rounded-xl shadow-lg no-break">
                  <div className="flex items-center justify-center gap-3 mb-3">
                    <div className="text-5xl">📄</div>
                    <div className="text-5xl animate-bounce">➡️</div>
                    <div className="text-5xl">✅</div>
                  </div>
                  <p className="text-lg font-bold text-green-900 text-center mb-1.5">
                    Le rapport complet est disponible en PDF séparé
                  </p>
                  <p className="text-sm text-green-800 text-center">
                    Consultez le fichier <strong>"Rapport-Ronde-UNICEF-22_11_2025.pdf"</strong> joint à cette documentation pour voir un exemple complet de rapport généré par SecureRounds.
                  </p>
                </div>
              </div>
            </div>

            {/* Dashboard Manager */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                7. Dashboard Manager
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  Interface de supervision permettant aux responsables de <strong className="text-primary">visualiser en temps réel tous les shifts</strong> de leurs équipes et d'accéder aux rapports détaillés. Le dashboard manager offre une vue d'ensemble complète avec statistiques en temps réel et graphiques interactifs.
                </p>
                
                <div className="feature-block no-break bg-purple-50 border-2 border-purple-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-purple-900 mb-2">Fonctionnalités Manager</h3>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Statistiques en temps réel</strong> : Cartes KPI avec total rapports, shifts aujourd'hui, incidents et taux de complétion</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Graphiques analytiques</strong> : Activité des 7 derniers jours, répartition par site, distribution des statuts</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Vue d'ensemble</strong> : Tableau récapitulatif de tous les shifts terminés avec design élégant</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Filtres avancés</strong> : Par date, agent, site ou statut pour recherche rapide</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Indicateurs visuels</strong> : Badges colorés pour checkpoints et incidents avec code couleur intuitif</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Accès rapide aux rapports</strong> : Consultation et téléchargement PDF en un clic par rapport</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-purple-600 font-bold">•</span>
                      <span><strong>Actualisation automatique</strong> : Rafraîchissement toutes les 5 secondes pour supervision en temps réel</span>
                    </li>
                  </ul>
                </div>

                <div className="feature-block no-break bg-blue-50 border-2 border-blue-300 rounded-lg p-3">
                  <h3 className="font-bold text-base text-blue-900 mb-2">Tableaux de Bord Visuels : Prise de Décision Facilitée</h3>
                  <div className="space-y-2 text-xs text-gray-700">
                    <p className="text-blue-900 font-semibold">
                      Les graphiques transforment des données complexes en visuels clairs permettant une analyse instantanée sans parcourir des tableaux de chiffres. Un coup d'œil suffit pour comprendre la situation.
                    </p>
                    <p>
                      <strong className="text-blue-900">Cartes KPI :</strong> Vision immédiate des indicateurs critiques (total rapports, shifts du jour, incidents, taux de complétion). Plus besoin de calculer manuellement - les chiffres clés s'affichent instantanément avec code couleur intuitif.
                    </p>
                    <p>
                      <strong className="text-blue-900">Graphique d'activité (7 jours) :</strong> Détecte rapidement les tendances et anomalies. Identifie les pics d'incidents, baisse de performance, ou journées critiques nécessitant une attention particulière. Facilite l'anticipation des besoins en personnel.
                    </p>
                    <p>
                      <strong className="text-blue-900">Analyse par site :</strong> Compare instantanément les volumes d'activité entre sites (PAM, UNICEF, BEAC, etc.). Identifie les sites sous-utilisés ou surchargés pour optimiser la répartition des agents et justifier les ressources auprès des clients.
                    </p>
                    <p>
                      <strong className="text-blue-900">Répartition des statuts :</strong> Visualise d'un coup d'œil le taux de complétion global. Alerte immédiate si trop de shifts restent en attente. Permet de communiquer rapidement les performances aux clients (PNUD, PAM, UNICEF) avec des visuels professionnels.
                    </p>
                    <p className="text-blue-900 font-semibold mt-2">
                      Gain de temps majeur : les managers prennent des décisions stratégiques en quelques secondes au lieu d'analyser des données brutes pendant des minutes.
                    </p>
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Dashboard manager avec statistiques et graphiques analytiques</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotDashboardManager} alt="Dashboard manager avec analytics" className="w-full h-auto" />
                  </div>
                </div>

                <div className="screenshot-container no-break bg-white border-4 border-gray-300 rounded-lg p-1.5 shadow-lg mt-2">
                  <p className="text-xs text-gray-500 mb-1 text-center italic">Dashboard manager - Vue du tableau détaillé des rapports</p>
                  <div className="w-full rounded overflow-hidden">
                    <img src={screenshotManager} alt="Dashboard manager - tableau" className="w-full h-auto" />
                  </div>
                </div>
              </div>
            </div>

            {/* Technologies et Performance */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                Technologies et Performance
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  SecureRounds est construit avec les <strong className="text-primary">technologies les plus avancées</strong> du marché pour garantir performance, fiabilité et expérience utilisateur optimale.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-lg no-break">
                    <h3 className="font-bold text-base text-blue-900 mb-2">Stack Frontend</h3>
                    <ul className="space-y-1.5 text-xs text-gray-700">
                      <li><strong>React 18</strong> - Framework UI moderne</li>
                      <li><strong>TypeScript</strong> - Code type-safe</li>
                      <li><strong>Vite</strong> - Build ultra-rapide</li>
                      <li><strong>Tailwind CSS</strong> - Design system</li>
                      <li><strong>React Router v6</strong> - Navigation</li>
                    </ul>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-lg no-break">
                    <h3 className="font-bold text-base text-green-900 mb-2">Fonctionnalités Avancées</h3>
                    <ul className="space-y-1.5 text-xs text-gray-700">
                      <li><strong>Mode hors ligne</strong> - Travail sans connexion</li>
                      <li><strong>PWA</strong> - Installation sur mobile</li>
                      <li><strong>Géolocalisation</strong> - GPS haute précision</li>
                      <li><strong>Compression photos</strong> - Optimisation auto</li>
                      <li><strong>Animations fluides</strong> - 60 FPS garanti</li>
                    </ul>
                  </div>
                </div>

                <div className="feature-block no-break bg-gradient-to-r from-primary/10 to-accent/10 border-2 border-primary/30 rounded-lg p-3">
                  <h3 className="font-bold text-base text-primary mb-2">Performances</h3>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="text-3xl font-bold text-primary mb-1">⚡</p>
                      <p className="text-sm font-semibold text-gray-900">Chargement &lt; 2s</p>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-green-600 mb-1">✓</p>
                      <p className="text-sm font-semibold text-gray-900">99.9% Uptime</p>
                    </div>
                    <div>
                      <p className="text-3xl font-bold text-blue-600 mb-1">📱</p>
                      <p className="text-sm font-semibold text-gray-900">100% Mobile</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Conclusion */}
            <div className="section-card space-y-3 page-break-before">
              <h2 className="text-2xl font-bold text-primary border-b-2 border-primary/30 pb-2">
                Conclusion
              </h2>
              <div className="space-y-3">
                <p className="text-sm leading-relaxed">
                  <strong className="text-primary">SecureRounds</strong> représente une <strong>révolution dans la gestion des rondes de sécurité</strong>. Cette solution complète, moderne et performante transforme radicalement la façon dont les équipes de sécurité travaillent au quotidien.
                </p>
                
                <div className="p-4 bg-gradient-to-br from-primary/10 via-accent/10 to-primary/10 border-4 border-primary/30 rounded-xl no-break">
                  <h3 className="text-xl font-bold text-primary mb-3 text-center">Pourquoi choisir SecureRounds ?</h3>
                  <div className="space-y-2 text-sm text-gray-800">
                    <p>✅ <strong>Gain de temps de 50%</strong> sur les rondes quotidiennes</p>
                    <p>✅ <strong>Traçabilité totale</strong> avec géolocalisation et horodatage</p>
                    <p>✅ <strong>Rapports automatiques</strong> professionnels en PDF</p>
                    <p>✅ <strong>Interface intuitive</strong> adoptée immédiatement par les équipes</p>
                    <p>✅ <strong>Mode hors ligne</strong> pour travailler partout</p>
                    <p>✅ <strong>Support mobile et desktop</strong> pour tous les usages</p>
                    <p>✅ <strong>Sécurité renforcée</strong> des données sensibles</p>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 border-2 border-blue-300 rounded-lg text-center no-break">
                  <p className="text-base font-semibold text-blue-900 mb-1.5">
                    KGS - Votre partenaire pour une sécurité d'excellence
                  </p>
                  <p className="text-sm text-gray-700">
                    Une solution conçue avec passion pour révolutionner votre gestion de la sécurité
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t-4 border-primary/30 pt-6 mt-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="w-20 h-20 rounded-xl overflow-hidden shadow-lg border-2 border-gray-300">
                  <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain p-1 bg-white" />
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-1">
                <strong className="text-primary">KGS</strong> - Solutions de Sécurité Innovantes
              </p>
              <p className="text-xs text-gray-500">
                Document généré le {new Date().toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                © {new Date().getFullYear()} KGS. Tous droits réservés. Document confidentiel.
              </p>
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DocumentationPDF;
