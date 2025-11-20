import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, CheckCircle, Home } from 'lucide-react';
import { Shift } from '@/types/security';
import { storage } from '@/lib/storage';
import logoKgs from '@/assets/logo-kgs.jpg';

const ShiftReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const shift = location.state?.shift as Shift;
  const currentUser = storage.getCurrentUser();

  if (!shift) {
    navigate('/dashboard');
    return null;
  }

  // Redirect agents - only managers can view reports
  if (currentUser?.role === 'agent') {
    navigate('/dashboard');
    return null;
  }

  const completedCheckpoints = shift.checkpoints.filter(c => c.status === 'completed').length;
  const duration = new Date(shift.endTime!).getTime() - new Date(shift.startTime).getTime();
  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/10 via-background to-primary/5 pb-20 animate-fade-in">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Success Message */}
        <Card className="border-success/30 bg-gradient-to-br from-success/10 to-success/5 shadow-2xl animate-scale-in">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-20 h-20 bg-gradient-to-br from-success/30 to-success/10 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <CheckCircle className="w-12 h-12 text-success" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-success mb-2 animate-fade-in">Shift terminé avec succès!</h2>
                <p className="text-muted-foreground text-lg">
                  Le rapport a été généré et envoyé automatiquement au manager par email.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* PDF Preview */}
        <Card className="shadow-xl border-primary/10 animate-fade-in">
          <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent">
            <CardTitle className="flex items-center gap-2 text-xl">
              <FileText className="w-6 h-6 text-primary" />
              Aperçu du rapport PDF
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mock PDF Preview */}
            <div className="bg-white border-2 border-primary/20 rounded-lg p-6 space-y-4 text-sm shadow-inner">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-primary/20 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-lg overflow-hidden shadow-md ring-2 ring-primary/20">
                    <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-primary">KGS Security</h3>
                    <p className="text-xs text-muted-foreground">Rapport de ronde</p>
                  </div>
                </div>
                <div className="text-right text-xs bg-primary/5 p-3 rounded-lg">
                  <p className="font-bold text-primary">ID: {shift.id}</p>
                  <p className="text-muted-foreground">
                    {new Date(shift.endTime!).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>

              {/* Info */}
              <div className="grid grid-cols-2 gap-4 py-4 border-b">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Agent</p>
                  <p className="font-semibold">{shift.agentName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Site</p>
                  <p className="font-semibold">{shift.siteName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Début</p>
                  <p className="font-semibold">
                    {new Date(shift.startTime).toLocaleTimeString('fr-FR')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Fin</p>
                  <p className="font-semibold">
                    {new Date(shift.endTime!).toLocaleTimeString('fr-FR')}
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="py-4 border-b-2 border-primary/10">
                <h4 className="font-bold mb-4 text-base text-primary">Résumé du shift</h4>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Checkpoints</p>
                    <p className="font-bold text-lg text-primary">{completedCheckpoints}/{shift.checkpoints.length}</p>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-warning/10 to-warning/5 rounded-lg shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Incidents</p>
                    <p className="font-bold text-lg text-warning">{shift.incidents.length}</p>
                  </div>
                  <div className="p-3 bg-gradient-to-br from-success/10 to-success/5 rounded-lg shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Durée</p>
                    <p className="font-bold text-lg text-success">{hours}h{minutes}m</p>
                  </div>
                </div>
              </div>

              {/* Checkpoints Table */}
              <div className="py-4 border-b">
                <h4 className="font-semibold mb-3">Checkpoints</h4>
                <div className="space-y-2">
                  {shift.checkpoints.slice(0, 3).map((cp, idx) => (
                    <div key={cp.id} className="flex items-center justify-between p-2 bg-muted rounded text-xs">
                      <span className="font-medium">#{idx + 1} {cp.name}</span>
                      <span className="text-muted-foreground">
                        {cp.validatedAt ? new Date(cp.validatedAt).toLocaleTimeString('fr-FR') : '-'}
                      </span>
                    </div>
                  ))}
                  {shift.checkpoints.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">
                      ... et {shift.checkpoints.length - 3} autre(s)
                    </p>
                  )}
                </div>
              </div>

              {/* Incidents */}
              {shift.incidents.length > 0 && (
                <div className="py-4 border-b">
                  <h4 className="font-semibold mb-3">Incidents signalés</h4>
                  <div className="space-y-2">
                    {shift.incidents.map((inc) => (
                      <div key={inc.id} className="p-3 bg-danger/5 border border-danger/20 rounded">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-danger uppercase">
                            {inc.severity}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(inc.timestamp).toLocaleTimeString('fr-FR')}
                          </span>
                        </div>
                        <p className="text-xs">{inc.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Signature */}
              {shift.signature && (
                <div className="py-4">
                  <h4 className="font-semibold mb-3">Signature de l'agent</h4>
                  <div className="border rounded p-2 bg-white">
                    <img src={shift.signature} alt="Signature" className="h-16 mx-auto" />
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="text-xs text-muted-foreground text-center pt-4 border-t">
                <p>Rapport généré automatiquement le {new Date().toLocaleString('fr-FR')}</p>
              </div>
            </div>

          </CardContent>
        </Card>

        {/* Return Home */}
        <Button
          onClick={() => navigate(currentUser?.role === 'manager' ? '/manager' : '/dashboard')}
          className="w-full shadow-lg hover-scale"
          size="lg"
        >
          <Home className="w-5 h-5 mr-2" />
          Retour au tableau de bord
        </Button>
      </div>
    </div>
  );
};

export default ShiftReport;
