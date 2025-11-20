import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowLeft, Download } from 'lucide-react';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import logoKgs from '@/assets/logo-kgs.jpg';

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
    toast.success('Téléchargement du rapport PDF...');
    // En production, générer et télécharger le vrai PDF
    window.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/10 via-background to-primary/5 p-4 md:p-8 animate-fade-in print:bg-card print:p-4 print:min-h-0 print:h-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Success Message */}
        <Card className="border-success/20 bg-gradient-to-r from-success/5 to-success/10 shadow-xl print:hidden">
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

        {/* PDF Report Preview - Compact Version */}
        <Card className="shadow-2xl border-primary/20 overflow-hidden print:overflow-visible print:shadow-none print:border-0 print:rounded-none print:max-w-none">
          <CardContent className="p-8 print:p-6">
            {/* Compact PDF Content - Single Page */}
            <div className="space-y-6 text-foreground print:space-y-4">
              {/* Header with Logo */}
              <div className="flex items-center justify-between border-b-2 border-primary/20 pb-4">
                <div>
                  <h1 className="text-3xl font-bold text-primary print:text-2xl">KGS Security</h1>
                  <p className="text-lg text-muted-foreground print:text-base">Rapport de Ronde de Sécurité</p>
                </div>
                <div className="w-16 h-16 rounded-full overflow-hidden bg-white p-2 print:w-12 print:h-12">
                  <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
                </div>
              </div>

              {/* Shift Details - Compact Grid */}
              <div className="bg-gradient-to-r from-primary/5 to-secondary/5 p-4 rounded-lg print:p-3 print:bg-gray-50">
                <h2 className="text-lg font-bold mb-3 text-primary print:text-base">Informations de la Ronde</h2>
                <div className="grid grid-cols-2 gap-4 text-sm print:gap-3 print:text-xs">
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Agent</p>
                    <p className="font-bold">Cherif Bechir</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Site</p>
                    <p className="font-bold">{shift.siteName}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Date</p>
                    <p className="font-semibold">
                      {new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Durée</p>
                    <p className="font-semibold">{hours}h {minutes}min</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Début</p>
                    <p className="font-semibold">
                      {new Date(shift.startTime).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground uppercase text-xs">Fin</p>
                    <p className="font-semibold">
                      {new Date(shift.endTime!).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Summary Stats - Compact */}
              <div className="grid grid-cols-3 gap-3 print:gap-2">
                <div className="bg-primary/5 p-4 rounded-lg text-center border border-primary/20 print:p-3">
                  <p className="text-2xl font-bold text-primary print:text-xl">{completedCheckpoints}/{shift.checkpoints.length}</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase">Points</p>
                </div>
                <div className="bg-warning/5 p-4 rounded-lg text-center border border-warning/20 print:p-3">
                  <p className="text-2xl font-bold text-warning print:text-xl">{shift.incidents?.length || 0}</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase">Incidents</p>
                </div>
                <div className="bg-success/5 p-4 rounded-lg text-center border border-success/20 print:p-3">
                  <p className="text-2xl font-bold text-success print:text-xl">{hours}h {minutes}min</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase">Durée</p>
                </div>
              </div>

              {/* Incidents Summary - Only if present */}
              {shift.incidents && shift.incidents.length > 0 && (
                <div className="bg-warning/5 p-4 rounded-lg border border-warning/20 print:p-3">
                  <h3 className="text-base font-bold mb-2 text-warning flex items-center gap-2 print:text-sm">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Incidents Signalés
                  </h3>
                  <div className="space-y-2">
                    {shift.incidents.map((incident, index) => (
                      <div key={incident.id} className="flex items-start gap-2 text-sm print:text-xs">
                        <span className="font-bold text-warning">{index + 1}.</span>
                        <div className="flex-1">
                          <span className="font-semibold">{incident.description}</span>
                          <span className={`ml-2 px-2 py-0.5 rounded text-xs font-bold ${
                            incident.severity === 'critical' ? 'bg-danger text-white' :
                            incident.severity === 'high' ? 'bg-warning text-white' :
                            'bg-warning/70 text-white'
                          }`}>
                            {incident.severity}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Signature Section - Compact */}
              <div className="border-t-2 border-primary/20 pt-4 mt-4 print:pt-3 print:mt-3">
                <div className="flex justify-between items-end text-sm print:text-xs">
                  <div>
                    <p className="text-muted-foreground uppercase text-xs mb-2">Signature de l'Agent</p>
                    {shift.signature ? (
                      <img src={shift.signature} alt="Signature" className="h-16 border border-primary/20 rounded bg-white p-1 print:h-12" />
                    ) : (
                      <div className="h-16 w-32 border border-dashed border-muted rounded flex items-center justify-center text-muted-foreground text-xs print:h-12">
                        Non signée
                      </div>
                    )}
                    <p className="font-medium mt-1">Cherif Bechir</p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground uppercase text-xs mb-1">Généré le</p>
                    <p className="font-semibold">
                      {new Date().toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {new Date().toLocaleTimeString('fr-FR', {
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
        <div className="flex justify-center gap-4 print:hidden">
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
