import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowLeft, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import logoKgs from '@/assets/logo-kgs.jpg';
import html2pdf from 'html2pdf.js';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface RoundData {
  id: string;
  start_time: string;
  end_time: string | null;
  status: string;
  checkpoints: Array<{
    id: string;
    name: string;
    qrCode: string | null;
    status: string;
    validatedAt: string | null;
    photo: string | null;
    notes: string | null;
    distance: number | null;
  }>;
  incidents: Array<{
    id: string;
    description: string;
    severity: string;
    actions: string | null;
    photos: string[];
    timestamp: string;
  }>;
}

interface ShiftData {
  id: string;
  agentId: string;
  agentName: string;
  siteId: string;
  siteName: string;
  startTime: string;
  endTime: string | null;
  date: string;
  rounds: RoundData[];
  status: string;
  signature: string | null;
}

type MediaMap = {
  checkpointPhotoById: Record<string, string | null | undefined>;
  incidentPhotosById: Record<string, string[] | null | undefined>;
  signature?: string | null;
};

const ShiftReport = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { shiftId } = useParams();
  const [searchParams] = useSearchParams();

  const shiftFromState = location.state?.shift;
  const { profile } = useAuth();
  const hasAutoDownloadedRef = useRef(false);
  const mediaPromiseRef = useRef<Promise<void> | null>(null);

  const [shift, setShift] = useState<ShiftData | null>(null);
  const [loadingShift, setLoadingShift] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const backPath = profile?.role === 'manager'
    ? '/manager'
    : profile?.role === 'controller'
      ? '/controller'
      : '/dashboard';

  const autoDownload = Boolean(location.state?.autoDownload) || searchParams.get('autoDownload') === '1';

  const normalizeShiftData = useCallback((shiftData: any, agentName: string): ShiftData => {
    const rounds: RoundData[] = (shiftData.rounds || []).map((round: any) => ({
      id: round.id,
      start_time: round.start_time,
      end_time: round.end_time,
      status: round.status,
      checkpoints: (round.checkpoint_validations || []).map((cv: any) => ({
        // IMPORTANT: on garde l'ID de la validation (pas l'ID du checkpoint)
        // car les photos sont stockées sur checkpoint_validations
        id: cv.id,
        name: cv.checkpoints?.name || 'Checkpoint',
        qrCode: cv.checkpoints?.qr_code,
        status: cv.status === 'completed' ? 'completed' : 'pending',
        validatedAt: cv.validated_at,
        photo: cv.photo ?? null,
        notes: cv.notes,
        distance: cv.distance,
      })),
      incidents: (round.incidents || []).map((incident: any) => ({
        id: incident.id,
        description: incident.description,
        severity: incident.severity,
        actions: incident.actions,
        photos: incident.photos || [],
        timestamp: incident.timestamp,
      })),
    }));

    return {
      id: shiftData.id,
      agentId: shiftData.agent_id || shiftData.agentId,
      agentName,
      siteId: shiftData.site_id || shiftData.siteId,
      siteName: shiftData.sites?.name || shiftData.siteName || 'Site',
      startTime: shiftData.start_time || shiftData.startTime,
      endTime: shiftData.end_time || shiftData.endTime,
      date: shiftData.date,
      rounds,
      status: shiftData.status,
      signature: shiftData.signature ?? null,
    };
  }, []);

  const stripMediaForCache = useCallback((shiftData: any) => {
    // IMPORTANT: ne jamais mettre les photos/base64 en cache -> ça rend JSON.parse très lent.
    const rounds = (shiftData.rounds || []).map((r: any) => ({
      ...r,
      checkpoint_validations: (r.checkpoint_validations || []).map((cv: any) => ({
        ...cv,
        photo: null,
      })),
      incidents: (r.incidents || []).map((i: any) => ({
        ...i,
        photos: [],
      })),
    }));

    return {
      ...shiftData,
      signature: null,
      rounds,
    };
  }, []);

  const applyMediaToShift = useCallback((current: ShiftData, media: MediaMap): ShiftData => {
    return {
      ...current,
      signature: media.signature ?? current.signature,
      rounds: current.rounds.map(r => ({
        ...r,
        checkpoints: r.checkpoints.map(cp => ({
          ...cp,
          photo: media.checkpointPhotoById[cp.id] ?? cp.photo,
        })),
        incidents: r.incidents.map(inc => ({
          ...inc,
          photos: (media.incidentPhotosById[inc.id] ?? inc.photos ?? []) as string[],
        })),
      })),
    };
  }, []);

  const fetchAndApplyMedia = useCallback(async (currentShift: ShiftData) => {
    // Déduplication: ne pas lancer plusieurs fois le chargement media
    if (mediaPromiseRef.current) return mediaPromiseRef.current;

    const checkpointIds = currentShift.rounds.flatMap(r => r.checkpoints.map(cp => cp.id));
    const incidentIds = currentShift.rounds.flatMap(r => r.incidents.map(i => i.id));

    // Rien à charger
    if (checkpointIds.length === 0 && incidentIds.length === 0 && !shiftId) return;

    mediaPromiseRef.current = (async () => {
      const [cvRes, incRes, sigRes] = await Promise.all([
        checkpointIds.length
          ? supabase
              .from('checkpoint_validations')
              .select('id, photo')
              .in('id', checkpointIds)
          : Promise.resolve({ data: [], error: null } as any),
        incidentIds.length
          ? supabase
              .from('incidents')
              .select('id, photos')
              .in('id', incidentIds)
          : Promise.resolve({ data: [], error: null } as any),
        shiftId
          ? supabase
              .from('shifts')
              .select('signature')
              .eq('id', shiftId)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null } as any),
      ]);

      if (cvRes?.error) throw cvRes.error;
      if (incRes?.error) throw incRes.error;
      if (sigRes?.error) throw sigRes.error;

      const media: MediaMap = {
        checkpointPhotoById: Object.fromEntries((cvRes.data || []).map((r: any) => [r.id, r.photo])),
        incidentPhotosById: Object.fromEntries((incRes.data || []).map((r: any) => [r.id, r.photos])),
        signature: sigRes.data?.signature ?? null,
      };

      setShift(prev => (prev ? applyMediaToShift(prev, media) : prev));
    })().finally(() => {
      // Permet un rechargement si on change de shift
      mediaPromiseRef.current = null;
    });

    return mediaPromiseRef.current;
  }, [applyMediaToShift, shiftId]);

  const waitForImagesInElement = useCallback(async (root: HTMLElement) => {
    const imgs = Array.from(root.querySelectorAll('img')) as HTMLImageElement[];
    if (imgs.length === 0) return;

    await Promise.all(
      imgs.map(img =>
        new Promise<void>(resolve => {
          if (img.complete) return resolve();
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        })
      )
    );
  }, []);

  // Charger immédiatement depuis state si disponible
  useEffect(() => {
    if (shiftFromState && !shift) {
      const agentName = shiftFromState.agentName || 'Agent';
      setShift(normalizeShiftData(shiftFromState, agentName));
    }
  }, [shiftFromState, shift, normalizeShiftData]);

  // Charger depuis DB seulement si pas de state (accès direct URL)
  useEffect(() => {
    if (shiftFromState) return;
    if (!shiftId) return;

    let cancelled = false;

    // 1) Prefill depuis cache (sans médias) pour ouverture instantanée
    const cacheKey = `shift-report:${shiftId}`;
    let hasPrefill = !!shift;

    try {
      const cachedRaw = sessionStorage.getItem(cacheKey);
      if (cachedRaw && !hasPrefill) {
        const cached = JSON.parse(cachedRaw) as {
          cachedAt: number;
          shiftData: any;
          agentName: string;
        };

        if (Date.now() - cached.cachedAt < 5 * 60 * 1000) {
          hasPrefill = true;
          setShift(normalizeShiftData(cached.shiftData, cached.agentName || 'Agent'));
        } else {
          sessionStorage.removeItem(cacheKey);
        }
      }
    } catch {
      sessionStorage.removeItem(cacheKey);
    }

    // 2) Charger le "core" (SANS photos) — très rapide
    const shouldBlockUI = !hasPrefill;
    if (shouldBlockUI) {
      setLoadingShift(true);
      setLoadError(null);
    }

    (async () => {
      const shiftRes = await supabase
        .from('shifts')
        .select(`
          id,
          agent_id,
          site_id,
          start_time,
          end_time,
          date,
          status,
          sites(id, name),
          rounds (
            id,
            start_time,
            end_time,
            status,
            checkpoint_validations (
              id,
              status,
              notes,
              validated_at,
              distance,
              checkpoints (id, name, qr_code, order)
            ),
            incidents (
              id,
              description,
              severity,
              actions,
              timestamp
            )
          )
        `)
        .eq('id', shiftId)
        .maybeSingle();

      if (cancelled) return;

      if (shiftRes.error || !shiftRes.data) {
        if (shouldBlockUI) {
          setLoadError('Rapport introuvable');
          setLoadingShift(false);
        }
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', shiftRes.data.agent_id)
        .maybeSingle();

      const agentName = profileData?.full_name || 'Agent';

      // cache "light" uniquement
      try {
        sessionStorage.setItem(
          cacheKey,
          JSON.stringify({
            cachedAt: Date.now(),
            shiftData: stripMediaForCache(shiftRes.data),
            agentName,
          })
        );
      } catch {
        // ignore
      }

      setShift(normalizeShiftData(shiftRes.data, agentName));
      if (shouldBlockUI) setLoadingShift(false);

      // 3) Charger les médias en arrière-plan (photos + signature)
      // => n'impacte plus l'ouverture initiale
      fetchAndApplyMedia(normalizeShiftData(shiftRes.data, agentName)).catch(() => {
        // silencieux : on garde le rapport sans médias si besoin
      });
    })().catch(err => {
      if (!cancelled && shouldBlockUI) {
        console.error('ShiftReport load error:', err);
        setLoadError("Impossible de charger le rapport");
        setLoadingShift(false);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftFromState, shiftId, normalizeShiftData, fetchAndApplyMedia, stripMediaForCache]);

  const isReady = !!shift;

  // Calculer les stats globales
  const totalCheckpoints = isReady ? shift.rounds.reduce((acc, r) => acc + r.checkpoints.length, 0) : 0;
  const completedCheckpoints = isReady ? shift.rounds.reduce((acc, r) => acc + r.checkpoints.filter(cp => cp.status === 'completed').length, 0) : 0;
  const totalIncidents = isReady ? shift.rounds.reduce((acc, r) => acc + r.incidents.length, 0) : 0;

  const parseShiftTime = (date: string, time: string | undefined) => {
    if (!time) return null;
    let value = time;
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

  const handleDownloadPDF = useCallback(async () => {
    if (!shift) return;
    const element = document.getElementById('pdf-content');
    if (!element) return;

    setDownloading(true);
    toast.info('Génération du PDF...');

    try {
      // Assurer que les médias sont chargés AVANT la génération (sinon PDF sans photos)
      await fetchAndApplyMedia(shift);
      // Laisser React peindre les images puis attendre leur chargement réel
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      await waitForImagesInElement(element);

      const opt = {
        margin: [5, 5, 5, 5] as [number, number, number, number],
        filename: `Rapport-Shift-${shift.siteName}-${new Date(shift.date || shift.startTime)
          .toLocaleDateString('fr-FR')
          .replace(/\//g, '-')}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.6 },
        html2canvas: {
          scale: 1,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: 800,
          imageTimeout: 0,
          allowTaint: true,
        },
        jsPDF: {
          unit: 'mm' as const,
          format: 'a4' as const,
          orientation: 'portrait' as const,
          compress: true,
        },
        pagebreak: {
          mode: ['css'] as any,
          avoid: '.avoid-break',
        },
      };

      await html2pdf().set(opt).from(element).save();
      toast.success('PDF téléchargé !');
    } catch (err) {
      console.error('PDF error:', err);
      toast.error('Erreur lors de la génération du PDF');
    } finally {
      setDownloading(false);
    }
  }, [shift, fetchAndApplyMedia, waitForImagesInElement]);

  useEffect(() => {
    if (!autoDownload) return;
    if (profile?.role !== 'manager') return;
    if (!isReady) return;
    if (hasAutoDownloadedRef.current) return;

    hasAutoDownloadedRef.current = true;
    const t = window.setTimeout(() => handleDownloadPDF(), 300);
    return () => window.clearTimeout(t);
  }, [autoDownload, profile?.role, isReady, handleDownloadPDF]);

  if (loadingShift) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-primary text-lg font-medium">Chargement du rapport...</span>
        </div>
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
              {loadError || "Le rapport n'a pas pu être chargé."}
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
                  <h2 className="text-lg sm:text-2xl font-bold text-success mb-1">Rapport de Shift</h2>
                  <p className="text-sm text-muted-foreground">{shift.rounds.length} ronde(s) effectuée(s)</p>
                </div>
              </div>
              {profile?.role === 'manager' && (
                <Button 
                  onClick={handleDownloadPDF} 
                  disabled={downloading}
                  className="gap-2 shadow-lg hover-scale w-full sm:w-auto flex-shrink-0"
                >
                  {downloading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  {downloading ? 'Génération...' : 'Télécharger PDF'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* PDF Report Preview */}
        <Card id="pdf-content" className="shadow-2xl border-primary/20 overflow-hidden bg-white">
          <CardHeader className="border-b bg-gradient-to-r from-primary/5 to-secondary/5 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <CardTitle className="text-xl sm:text-2xl font-bold text-gray-900">
                  Rapport de Shift
                </CardTitle>
                <CardDescription className="text-sm mt-1 text-gray-600">Document officiel de sécurité</CardDescription>
              </div>
              <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-lg overflow-hidden shadow-lg border-2 border-gray-200 bg-white p-1 flex-shrink-0">
                <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 bg-white">
            <div className="space-y-4 text-gray-900">
              {/* Header */}
              <div className="text-center border-b-2 border-gray-300 pb-3 avoid-break">
                <h1 className="text-2xl font-bold text-gray-900 mb-1">KGS</h1>
                <p className="text-base text-gray-700 font-medium">Rapport de Shift de Sécurité</p>
                <p className="text-xs text-gray-500 mt-1">Document confidentiel - Usage interne uniquement</p>
              </div>

              {/* Shift Details */}
              <div className="bg-gray-50 p-3 rounded-lg border-2 border-gray-300 avoid-break">
                <h2 className="text-base font-bold mb-2 text-gray-900">Informations du Shift</h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Agent</p>
                    <p className="font-bold text-gray-900">{shift.agentName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Site</p>
                    <p className="font-bold text-gray-900">{shift.siteName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Date</p>
                    <p className="font-bold text-gray-900">
                      {new Date(shift.date || shift.startTime).toLocaleDateString('fr-FR', {
                        year: 'numeric', month: 'long', day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Horaires</p>
                    <p className="font-bold text-gray-900">
                      {startTime?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) || '-'}
                      {' → '}
                      {endTime?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Durée Totale</p>
                    <p className="font-bold text-gray-900">{hours}h {minutes}min</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-medium">Rondes</p>
                    <p className="font-bold text-gray-900">{shift.rounds.length}</p>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="grid grid-cols-3 gap-2 avoid-break">
                <div className="p-3 text-center bg-blue-50 border-2 border-blue-300 rounded-lg">
                  <p className="text-2xl font-bold text-blue-700">{completedCheckpoints}/{totalCheckpoints}</p>
                  <p className="text-xs text-gray-600 font-medium uppercase">Points Validés</p>
                </div>
                <div className="p-3 text-center bg-orange-50 border-2 border-orange-300 rounded-lg">
                  <p className="text-2xl font-bold text-orange-700">{totalIncidents}</p>
                  <p className="text-xs text-gray-600 font-medium uppercase">Incidents</p>
                </div>
                <div className="p-3 text-center bg-green-50 border-2 border-green-300 rounded-lg">
                  <p className="text-2xl font-bold text-green-700">{hours}h {minutes}min</p>
                  <p className="text-xs text-gray-600 font-medium uppercase">Durée</p>
                </div>
              </div>

              {/* Rounds - Each round separated */}
              {shift.rounds.map((round, roundIndex) => {
                const roundStart = new Date(round.start_time);
                const roundEnd = round.end_time ? new Date(round.end_time) : null;
                const completedInRound = round.checkpoints.filter(cp => cp.status === 'completed').length;

                return (
                  <div key={round.id} className="avoid-break">
                    {/* Round Separator */}
                    <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 h-0.5 bg-gradient-to-r from-transparent via-primary/50 to-primary"></div>
                      <div className="px-4 py-2 bg-primary text-white rounded-full text-sm font-bold shadow-md">
                        Ronde {roundIndex + 1}
                      </div>
                      <div className="flex-1 h-0.5 bg-gradient-to-l from-transparent via-primary/50 to-primary"></div>
                    </div>

                    {/* Round Info */}
                    <div className="bg-primary/5 p-3 rounded-lg border border-primary/20 mb-3">
                      <div className="flex flex-wrap justify-between text-sm">
                        <span className="text-gray-700">
                          <strong>Début:</strong> {roundStart.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className="text-gray-700">
                          <strong>Fin:</strong> {roundEnd?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) || 'En cours'}
                        </span>
                        <span className="text-gray-700">
                          <strong>Checkpoints:</strong> {completedInRound}/{round.checkpoints.length}
                        </span>
                        <span className="text-gray-700">
                          <strong>Incidents:</strong> {round.incidents.length}
                        </span>
                      </div>
                    </div>

                    {/* Checkpoints for this round */}
                    {round.checkpoints.filter(cp => cp.status === 'completed').length > 0 && (
                      <div className="bg-white p-3 rounded-lg border-2 border-green-200 mb-3">
                        <h4 className="text-sm font-bold mb-2 text-green-700 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          Points de Contrôle
                        </h4>
                        <div className="space-y-2">
                          {round.checkpoints
                            .filter(cp => cp.status === 'completed')
                            .map((checkpoint, cpIndex) => (
                              <div 
                                key={checkpoint.id} 
                                className="p-2 bg-green-50 border border-green-200 rounded avoid-break"
                              >
                                <div className="flex items-start gap-2">
                                  <span className="font-bold text-green-700 text-sm">{cpIndex + 1}.</span>
                                  <div className="flex-1 min-w-0">
                                    <p className="font-semibold text-gray-900 text-sm">{checkpoint.name}</p>
                                    <p className="text-xs text-gray-600">
                                      {checkpoint.validatedAt && new Date(checkpoint.validatedAt).toLocaleTimeString('fr-FR', {
                                        hour: '2-digit', minute: '2-digit',
                                      })}
                                      {checkpoint.qrCode && <span className="ml-2">• {checkpoint.qrCode}</span>}
                                    </p>
                                    {checkpoint.notes && (
                                      <p className="text-xs italic text-gray-600 mt-1 p-1 bg-white rounded border">
                                        {checkpoint.notes}
                                      </p>
                                    )}
                                    {checkpoint.photo && (
                                      <div className="mt-2">
                                        <img
                                          src={checkpoint.photo}
                                          alt={`Photo ${checkpoint.name}`}
                                          className="w-20 h-20 object-cover rounded border border-gray-300"
                                          loading="lazy"
                                          decoding="async"
                                        />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Incidents for this round */}
                    {round.incidents.length > 0 && (
                      <div className="bg-white p-3 rounded-lg border-2 border-orange-200">
                        <h4 className="text-sm font-bold mb-2 text-orange-700 flex items-center gap-2">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          Incidents
                        </h4>
                        <div className="space-y-2">
                          {round.incidents.map((incident, incIndex) => (
                            <div 
                              key={incident.id} 
                              className="p-2 bg-orange-50 border-l-3 border-orange-400 rounded avoid-break"
                              style={{ borderLeftWidth: '3px' }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-orange-700 text-sm">{incIndex + 1}.</span>
                                    <span 
                                      className="px-2 py-0.5 text-xs font-bold uppercase rounded text-white"
                                      style={{
                                        backgroundColor: incident.severity === 'critical' ? '#dc2626' :
                                          incident.severity === 'high' ? '#ea580c' :
                                          incident.severity === 'medium' ? '#f97316' : '#9ca3af'
                                      }}
                                    >
                                      {incident.severity}
                                    </span>
                                  </div>
                                  <p className="font-semibold text-gray-900 text-sm">{incident.description}</p>
                                  <p className="text-xs text-gray-600">
                                    {new Date(incident.timestamp).toLocaleString('fr-FR', {
                                      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                                    })}
                                  </p>
                                  {incident.actions && (
                                    <p className="text-xs italic text-gray-600 mt-1 p-1 bg-white rounded border">
                                      Actions: {incident.actions}
                                    </p>
                                  )}
                                   {incident.photos.length > 0 && (
                                     <div className="flex gap-2 mt-2 flex-wrap">
                                       {incident.photos.map((photo, pIndex) => (
                                         <img
                                           key={pIndex}
                                           src={photo}
                                           alt={`Photo incident ${pIndex + 1}`}
                                           className="w-16 h-16 object-cover rounded border border-gray-300"
                                           loading="lazy"
                                           decoding="async"
                                         />
                                       ))}
                                     </div>
                                   )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Signature */}
              <div className="border-t-2 border-gray-300 pt-3 mt-4 avoid-break">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 uppercase mb-2 font-medium">Signature de l'Agent</p>
                    {shift.signature ? (
                      <div className="space-y-1">
                        <img src={shift.signature} alt="Signature" className="h-16 border-2 border-gray-300 rounded-lg bg-white p-1" />
                        <p className="text-xs font-bold text-gray-900">{shift.agentName}</p>
                      </div>
                    ) : (
                      <div>
                        <div className="h-16 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center text-gray-500 text-xs mb-1">
                          Non signée
                        </div>
                        <p className="text-xs font-bold text-gray-900">{shift.agentName}</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase mb-2 font-medium">Généré le</p>
                    <p className="font-bold text-sm text-gray-900">
                      {new Date().toLocaleDateString('fr-FR', {
                        year: 'numeric', month: 'long', day: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Responsable: Cherif Bechir</p>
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
            onClick={() => navigate(backPath)}
            className="gap-2 shadow-lg hover-scale w-full sm:w-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour au tableau de bord
          </Button>
          {profile?.role === 'manager' && (
            <Button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="gap-2 shadow-lg hover-scale bg-gradient-to-r from-primary to-secondary w-full sm:w-auto"
            >
              {downloading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {downloading ? 'Génération...' : 'Télécharger le Rapport'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShiftReport;
