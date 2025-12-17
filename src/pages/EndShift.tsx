/**
 * Page de fin de shift.
 * Permet à l'agent de terminer son shift avec signature et génération de rapport.
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CheckCircle2, AlertCircle, Clock, FileText, ArrowLeft, PenTool, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { useSites } from '@/hooks/useSites';

const EndShift = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { user } = useAuth();
  const { data: sites = [] } = useSites();
  const { 
    activeShift, 
    rounds, 
    checkpointValidations, 
    incidents,
    endShift, 
    isEndingShift,
    isLoading 
  } = useShift(user?.id);

  const [isDrawing, setIsDrawing] = useState(false);
  const [signature, setSignature] = useState<string>('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Site actuel
  const currentSite = useMemo(() => {
    if (!activeShift) return null;
    return sites.find(s => s.id === activeShift.site_id) || null;
  }, [activeShift, sites]);

  // Statistiques du shift
  const shiftStats = useMemo(() => {
    const completedRounds = rounds.filter(r => r.status === 'completed').length;
    const completedCheckpoints = checkpointValidations.filter(v => v.status === 'completed').length;
    const totalCheckpoints = checkpointValidations.length;
    const totalIncidents = incidents.length;
    
    return {
      totalRounds: rounds.length,
      completedRounds,
      totalCheckpoints,
      completedCheckpoints,
      totalIncidents,
    };
  }, [rounds, checkpointValidations, incidents]);

  // Redirection si pas de shift
  useEffect(() => {
    if (!isLoading && !activeShift) {
      toast.info('Aucun shift en cours');
      navigate('/dashboard');
    }
  }, [isLoading, activeShift, navigate]);

  // Durée du shift
  const duration = useMemo(() => {
    if (!activeShift) return { hours: 0, minutes: 0 };
    const ms = new Date().getTime() - new Date(activeShift.start_time).getTime();
    return {
      hours: Math.floor(ms / (1000 * 60 * 60)),
      minutes: Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60)),
    };
  }, [activeShift]);

  // Chargement
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  if (!activeShift) return null;

  // Obtenir les coordonnées du canvas
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    if ('touches' in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  // Démarrer le dessin
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  // Dessiner
  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  // Arrêter le dessin
  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignature(canvas.toDataURL('image/png'));
    }
  };

  // Effacer la signature
  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignature('');
  };

  // Ouvrir la confirmation
  const handleEndShift = () => {
    if (!signature) {
      toast.error('Signature requise');
      return;
    }
    setShowConfirmDialog(true);
  };

  // Confirmer la fin du shift
  const confirmEndShift = async () => {
    if (!activeShift) return;
    
    const success = await endShift(activeShift.id, signature);
    
    if (success) {
      toast.success('Shift terminé avec succès!');
      toast.info('Rapport PDF compilé avec toutes les rondes...');
      
      setTimeout(() => {
        toast.success('Rapport envoyé au manager!');
        navigate('/dashboard');
      }, 1500);
    }
    
    setShowConfirmDialog(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* Résumé du shift */}
        <Card className="border-primary/30 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Résumé du shift
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Durée totale</p>
                <p className="text-2xl font-bold">{duration.hours}h {duration.minutes}m</p>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Site</p>
                <p className="text-sm font-semibold truncate">{currentSite?.name || 'Site inconnu'}</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Rondes effectuées */}
              <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg border border-primary/30">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-primary" />
                  <span className="font-medium">Rondes effectuées</span>
                </div>
                <span className="text-lg font-bold">{shiftStats.completedRounds}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-success/10 rounded-lg border border-success/30">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-success" />
                  <span className="font-medium">Checkpoints validés</span>
                </div>
                <span className="text-lg font-bold">{shiftStats.completedCheckpoints} / {shiftStats.totalCheckpoints}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-danger/10 rounded-lg border border-danger/30">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-danger" />
                  <span className="font-medium">Incidents signalés</span>
                </div>
                <span className="text-lg font-bold">{shiftStats.totalIncidents}</span>
              </div>
            </div>

            {/* Détail des rondes */}
            {rounds.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2 text-muted-foreground">Détail des rondes</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {rounds.map((round, index) => (
                    <div key={round.id} className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm">
                      <span>Ronde #{index + 1}</span>
                      <span className="text-muted-foreground">
                        {round.status === 'completed' ? 'Terminée' : 'En cours'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Signature */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PenTool className="w-5 h-5" />
              Signature de l'agent <span className="text-danger">*</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-border rounded-lg overflow-hidden bg-white">
              <canvas
                ref={canvasRef}
                width={600}
                height={200}
                className="w-full touch-none cursor-crosshair"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                aria-label="Zone de signature"
              />
            </div>
            <p className="text-xs text-muted-foreground text-center">
              Dessinez votre signature ci-dessus
            </p>
            <Button variant="outline" onClick={clearSignature} className="w-full">
              Effacer la signature
            </Button>
          </CardContent>
        </Card>

        {/* Bouton de fin de shift */}
        <Button
          onClick={handleEndShift}
          disabled={!signature || isEndingShift}
          className="w-full bg-gradient-to-r from-primary to-accent"
          size="lg"
        >
          <FileText className="w-5 h-5 mr-2" />
          {isEndingShift ? 'Génération du rapport...' : 'Terminer le shift et générer le rapport'}
        </Button>

        {/* Dialogue de confirmation */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent className="z-50">
            <DialogHeader>
              <DialogTitle>Confirmer la fin du shift</DialogTitle>
              <DialogDescription>
                Êtes-vous sûr de vouloir terminer ce shift ? Un rapport PDF compilant toutes vos rondes ({shiftStats.completedRounds} ronde{shiftStats.completedRounds > 1 ? 's' : ''}) sera automatiquement généré et envoyé au manager.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 mt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowConfirmDialog(false)} 
                className="flex-1"
                type="button"
                disabled={isEndingShift}
              >
                Annuler
              </Button>
              <Button 
                onClick={confirmEndShift} 
                className="flex-1 bg-primary hover:bg-primary/90"
                type="button"
                disabled={isEndingShift}
              >
                {isEndingShift ? 'Envoi...' : 'Confirmer'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default EndShift;
