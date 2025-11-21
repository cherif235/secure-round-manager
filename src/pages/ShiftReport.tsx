import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowLeft, Download } from 'lucide-react';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import logoKgs from '@/assets/logo-kgs.jpg';
import html2pdf from 'html2pdf.js';

const ShiftReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const shift = location.state?.shift;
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

  const completedCheckpoints = shift.checkpoints.filter(cp => cp.status === 'completed').length;
  const duration = new Date(shift.endTime!).getTime() - new Date(shift.startTime).getTime();
  const hours = Math.floor(duration / (1000 * 60 * 60));
  const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

  const handleDownloadPDF = () => {
    const element = document.getElementById('pdf-content');
    if (!element) return;

    toast.success('Génération du rapport PDF...');

    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
      filename: `Rapport-Ronde-${shift.siteName}-${new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR')}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/10 via-background to-primary/5 p-4 md:p-8 animate-fade-in">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Success Message */}
        <Card className="border-success/20 bg-gradient-to-r from-success/5 to-success/10 shadow-xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center animate-scale-in ring-4 ring-success/10">
                  <CheckCircle2 className="w-10 h-10 text-success" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-success mb-1">Ronde terminée avec succès!</h2>
                  <p className="text-muted-foreground">Le rapport a été généré et est disponible ci-dessous.</p>
                </div>
              </div>
              {currentUser?.role === 'manager' && (
                <Button onClick={handleDownloadPDF} className="gap-2 shadow-lg hover-scale">
                  <Download className="w-4 h-4" />
                  Télécharger PDF
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* PDF Report Preview */}
        <Card id="pdf-content" className="shadow-2xl border-primary/20 overflow-hidden bg-white">
          <CardHeader className="border-b bg-gradient-to-r from-primary/10 via-primary/5 to-secondary/10 relative">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  Rapport de Ronde
                </CardTitle>
                <CardDescription className="text-base mt-2">Document officiel de sécurité</CardDescription>
              </div>
              <div className="w-20 h-20 rounded-full overflow-hidden shadow-xl ring-4 ring-primary/30 bg-white p-2">
                <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8 bg-gradient-to-br from-white to-primary/5">
            {/* Mock PDF Content */}
            <div className="space-y-8 text-foreground">
              {/* Header */}
              <div className="text-center border-b-2 border-primary/20 pb-6">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent mb-3">
                  KGS Security
                </h1>
                <p className="text-xl text-muted-foreground font-medium">Rapport de Ronde de Sécurité</p>
                <p className="text-sm text-muted-foreground mt-2">Document confidentiel - Usage interne uniquement</p>
              </div>

              {/* Shift Details */}
              <div className="bg-gradient-to-r from-primary/5 to-secondary/5 p-6 rounded-xl border border-primary/10">
                <h2 className="text-xl font-bold mb-4 text-primary">Informations de la Ronde</h2>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Agent de Sécurité</p>
                    <p className="font-bold text-lg text-foreground">Cherif Bechir</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Site d'Intervention</p>
                    <p className="font-bold text-lg text-foreground">{shift.siteName}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Date</p>
                    <p className="font-bold text-foreground">
                      {new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Heure de Départ</p>
                    <p className="font-bold text-foreground">
                      {new Date(shift.startTime).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Heure de Fin</p>
                    <p className="font-bold text-foreground">
                      {new Date(shift.endTime!).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground uppercase tracking-wider">Durée Totale</p>
                    <p className="font-bold text-foreground">
                      {hours}h {minutes}min
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted-foreground">
                  Responsable de la sécurité :{' '}
                  <span className="font-semibold text-foreground">Cherif Bechir</span>
                </p>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-primary/10 to-primary/5 p-6 rounded-xl text-center border border-primary/20 shadow-lg hover-scale transition-all">
                  <p className="text-4xl font-bold text-primary mb-2">{completedCheckpoints}/{shift.checkpoints.length}</p>
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Points de Contrôle</p>
                  <div className="w-12 h-1 bg-primary/30 mx-auto mt-3 rounded-full"></div>
                </div>
                <div className="bg-gradient-to-br from-warning/10 to-warning/5 p-6 rounded-xl text-center border border-warning/20 shadow-lg hover-scale transition-all">
                  <p className="text-4xl font-bold text-warning mb-2">{shift.incidents?.length || 0}</p>
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Incidents Signalés</p>
                  <div className="w-12 h-1 bg-warning/30 mx-auto mt-3 rounded-full"></div>
                </div>
                <div className="bg-gradient-to-br from-success/10 to-success/5 p-6 rounded-xl text-center border border-success/20 shadow-lg hover-scale transition-all">
                  <p className="text-4xl font-bold text-success mb-2">{hours}h {minutes}min</p>
                  <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Durée Totale</p>
                  <div className="w-12 h-1 bg-success/30 mx-auto mt-3 rounded-full"></div>
                </div>
              </div>

              {/* Checkpoints */}
              <div className="bg-white p-6 rounded-xl border border-primary/10 shadow-sm">
                <h3 className="text-2xl font-bold mb-6 text-primary flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6" />
                  Points de Contrôle Validés
                </h3>
                <div className="space-y-4">
                  {shift.checkpoints
                    .filter(cp => cp.status === 'completed')
                    .map((checkpoint, index) => (
                      <div key={checkpoint.id} className="flex items-start gap-4 p-4 bg-gradient-to-r from-success/5 to-success/10 rounded-xl border border-success/20 hover-scale transition-all">
                        <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 ring-2 ring-success/30">
                          <span className="text-success font-bold">{index + 1}</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-lg text-foreground">{checkpoint.name}</p>
                          <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <span className="font-medium">Heure:</span>
                              {checkpoint.validatedAt && new Date(checkpoint.validatedAt).toLocaleTimeString('fr-FR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            {checkpoint.qrCode && (
                              <span className="flex items-center gap-1">
                                <span className="font-medium">Code:</span>
                                {checkpoint.qrCode}
                              </span>
                            )}
                          </div>
                          {checkpoint.notes && (
                            <p className="text-sm text-muted-foreground mt-2 italic bg-white/50 p-2 rounded">
                              {checkpoint.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Incidents */}
              {shift.incidents && shift.incidents.length > 0 && (
                <div className="bg-white p-6 rounded-xl border border-warning/20 shadow-sm">
                  <h3 className="text-2xl font-bold mb-6 text-warning flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Incidents Signalés
                  </h3>
                  <div className="space-y-4">
                    {shift.incidents.map((incident, index) => (
                      <div key={incident.id} className="p-5 bg-gradient-to-r from-warning/10 to-danger/10 border-l-4 border-warning rounded-xl shadow-sm">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start gap-3">
                            <span className="w-8 h-8 rounded-full bg-warning/20 flex items-center justify-center text-warning font-bold text-sm flex-shrink-0">
                              {index + 1}
                            </span>
                            <p className="font-bold text-lg text-foreground">{incident.description}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                            incident.severity === 'critical' ? 'bg-danger text-white' :
                            incident.severity === 'high' ? 'bg-warning text-white' :
                            incident.severity === 'medium' ? 'bg-warning/70 text-white' :
                            'bg-muted text-foreground'
                          }`}>
                            {incident.severity}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground ml-11">
                          {new Date(incident.timestamp).toLocaleString('fr-FR', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                        {incident.actions && (
                          <p className="text-sm mt-2 ml-11 bg-white/50 p-2 rounded italic">
                            Actions: {incident.actions}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Signature */}
              <div className="border-t-2 border-primary/20 pt-8 mt-8">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-sm text-muted-foreground uppercase tracking-wider mb-3">Signature de l'Agent</p>
                    {shift.signature ? (
                      <img src={shift.signature} alt="Signature" className="h-24 border-2 border-primary/20 rounded-lg bg-white p-2" />
                    ) : (
                      <div className="h-24 border-2 border-dashed border-muted rounded-lg flex items-center justify-center text-muted-foreground text-sm">
                        Non signée
                      </div>
                    )}
                    <p className="text-sm font-medium mt-2">Cherif Bechir</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground uppercase tracking-wider mb-3">Généré le</p>
                    <p className="font-bold text-lg">
                      {new Date().toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4">
          <Button
            variant="outline"
            onClick={() => navigate(currentUser?.role === 'manager' ? '/manager' : '/dashboard')}
            className="gap-2 shadow-lg hover-scale"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au tableau de bord
          </Button>
          {currentUser?.role === 'manager' && (
            <Button
              onClick={handleDownloadPDF}
              className="gap-2 shadow-lg hover-scale bg-gradient-to-r from-primary to-secondary"
            >
              <Download className="w-4 h-4" />
              Télécharger le Rapport
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShiftReport;
