/**
 * Page des checkpoints de la ronde en cours.
 * Affiche la liste des points de contrôle à valider.
 */

import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { MapPin, Camera, CheckCircle2, Circle, AlertCircle, ArrowLeft, Flag, RotateCcw, XCircle } from 'lucide-react';
import { OfflineBadge } from '@/components/OfflineBadge';
import { useAuth } from '@/hooks/useAuth';
import { useShift } from '@/hooks/useShift';
import { useCheckpoints, CheckpointWithValidation } from '@/hooks/useCheckpoints';
import { useSites } from '@/hooks/useSites';
import { toast } from 'sonner';
import { storage } from '@/lib/storage';

const Checkpoints = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: sites = [] } = useSites();
  const {
    activeShift,
    activeRound,
    rounds,
    endRound,
    cancelRound,
    isEndingRound,
    isCancellingRound,
    isLoading: shiftLoading,
  } = useShift(user?.id);

  // Récupérer le site actuel
  const currentSite = activeShift ? sites.find((s) => s.id === activeShift.site_id) : null;

  // Récupérer les checkpoints avec validation
  const { checkpoints, isLoading, completedCount, totalCount, allCompleted } = useCheckpoints(
    activeRound?.id,
    activeShift?.site_id
  );

  const [isOffline] = useState(storage.isOfflineMode());

  // Redirection si pas de ronde active (attendre la fin du chargement du shift/round)
  useEffect(() => {
    if (shiftLoading) return;
    if (!activeShift || !activeRound) {
      navigate('/dashboard', { replace: true });
    }
  }, [activeShift, activeRound, shiftLoading, navigate]);

  if (shiftLoading || !activeShift || !activeRound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  // Retourner l'icône selon le statut
  const getStatusIcon = (status: CheckpointWithValidation['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-5 h-5 text-success" />;
      case 'pending':
        return <Circle className="w-5 h-5 text-muted-foreground" />;
      case 'skipped':
        return <AlertCircle className="w-5 h-5 text-warning" />;
      default:
        return <Circle className="w-5 h-5 text-muted-foreground" />;
    }
  };

  // Retourner le badge selon le statut
  const getStatusBadge = (status: CheckpointWithValidation['status']) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success/10 text-success border-success/30">Validé</Badge>;
      case 'pending':
        return <Badge variant="outline">À faire</Badge>;
      case 'skipped':
        return <Badge className="bg-warning/10 text-warning border-warning/30">Ignoré</Badge>;
      default:
        return <Badge variant="outline">À faire</Badge>;
    }
  };

  // Valider un checkpoint
  const handleValidateCheckpoint = (checkpoint: CheckpointWithValidation) => {
    if (checkpoint.status !== 'pending') return;
    navigate(`/validate-checkpoint/${checkpoint.validation_id}`);
  };

  // Terminer la ronde
  const handleEndRound = async () => {
    if (!activeRound) return;
    
    const success = await endRound(activeRound.id);
    if (success) {
      toast.success('Ronde terminée!');
      navigate('/dashboard');
    }
  };

  // Annuler la ronde (et changer de site)
  const handleCancelRound = async () => {
    if (!activeRound || !activeShift) return;
    
    const confirmed = window.confirm(
      'Êtes-vous sûr de vouloir annuler cette ronde ?\n\nToutes les validations seront perdues et vous pourrez choisir un nouveau site.'
    );
    if (!confirmed) return;
    
    // Annuler la ronde ET le shift pour pouvoir changer de site
    const success = await cancelRound(activeRound.id, true, activeShift.id);
    if (success) {
      toast.success('Ronde annulée - Vous pouvez maintenant choisir un nouveau site');
      navigate('/dashboard');
    }
  };

  // Calculs de progression
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const roundNumber = rounds.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/10 to-accent-light/10 pb-20 animate-fade-in">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/dashboard')}
            className="hover-lift hover:bg-primary/5"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour
          </Button>
          {isOffline && <OfflineBadge />}
        </div>

        {/* Carte de progression */}
        <Card className="shadow-xl border-primary/20 hover-lift glass-effect-strong animate-scale-in">
          <CardContent className="pt-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-accent" />
                  <h2 className="text-2xl font-display font-bold gradient-text">
                    Ronde #{roundNumber}
                  </h2>
                </div>
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  {currentSite?.name || 'Site'} • Démarrée à {new Date(activeRound.start_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            <div className="space-y-3 glass-effect p-4 rounded-xl">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Progression des checkpoints</span>
                <span className="text-primary font-bold">{completedCount} / {totalCount}</span>
              </div>
              <Progress value={progressPercentage} className="h-3 bg-muted" />
              <p className="text-xs text-muted-foreground text-center">
                {progressPercentage.toFixed(0)}% complété
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Button
                onClick={handleCancelRound}
                variant="outline"
                size="lg"
                className="w-full sm:flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
                disabled={isCancellingRound}
              >
                <XCircle className="w-5 h-5 mr-2" />
                {isCancellingRound ? 'Annulation...' : 'Annuler la ronde'}
              </Button>
              <Button
                onClick={() => navigate('/report-incident')}
                variant="destructive"
                size="lg"
                className="w-full sm:flex-1 shadow-md hover:shadow-glow-primary"
              >
                <AlertCircle className="w-5 h-5 mr-2" />
                Signaler un incident
              </Button>
              {allCompleted && (
                <Button
                  onClick={handleEndRound}
                  className="w-full sm:flex-1 btn-premium shadow-glow-success"
                  size="lg"
                  disabled={isEndingRound}
                >
                  <Flag className="w-5 h-5 mr-2" />
                  {isEndingRound ? 'Fin de ronde...' : 'Terminer la ronde'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Liste des checkpoints */}
        <div className="space-y-4">
          <h3 className="text-xl font-display font-bold gradient-text px-1">
            Checkpoints ({totalCount})
          </h3>
          {isLoading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="h-24 bg-muted/50" />
              ))}
            </div>
          ) : (
            checkpoints.map((checkpoint, index) => (
              <Card
                key={checkpoint.id}
                className={`cursor-pointer transition-all duration-300 hover-lift ${
                  checkpoint.status === 'completed' 
                    ? 'border-success/40 bg-gradient-to-br from-success-light/30 to-success-light/10 shadow-md' 
                    : 'shadow-md hover:shadow-xl hover:border-primary/30'
                } ${checkpoint.status === 'pending' ? 'animate-pulse-glow' : ''}`}
                onClick={() => handleValidateCheckpoint(checkpoint)}
                role="button"
                tabIndex={checkpoint.status === 'pending' ? 0 : -1}
                aria-label={`Checkpoint ${checkpoint.name} - ${checkpoint.status === 'completed' ? 'Validé' : 'À faire'}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-center gap-2">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg shadow-md transition-all ${
                        checkpoint.status === 'completed'
                          ? 'bg-gradient-to-br from-success to-success-dark text-success-foreground'
                          : 'bg-gradient-to-br from-primary-light to-primary-light/50 text-primary'
                      }`}>
                        {index + 1}
                      </div>
                      {checkpoint.distance !== null && (
                        <Badge variant="ghost" className="text-xs px-2 py-0.5">
                          {checkpoint.distance}m
                        </Badge>
                      )}
                    </div>

                    <div className="flex-1 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h4 className="font-bold text-foreground text-lg">{checkpoint.name}</h4>
                          {checkpoint.validated_at && (
                            <p className="text-sm text-success flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              Validé à {new Date(checkpoint.validated_at).toLocaleTimeString('fr-FR')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(checkpoint.status)}
                          {getStatusBadge(checkpoint.status)}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs border-primary/30">
                          <MapPin className="w-3 h-3 mr-1" />
                          GPS requis
                        </Badge>
                        {checkpoint.qr_code && (
                          <Badge variant="outline" className="text-xs border-accent/30 text-accent">
                            QR Code
                          </Badge>
                        )}
                        {checkpoint.photo_required && (
                          checkpoint.status === 'completed' ? (
                            <Badge className="text-xs bg-success/10 text-success border-success/30">
                              <Camera className="w-3 h-3 mr-1" />
                              Photo validée
                            </Badge>
                          ) : (
                            <Badge variant="warning" className="text-xs">
                              <Camera className="w-3 h-3 mr-1" />
                              Photo requise
                            </Badge>
                          )
                        )}
                      </div>

                      {checkpoint.notes && (
                        <p className="text-sm text-muted-foreground glass-effect p-3 rounded-lg">
                          {checkpoint.notes}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Checkpoints;
