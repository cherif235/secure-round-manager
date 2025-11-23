import { useState } from 'react';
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

const ReportIncident = () => {
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<Incident['severity']>('medium');
  const [photos, setPhotos] = useState<string[]>([]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => [...prev, reader.result as string]);
        toast.success('Photo ajoutée');
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (!description.trim()) {
      toast.error('La description est requise');
      return;
    }

    const currentShift = storage.getCurrentShift();
    if (!currentShift) {
      toast.error('Aucun shift en cours');
      return;
    }

    const newIncident: Incident = {
      id: `inc-${Date.now()}`,
      description,
      severity,
      timestamp: new Date().toISOString(),
      photos,
      location: {
        lat: 45.757714,
        lng: 4.832311,
      },
    };

    const updatedShift = {
      ...currentShift,
      incidents: [...currentShift.incidents, newIncident],
    };

    const saved = storage.setCurrentShift(updatedShift);
    if (!saved) {
      toast.error("Le stockage de l'appareil est plein : les photos de l'incident sont trop lourdes ou trop nombreuses. Supprimez quelques photos ou terminez votre shift puis réessayez.");
      return;
    }

    toast.success('Incident signalé avec succès');
    navigate('/checkpoints');
  };

  const getSeverityColor = (sev: Incident['severity']) => {
    switch (sev) {
      case 'low':
        return 'text-success';
      case 'medium':
        return 'text-warning';
      case 'high':
        return 'text-danger';
      case 'critical':
        return 'text-danger font-bold';
    }
  };

  const getSeverityLabel = (sev: Incident['severity']) => {
    switch (sev) {
      case 'low':
        return 'Faible';
      case 'medium':
        return 'Moyenne';
      case 'high':
        return 'Élevée';
      case 'critical':
        return 'Critique';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-danger/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/checkpoints')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* Header Card */}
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
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">
              Soyez aussi précis que possible : lieu, personnes impliquées, actions prises...
            </p>
          </CardContent>
        </Card>

        {/* Severity */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <Label htmlFor="severity">
              Gravité <span className="text-danger">*</span>
            </Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as Incident['severity'])}>
              <SelectTrigger id="severity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">
                  <span className="text-success">⚪ Faible</span>
                </SelectItem>
                <SelectItem value="medium">
                  <span className="text-warning">🟡 Moyenne</span>
                </SelectItem>
                <SelectItem value="high">
                  <span className="text-danger">🟠 Élevée</span>
                </SelectItem>
                <SelectItem value="critical">
                  <span className="text-danger font-bold">🔴 Critique</span>
                </SelectItem>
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
              Photos (optionnel)
            </Label>

            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {photos.map((photo, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={photo}
                      alt={`Incident ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removePhoto(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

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
          </CardContent>
        </Card>

        {/* Timestamp Info */}
        <Card className="bg-muted/50">
          <CardContent className="pt-6">
            <div className="text-sm text-muted-foreground">
              <p className="font-medium mb-1">Horodatage automatique</p>
              <p>{new Date().toLocaleString('fr-FR')}</p>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          className="w-full bg-danger hover:bg-danger/90"
          size="lg"
        >
          <AlertCircle className="w-5 h-5 mr-2" />
          Signaler l'incident
        </Button>
      </div>
    </div>
  );
};

export default ReportIncident;
