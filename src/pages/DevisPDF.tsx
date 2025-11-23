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
      margin: [8, 8, 8, 8] as [number, number, number, number],
      filename: `Devis_SecureRounds_KGS_${new Date().toLocaleDateString('fr-FR').replace(/\//g, '-')}.pdf`,
      image: { type: "jpeg" as const, quality: 0.95 },
      html2canvas: { 
        scale: 2.5, 
        useCORS: true, 
        backgroundColor: '#ffffff',
        logging: false,
        letterRendering: true,
        windowWidth: 800
      },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] as const },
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

        <Card id="devis-content" className="p-6 bg-white text-black shadow-2xl max-w-[800px]">
          {/* En-tête */}
          <div className="flex justify-between items-start mb-5 pb-4 border-b-2 border-primary/30">
            <div>
              <h1 className="text-xl font-bold text-primary mb-2">DELTARIA</h1>
              <div className="text-xs space-y-0.5">
                <p className="font-semibold">Abakar - Développeur Freelance</p>
                <p>6 rue Rimbaud</p>
                <p>64000 Pau, France</p>
                <p>Tél: 07 80 85 99 10</p>
                <p>Email: contact@deltaria.fr</p>
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold text-primary mb-1">DEVIS</h2>
              <p className="text-xs">N° DEV-2025-KGS-001</p>
              <p className="text-xs">Date: {new Date().toLocaleDateString("fr-FR")}</p>
              <p className="text-xs">Validité: 30 jours</p>
            </div>
          </div>

          {/* Informations Client */}
          <div className="mb-4">
            <h3 className="text-base font-semibold mb-2 text-primary">Client</h3>
            <div className="bg-gray-50 p-2.5 rounded border border-gray-200">
              <div className="flex items-center gap-2">
                <img src={logoKgs} alt="KGS Logo" className="h-10 w-10 object-contain" />
                <div>
                  <p className="font-bold text-sm">KGS (Karda Globale Sécurité)</p>
                  <p className="text-xs text-gray-600">Entreprise de sécurité privée</p>
                </div>
              </div>
            </div>
          </div>

          {/* Objet */}
          <div className="mb-4">
            <h3 className="text-base font-semibold mb-2 text-primary">Objet du Devis</h3>
            <p className="text-xs text-gray-700 leading-snug">
              Développement et mise en place de <strong>SecureRounds</strong> - Application web et mobile complète 
              pour la gestion digitale des rondes de sécurité, incluant validation GPS, scan QR code, 
              capture photos, gestion incidents, rapports PDF automatiques et dashboard manager.
            </p>
          </div>

          {/* Détails des Services */}
          <div className="mb-4">
            <h3 className="text-base font-semibold mb-2 text-primary">Détail des Prestations</h3>
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr className="bg-primary/10">
                  <th className="border border-gray-300 p-1.5 text-left">Description</th>
                  <th className="border border-gray-300 p-1.5 text-center w-12">Qté</th>
                  <th className="border border-gray-300 p-1.5 text-right w-24">P.U. HT</th>
                  <th className="border border-gray-300 p-1.5 text-right w-24">Total HT</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-1.5">
                    <strong className="text-[10px]">Développement Application SecureRounds</strong>
                    <div className="text-[9px] text-gray-600 mt-0.5 space-y-0.5">
                      <div>• Interface agent : auth, dashboard, validation GPS/QR anti-fraude, photos, incidents</div>
                      <div>• Dashboard manager : supervision temps réel, stats, historique</div>
                      <div>• Système QR Code : génération auto, impression badges, scan + GPS, traçabilité</div>
                      <div>• Mode offline, rapports PDF, responsive mobile/desktop</div>
                      <div>• Technologies : React 18, TypeScript, Tailwind CSS, Geolocation, html2pdf.js</div>
                    </div>
                  </td>
                  <td className="border border-gray-300 p-1.5 text-center">1</td>
                  <td className="border border-gray-300 p-1.5 text-right">2 700 €</td>
                  <td className="border border-gray-300 p-1.5 text-right font-semibold">2 700 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-1.5">
                    <strong className="text-[10px]">Tests, Documentation et Formation</strong>
                    <div className="text-[9px] text-gray-600 mt-0.5">
                      Tests complets mobile/desktop, doc technique, guide utilisateur, formation équipe
                    </div>
                  </td>
                  <td className="border border-gray-300 p-1.5 text-center">1</td>
                  <td className="border border-gray-300 p-1.5 text-right">400 €</td>
                  <td className="border border-gray-300 p-1.5 text-right font-semibold">400 €</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totaux */}
          <div className="mb-4 flex justify-end">
            <div className="w-64">
              <div className="flex justify-between py-1 border-b border-gray-300 text-xs">
                <span className="font-medium">Total HT</span>
                <span className="font-semibold">3 100 €</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-300 text-xs">
                <span className="font-medium">TVA (non applicable)</span>
                <span className="font-semibold">0 €</span>
              </div>
              <div className="flex justify-between py-1.5 bg-primary/10 px-3 -mx-3 rounded text-sm">
                <span className="font-bold">Total TTC</span>
                <span className="font-bold text-primary">3 100 €</span>
              </div>
            </div>
          </div>

          {/* Option Hébergement */}
          <div className="mb-4 bg-amber-50 border border-amber-300 rounded p-2.5">
            <h3 className="text-sm font-semibold mb-1.5 text-amber-900 flex items-center gap-1.5">
              <span className="text-[9px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-bold">OPTION</span>
              Hébergement & Infrastructure
            </h3>
            <div className="space-y-1 text-gray-700">
              <p className="font-medium text-xs">400 € / an (optionnel)</p>
              <ul className="space-y-0.5 text-[9px] ml-3">
                <li>• Cloud haute dispo (99.9%), BDD sécurisée, sauvegardes quotidiennes</li>
                <li>• Domaine personnalisé + SSL, monitoring, maintenance, maj sécurité</li>
                <li>• Support technique prioritaire</li>
              </ul>
              <p className="text-[8px] text-gray-600 italic mt-1">
                * KGS peut choisir son hébergeur. Cette option = solution clé en main avec support inclus.
              </p>
            </div>
          </div>

          {/* Technologies */}
          <div className="mb-3 bg-blue-50 border border-blue-200 rounded p-2">
            <h3 className="text-sm font-semibold mb-1.5 text-blue-900">Technologies Utilisées</h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[9px] text-gray-700">
              <div>• React 18 + TypeScript</div>
              <div>• Tailwind CSS + Animations</div>
              <div>• React Router Dom</div>
              <div>• html2pdf.js (PDF)</div>
              <div>• Geolocation API</div>
              <div>• LocalStorage (offline)</div>
              <div>• Lucide Icons</div>
              <div>• Shadcn/ui Components</div>
            </div>
          </div>

          {/* Conditions */}
          <div className="mb-4">
            <h3 className="text-base font-semibold mb-2 text-primary">Conditions et Modalités</h3>
            <div className="space-y-1 text-[10px] text-gray-700">
              <p><strong>Paiement:</strong> 50% à la commande (1 550€), 50% à la livraison (1 550€)</p>
              <p><strong>Délai:</strong> 3-4 semaines après validation devis et acompte</p>
              <p><strong>Validité:</strong> 30 jours à compter de la date d'émission</p>
              <p><strong>Livraison:</strong> Code source, app déployée, documentation technique</p>
              <p><strong>Support:</strong> 30 jours gratuit après livraison</p>
              <p><strong>Propriété:</strong> Code source propriété de KGS à la livraison</p>
              <p><strong>Option hébergement:</strong> Annuelle, résiliable avec préavis 30 jours</p>
            </div>
          </div>

          {/* Signature */}
          <div className="flex justify-between mt-6 pt-4 border-t-2 border-gray-300">
            <div className="text-center">
              <p className="mb-8 text-[10px] font-medium">Bon pour accord</p>
              <div className="border-t border-gray-400 pt-1 w-36">
                <p className="text-[10px] font-semibold">KGS</p>
                <p className="text-[8px] text-gray-500">Signature et cachet</p>
              </div>
            </div>
            <div className="text-center">
              <p className="mb-8 text-[10px] font-medium">Pour DELTARIA</p>
              <div className="border-t border-gray-400 pt-1 w-36">
                <p className="text-[10px] font-semibold">Abakar</p>
                <p className="text-[8px] text-gray-500">Développeur</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-gray-200 text-center text-[8px] text-gray-500 space-y-0.5">
            <p className="font-medium">DELTARIA - Abakar, Développeur Freelance Spécialisé Applications Web & Mobile</p>
            <p>6 rue Rimbaud, 64000 Pau, France - Tél: 07 80 85 99 10</p>
            <p>SIRET: En cours - TVA non applicable, art. 293 B du CGI</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DevisPDF;