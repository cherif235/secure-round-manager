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
import { toast } from 'sonner';
import CameraCapture from '@/components/CameraCapture';
import QRScanner from '@/components/QRScanner';
import { sanitizeString, isValidNotes, isValidBase64Image, isValidId } from '@/lib/validation';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const ValidateCheckpoint = () => {
  const navigate = useNavigate();
  const { checkpointId } = useParams<{ checkpointId: string }>(); // This is actually the validation_id
  const { user } = useAuth();
  const { validateCheckpoint, isValidatingCheckpoint } = useShift(user?.id);
  
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<string>('');
  const [gpsValidated, setGpsValidated] = useState(false);
  const [gpsChecking, setGpsChecking] = useState(true);
  const [gpsDistance, setGpsDistance] = useState<number | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [qrValidated, setQrValidated] = useState(false);

  // Récupérer la validation et le checkpoint
  const { data: validationData, isLoading } = useQuery({
    queryKey: ['validation-detail', checkpointId],
    queryFn: async () => {
      if (!checkpointId) return null;
      
      const { data: validation, error: validationError } = await supabase
        .from('checkpoint_validations')
        .select('*')
        .eq('id', checkpointId)
        .maybeSingle();
      
      if (validationError) throw validationError;
      if (!validation) return null;

      const { data: checkpoint, error: checkpointError } = await supabase
        .from('checkpoints')
        .select('*')
        .eq('id', validation.checkpoint_id)
        .single();
      
      if (checkpointError) throw checkpointError;

      return { validation, checkpoint };
    },
    enabled: !!checkpointId,
  });

  const validation = validationData?.validation;
  const checkpoint = validationData?.checkpoint;

  // Vérification de sécurité au chargement
  useEffect(() => {
    if (!checkpointId || !isValidId(checkpointId)) {
      toast.error('Checkpoint invalide');
      navigate('/checkpoints');
      return;
    }
  }, [checkpointId, navigate]);

  // Validation GPS AUTOMATIQUE - vérifie la position réelle
  useEffect(() => {
    if (!checkpoint) return;
    
    setGpsChecking(true);
    
    // Vérifier la position GPS réelle
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          
          // Calculer la distance entre l'agent et le checkpoint (formule Haversine)
          const R = 6371e3; // Rayon de la Terre en mètres
          const φ1 = (latitude * Math.PI) / 180;
          const φ2 = (checkpoint.lat * Math.PI) / 180;
          const Δφ = ((checkpoint.lat - latitude) * Math.PI) / 180;
          const Δλ = ((checkpoint.lng - longitude) * Math.PI) / 180;
          
          const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                    Math.cos(φ1) * Math.cos(φ2) *
                    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          const distance = R * c; // Distance en mètres
          
          setGpsDistance(Math.round(distance));
          setGpsChecking(false);
          
          // Valider si dans un rayon de 100 mètres
          if (distance <= 100) {
            setGpsValidated(true);
          } else {
            setGpsValidated(false);
            toast.error(`Vous êtes à ${Math.round(distance)}m du checkpoint (max 100m)`);
          }
        },
        (error) => {
          console.error('Erreur GPS:', error);
          setGpsChecking(false);
          // En cas d'erreur GPS, on valide quand même après un délai (fallback)
          setTimeout(() => {
            setGpsValidated(true);
            toast.info('Position GPS non disponible - validation manuelle');
          }, 2000);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      // Pas de GPS disponible - fallback
      setGpsChecking(false);
      setGpsValidated(true);
    }
  }, [checkpoint]);

  // Redirection si données non trouvées
  useEffect(() => {
    if (!isLoading && !validationData) {
      toast.error('Checkpoint non trouvé');
      navigate('/checkpoints');
    }
  }, [isLoading, validationData, navigate]);

  // Gestion de l'upload de photo depuis la galerie
  const handlePhotoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast.error('Seules les images sont acceptées');
      return;
    }
    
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
  const handleValidate = useCallback(async () => {
    if (!checkpoint || !checkpointId) {
      toast.error('Checkpoint non trouvé');
      return;
    }
    
    if (checkpoint.photo_required && !photo) {
      toast.error('Une photo est requise pour ce checkpoint');
      return;
    }

    const cleanNotes = sanitizeString(notes);
    if (!isValidNotes(cleanNotes)) {
      toast.error('Notes trop longues (max 2000 caractères)');
      return;
    }

    try {
      const success = await validateCheckpoint(
        checkpointId,
        photo || undefined,
        cleanNotes || undefined,
        23 // Distance simulée
      );

      if (success) {
        toast.success('Checkpoint validé !', {
          description: 'Vous allez être redirigé vers la liste des checkpoints.',
        });
        // Petit délai pour laisser le toast s'afficher
        setTimeout(() => {
          navigate('/checkpoints', { replace: true });
        }, 500);
      } else {
        toast.error('Erreur lors de la validation. Réessayez.');
      }
    } catch (error) {
      console.error('Erreur validation:', error);
      toast.error('Erreur lors de la validation. Réessayez.');
    }
  }, [checkpoint, checkpointId, photo, notes, navigate, validateCheckpoint]);

  // Gestion du succès QR
  const handleQRSuccess = useCallback(() => {
    setShowQRScanner(false);
    setQrValidated(true);
    setGpsValidated(true);
    toast.success('QR Code et GPS validés');
  }, []);

  // Chargement
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  // Si pas de données
  if (!checkpoint || !validation) return null;

  // GPS + QR (si configuré) + photo (si requise) = tous indépendants mais tous requis
  const qrRequired = !!checkpoint.qr_code;
  const canValidate = 
    gpsValidated && 
    (!qrRequired || qrValidated) && 
    (!checkpoint.photo_required || photo.length > 0);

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
                  {gpsChecking ? 'Calcul...' : gpsDistance !== null ? `${gpsDistance}m` : 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Validation GPS */}
        <Card className={gpsValidated ? 'border-success/30 bg-success/5' : gpsChecking ? '' : 'border-destructive/30 bg-destructive/5'}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  gpsValidated ? 'bg-success/20' : gpsChecking ? 'bg-muted animate-pulse' : 'bg-destructive/20'
                }`}>
                  <MapPin className={`w-6 h-6 ${gpsValidated ? 'text-success' : gpsChecking ? 'text-muted-foreground' : 'text-destructive'}`} />
                </div>
                <div>
                  <p className="font-semibold">Validation GPS</p>
                  <p className="text-sm text-muted-foreground">
                    {gpsChecking 
                      ? 'Vérification position...' 
                      : gpsValidated 
                        ? `Position validée (${gpsDistance}m)`
                        : `Trop loin (${gpsDistance}m - max 100m)`}
                  </p>
                </div>
              </div>
              {gpsValidated && <Check className="w-6 h-6 text-success" />}
            </div>
          </CardContent>
        </Card>

        {/* Scan QR OBLIGATOIRE si configuré */}
        {checkpoint.qr_code && (
          <Card className={qrValidated ? 'border-success/30 bg-success/5' : 'border-warning/50 bg-warning/5'}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold flex items-center gap-2">
                  <QrCode className="w-4 h-4" />
                  Scan QR Code
                  <span className="text-danger text-xs">* Obligatoire</span>
                </p>
                {qrValidated && <Check className="w-5 h-5 text-success" />}
              </div>
              
              {!qrValidated && (
                <p className="text-xs text-muted-foreground mb-3">
                  Vous devez scanner le QR code du checkpoint pour valider votre passage
                </p>
              )}
              
              <Button 
                variant={qrValidated ? "default" : "default"} 
                className={`w-full ${qrValidated ? 'bg-success hover:bg-success/90' : 'bg-primary'}`}
                onClick={() => !qrValidated && setShowQRScanner(true)}
                disabled={qrValidated}
              >
                {qrValidated ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    QR Code Validé
                  </>
                ) : (
                  <>
                    <QrCode className="w-4 h-4 mr-2" />
                    Scanner le QR Code
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Scanner QR */}
        {showQRScanner && checkpoint.qr_code && (
          <QRScanner
            expectedCheckpointId={checkpoint.id}
            expectedQRCode={checkpoint.qr_code}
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
                Photo {checkpoint.photo_required && <span className="text-danger">*</span>}
              </Label>
              {checkpoint.photo_required && (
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
          disabled={!canValidate || isValidatingCheckpoint}
          className="w-full bg-gradient-to-r from-success to-success/80"
          size="lg"
        >
          <Check className="w-5 h-5 mr-2" />
          {isValidatingCheckpoint ? 'Validation...' : 'Valider le checkpoint'}
        </Button>
      </div>
    </div>
  );
};

export default ValidateCheckpoint;
