/**
 * Composant de scan de QR code.
 * Utilise la caméra pour scanner et valider les QR codes des checkpoints.
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { X, QrCode, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface QRScannerProps {
  expectedCheckpointId: string;
  expectedQRCode: string;
  onSuccess: () => void;
  onClose: () => void;
}

const QRScanner = ({ expectedCheckpointId, expectedQRCode, onSuccess, onClose }: QRScannerProps) => {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string>('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const mountedRef = useRef(true);

  // Démarrer le scanner
  const startScanner = useCallback(async () => {
    if (!mountedRef.current) return;
    
    try {
      const scannerId = 'qr-scanner-container';
      
      // Nettoyer l'ancien scanner s'il existe
      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
          scannerRef.current.clear();
        } catch {
          // Ignorer les erreurs de nettoyage
        }
      }
      
      scannerRef.current = new Html5Qrcode(scannerId);
      
      setIsScanning(true);
      setError('');

      // Calculer la taille de la zone de scan en fonction de l'écran
      const screenWidth = window.innerWidth;
      const qrBoxSize = Math.min(screenWidth - 48, 350); // Max 350px, avec marge de 24px de chaque côté

      await scannerRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 15,
          qrbox: { width: qrBoxSize, height: qrBoxSize },
          aspectRatio: 1,
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {
          // Ignorer les erreurs de scan (normal quand pas de QR visible)
        }
      );
    } catch (err) {
      console.error('Erreur scanner:', err);
      if (mountedRef.current) {
        setError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
        setIsScanning(false);
      }
    }
  }, []);

  // Arrêter le scanner proprement
  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (err) {
        console.error('Erreur arrêt scanner:', err);
      }
      scannerRef.current = null;
    }
  }, []);

  // Gérer le succès du scan
  const handleScanSuccess = useCallback(async (decodedText: string) => {
    await stopScanner();
    setIsScanning(false);

    // Essayer de parser le JSON du QR code
    try {
      const qrData = JSON.parse(decodedText);
      
      // Vérifier que c'est le bon checkpoint
      if (qrData.checkpointId === expectedCheckpointId || qrData.qrCode === expectedQRCode) {
        toast.success('QR Code validé avec succès!');
        onSuccess();
        return;
      }
      
      // Mauvais checkpoint
      const checkpointName = qrData.checkpointName || 'un autre point';
      toast.error('QR Code incorrect!');
      setError(`Ce QR code est pour "${checkpointName}". Scannez le bon QR code.`);
      
      // Redémarrer le scanner après un délai
      setTimeout(() => {
        if (mountedRef.current) startScanner();
      }, 2000);
      
    } catch {
      // Si ce n'est pas du JSON, vérifier le code brut
      if (decodedText === expectedQRCode) {
        toast.success('QR Code validé avec succès!');
        onSuccess();
        return;
      }
      
      toast.error('QR Code non reconnu');
      setError('Ce QR code ne fait pas partie du système SecureRounds.');
      
      setTimeout(() => {
        if (mountedRef.current) startScanner();
      }, 2000);
    }
  }, [expectedCheckpointId, expectedQRCode, onSuccess, stopScanner, startScanner]);

  // Initialiser et nettoyer le scanner
  useEffect(() => {
    mountedRef.current = true;
    startScanner();
    
    return () => {
      mountedRef.current = false;
      stopScanner();
    };
  }, [startScanner, stopScanner]);

  // Fermer le scanner
  const handleClose = useCallback(async () => {
    await stopScanner();
    onClose();
  }, [stopScanner, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      {/* En-tête */}
      <div className="flex items-center justify-between p-4 bg-black/50">
        <div className="flex items-center gap-2 text-white">
          <QrCode className="w-5 h-5" />
          <span className="font-semibold">Scanner le QR Code</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleClose}
          className="text-white hover:bg-white/20"
          aria-label="Fermer le scanner"
        >
          <X className="w-6 h-6" />
        </Button>
      </div>

      {/* Zone de scan - AGRANDIE pour faciliter le scan mobile */}
      <div className="flex-1 flex flex-col items-center justify-center px-3 py-4">
        <div className="w-full max-w-md aspect-square rounded-xl overflow-hidden bg-black border-2 border-white/20 shadow-2xl">
          <div id="qr-scanner-container" className="w-full h-full" />
        </div>

        {/* Instructions */}
        <div className="mt-6 text-center text-white/90 px-4">
          <p className="text-base font-medium">Pointez la caméra vers le QR code</p>
          <p className="text-sm mt-2 text-white/60">
            Centrez le QR code dans le cadre
          </p>
        </div>

        {/* Erreur */}
        {error && (
          <div className="mt-4 p-3 bg-destructive/20 border border-destructive/50 rounded-lg flex items-start gap-2 max-w-sm">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-white">{error}</p>
          </div>
        )}

        {/* Statut */}
        <div className="mt-4">
          {isScanning ? (
            <div className="flex items-center gap-2 text-success">
              <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
              <span className="text-sm">Recherche de QR code...</span>
            </div>
          ) : (
            <span className="text-sm text-white/60">Scanner inactif</span>
          )}
        </div>
      </div>

      {/* Pied de page */}
      <div className="p-4 bg-black/50">
        <Button
          variant="outline"
          onClick={handleClose}
          className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          Annuler
        </Button>
      </div>
    </div>
  );
};

export default QRScanner;
