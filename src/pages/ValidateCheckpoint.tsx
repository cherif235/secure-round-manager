/**
 * Page de validation d'un checkpoint.
 * Permet à l'agent de valider un point de contrôle avec GPS, QR et photo.
 */

import { useState, useEffect, useCallback } from 'react';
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
import { sanitizeString, isValidNotes, isValidBase64Image, isValidId } from '@/lib/validation';

const ValidateCheckpoint = () => {
  const navigate = useNavigate();
  const { checkpointId } = useParams<{ checkpointId: string }>();
  
  const [currentRound, setCurrentRound] = useState(storage.getCurrentRound());
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string>('');
  const [gpsValidated, setGpsValidated] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrValidated, setQrValidated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Récupérer le checkpoint actuel
  const checkpoint = currentRound?.checkpoints.find(c => c.id === checkpointId);

  // Vérification de sécurité au chargement
  useEffect(() => {
    // Valider l'ID du checkpoint
    if (!checkpointId || !isValidId(checkpointId)) {
      toast.error('Checkpoint invalide');
      navigate('/checkpoints');
      return;
    }
    
    if (!currentRound || !checkpoint) {
      toast.error('Aucune ronde en cours');
      navigate('/checkpoints');
      return;
    }

    // Simuler la validation GPS (en production, utiliser l'API Geolocation)
    const gpsTimer = setTimeout(() => {
      setGpsValidated(true);
      toast.success('Position GPS validée');
    }, 1500);

    return () => clearTimeout(gpsTimer);
  }, [currentRound, checkpoint, checkpointId, navigate]);

  // Gestion de l'upload de photo depuis la galerie
  const handlePhotoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Vérifier le type
    if (!file.type.startsWith('image/')) {
      toast.error('Seules les images sont acceptées');
      return;
    }
    
    // Vérifier la taille (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image trop volumineuse (max 5MB)');
      return;
    }
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const photoData = reader.result as string;
      if (isValidBase64Image(photoData)) {
        setPhoto(photoData);
        toast.success('Photo ajoutée');
      } else {
        toast.error('Format d\'image non supporté');
      }
    };
    reader.onerror = () => {
      toast.error('Erreur lors de la lecture du fichier');
    };
    reader.readAsDataURL(file);
    
    // Reset l'input
    e.target.value = '';
  }, []);

  // Gestion de la capture caméra
  const handleCameraCapture = useCallback((dataUrl: string) => {
    if (isValidBase64Image(dataUrl)) {
      setPhoto(dataUrl);
      setShowCamera(false);
      toast.success('Photo capturée');
    } else {
      toast.error('Erreur lors de la capture');
    }
  }, []);

  // Validation du checkpoint
  const handleValidate = useCallback(() => {
    if (!checkpoint || !checkpointId) {
      toast.error('Checkpoint non trouvé');
      return;
    }
    
    // Vérifier la photo si requise
    if (checkpoint.photoRequired && !photo) {
      toast.error('Une photo est requise pour ce checkpoint');
      return;
    }

    // Valider les notes
    const cleanNotes = sanitizeString(notes);
    if (!isValidNotes(cleanNotes)) {
      toast.error('Notes trop longues (max 2000 caractères)');
      return;
    }

    setIsSubmitting(true);

    // Sauvegarder la validation
    const success = storage.updateCheckpointInCurrentRound(checkpointId, {
      status: 'completed',
      validatedAt: new Date().toISOString(),
      notes: cleanNotes || undefined,
      photo: photo || undefined,
      distance: 23, // Distance simulée
    });

    if (!success) {
      toast.error('Stockage plein. Impossible de valider ce checkpoint.');
      setIsSubmitting(false);
      return;
    }

    toast.success('Checkpoint validé avec succès!');
    navigate('/checkpoints');
  }, [checkpoint, checkpointId, photo, notes, navigate]);

  // Gestion du succès QR
  const handleQRSuccess = useCallback(() => {
    setShowQRScanner(false);
    setQrValidated(true);
    setGpsValidated(true);
    toast.success('QR Code et GPS validés');
  }, []);

  // Si pas de données, ne rien afficher
  if (!currentRound || !checkpoint) return null;

  // Bouton de validation désactivé si conditions non remplies
  const canValidate = gpsValidated && (!checkpoint.photoRequired || photo.length > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-success/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/checkpoints')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* Info checkpoint */}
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

        {/* Validation GPS */}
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

        {/* Méthodes alternatives (QR/NFC) */}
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
                  <Button variant="outline" className="flex-1" disabled>
                    <Nfc className="w-4 h-4 mr-2" />
                    NFC (bientôt)
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Scanner QR */}
        {showQRScanner && checkpoint.qrCode && (
          <QRScanner
            expectedCheckpointId={checkpoint.id}
            expectedQRCode={checkpoint.qrCode}
            onSuccess={handleQRSuccess}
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
                    alt="Photo du checkpoint"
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
                  onCapture={handleCameraCapture}
                  onClose={() => setShowCamera(false)}
                />
              ) : (
                <>
                  <label className="flex flex-col items-center justify-center h-48 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                    <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                    <span className="text-sm text-muted-foreground">
                      Ajouter depuis la galerie
                    </span>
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
            <Label htmlFor="notes">Notes (optionnel)</Label>
            <Textarea
              id="notes"
              placeholder="Ajoutez des observations..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              maxLength={2000}
            />
            <p className="text-xs text-muted-foreground text-right">
              {notes.length}/2000
            </p>
          </CardContent>
        </Card>

        {/* Bouton de validation */}
        <Button
          onClick={handleValidate}
          disabled={!canValidate || isSubmitting}
          className="w-full bg-gradient-to-r from-success to-success/80"
          size="lg"
        >
          <Check className="w-5 h-5 mr-2" />
          {isSubmitting ? 'Validation...' : 'Valider le checkpoint'}
        </Button>
      </div>
    </div>
  );
};

export default ValidateCheckpoint;
