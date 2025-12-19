import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowLeft, Download } from 'lucide-react';
import { toast } from 'sonner';
import logoKgs from '@/assets/logo-kgs.jpg';
import html2pdf from 'html2pdf.js';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const ShiftReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { shiftId } = useParams();
  const [searchParams] = useSearchParams();

  const shiftFromState = location.state?.shift;
  const { profile } = useAuth();
  const hasAutoDownloadedRef = useRef(false);

  const [shift, setShift] = useState<any | null>(shiftFromState ?? null);
  const [loadingShift, setLoadingShift] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const backPath = profile?.role === 'manager'
    ? '/manager'
    : profile?.role === 'controller'
      ? '/controller'
      : '/dashboard';

  const autoDownload = Boolean(location.state?.autoDownload) || searchParams.get('autoDownload') === '1';

  useEffect(() => {
    // Si on arrive avec state (navigation normale), on l'utilise.
    if (shiftFromState) setShift(shiftFromState);
  }, [shiftFromState]);

  useEffect(() => {
    // Si l'utilisateur rafraîchit la page / ouvre un lien direct, on charge via l'URL.
    if (shift) return;
    if (!shiftId) return;

    let cancelled = false;
    (async () => {
      try {
        setLoadingShift(true);
        setLoadError(null);

        const { data: shiftData, error: shiftError } = await supabase
          .from('shifts')
          .select(`
            *,
            sites (id, name, address),
            rounds (
              id,
              start_time,
              end_time,
              status,
              checkpoint_validations (
                id,
                status,
                notes,
                photo,
                validated_at,
                distance,
                checkpoints (id, name, qr_code, lat, lng, order, photo_required)
              ),
              incidents (id, description, severity, actions, photos, timestamp, location_lat, location_lng)
            )
          `)
          .eq('id', shiftId)
          .maybeSingle();

        if (shiftError) throw shiftError;
        if (!shiftData) {
          if (!cancelled) setLoadError('Rapport introuvable');
          return;
        }

        const { data: agentProfile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', shiftData.agent_id)
          .maybeSingle();

        const allCheckpoints: any[] = [];
        const allIncidents: any[] = [];

        (shiftData.rounds || []).forEach((round: any) => {
          (round.checkpoint_validations || []).forEach((cv: any) => {
            allCheckpoints.push({
              id: cv.checkpoints?.id || cv.id,
              name: cv.checkpoints?.name || 'Checkpoint',
              qrCode: cv.checkpoints?.qr_code,
              status: cv.status === 'completed' ? 'completed' : 'pending',
              validatedAt: cv.validated_at,
              photo: cv.photo,
              notes: cv.notes,
              distance: cv.distance,
            });
          });

          (round.incidents || []).forEach((incident: any) => {
            allIncidents.push({
              id: incident.id,
              description: incident.description,
              severity: incident.severity,
              actions: incident.actions,
              photos: incident.photos || [],
              timestamp: incident.timestamp,
            });
          });
        });

        const normalized = {
          id: shiftData.id,
          agentId: shiftData.agent_id,
          agentName: agentProfile?.full_name || 'Agent',
          siteId: shiftData.site_id,
          siteName: shiftData.sites?.name || 'Site',
          startTime: shiftData.start_time,
          endTime: shiftData.end_time,
          date: shiftData.date,
          checkpoints: allCheckpoints,
          incidents: allIncidents,
          rounds: shiftData.rounds || [],
          status: shiftData.status,
          signature: shiftData.signature,
        };

        if (!cancelled) setShift(normalized);
      } catch (e: any) {
        console.error('ShiftReport load error:', e);
        if (!cancelled) setLoadError("Impossible de charger le rapport");
      } finally {
        if (!cancelled) setLoadingShift(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shift, shiftId]);

  const isReady = !!shift;

  const completedCheckpoints = isReady
    ? shift.checkpoints.filter((cp: any) => cp.status === 'completed').length
    : 0;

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

  const startTime = isReady ? parseShiftTime(shift.date, shift.startTime) : null;
  const endTime = isReady && shift.endTime ? parseShiftTime(shift.date, shift.endTime) : null;

  let hours = 0;
  let minutes = 0;
  if (startTime && endTime) {
    const duration = endTime.getTime() - startTime.getTime();
    hours = Math.max(0, Math.floor(duration / (1000 * 60 * 60)));
    minutes = Math.max(0, Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60)));
  }

  const handleDownloadPDF = useCallback(() => {
    if (!shift) return;
    const element = document.getElementById('pdf-content');
    if (!element) return;

    toast.success('Génération du rapport PDF...');

    const opt = {
      margin: [10, 10, 10, 10] as [number, number, number, number],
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
        avoid: ['.checkpoint-item', '.incident-item', '.summary-card', '.shift-details'],
      },
    };

    html2pdf().set(opt).from(element).save();
  }, [shift]);

  useEffect(() => {
    if (!autoDownload) return;
    if (profile?.role !== 'manager') return;
    if (!isReady) return;
    if (hasAutoDownloadedRef.current) return;

    // Attendre que le DOM soit rendu avant de générer le PDF
    hasAutoDownloadedRef.current = true;
    const t = window.setTimeout(() => handleDownloadPDF(), 250);
    return () => window.clearTimeout(t);
  }, [autoDownload, profile?.role, isReady, handleDownloadPDF]);

  if (loadingShift) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement du rapport...</div>
      </div>
    );
  }

  if (!shift) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Rapport introuvable</CardTitle>
            <CardDescription>
              {loadError || "Le rapport n’a pas pu être chargé."}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-end">
            <Button onClick={() => navigate(backPath)} className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Retour
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/10 via-background to-primary/5 p-4 md:p-8 animate-fade-in">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Success Message */}
        <Card className="border-success/20 bg-gradient-to-r from-success/5 to-success/10 shadow-xl">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-success/20 flex items-center justify-center animate-scale-in ring-4 ring-success/10 flex-shrink-0">
                  <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-success" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-2xl font-bold text-success mb-1">Ronde terminée avec succès!</h2>
                  <p className="text-sm text-muted-foreground">Le rapport a été généré et est disponible ci-dessous.</p>
                </div>
              </div>
              {profile?.role === 'manager' && (
                <Button onClick={handleDownloadPDF} className="gap-2 shadow-lg hover-scale w-full sm:w-auto flex-shrink-0">
                  <Download className="w-4 h-4" />
                  Télécharger PDF
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* PDF Report Preview */}
        <Card id="pdf-content" className="shadow-2xl border-primary/20 overflow-hidden bg-white relative">
          <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-secondary/5 relative z-10 pb-4 sm:pb-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-xl sm:text-3xl font-bold text-gray-900">
                  Rapport de Ronde
                </CardTitle>
                <CardDescription className="text-sm sm:text-base mt-1 sm:mt-2 text-gray-600">Document officiel de sécurité</CardDescription>
              </div>
              <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-lg overflow-hidden shadow-lg border-2 border-gray-200 bg-white p-1 sm:p-2 flex-shrink-0">
                <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 bg-white relative z-10">
            {/* Mock PDF Content */}
            <div className="space-y-3 sm:space-y-4 text-foreground">
              {/* Header */}
              <div className="text-center border-b-2 border-gray-300 pb-3 sm:pb-4">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                  KGS
                </h1>
                <p className="text-base sm:text-lg text-gray-700 font-medium">Rapport de Ronde de Sécurité</p>
                <p className="text-xs text-gray-600 mt-1">Document confidentiel - Usage interne uniquement</p>
              </div>

              {/* Shift Details */}
              <div className="shift-details bg-gray-50 p-3 sm:p-4 rounded-lg border-2 border-gray-300 page-break-inside-avoid">
                <h2 className="text-base sm:text-lg font-bold mb-2 sm:mb-3 text-gray-900">Informations de la Ronde</h2>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Agent de Sécurité</p>
                    <p className="font-bold text-base text-gray-900">Abdoulaye Youssouf</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Site d'Intervention</p>
                    <p className="font-bold text-base text-gray-900">{shift.siteName}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Date</p>
                    <p className="font-bold text-sm text-gray-900">
                      {new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Heure de Départ</p>
                    <p className="font-bold text-sm text-gray-900">
                      {startTime
                        ? startTime.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Non définie'}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Heure de Fin</p>
                    <p className="font-bold text-sm text-gray-900">
                      {endTime
                        ? endTime.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Non définie'}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-gray-600 uppercase tracking-wider font-medium">Durée Totale</p>
                    <p className="font-bold text-sm text-gray-900">
                      {hours}h {minutes}min
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-600">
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
                      <td className="p-4 text-center border-2 border-blue-300" style={{ width: '33.33%', padding: '16px', textAlign: 'center', backgroundColor: '#eff6ff', border: '2px solid #93c5fd' }}>
                        <p className="text-3xl font-bold text-blue-700 mb-1" style={{ fontSize: '28px', fontWeight: 'bold', color: '#1d4ed8', marginBottom: '4px' }}>
                          {completedCheckpoints}/{shift.checkpoints.length}
                        </p>
                        <p className="text-xs text-gray-700 font-medium uppercase" style={{ fontSize: '11px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Points de Contrôle
                        </p>
                      </td>
                      <td className="p-4 text-center border-2 border-orange-300" style={{ width: '33.33%', padding: '16px', textAlign: 'center', backgroundColor: '#fff7ed', border: '2px solid #fdba74' }}>
                        <p className="text-3xl font-bold text-orange-700 mb-1" style={{ fontSize: '28px', fontWeight: 'bold', color: '#c2410c', marginBottom: '4px' }}>
                          {shift.incidents?.length || 0}
                        </p>
                        <p className="text-xs text-gray-700 font-medium uppercase" style={{ fontSize: '11px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Incidents Signalés
                        </p>
                      </td>
                      <td className="p-4 text-center border-2 border-green-300" style={{ width: '33.33%', padding: '16px', textAlign: 'center', backgroundColor: '#f0fdf4', border: '2px solid #86efac' }}>
                        <p className="text-3xl font-bold text-green-700 mb-1" style={{ fontSize: '28px', fontWeight: 'bold', color: '#15803d', marginBottom: '4px' }}>
                          {hours}h {minutes}min
                        </p>
                        <p className="text-xs text-gray-700 font-medium uppercase" style={{ fontSize: '11px', color: '#374151', fontWeight: '600', textTransform: 'uppercase' }}>
                          Durée Totale
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Checkpoints */}
              <div className="bg-white p-4 rounded-lg border-2 border-gray-300 shadow-sm page-break-inside-avoid">
                <h3 className="text-lg font-bold mb-3 text-gray-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  Points de Contrôle Validés
                </h3>
                <div className="space-y-2">
                  {shift.checkpoints
                    .filter(cp => cp.status === 'completed')
                    .map((checkpoint, index) => (
                      <div
                        key={checkpoint.id}
                        className="checkpoint-item"
                        style={{
                          padding: '12px',
                          backgroundColor: '#f0fdf4',
                          border: '2px solid #86efac',
                          marginBottom: '8px',
                          borderRadius: '6px',
                        }}
                      >
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  width: '25px',
                                  verticalAlign: 'top',
                                  paddingRight: '8px',
                                  fontSize: '14px',
                                  fontWeight: 'bold',
                                  color: '#166534',
                                }}
                              >
                                {index + 1}.
                              </td>
                              <td style={{ verticalAlign: 'top' }}>
                                <p
                                  style={{
                                    fontSize: '15px',
                                    fontWeight: 'bold',
                                    color: '#111827',
                                    marginBottom: '4px',
                                    marginTop: '0',
                                  }}
                                >
                                  {checkpoint.name}
                                </p>
                                <div
                                  style={{
                                    fontSize: '12px',
                                    color: '#374151',
                                    marginBottom: '2px',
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
                                      fontSize: '12px',
                                      color: '#374151',
                                      marginTop: '6px',
                                      fontStyle: 'italic',
                                      backgroundColor: '#ffffff',
                                      padding: '6px',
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
                                       marginTop: '10px',
                                       paddingTop: '8px',
                                       borderTop: '1px solid #e5e7eb',
                                     }}
                                   >
                                     <div
                                       style={{
                                         border: '2px solid #d1d5db',
                                         borderRadius: '6px',
                                         overflow: 'hidden',
                                         backgroundColor: '#ffffff',
                                         maxWidth: '180px',
                                         width: '100%',
                                         aspectRatio: '1',
                                         boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
                                       }}
                                     >
                                       <img
                                         src={checkpoint.photo}
                                         alt={`Photo ${checkpoint.name}`}
                                         style={{
                                           width: '100%',
                                           height: '100%',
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
                <div className="bg-white p-4 rounded-lg border-2 border-orange-300 shadow-sm page-break-inside-avoid">
                  <h3 className="text-lg font-bold mb-3 text-orange-700 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    Incidents Signalés
                  </h3>
                  <div className="space-y-2">
                    {shift.incidents.map((incident, index) => (
                      <div
                        key={incident.id}
                        className="incident-item"
                        style={{
                          padding: '12px',
                          backgroundColor: '#fff7ed',
                          borderLeft: '3px solid #f97316',
                          marginBottom: '8px',
                          borderRadius: '6px',
                        }}
                      >
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <tbody>
                            <tr>
                              <td
                                style={{
                                  width: '25px',
                                  verticalAlign: 'top',
                                  paddingRight: '8px',
                                  fontSize: '14px',
                                  fontWeight: 'bold',
                                  color: '#9a3412',
                                }}
                              >
                                {index + 1}.
                              </td>
                              <td style={{ verticalAlign: 'top', paddingRight: '8px' }}>
                                <p
                                  style={{
                                    fontSize: '15px',
                                    fontWeight: 'bold',
                                    color: '#111827',
                                    marginBottom: '4px',
                                    marginTop: '0',
                                  }}
                                >
                                  {incident.description}
                                </p>
                                <p
                                  style={{
                                    fontSize: '11px',
                                    color: '#374151',
                                    marginBottom: '2px',
                                    marginTop: '0',
                                  }}
                                >
                                  {new Date(incident.timestamp).toLocaleString('fr-FR', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                                {incident.actions && (
                                  <p
                                    style={{
                                      fontSize: '12px',
                                      marginTop: '6px',
                                      backgroundColor: '#ffffff',
                                      padding: '6px',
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
                                  width: '80px',
                                  paddingLeft: '8px',
                                }}
                              >
                                <table style={{ marginLeft: 'auto' }}>
                                  <tbody>
                                    <tr>
                                      <td
                                        style={{
                                          padding: '4px 10px',
                                          borderRadius: '12px',
                                          fontSize: '10px',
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
                                      marginTop: '10px',
                                      paddingTop: '10px',
                                      borderTop: '1px solid #fed7aa',
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        gap: '8px',
                                      }}
                                    >
                                       {incident.photos.map((photo, photoIndex) => (
                                         <div
                                           key={photoIndex}
                                           style={{
                                             border: '2px solid #d1d5db',
                                             borderRadius: '6px',
                                             overflow: 'hidden',
                                             backgroundColor: '#ffffff',
                                             maxWidth: '140px',
                                             width: '100%',
                                             aspectRatio: '1',
                                             boxShadow: '0 1px 4px rgba(0, 0, 0, 0.1)',
                                             flexShrink: 0,
                                           }}
                                         >
                                           <img
                                             src={photo}
                                             alt={`Photo incident ${photoIndex + 1}`}
                                             style={{
                                               width: '100%',
                                               height: '100%',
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
              <div className="border-t-2 border-gray-300 pt-3 sm:pt-4 mt-3 sm:mt-4 page-break-inside-avoid">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <p className="text-xs text-gray-600 uppercase tracking-wider mb-2 font-medium">Signature de l'Agent</p>
                    {shift.signature ? (
                      <div className="space-y-1">
                        <img src={shift.signature} alt="Signature" className="h-24 border-2 border-gray-300 rounded-lg bg-white p-2" />
                        <p className="text-xs font-bold text-gray-900">Abdoulaye Youssouf</p>
                      </div>
                    ) : (
                      <div>
                        <div className="h-24 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center text-gray-500 text-xs mb-1">
                          Non signée
                        </div>
                        <p className="text-xs font-bold text-gray-900">Abdoulaye Youssouf</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase tracking-wider mb-2 font-medium">Généré le</p>
                    <p className="font-bold text-sm text-gray-900">
                      {new Date().toLocaleDateString('fr-FR', {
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
        <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
          <Button
            variant="outline"
            onClick={() => {
              const redirectPath = profile?.role === 'manager'
                ? '/manager'
                : profile?.role === 'controller'
                  ? '/controller'
                  : '/dashboard';
              navigate(redirectPath);
            }}
            className="gap-2 shadow-lg hover-scale w-full sm:w-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au tableau de bord
          </Button>
          {profile?.role === 'manager' && (
            <Button
              onClick={handleDownloadPDF}
              className="gap-2 shadow-lg hover-scale bg-gradient-to-r from-primary to-secondary w-full sm:w-auto"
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
