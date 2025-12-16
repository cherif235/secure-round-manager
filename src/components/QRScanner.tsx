import { useEffect, useRef, useState } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startScanner();
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    try {
      const scannerId = 'qr-scanner-container';
      scannerRef.current = new Html5Qrcode(scannerId);
      
      setIsScanning(true);
      setError('');

      await scannerRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {
          // Ignore scan errors (normal when no QR in view)
        }
      );
    } catch (err) {
      console.error('Scanner error:', err);
      setError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
  };

  const handleScanSuccess = async (decodedText: string) => {
    await stopScanner();
    setIsScanning(false);

    try {
      const qrData = JSON.parse(decodedText);
      
      // Vérifier que c'est le bon checkpoint
      if (qrData.checkpointId === expectedCheckpointId || qrData.qrCode === expectedQRCode) {
        toast.success('QR Code validé avec succès!');
        onSuccess();
      } else {
        toast.error('QR Code incorrect! Ce code appartient à un autre point de contrôle.');
        setError(`Ce QR code est pour "${qrData.checkpointName || 'un autre point'}". Scannez le bon QR code.`);
        // Redémarrer le scanner pour réessayer
        setTimeout(() => startScanner(), 2000);
      }
    } catch {
      // Si ce n'est pas un JSON valide, vérifier si c'est le code brut
      if (decodedText === expectedQRCode) {
        toast.success('QR Code validé avec succès!');
        onSuccess();
      } else {
        toast.error('QR Code non reconnu');
        setError('Ce QR code ne fait pas partie du système SecureRounds.');
        setTimeout(() => startScanner(), 2000);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/50">
        <div className="flex items-center gap-2 text-white">
          <QrCode className="w-5 h-5" />
          <span className="font-semibold">Scanner le QR Code</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-white hover:bg-white/20"
        >
          <X className="w-6 h-6" />
        </Button>
      </div>

      {/* Scanner */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div 
          ref={containerRef}
          className="w-full max-w-sm aspect-square rounded-lg overflow-hidden bg-black"
        >
          <div id="qr-scanner-container" className="w-full h-full" />
        </div>

        {/* Instructions */}
        <div className="mt-4 text-center text-white/80">
          <p className="text-sm">Pointez la caméra vers le QR code du checkpoint</p>
          <p className="text-xs mt-1 text-white/60">
            Code attendu: {expectedQRCode}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 bg-destructive/20 border border-destructive/50 rounded-lg flex items-start gap-2 max-w-sm">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-white">{error}</p>
          </div>
        )}

        {/* Status */}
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

      {/* Footer */}
      <div className="p-4 bg-black/50">
        <Button
          variant="outline"
          onClick={onClose}
          className="w-full bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          Annuler
        </Button>
      </div>
    </div>
  );
};

export default QRScanner;
