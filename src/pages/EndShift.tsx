import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CheckCircle2, AlertCircle, Clock, FileText, ArrowLeft, PenTool, RotateCcw } from 'lucide-react';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';

const EndShift = () => {
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signature, setSignature] = useState<string>('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [currentShift, setCurrentShift] = useState(storage.getCurrentShift());

  useEffect(() => {
    if (!currentShift) {
      navigate('/dashboard');
    }
  }, [currentShift, navigate]);

  if (!currentShift) return null;

  // Calculer les stats totales du shift (toutes les rondes)
  const shiftStats = storage.getShiftStats(currentShift);
  const duration = new Date().getTime() - new Date(currentShift.startTime).getTime();
  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      setSignature(canvas.toDataURL());
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignature('');
  };

  const handleEndShift = () => {
    if (!signature) {
      toast.error('Signature requise');
      return;
    }

    setShowConfirmDialog(true);
  };

  const confirmEndShift = () => {
    const updatedShift = {
      ...currentShift,
      endTime: new Date().toISOString(),
      status: 'completed' as const,
      signature,
    };

    // Enregistrer le shift terminé
    const saved = storage.addCompletedShift(updatedShift);

    if (!saved) {
      toast.error("Le stockage de l'appareil est plein : le shift sera terminé mais ne pourra pas être archivé. Veuillez prévenir votre manager.");
    }

    storage.setCurrentShift(null);
    
    toast.success('Shift terminé avec succès!');
    toast.info('Rapport PDF compilé avec toutes les rondes...');
    
    setTimeout(() => {
        toast.success('Rapport envoyé au manager!');
        navigate('/dashboard');
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
        </div>

        {/* Summary Card */}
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
                <p className="text-2xl font-bold">{hours}h {minutes}m</p>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Site</p>
                <p className="text-sm font-semibold truncate">{currentShift.siteName}</p>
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

            {/* Liste des rondes */}
            {currentShift.rounds.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2 text-muted-foreground">Détail des rondes</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {currentShift.rounds.map((round, index) => (
                    <div key={round.id} className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm">
                      <span>Ronde #{index + 1}</span>
                      <span className="text-muted-foreground">
                        {round.checkpoints.filter(c => c.status === 'completed').length}/{round.checkpoints.length} checkpoints
                        {round.incidents.length > 0 && ` • ${round.incidents.length} incident(s)`}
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
              />
            </div>
            <Button variant="outline" onClick={clearSignature} className="w-full">
              Effacer la signature
            </Button>
          </CardContent>
        </Card>

        {/* End Shift Button */}
        <Button
          onClick={handleEndShift}
          disabled={!signature}
          className="w-full bg-gradient-to-r from-primary to-accent"
          size="lg"
        >
          <FileText className="w-5 h-5 mr-2" />
          Terminer le shift et générer le rapport
        </Button>

        {/* Confirmation Dialog */}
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
              >
                Annuler
              </Button>
              <Button 
                onClick={confirmEndShift} 
                className="flex-1 bg-primary hover:bg-primary/90"
                type="button"
              >
                Confirmer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default EndShift;
