import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MapPin, Camera, Check, QrCode, Nfc, ArrowLeft, Upload } from 'lucide-react';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import CameraCapture from '@/components/CameraCapture';
import QRScanner from '@/components/QRScanner';

const ValidateCheckpoint = () => {
  const navigate = useNavigate();
  const { checkpointId } = useParams();
  const [currentShift, setCurrentShift] = useState(storage.getCurrentShift());
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string>('');
  const [gpsValidated, setGpsValidated] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrValidated, setQrValidated] = useState(false);

  const checkpoint = currentShift?.checkpoints.find(c => c.id === checkpointId);

  useEffect(() => {
    if (!currentShift || !checkpoint) {
      navigate('/checkpoints');
      return;
    }

    // Simulate GPS validation
    setTimeout(() => {
      setGpsValidated(true);
      toast.success('Position GPS validée');
    }, 1500);
  }, [currentShift, checkpoint, navigate]);

  if (!currentShift || !checkpoint) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('Photo upload triggered, file:', file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const photoData = reader.result as string;
        console.log('Photo loaded, length:', photoData?.length);
        setPhoto(photoData);
        toast.success('Photo ajoutée');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleValidate = () => {
    console.log('Validate clicked - GPS:', gpsValidated, 'Photo required:', checkpoint.photoRequired, 'Photo length:', photo.length);
    
    if (checkpoint.photoRequired && !photo) {
      toast.error('Une photo est requise pour ce checkpoint');
      return;
    }

    const updatedCheckpoints = currentShift.checkpoints.map(c =>
      c.id === checkpointId
        ? {
            ...c,
            status: 'completed' as const,
            validatedAt: new Date().toISOString(),
            notes,
            photo,
            distance: 23, // Mock distance
          }
        : c
    );

    const updatedShift = {
      ...currentShift,
      checkpoints: updatedCheckpoints,
    };

    const saved = storage.setCurrentShift(updatedShift);
    if (!saved) {
      toast.error("Le stockage de l'appareil est plein : impossible d'enregistrer la validation de ce checkpoint. Réduisez le nombre de photos ou terminez le shift puis réessayez.");
      return;
    }

    toast.success('Checkpoint validé avec succès!');
    navigate('/checkpoints');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-success/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/checkpoints')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* Checkpoint Info */}
        <Card className="border-primary/30 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              {checkpoint.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground">Ordre</p>
                <p className="text-lg font-bold">#{checkpoint.order}</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground">Distance</p>
                <p className="text-lg font-bold">
                  {gpsValidated ? '23m' : 'Calcul...'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* GPS Validation */}
        <Card className={gpsValidated ? 'border-success/30 bg-success/5' : ''}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  gpsValidated ? 'bg-success/20' : 'bg-muted animate-pulse'
                }`}>
                  <MapPin className={`w-6 h-6 ${gpsValidated ? 'text-success' : 'text-muted-foreground'}`} />
                </div>
                <div>
                  <p className="font-semibold">Validation GPS</p>
                  <p className="text-sm text-muted-foreground">
                    {gpsValidated ? 'Position validée' : 'Vérification en cours...'}
                  </p>
                </div>
              </div>
              {gpsValidated && <Check className="w-6 h-6 text-success" />}
            </div>
          </CardContent>
        </Card>

        {/* Alternative Validation Methods */}
        {(checkpoint.qrCode || checkpoint.nfcTag) && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm font-medium mb-3">Méthodes alternatives</p>
              <div className="flex gap-2">
                {checkpoint.qrCode && (
                  <Button 
                    variant={qrValidated ? "default" : "outline"} 
                    className={`flex-1 ${qrValidated ? 'bg-success hover:bg-success/90' : ''}`}
                    onClick={() => !qrValidated && setShowQRScanner(true)}
                    disabled={qrValidated}
                  >
                    {qrValidated ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        QR Validé
                      </>
                    ) : (
                      <>
                        <QrCode className="w-4 h-4 mr-2" />
                        Scanner QR
                      </>
                    )}
                  </Button>
                )}
                {checkpoint.nfcTag && (
                  <Button variant="outline" className="flex-1">
                    <Nfc className="w-4 h-4 mr-2" />
                    Lecture NFC
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* QR Scanner Modal */}
        {showQRScanner && checkpoint.qrCode && (
          <QRScanner
            expectedCheckpointId={checkpoint.id}
            expectedQRCode={checkpoint.qrCode}
            onSuccess={() => {
              setShowQRScanner(false);
              setQrValidated(true);
              setGpsValidated(true); // QR validation also validates presence
            }}
            onClose={() => setShowQRScanner(false)}
          />
        )}

        {/* Photo */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Photo {checkpoint.photoRequired && <span className="text-danger">*</span>}
              </Label>
              {checkpoint.photoRequired && (
                <span className="text-xs text-danger">Obligatoire</span>
              )}
            </div>

            <div className="space-y-3">
              {photo ? (
                <div className="relative">
                  <img
                    src={photo}
                    alt="Checkpoint"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="absolute top-2 right-2"
                    type="button"
                    onClick={() => {
                      setPhoto('');
                      setShowCamera(false);
                    }}
                  >
                    Changer
                  </Button>
                </div>
              ) : showCamera ? (
                <CameraCapture
                  onCapture={(dataUrl) => setPhoto(dataUrl)}
                  onClose={() => setShowCamera(false)}
                />
              ) : (
                <>
                  <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                    <span className="text-sm text-muted-foreground">Cliquer pour ajouter une photo depuis la galerie</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => setShowCamera(true)}
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Utiliser la caméra
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label>Notes (optionnel)</Label>
            <Textarea
              placeholder="Ajoutez des observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Validate Button */}
        <Button
          onClick={handleValidate}
          disabled={!gpsValidated || (checkpoint.photoRequired && photo.length === 0)}
          className="w-full bg-gradient-to-r from-success to-success/80"
          size="lg"
        >
          <Check className="w-5 h-5 mr-2" />
          Valider le checkpoint
        </Button>
      </div>
    </div>
  );
};

export default ValidateCheckpoint;
