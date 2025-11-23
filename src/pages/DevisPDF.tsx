import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Download, ArrowLeft } from "lucide-react";
import html2pdf from "html2pdf.js";
import logoKgs from "@/assets/logo-kgs.jpg";
import { toast } from "sonner";

const DevisPDF = () => {
  const navigate = useNavigate();

  const handleDownloadPDF = () => {
    const element = document.getElementById("devis-content");
    if (!element) {
      toast.error("Erreur lors de la génération du PDF");
      return;
    }

    toast.success("Génération du PDF en cours...");
    
    const opt = {
      margin: 10,
      filename: `Devis_SecureRounds_KGS_${new Date().toLocaleDateString('fr-FR').replace(/\//g, '-')}.pdf`,
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] },
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>
          <Button onClick={handleDownloadPDF} className="gap-2 shadow-lg">
            <Download className="h-4 w-4" />
            Télécharger PDF
          </Button>
        </div>

        <Card id="devis-content" className="p-8 md:p-12 bg-white text-black shadow-2xl">
          {/* En-tête */}
          <div className="flex justify-between items-start mb-8 pb-8 border-b-2 border-primary/30">
            <div>
              <h1 className="text-2xl font-bold text-primary mb-4">DELTARIA</h1>
              <div className="text-sm space-y-0.5">
                <p className="font-semibold">Abakar - Développeur Freelance</p>
                <p>6 rue Rimbaud</p>
                <p>64000 Pau, France</p>
                <p>Tél: 07 80 85 99 10</p>
                <p>Email: contact@deltaria.fr</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-3xl font-bold text-primary mb-2">DEVIS</h2>
              <p className="text-sm">N° DEV-2025-KGS-001</p>
              <p className="text-sm">Date: {new Date().toLocaleDateString("fr-FR")}</p>
              <p className="text-sm">Validité: 30 jours</p>
            </div>
          </div>

          {/* Informations Client */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-primary">Client</h3>
            <div className="bg-gray-50 p-4 rounded-lg border-2 border-gray-200">
              <div className="flex items-center gap-3 mb-2">
                <img src={logoKgs} alt="KGS Logo" className="h-12 w-12 object-contain" />
                <div>
                  <p className="font-bold text-lg">KGS Professional Security</p>
                  <p className="text-sm text-gray-600">Expert en sécurité - Partenaire PNUD, PAM, UNICEF</p>
                </div>
              </div>
              <div className="text-sm text-gray-700 space-y-0.5 mt-3">
                <p>123 Avenue de la Sécurité</p>
                <p>75001 Paris, France</p>
                <p>Tél: +33 1 23 45 67 89</p>
              </div>
            </div>
          </div>

          {/* Objet */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-primary">Objet du Devis</h3>
            <p className="text-gray-700 leading-relaxed">
              Développement et mise en place de <strong>SecureRounds</strong> - Application web et mobile complète 
              pour la gestion digitale des rondes de sécurité, incluant validation GPS, scan QR code, 
              capture photos, gestion incidents, rapports PDF automatiques et dashboard manager.
            </p>
          </div>

          {/* Détails des Services */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-primary">Détail des Prestations</h3>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-primary/10">
                  <th className="border border-gray-300 p-3 text-left">Description</th>
                  <th className="border border-gray-300 p-3 text-center w-20">Qté</th>
                  <th className="border border-gray-300 p-3 text-right w-32">P.U. HT</th>
                  <th className="border border-gray-300 p-3 text-right w-32">Total HT</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Développement Application Mobile Agent</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Interface agent complète : authentification, dashboard, liste checkpoints, 
                      validation GPS, scan QR code, capture photo (caméra arrière), signalement incidents 
                      avec photos et localisation, mode offline avec localStorage, génération rapport de shift
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">3 500,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">3 500,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Développement Dashboard Manager</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Interface supervision temps réel : vue d'ensemble tous sites, statistiques détaillées, 
                      liste shifts avec filtres, historique incidents, export rapports PDF, analytics et graphiques
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">2 500,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">2 500,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Design UI/UX Responsive et Moderne</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Design système complet avec Tailwind CSS, animations fluides, glassmorphisme, 
                      adaptation mobile/tablette/desktop, thème personnalisé aux couleurs KGS
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">1 200,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">1 200,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Fonctionnalités Avancées</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Géolocalisation GPS précise, validation proximité checkpoints, génération QR codes, 
                      gestion photos base64, système de notification toast, gestion erreurs stockage
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">1 800,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">1 800,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Génération PDF Professionnels</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Rapports de shift PDF avec logo, photos, données complètes, mise en page professionnelle, 
                      documentation technique exportable en PDF
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">800,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">800,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Tests et Documentation</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Tests fonctionnels complets (mobile/desktop), documentation technique, 
                      guide utilisateur, comptes de démonstration configurés
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">700,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">700,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Formation et Déploiement</strong>
                    <br />
                    <span className="text-xs text-gray-600">
                      Formation utilisateurs (agents et managers), support déploiement initial, 
                      assistance paramétrage sites et checkpoints (1 journée)
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">500,00 €</td>
                  <td className="border border-gray-300 p-3 text-right font-semibold">500,00 €</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totaux */}
          <div className="mb-8 flex justify-end">
            <div className="w-80">
              <div className="flex justify-between py-2 border-b border-gray-300">
                <span className="font-medium">Total HT</span>
                <span className="font-semibold">11 000,00 €</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-300">
                <span className="font-medium">TVA (20%)</span>
                <span className="font-semibold">2 200,00 €</span>
              </div>
              <div className="flex justify-between py-3 bg-primary/10 px-4 -mx-4 rounded">
                <span className="text-lg font-bold">Total TTC</span>
                <span className="text-lg font-bold text-primary">13 200,00 €</span>
              </div>
            </div>
          </div>

          {/* Technologies */}
          <div className="mb-8 bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-3 text-blue-900">Technologies Utilisées</h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-700">
              <div>• React 18 + TypeScript</div>
              <div>• Tailwind CSS + Animations</div>
              <div>• React Router Dom</div>
              <div>• html2pdf.js (Génération PDF)</div>
              <div>• Geolocation API</div>
              <div>• LocalStorage (Mode offline)</div>
              <div>• Lucide Icons</div>
              <div>• Shadcn/ui Components</div>
            </div>
          </div>

          {/* Conditions */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold mb-4 text-primary">Conditions et Modalités</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p>
                <strong>Modalités de paiement:</strong> 50% à la commande, 50% à la livraison
              </p>
              <p>
                <strong>Délai de réalisation:</strong> 4 semaines après validation du devis et réception de l'acompte
              </p>
              <p>
                <strong>Validité de l'offre:</strong> 30 jours à compter de la date d'émission
              </p>
              <p>
                <strong>Livraison:</strong> Code source complet, application déployée, documentation technique
              </p>
              <p>
                <strong>Support:</strong> 30 jours de support technique gratuit après livraison
              </p>
              <p>
                <strong>Propriété:</strong> Le code source devient propriété de KGS Professional à la livraison finale
              </p>
            </div>
          </div>

          {/* Signature */}
          <div className="flex justify-between mt-12 pt-8 border-t-2 border-gray-300">
            <div className="text-center">
              <p className="mb-16 text-sm font-medium">Bon pour accord</p>
              <div className="border-t-2 border-gray-400 pt-2 w-48">
                <p className="text-sm font-semibold">KGS Professional Security</p>
                <p className="text-xs text-gray-500">Signature et cachet</p>
              </div>
            </div>
            <div className="text-center">
              <p className="mb-16 text-sm font-medium">Pour DELTARIA</p>
              <div className="border-t-2 border-gray-400 pt-2 w-48">
                <p className="text-sm font-semibold">Abakar</p>
                <p className="text-xs text-gray-500">Développeur</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-gray-200 text-center text-xs text-gray-500 space-y-1">
            <p className="font-medium">
              DELTARIA - Abakar, Développeur Freelance Spécialisé Applications Web & Mobile
            </p>
            <p>6 rue Rimbaud, 64000 Pau, France - Tél: 07 80 85 99 10</p>
            <p>SIRET: En cours d'immatriculation - TVA non applicable, art. 293 B du CGI</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DevisPDF;