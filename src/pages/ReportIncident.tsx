/**
 * Page de signalement d'incident.
 * Permet à l'agent de reporter un incident pendant sa ronde.
 */

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, Camera, ArrowLeft, Upload, X } from 'lucide-react';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import { Incident } from '@/types/security';
import { sanitizeString, isValidDescription, isValidBase64Image, isValidSeverity } from '@/lib/validation';

// Limite du nombre de photos par incident
const MAX_PHOTOS = 5;
const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;

const ReportIncident = () => {
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<Incident['severity']>('medium');
  const [photos, setPhotos] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [descriptionError, setDescriptionError] = useState('');

  // Gestion de l'upload de photos avec validation
  const handlePhotoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    // Vérifier la limite de photos
    if (photos.length + files.length > MAX_PHOTOS) {
      toast.error(`Maximum ${MAX_PHOTOS} photos par incident`);
      return;
    }
    
    files.forEach(file => {
      // Vérifier le type de fichier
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
          setPhotos(prev => [...prev, photoData]);
          toast.success('Photo ajoutée');
        } else {
          toast.error('Format d\'image non supporté');
        }
      };
      reader.onerror = () => {
        toast.error('Erreur lors de la lecture du fichier');
      };
      reader.readAsDataURL(file);
    });
    
    // Reset l'input pour permettre de sélectionner le même fichier
    e.target.value = '';
  }, [photos.length]);

  const removePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Validation et soumission
  const handleSubmit = useCallback(() => {
    // Nettoyer et valider la description
    const cleanDescription = sanitizeString(description);
    
    if (!cleanDescription) {
      setDescriptionError('La description est requise');
      toast.error('La description est requise');
      return;
    }
    
    if (!isValidDescription(cleanDescription)) {
      setDescriptionError('La description doit contenir entre 5 et 5000 caractères');
      toast.error('Description trop courte ou trop longue');
      return;
    }
    
    // Vérifier la gravité
    if (!isValidSeverity(severity)) {
      toast.error('Niveau de gravité invalide');
      return;
    }

    // Vérifier qu'une ronde est en cours
    const currentRound = storage.getCurrentRound();
    if (!currentRound) {
      toast.error('Aucune ronde en cours');
      navigate('/dashboard');
      return;
    }

    setIsSubmitting(true);

    // Créer l'incident avec un ID unique
    const newIncident: Incident = {
      id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      description: cleanDescription,
      severity,
      timestamp: new Date().toISOString(),
      photos,
      location: {
        lat: 12.1348,
        lng: 15.0557,
      },
    };

    // Sauvegarder l'incident
    const saved = storage.addIncidentToCurrentRound(newIncident);
    
    if (!saved) {
      toast.error('Stockage plein. Supprimez des photos ou terminez votre ronde.');
      setIsSubmitting(false);
      return;
    }

    toast.success('Incident signalé avec succès');
    navigate('/checkpoints');
  }, [description, severity, photos, navigate]);

  // Mise à jour de la description avec nettoyage d'erreur
  const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value);
    if (descriptionError) setDescriptionError('');
  }, [descriptionError]);

  // Couleur selon la gravité
  const getSeverityColor = (sev: Incident['severity']) => {
    const colors = {
      low: 'text-success',
      medium: 'text-warning',
      high: 'text-danger',
      critical: 'text-danger font-bold',
    };
    return colors[sev] || 'text-muted-foreground';
  };

  // Label selon la gravité
  const getSeverityLabel = (sev: Incident['severity']) => {
    const labels = {
      low: 'Faible',
      medium: 'Moyenne',
      high: 'Élevée',
      critical: 'Critique',
    };
    return labels[sev] || sev;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-danger/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/checkpoints')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* En-tête */}
        <Card className="border-danger/30 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-danger">
              <AlertCircle className="w-5 h-5" />
              Signaler un incident
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Description */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label htmlFor="description">
              Description <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Décrivez l'incident en détail..."
              value={description}
              onChange={handleDescriptionChange}
              rows={6}
              maxLength={5000}
              className={`resize-none ${descriptionError ? 'border-destructive' : ''}`}
              aria-invalid={!!descriptionError}
              aria-describedby={descriptionError ? 'description-error' : 'description-hint'}
            />
            {descriptionError ? (
              <p id="description-error" className="text-xs text-destructive">{descriptionError}</p>
            ) : (
              <p id="description-hint" className="text-xs text-muted-foreground">
                Soyez précis : lieu, personnes impliquées, actions prises... ({description.length}/5000)
              </p>
            )}
          </CardContent>
        </Card>

        {/* Gravité */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label htmlFor="severity">
              Gravité <span className="text-danger">*</span>
            </Label>
            <Select 
              value={severity} 
              onValueChange={(v) => setSeverity(v as Incident['severity'])}
            >
              <SelectTrigger id="severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEVERITY_OPTIONS.map(sev => (
                  <SelectItem key={sev} value={sev}>
                    <span className={getSeverityColor(sev)}>
                      {sev === 'low' && '⚪ '}
                      {sev === 'medium' && '🟡 '}
                      {sev === 'high' && '🟠 '}
                      {sev === 'critical' && '🔴 '}
                      {getSeverityLabel(sev)}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className={`text-sm font-medium ${getSeverityColor(severity)}`}>
              Gravité sélectionnée : {getSeverityLabel(severity)}
            </p>
          </CardContent>
        </Card>

        {/* Photos */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <Label className="flex items-center gap-2">
              <Camera className="w-4 h-4" />
              Photos ({photos.length}/{MAX_PHOTOS})
            </Label>

            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {photos.map((photo, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={photo}
                      alt={`Photo incident ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                      loading="lazy"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removePhoto(index)}
                      aria-label={`Supprimer photo ${index + 1}`}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {photos.length < MAX_PHOTOS && (
              <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">Ajouter des photos</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </label>
            )}
          </CardContent>
        </Card>

        {/* Horodatage */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              <p className="font-medium mb-1">Horodatage automatique</p>
              <p>{new Date().toLocaleString('fr-FR')}</p>
            </div>
          </CardContent>
        </Card>

        {/* Bouton de soumission */}
        <Button
          onClick={handleSubmit}
          className="w-full bg-danger hover:bg-danger/90"
          size="lg"
          disabled={isSubmitting || !description.trim()}
        >
          <AlertCircle className="w-5 h-5 mr-2" />
          {isSubmitting ? 'Envoi en cours...' : 'Signaler l\'incident'}
        </Button>
      </div>
    </div>
  );
};

export default ReportIncident;
