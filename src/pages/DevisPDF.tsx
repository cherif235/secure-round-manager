import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Download, ArrowLeft } from "lucide-react";
import html2pdf from "html2pdf.js";
import logoKgs from "@/assets/logo-kgs.jpg";

const DevisPDF = () => {
  const navigate = useNavigate();

  const handleDownloadPDF = () => {
    const element = document.getElementById("devis-content");
    const opt = {
      margin: 10,
      filename: "Devis_SecureRounds_UNICEF.pdf",
      image: { type: "jpeg" as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const },
      pagebreak: { mode: ["avoid-all", "css", "legacy"] },
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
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
          <Button onClick={handleDownloadPDF} className="gap-2">
            <Download className="h-4 w-4" />
            Télécharger PDF
          </Button>
        </div>

        <Card id="devis-content" className="p-8 md:p-12 bg-white text-black">
          {/* En-tête */}
          <div className="flex justify-between items-start mb-8 pb-8 border-b-2 border-gray-200">
            <div>
              <img src={logoKgs} alt="KGS Logo" className="h-16 mb-4" />
              <div className="text-sm">
                <p className="font-semibold">KGS Professional Security</p>
                <p>123 Avenue de la Sécurité</p>
                <p>75001 Paris, France</p>
                <p>Tél: +33 1 23 45 67 89</p>
                <p>Email: contact@kgs-security.fr</p>
              </div>
            </div>
            <div className="text-right">
              <h1 className="text-3xl font-bold text-primary mb-2">DEVIS</h1>
              <p className="text-sm">N° DEV-2025-001</p>
              <p className="text-sm">Date: {new Date().toLocaleDateString("fr-FR")}</p>
              <p className="text-sm">Validité: 30 jours</p>
            </div>
          </div>

          {/* Informations Client */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Client</h2>
            <div className="bg-gray-50 p-4 rounded">
              <p className="font-semibold">UNICEF France</p>
              <p>3 rue Duguay-Trouin</p>
              <p>75006 Paris, France</p>
              <p>SIRET: 775 678 519 00059</p>
            </div>
          </div>

          {/* Objet */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Objet du Devis</h2>
            <p className="text-gray-700">
              Mise en place de la solution SecureRounds - Système de gestion des rondes de sécurité
              avec application mobile et dashboard manager
            </p>
          </div>

          {/* Détails des Services */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Détail des Prestations</h2>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-3 text-left">Description</th>
                  <th className="border border-gray-300 p-3 text-center w-24">Qté</th>
                  <th className="border border-gray-300 p-3 text-right w-32">P.U. HT</th>
                  <th className="border border-gray-300 p-3 text-right w-32">Total HT</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Licence SecureRounds - Application Mobile Agent</strong>
                    <br />
                    <span className="text-sm text-gray-600">
                      Application mobile complète pour agents de sécurité avec validation
                      checkpoints, gestion incidents, mode offline, géolocalisation GPS
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">20</td>
                  <td className="border border-gray-300 p-3 text-right">49,00 €</td>
                  <td className="border border-gray-300 p-3 text-right">980,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Licence SecureRounds - Dashboard Manager</strong>
                    <br />
                    <span className="text-sm text-gray-600">
                      Interface web de supervision avec analytics temps réel, génération
                      rapports PDF, gestion multi-sites
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">5</td>
                  <td className="border border-gray-300 p-3 text-right">99,00 €</td>
                  <td className="border border-gray-300 p-3 text-right">495,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Installation et Configuration</strong>
                    <br />
                    <span className="text-sm text-gray-600">
                      Déploiement de la plateforme, configuration sites et checkpoints,
                      formation utilisateurs (2 jours)
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">1</td>
                  <td className="border border-gray-300 p-3 text-right">1 500,00 €</td>
                  <td className="border border-gray-300 p-3 text-right">1 500,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Support Technique Premium</strong>
                    <br />
                    <span className="text-sm text-gray-600">
                      Assistance prioritaire 7j/7, mises à jour incluses, hotline dédiée
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">12 mois</td>
                  <td className="border border-gray-300 p-3 text-right">200,00 €</td>
                  <td className="border border-gray-300 p-3 text-right">2 400,00 €</td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-3">
                    <strong>Stockage Cloud Sécurisé</strong>
                    <br />
                    <span className="text-sm text-gray-600">
                      Hébergement données, sauvegarde automatique, conformité RGPD
                    </span>
                  </td>
                  <td className="border border-gray-300 p-3 text-center">12 mois</td>
                  <td className="border border-gray-300 p-3 text-right">150,00 €</td>
                  <td className="border border-gray-300 p-3 text-right">1 800,00 €</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totaux */}
          <div className="mb-8 flex justify-end">
            <div className="w-80">
              <div className="flex justify-between py-2 border-b border-gray-300">
                <span>Total HT</span>
                <span className="font-semibold">7 175,00 €</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-300">
                <span>TVA (20%)</span>
                <span className="font-semibold">1 435,00 €</span>
              </div>
              <div className="flex justify-between py-3 bg-gray-100 px-4 -mx-4">
                <span className="text-lg font-bold">Total TTC</span>
                <span className="text-lg font-bold text-primary">8 610,00 €</span>
              </div>
            </div>
          </div>

          {/* Conditions */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Conditions Générales</h2>
            <div className="space-y-2 text-sm text-gray-700">
              <p>
                <strong>Modalités de paiement:</strong> 40% à la commande, 30% à la livraison,
                30% à 30 jours fin de mois
              </p>
              <p>
                <strong>Délai de livraison:</strong> 15 jours ouvrés après réception du premier
                acompte
              </p>
              <p>
                <strong>Validité de l'offre:</strong> 30 jours à compter de la date d'émission
              </p>
              <p>
                <strong>Garantie:</strong> Garantie satisfait ou remboursé pendant 30 jours
              </p>
              <p>
                <strong>Formation:</strong> 2 jours de formation sur site inclus dans le tarif
              </p>
            </div>
          </div>

          {/* Signature */}
          <div className="flex justify-between mt-12 pt-8 border-t-2 border-gray-200">
            <div className="text-center">
              <p className="mb-16">Bon pour accord</p>
              <div className="border-t border-gray-400 pt-2 w-48">
                <p className="text-sm">Signature du client</p>
                <p className="text-xs text-gray-500">Précédée de "Lu et approuvé"</p>
              </div>
            </div>
            <div className="text-center">
              <p className="mb-16">Pour KGS Professional Security</p>
              <div className="border-t border-gray-400 pt-2 w-48">
                <p className="text-sm">Signature</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-gray-200 text-center text-xs text-gray-500">
            <p>
              KGS Professional Security - SAS au capital de 50 000€ - RCS Paris 123 456 789
            </p>
            <p>TVA Intracommunautaire: FR 12 123456789 - APE: 8010Z</p>
            <p>www.kgs-security.fr - contact@kgs-security.fr</p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DevisPDF;
