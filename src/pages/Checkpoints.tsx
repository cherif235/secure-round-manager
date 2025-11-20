import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { MapPin, Camera, CheckCircle2, Circle, AlertCircle, ArrowLeft, Flag } from 'lucide-react';
import { storage } from '@/lib/storage';
import { OfflineBadge } from '@/components/OfflineBadge';
import { Checkpoint } from '@/types/security';

const Checkpoints = () => {
  const navigate = useNavigate();
  const [currentShift, setCurrentShift] = useState(storage.getCurrentShift());
  const [isOffline] = useState(storage.isOfflineMode());

  useEffect(() => {
    if (!currentShift) {
      navigate('/dashboard');
    }
  }, [currentShift, navigate]);

  if (!currentShift) return null;

  const completedCount = currentShift.checkpoints.filter(c => c.status === 'completed').length;
  const totalCount = currentShift.checkpoints.length;
  const progressPercentage = (completedCount / totalCount) * 100;

  const getStatusIcon = (status: Checkpoint['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-5 h-5 text-success" />;
      case 'pending':
        return <Circle className="w-5 h-5 text-muted-foreground" />;
      case 'skipped':
        return <AlertCircle className="w-5 h-5 text-warning" />;
    }
  };

  const getStatusBadge = (status: Checkpoint['status']) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success/10 text-success border-success/30">Validé</Badge>;
      case 'pending':
        return <Badge variant="outline">À faire</Badge>;
      case 'skipped':
        return <Badge className="bg-warning/10 text-warning border-warning/30">Ignoré</Badge>;
    }
  };

  const handleValidateCheckpoint = (checkpoint: Checkpoint) => {
    navigate(`/validate-checkpoint/${checkpoint.id}`);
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
          {isOffline && <OfflineBadge />}
        </div>

        {/* Progress Card */}
        <Card className="shadow-lg">
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">{currentShift.siteName}</h2>
                <p className="text-sm text-muted-foreground">
                  Démarré à {new Date(currentShift.startTime).toLocaleTimeString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Progression</span>
                <span className="text-muted-foreground">{completedCount} / {totalCount}</span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => navigate('/report-incident')}
                variant="destructive"
                size="sm"
                className="flex-1"
              >
                <AlertCircle className="w-4 h-4 mr-2" />
                Signaler un incident
              </Button>
              {completedCount === totalCount && (
                <Button
                  onClick={() => navigate('/end-shift')}
                  className="flex-1 bg-gradient-to-r from-success to-success/80"
                  size="sm"
                >
                  <Flag className="w-4 h-4 mr-2" />
                  Terminer
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Checkpoints List */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold px-1">Checkpoints ({totalCount})</h3>
          {currentShift.checkpoints.map((checkpoint, index) => (
            <Card
              key={checkpoint.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                checkpoint.status === 'completed' ? 'border-success/30 bg-success/5' : ''
              }`}
              onClick={() => checkpoint.status === 'pending' && handleValidateCheckpoint(checkpoint)}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                      {index + 1}
                    </div>
                    {checkpoint.distance !== undefined && (
                      <span className="text-xs text-muted-foreground">{checkpoint.distance}m</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-foreground">{checkpoint.name}</h4>
                        {checkpoint.validatedAt && (
                          <p className="text-xs text-muted-foreground">
                            Validé à {new Date(checkpoint.validatedAt).toLocaleTimeString('fr-FR')}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(checkpoint.status)}
                        {getStatusBadge(checkpoint.status)}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>GPS</span>
                      </div>
                      {checkpoint.qrCode && (
                        <Badge variant="outline" className="text-xs">QR Code</Badge>
                      )}
                      {checkpoint.nfcTag && (
                        <Badge variant="outline" className="text-xs">NFC</Badge>
                      )}
                      {checkpoint.photoRequired && (
                        <div className="flex items-center gap-1 text-warning">
                          <Camera className="w-3 h-3" />
                          <span>Photo requise</span>
                        </div>
                      )}
                    </div>

                    {checkpoint.notes && (
                      <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                        {checkpoint.notes}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Checkpoints;
