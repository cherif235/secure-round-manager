import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Download, CheckCircle, Home, Mail } from 'lucide-react';
import { Shift } from '@/types/security';

const ShiftReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const shift = location.state?.shift as Shift;

  if (!shift) {
    navigate('/dashboard');
    return null;
  }

  const completedCheckpoints = shift.checkpoints.filter(c => c.status === 'completed').length;
  const duration = new Date(shift.endTime!).getTime() - new Date(shift.startTime).getTime();
  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

  const handleDownloadPDF = () => {
    // Simulate PDF download
    const link = document.createElement('a');
    link.href = '#';
    link.download = `rapport-${shift.id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-success/5 to-background pb-20">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Success Message */}
        <Card className="border-success/30 bg-success/5 shadow-lg">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-success" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-success mb-2">Shift terminé avec succès!</h2>
                <p className="text-muted-foreground">
                  Votre rapport a été généré et envoyé au manager par email.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* PDF Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Aperçu du rapport PDF
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Mock PDF Preview */}
            <div className="bg-white border-2 border-border rounded-lg p-6 space-y-4 text-sm">
              {/* Header */}
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <div className="w-12 h-12 bg-primary rounded-lg mb-2"></div>
                  <h3 className="font-bold text-lg">SecureRounds</h3>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold">Rapport ID: {shift.id}</p>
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
              <div className="py-4 border-b">
                <h4 className="font-semibold mb-3">Résumé</h4>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">Checkpoints</p>
                    <p className="font-bold">{completedCheckpoints}/{shift.checkpoints.length}</p>
                  </div>
                  <div className="p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">Incidents</p>
                    <p className="font-bold">{shift.incidents.length}</p>
                  </div>
                  <div className="p-2 bg-muted rounded">
                    <p className="text-xs text-muted-foreground">Durée</p>
                    <p className="font-bold">{hours}h{minutes}m</p>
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

            {/* Actions */}
            <div className="flex gap-3">
              <Button onClick={handleDownloadPDF} variant="outline" className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Télécharger PDF
              </Button>
              <Button variant="outline" className="flex-1">
                <Mail className="w-4 h-4 mr-2" />
                Renvoyer email
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Return Home */}
        <Button
          onClick={() => navigate('/dashboard')}
          className="w-full"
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
