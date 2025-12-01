import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { Download, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import html2pdf from "html2pdf.js";
import logoKgs from "@/assets/logo-kgs.jpg";

const DevisPDF = () => {
  const navigate = useNavigate();

  const handleDownloadPDF = () => {
    const element = document.getElementById('devis-content');
    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
      filename: 'Devis_SecureRounds_KGS_2600EUR.pdf',
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { 
        scale: 2,
        useCORS: true,
        logging: false,
        letterRendering: true
      },
      jsPDF: { 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait' as const,
        compress: true
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    toast.promise(
      html2pdf().set(opt).from(element).save(),
      {
        loading: 'Génération du PDF en cours...',
        success: 'PDF téléchargé avec succès !',
        error: 'Erreur lors de la génération du PDF'
      }
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation Buttons */}
        <div className="flex gap-4 print:hidden">
          <Button
            onClick={() => navigate('/')}
            variant="outline"
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </Button>
          <Button
            onClick={handleDownloadPDF}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            <Download className="w-4 h-4" />
            Télécharger le PDF
          </Button>
        </div>

        {/* PDF Content */}
        <div id="devis-content" className="bg-white rounded-lg shadow-xl overflow-hidden">
          <Card className="border-0">
            {/* En-tête avec logo et informations */}
            <div className="p-8 space-y-6">
              {/* Logo et titre */}
              <div className="flex items-start justify-between border-b-2 border-primary/20 pb-6">
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold text-primary">DEVIS</h1>
                  <p className="text-sm text-gray-600">N° 2025-001</p>
                  <p className="text-sm text-gray-600">Date: {new Date().toLocaleDateString('fr-FR')}</p>
                </div>
                <div className="w-32 h-32 rounded-lg overflow-hidden border-2 border-gray-200">
                  <img src={logoKgs} alt="Logo KGS" className="w-full h-full object-cover" />
                </div>
              </div>

              {/* Informations Fournisseur et Client */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h2 className="font-bold text-lg text-primary border-b border-primary/30 pb-1">Fournisseur</h2>
                  <div className="text-sm space-y-1">
                    <p className="font-semibold">DELTARIA</p>
                    <p>Abakar</p>
                    <p>6 rue Rimbaud</p>
                    <p>Pau, France</p>
                    <p className="pt-2">📞 0780859910</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="font-bold text-lg text-primary border-b border-primary/30 pb-1">Client</h2>
                  <div className="text-sm space-y-1">
                    <p className="font-semibold">KGS</p>
                    <p className="text-gray-600 italic">Karda Globale Sécurité</p>
                  </div>
                </div>
              </div>

              {/* Objet du devis */}
              <div className="space-y-3 bg-blue-50 border-l-4 border-primary p-4 rounded-r-lg">
                <h2 className="font-bold text-lg text-primary">Objet du devis</h2>
                <p className="text-sm leading-relaxed">
                  Développement d'une application web et mobile <strong>SecureRounds</strong> pour la gestion digitale des rondes de sécurité.
                </p>
              </div>

              {/* Détails de la prestation */}
              <div className="space-y-4">
                <h2 className="font-bold text-xl text-primary border-b-2 border-primary/30 pb-2">Détails de la Prestation</h2>
                
                <div className="space-y-3">
                  <div className="bg-gradient-to-r from-blue-50 to-white border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-base text-primary mb-3">Développement Application SecureRounds</h3>
                    <ul className="space-y-2 text-sm ml-4">
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Interface Agent:</strong> Dashboard personnalisé, validation de checkpoints avec GPS et QR code, capture photo obligatoire</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Reporting d'incidents:</strong> Documentation complète avec photos et descriptions détaillées</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Interface Manager:</strong> Dashboard de supervision, statistiques en temps réel, gestion multi-sites</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Génération de rapports PDF:</strong> Rapports automatiques de fin de vacation avec traçabilité complète</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Mode hors-ligne:</strong> Fonctionnement sans connexion avec synchronisation automatique</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Système QR Code Anti-Fraude:</strong> Validation par scan de QR codes uniques pour chaque checkpoint</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Design Responsive:</strong> Interface optimisée pour smartphones, tablettes et ordinateurs</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary font-bold mt-1">•</span>
                        <span><strong>Technologies Modernes:</strong> React, TypeScript, Tailwind CSS pour performance et fiabilité</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Tableau de prix */}
              <div className="space-y-4">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-primary text-white">
                      <th className="text-left p-3 border border-primary">Description</th>
                      <th className="text-center p-3 border border-primary w-24">Quantité</th>
                      <th className="text-right p-3 border border-primary w-32">Prix HT</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="p-3 border border-gray-300">
                        <div>
                          <p className="font-semibold">Développement Application SecureRounds</p>
                          <p className="text-xs text-gray-600 mt-1">Application complète avec toutes fonctionnalités incluses</p>
                        </div>
                      </td>
                      <td className="text-center p-3 border border-gray-300">1</td>
                      <td className="text-right p-3 border border-gray-300 font-semibold">2 166,67 €</td>
                    </tr>
                  </tbody>
                </table>

                {/* Totaux */}
                <div className="space-y-2 border-t-2 border-primary/30 pt-4">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">Total HT</span>
                    <span>2 166,67 €</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">TVA (20%)</span>
                    <span>433,33 €</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold text-primary border-t-2 border-primary pt-3">
                    <span>Total TTC</span>
                    <span>2 600,00 €</span>
                  </div>
                </div>
              </div>

              {/* Conditions */}
              <div className="space-y-3 bg-gray-50 border border-gray-300 rounded-lg p-4">
                <h3 className="font-bold text-base text-primary">Conditions</h3>
                <ul className="space-y-1 text-xs text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span><strong>Validité:</strong> Ce devis est valable 30 jours à compter de sa date d'émission</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span><strong>Délai:</strong> Livraison sous 4 semaines après validation du devis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span><strong>Paiement:</strong> 50% à la commande, 50% à la livraison</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary">•</span>
                    <span><strong>Support:</strong> 3 mois de support technique inclus après livraison</span>
                  </li>
                </ul>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-6 border-t border-gray-300">
                <div className="space-y-12">
                  <p className="text-sm font-semibold">Pour DELTARIA</p>
                  <div className="border-t border-gray-400 pt-2">
                    <p className="text-xs text-gray-600">Signature et cachet</p>
                  </div>
                </div>
                <div className="space-y-12">
                  <p className="text-sm font-semibold">Pour KGS</p>
                  <div className="border-t border-gray-400 pt-2">
                    <p className="text-xs text-gray-600">Bon pour accord, signature et cachet</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DevisPDF;
