import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Camera, X } from 'lucide-react';
import { toast } from 'sonner';

interface CameraCaptureProps {
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
}

const CameraCapture = ({ onCapture, onClose }: CameraCaptureProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const startCamera = async () => {
      try {
        setIsLoading(true);
        if (!navigator.mediaDevices?.getUserMedia) {
          setError("La caméra n'est pas supportée sur ce navigateur.");
          setIsLoading(false);
          return;
        }

        let stream: MediaStream;

        try {
          // Essayer d'abord la caméra arrière
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { exact: 'environment' } },
          });
        } catch (errorExact) {
          console.warn('Caméra arrière (exact) non disponible, tentative avec préférence arrière', errorExact);
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: 'environment' } },
            });
          } catch (errorIdeal) {
            console.warn('Préférence caméra arrière non disponible, retour aux réglages par défaut', errorIdeal);
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
            });
          }
        }


        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Erreur caméra', err);
        setError("Impossible d'accéder à la caméra. Vérifiez les autorisations du navigateur.");
        toast.error("Impossible d'accéder à la caméra");
        setIsLoading(false);
      }
    };

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    
    // Réduire la résolution pour économiser le stockage (max 640px de large)
    const maxWidth = 640;
    let width = video.videoWidth || 640;
    let height = video.videoHeight || 480;
    
    if (width > maxWidth) {
      height = (height * maxWidth) / width;
      width = maxWidth;
    }
    
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.drawImage(video, 0, 0, width, height);
    // Compression agressive (qualité 0.4) pour économiser ~80% d'espace
    const dataUrl = canvas.toDataURL('image/jpeg', 0.4);

    onCapture(dataUrl);
    toast.success('Photo prise');
    onClose();
  };

  return (
    <Card className="border-primary/40 shadow-lg">
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-primary" />
            <p className="font-medium text-sm">Prendre une photo</p>
          </div>
          <Button variant="ghost" size="icon" type="button" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {error ? (
          <p className="text-sm text-danger">{error}</p>
        ) : (
          <>
            <div className="rounded-lg overflow-hidden bg-black">
              <video
                ref={videoRef}
                className="w-full max-h-64 object-cover"
                autoPlay
                playsInline
                muted
              />
            </div>
            <Button
              type="button"
              onClick={handleCapture}
              disabled={isLoading}
              className="w-full"
            >
              <Camera className="w-4 h-4 mr-2" />
              {isLoading ? 'Initialisation...' : 'Prendre la photo'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CameraCapture;
