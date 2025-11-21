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
  
  // Gestion robuste des heures de début/fin pour éviter les "Invalid Date" et NaN
  const parseShiftTime = (date: string, time: string | undefined) => {
    if (!time) return null;
    let value = time;

    // Si on reçoit seulement "HH:mm", on le combine avec la date du shift
    if (!value.includes('T')) {
      const timePart = value.length >= 5 ? value.slice(0, 5) : value.padStart(5, '0');
      value = `${date}T${timePart}:00`;
    }

    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  };

  const startTime = parseShiftTime(shift.date, shift.startTime);
  const endTime = shift.endTime ? parseShiftTime(shift.date, shift.endTime) : null;

  let hours = 0;
  let minutes = 0;
  if (startTime && endTime) {
    const duration = endTime.getTime() - startTime.getTime();
    hours = Math.max(0, Math.floor(duration / (1000 * 60 * 60)));
    minutes = Math.max(0, Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60)));
  }

  const handleDownloadPDF = () => {
    const element = document.getElementById('pdf-content');
    if (!element) return;

    toast.success('Génération du rapport PDF...');

    const opt = {
      margin: [15, 15, 15, 15] as [number, number, number, number],
      filename: `Rapport-Ronde-${shift.siteName}-${new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR')}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      },
      jsPDF: {
        unit: 'mm' as const,
        format: 'a4' as const,
        orientation: 'portrait' as const,
      },
      pagebreak: {
        mode: ['avoid-all', 'css', 'legacy'],
        avoid: ['.checkpoint-item', '.incident-item', '.summary-card'],
      },
    };

    // Génération du PDF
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
        <Card id="pdf-content" className="shadow-2xl border-primary/20 overflow-hidden bg-white relative">
          <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-secondary/5 relative z-10 pb-6">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-3xl font-bold text-gray-900">
                  Rapport de Ronde
                </CardTitle>
                <CardDescription className="text-base mt-2 text-gray-600">Document officiel de sécurité</CardDescription>
              </div>
              <div className="w-24 h-24 rounded-lg overflow-hidden shadow-lg border-2 border-gray-200 bg-white p-2">
                <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-8 bg-white relative z-10">
            {/* Mock PDF Content */}
            <div className="space-y-8 text-foreground">
              {/* Header */}
              <div className="text-center border-b-2 border-gray-300 pb-6">
                <h1 className="text-4xl font-bold text-gray-900 mb-3">
                  KGS
                </h1>
                <p className="text-xl text-gray-700 font-medium">Rapport de Ronde de Sécurité</p>
                <p className="text-sm text-gray-600 mt-2">Document confidentiel - Usage interne uniquement</p>
              </div>

              {/* Shift Details */}
              <div className="bg-gray-50 p-6 rounded-xl border-2 border-gray-300 page-break-inside-avoid">
                <h2 className="text-xl font-bold mb-4 text-gray-900">Informations de la Ronde</h2>
                 <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Agent de Sécurité</p>
                    <p className="font-bold text-lg text-gray-900">Abdoulaye Youssouf</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Site d'Intervention</p>
                    <p className="font-bold text-lg text-gray-900">{shift.siteName}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Date</p>
                    <p className="font-bold text-gray-900">
                      {new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Heure de Départ</p>
                    <p className="font-bold text-gray-900">
                      {startTime
                        ? startTime.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Non définie'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Heure de Fin</p>
                    <p className="font-bold text-gray-900">
                      {endTime
                        ? endTime.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Non définie'}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-gray-600 uppercase tracking-wider font-medium">Durée Totale</p>
                    <p className="font-bold text-gray-900">
                      {hours}h {minutes}min
                    </p>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <p className="text-sm text-gray-600">
                    Responsable de la sécurité :{' '}
                    <span className="font-semibold text-gray-900">Cherif Bechir</span>
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="summary-card page-break-inside-avoid">
                <table className="w-full border-collapse" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td className="p-6 text-center border-2 border-blue-300" style={{ width: '33.33%', padding: '24px', textAlign: 'center', backgroundColor: '#eff6ff', border: '2px solid #93c5fd' }}>
                        <p className="text-4xl font-bold text-blue-700 mb-2" style={{ fontSize: '36px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '8px' }}>
                          {completedCheckpoints}/{shift.checkpoints.length}
                        </p>
                        <p className="text-sm text-gray-700 font-medium uppercase" style={{ fontSize: '12px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Points de Contrôle
                        </p>
                      </td>
                      <td className="p-6 text-center border-2 border-orange-300" style={{ width: '33.33%', padding: '24px', textAlign: 'center', backgroundColor: '#fff7ed', border: '2px solid #fdba74' }}>
                        <p className="text-4xl font-bold text-orange-700 mb-2" style={{ fontSize: '36px', fontWeight: 'bold', color: '#c2410c', marginBottom: '8px' }}>
                          {shift.incidents?.length || 0}
                        </p>
                        <p className="text-sm text-gray-700 font-medium uppercase" style={{ fontSize: '12px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Incidents Signalés
                        </p>
                      </td>
                      <td className="p-6 text-center border-2 border-green-300" style={{ width: '33.33%', padding: '24px', textAlign: 'center', backgroundColor: '#f0fdf4', border: '2px solid #86efac' }}>
                        <p className="text-4xl font-bold text-green-700 mb-2" style={{ fontSize: '36px', fontWeight: 'bold', color: '#15803d', marginBottom: '8px' }}>
                          {hours}h {minutes}min
                        </p>
                        <p className="text-sm text-gray-700 font-medium uppercase" style={{ fontSize: '12px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Durée Totale
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Checkpoints */}
              <div className="bg-white p-6 rounded-xl border-2 border-gray-300 shadow-sm page-break-inside-avoid">
                <h3 className="text-2xl font-bold mb-6 text-gray-900 flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                  Points de Contrôle Validés
                </h3>
                <div className="space-y-4">
                  {shift.checkpoints
                    .filter(cp => cp.status === 'completed')
                    .map((checkpoint, index) => (
                      <div
                        key={checkpoint.id}
                        className="checkpoint-item"
                        style={{
                          padding: '16px',
                          backgroundColor: '#f0fdf4',
                          border: '2px solid #86efac',
                          marginBottom: '12px',
                          borderRadius: '8px',
                        }}
                      >
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  width: '30px',
                                  verticalAlign: 'top',
                                  paddingRight: '12px',
                                  fontSize: '16px',
                                  fontWeight: 'bold',
                                  color: '#166534',
                                }}
                              >
                                {index + 1}.
                              </td>
                              <td style={{ verticalAlign: 'top' }}>
                                <p
                                  style={{
                                    fontSize: '18px',
                                    fontWeight: 'bold',
                                    color: '#111827',
                                    marginBottom: '8px',
                                    marginTop: '0',
                                  }}
                                >
                                  {checkpoint.name}
                                </p>
                                <div
                                  style={{
                                    fontSize: '14px',
                                    color: '#374151',
                                    marginBottom: '4px',
                                  }}
                                >
                                  <span style={{ fontWeight: '600' }}>Heure: </span>
                                  {checkpoint.validatedAt &&
                                    new Date(checkpoint.validatedAt).toLocaleTimeString('fr-FR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  {checkpoint.qrCode && (
                                    <span style={{ marginLeft: '16px' }}>
                                      <span style={{ fontWeight: '600' }}>Code: </span>
                                      {checkpoint.qrCode}
                                    </span>
                                  )}
                                </div>
                                {checkpoint.notes && (
                                  <p
                                    style={{
                                      fontSize: '14px',
                                      color: '#374151',
                                      marginTop: '8px',
                                      fontStyle: 'italic',
                                      backgroundColor: '#ffffff',
                                      padding: '8px',
                                      border: '1px solid #e5e7eb',
                                      borderRadius: '4px',
                                      marginBottom: '0',
                                    }}
                                  >
                                    {checkpoint.notes}
                                  </p>
                                )}
                                {checkpoint.photo && (
                                  <div
                                    style={{
                                      marginTop: '12px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                    }}
                                  >
                                    <p
                                      style={{
                                        fontSize: '11px',
                                        fontWeight: '600',
                                        color: '#6b7280',
                                        margin: '0',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      📸 PHOTO:
                                    </p>
                                    <div
                                      style={{
                                        border: '2px solid #e5e7eb',
                                        borderRadius: '6px',
                                        overflow: 'hidden',
                                        backgroundColor: '#ffffff',
                                        width: '160px',
                                        height: '160px',
                                        flexShrink: 0,
                                      }}
                                    >
                                      <img
                                        src={checkpoint.photo}
                                        alt={`Photo ${checkpoint.name}`}
                                        style={{
                                          width: '160px',
                                          height: '160px',
                                          objectFit: 'cover',
                                          display: 'block',
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    ))}
                </div>
              </div>

              {/* Incidents */}
              {shift.incidents && shift.incidents.length > 0 && (
                <div className="bg-white p-6 rounded-xl border-2 border-orange-300 shadow-sm page-break-inside-avoid">
                  <h3 className="text-2xl font-bold mb-6 text-orange-700 flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Incidents Signalés
                  </h3>
                  <div className="space-y-4">
                    {shift.incidents.map((incident, index) => (
                      <div
                        key={incident.id}
                        className="incident-item"
                        style={{
                          padding: '20px',
                          backgroundColor: '#fff7ed',
                          borderLeft: '4px solid #f97316',
                          marginBottom: '12px',
                          borderRadius: '8px',
                        }}
                      >
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  width: '30px',
                                  verticalAlign: 'top',
                                  paddingRight: '12px',
                                  fontSize: '16px',
                                  fontWeight: 'bold',
                                  color: '#9a3412',
                                }}
                              >
                                {index + 1}.
                              </td>
                              <td style={{ verticalAlign: 'top', paddingRight: '12px' }}>
                                <p
                                  style={{
                                    fontSize: '18px',
                                    fontWeight: 'bold',
                                    color: '#111827',
                                    marginBottom: '8px',
                                    marginTop: '0',
                                  }}
                                >
                                  {incident.description}
                                </p>
                                <p
                                  style={{
                                    fontSize: '14px',
                                    color: '#374151',
                                    marginBottom: '4px',
                                    marginTop: '0',
                                  }}
                                >
                                  {new Date(incident.timestamp).toLocaleString('fr-FR', {
                                    weekday: 'long',
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                                {incident.actions && (
                                  <p
                                    style={{
                                      fontSize: '14px',
                                      marginTop: '8px',
                                      backgroundColor: '#ffffff',
                                      padding: '8px',
                                      fontStyle: 'italic',
                                      border: '1px solid #e5e7eb',
                                      borderRadius: '4px',
                                      color: '#374151',
                                      marginBottom: '0',
                                    }}
                                  >
                                    Actions: {incident.actions}
                                  </p>
                                )}
                              </td>
                              <td
                                style={{
                                  verticalAlign: 'top',
                                  textAlign: 'right',
                                  width: '100px',
                                  paddingLeft: '12px',
                                }}
                              >
                                <table style={{ marginLeft: 'auto' }}>
                                  <tbody>
                                    <tr>
                                      <td
                                        style={{
                                          padding: '8px 14px',
                                          borderRadius: '20px',
                                          fontSize: '12px',
                                          fontWeight: 'bold',
                                          textTransform: 'uppercase',
                                          backgroundColor:
                                            incident.severity === 'critical'
                                              ? '#dc2626'
                                              : incident.severity === 'high'
                                              ? '#ea580c'
                                              : incident.severity === 'medium'
                                              ? '#f97316'
                                              : '#9ca3af',
                                          color: '#ffffff',
                                          whiteSpace: 'nowrap',
                                          textAlign: 'center',
                                        }}
                                      >
                                        {incident.severity}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                            {incident.photos && incident.photos.length > 0 && (
                              <tr>
                                <td colSpan={3}>
                                  <div
                                    style={{
                                      marginTop: '16px',
                                      padding: '12px',
                                      border: '2px solid #fed7aa',
                                      borderRadius: '8px',
                                      backgroundColor: '#ffffff',
                                    }}
                                  >
                                    <p
                                      style={{
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        color: '#9a3412',
                                        marginBottom: '12px',
                                        marginTop: '0',
                                      }}
                                    >
                                      📸 PHOTOS DE L'INCIDENT ({incident.photos.length})
                                    </p>
                                    <div
                                      style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: '10px',
                                      }}
                                    >
                                      {incident.photos.map((photo, photoIndex) => (
                                        <div
                                          key={photoIndex}
                                          style={{
                                            border: '2px solid #e5e7eb',
                                            borderRadius: '6px',
                                            overflow: 'hidden',
                                            backgroundColor: '#fafafa',
                                            width: '140px',
                                            height: '140px',
                                            flexShrink: 0,
                                          }}
                                        >
                                          <img
                                            src={photo}
                                            alt={`Photo incident ${photoIndex + 1}`}
                                            style={{
                                              width: '140px',
                                              height: '140px',
                                              objectFit: 'cover',
                                              display: 'block',
                                            }}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Signature */}
              <div className="border-t-2 border-gray-300 pt-8 mt-8 page-break-inside-avoid">
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider mb-3 font-medium">Signature de l'Agent</p>
                    {shift.signature ? (
                      <div className="space-y-2">
                        <img src={shift.signature} alt="Signature" className="h-32 border-2 border-gray-300 rounded-lg bg-white p-2" />
                        <p className="text-sm font-bold text-gray-900">Abdoulaye Youssouf</p>
                      </div>
                    ) : (
                      <div>
                        <div className="h-32 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center text-gray-500 text-sm mb-2">
                          Non signée
                        </div>
                        <p className="text-sm font-bold text-gray-900">Abdoulaye Youssouf</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider mb-3 font-medium">Généré le</p>
                    <p className="font-bold text-lg text-gray-900">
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
