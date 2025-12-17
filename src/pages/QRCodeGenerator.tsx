import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Printer, QrCode, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mockSites } from '@/lib/mockData';
import QRCode from 'qrcode';
import html2pdf from 'html2pdf.js';
import { useAuth } from '@/hooks/useAuth';

const QRCodeGenerator = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [qrCodes, setQrCodes] = useState<{ id: string; name: string; qrCode: string; dataUrl: string }[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate('/login', { replace: true });
  }, [authLoading, user, navigate]);

  const selectedSite = mockSites.find(s => s.id === selectedSiteId);

  // Éviter le rendu si le profil n'est pas encore chargé (prévention écran blanc)
  if (authLoading || (user && !profile?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  const generateQRCodes = async () => {
    if (!selectedSite) return;
    
    setIsGenerating(true);
    const generated: { id: string; name: string; qrCode: string; dataUrl: string }[] = [];

    for (const checkpoint of selectedSite.checkpoints) {
      try {
        // QR code contient l'ID unique du checkpoint pour validation
        const qrData = JSON.stringify({
          siteId: selectedSite.id,
          siteName: selectedSite.name,
          checkpointId: checkpoint.id,
          checkpointName: checkpoint.name,
          qrCode: checkpoint.qrCode,
          order: checkpoint.order,
        });
        
        // QR codes grands avec correction d'erreur maximale (H = 30% récupération)
        const dataUrl = await QRCode.toDataURL(qrData, {
          width: 500,
          margin: 2,
          errorCorrectionLevel: 'H',
          color: {
            dark: '#000000', // Noir pur pour contraste maximal
            light: '#ffffff',
          },
        });
        
        generated.push({
          id: checkpoint.id,
          name: checkpoint.name,
          qrCode: checkpoint.qrCode || '',
          dataUrl,
        });
      } catch (err) {
        console.error('Erreur génération QR:', err);
      }
    }

    setQrCodes(generated);
    setIsGenerating(false);
  };

  const downloadPDF = async () => {
    if (!printRef.current || !selectedSite) return;

    const opt = {
      margin: 10,
      filename: `QRCodes_${selectedSite.name}_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
    };

    await html2pdf().set(opt).from(printRef.current).save();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/manager')}
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <QrCode className="h-6 w-6" />
            <h1 className="text-xl font-bold">Générateur QR Codes</h1>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-4xl mx-auto space-y-6">
        {/* Sélection du site */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Sélectionner un site
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={selectedSiteId} onValueChange={setSelectedSiteId}>
              <SelectTrigger>
                <SelectValue placeholder="Choisir un site..." />
              </SelectTrigger>
              <SelectContent>
                {mockSites.map((site) => (
                  <SelectItem key={site.id} value={site.id}>
                    {site.name} ({site.checkpoints.length} points)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedSite && (
              <div className="text-sm text-muted-foreground">
                <p><strong>Adresse:</strong> {selectedSite.address}</p>
                <p><strong>Points de contrôle:</strong> {selectedSite.checkpoints.length}</p>
              </div>
            )}

            <Button
              onClick={generateQRCodes}
              disabled={!selectedSiteId || isGenerating}
              className="w-full"
            >
              {isGenerating ? 'Génération en cours...' : 'Générer les QR Codes'}
            </Button>
          </CardContent>
        </Card>

        {/* QR Codes générés */}
        {qrCodes.length > 0 && (
          <>
            <div className="flex gap-2">
              <Button onClick={downloadPDF} className="flex-1">
                <Download className="h-4 w-4 mr-2" />
                Télécharger PDF
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" />
                Imprimer
              </Button>
            </div>

            {/* Zone imprimable - 2 QR codes par page pour taille maximale */}
            <div ref={printRef} className="bg-white p-4 rounded-lg">
              {/* Grouper par pages de 2 QR codes - grands pour scan rapide */}
              {Array.from({ length: Math.ceil(qrCodes.length / 2) }).map((_, pageIndex) => {
                const pageQrCodes = qrCodes.slice(pageIndex * 2, (pageIndex + 1) * 2);
                return (
                  <div 
                    key={pageIndex} 
                    className="qr-page"
                    style={{ 
                      pageBreakAfter: pageIndex < Math.ceil(qrCodes.length / 2) - 1 ? 'always' : 'auto',
                      pageBreakInside: 'avoid',
                      minHeight: pageIndex < Math.ceil(qrCodes.length / 2) - 1 ? '270mm' : 'auto',
                    }}
                  >
                    {/* En-tête de page */}
                    <div className="text-center mb-6 border-b-2 border-[#1e3a5f] pb-3">
                      <h2 className="text-2xl font-bold text-[#1e3a5f]">
                        QR Codes - {selectedSite?.name}
                      </h2>
                      <p className="text-gray-600">{selectedSite?.address}</p>
                      <p className="text-sm text-gray-500 mt-1">
                        Page {pageIndex + 1}/{Math.ceil(qrCodes.length / 2)} • Généré le {new Date().toLocaleDateString('fr-FR')}
                      </p>
                    </div>

                    {/* 2 QR codes par page - carrés avec pointillés de découpe */}
                    <div className="space-y-8">
                      {pageQrCodes.map((qr, index) => {
                        const globalIndex = pageIndex * 2 + index;
                        return (
                          <div
                            key={qr.id}
                            className="relative mx-auto"
                            style={{ 
                              width: '280px',
                              height: '280px',
                              pageBreakInside: 'avoid',
                              breakInside: 'avoid',
                            }}
                          >
                            {/* Bordure pointillée de découpe */}
                            <div 
                              className="absolute inset-0 border-2 border-dashed border-gray-400 rounded-lg"
                              style={{ margin: '-8px' }}
                            />
                            {/* Icône ciseaux */}
                            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-white px-2 text-gray-400 text-xs">
                              ✂ découper ici
                            </div>
                            
                            {/* Carte QR code carrée */}
                            <div className="w-full h-full border-2 border-[#1e3a5f] rounded-lg bg-white flex flex-col overflow-hidden">
                              <div className="bg-[#1e3a5f] text-white py-2 px-3 text-center">
                                <span className="font-bold text-sm">Point {globalIndex + 1} - {qr.name}</span>
                              </div>
                              <div className="flex-1 flex items-center justify-center p-2">
                                <img
                                  src={qr.dataUrl}
                                  alt={`QR Code ${qr.name}`}
                                  className="w-44 h-44 object-contain"
                                  style={{ imageRendering: 'crisp-edges' }}
                                />
                              </div>
                              <p className="text-xs text-gray-600 font-mono text-center pb-2">{qr.qrCode}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Instructions sur la dernière page uniquement */}
                    {pageIndex === Math.ceil(qrCodes.length / 2) - 1 && (
                      <div className="mt-6 pt-4 border-t-2 border-[#1e3a5f] text-center">
                        <p className="text-sm text-gray-700 font-medium">
                          <strong>Instructions:</strong> Découper chaque QR code • Plastifier • Fixer à hauteur des yeux (~1.5m du sol)
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Instructions */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-2">📋 Comment utiliser ?</h3>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Sélectionnez le site (ex: FAO)</li>
              <li>Cliquez sur "Générer les QR Codes"</li>
              <li>Téléchargez le PDF</li>
              <li>Envoyez le PDF à l'équipe sur place au Tchad</li>
              <li>Ils impriment et installent les QR codes aux points de contrôle</li>
            </ol>
            <p className="text-sm text-muted-foreground mt-3">
              <strong>Pour tester:</strong> Affichez un QR code sur votre écran et scannez-le avec l'application agent.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default QRCodeGenerator;
