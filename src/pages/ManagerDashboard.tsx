import { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { FileText, Download, Eye, Search, Filter, LogOut, CheckCircle2, AlertCircle, Mail, MailX, TrendingUp, Users, AlertTriangle, RefreshCw, Shield, MapPin, XCircle, Camera, X, QrCode, UserPlus, Activity, Clock, User, Trash2 } from 'lucide-react';
import { UserManagement } from '@/components/UserManagement';
import { storage } from '@/lib/storage';
import { mockReports, mockControllerReports } from '@/lib/mockData';
import { useSites } from '@/hooks/useSites';
import { useManagerDashboard } from '@/hooks/useManagerDashboard';
import { Report, ControllerReport } from '@/types/security';
import { toast } from 'sonner';
import { DashboardCharts } from '@/components/DashboardCharts';
import html2pdf from 'html2pdf.js';
import { useAuth } from '@/hooks/useAuth';
import { escapeHtml } from '@/lib/validation';
import { supabase } from '@/integrations/supabase/client';

const ManagerDashboard = memo(() => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const { data: sites = [] } = useSites();
  
  // Hook pour les données temps réel
  const { 
    shiftReports, 
    activeAgents, 
    controllerReports: supabaseControllerReports,
    stats: realtimeStats, 
    chartData,
    isLoading: dataLoading,
    refetch 
  } = useManagerDashboard();

  const currentUser = useMemo(() => {
    if (!user || !profile?.role) return null;
    return {
      id: user.id,
      email: user.email ?? '',
      name: profile.full_name,
      role: profile.role,
    };
  }, [user, profile]);

  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('live');
  const [selectedControllerReport, setSelectedControllerReport] = useState<ControllerReport | null>(null);
  const [controllerPeriodFilter, setControllerPeriodFilter] = useState<'today' | 'week' | 'month' | 'all'>('all');
  
  // États pour la sélection et suppression
  const [selectedAgentReports, setSelectedAgentReports] = useState<Set<string>>(new Set());
  const [selectedControllerReports, setSelectedControllerReports] = useState<Set<string>>(new Set());
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteType, setDeleteType] = useState<'agent' | 'controller'>('agent');
  const [isDeleting, setIsDeleting] = useState(false);

  // Convertir les rapports Supabase en format Report pour compatibilité
  const reports: Report[] = useMemo(() => {
    return shiftReports.map(sr => ({
      id: sr.id,
      shiftId: sr.id,
      agentId: sr.agent_id,
      agentName: sr.agent_name,
      siteName: sr.site_name,
      date: sr.date,
      startTime: new Date(sr.start_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      endTime: sr.end_time ? new Date(sr.end_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '',
      checkpointsCompleted: sr.checkpoints_completed,
      checkpointsTotal: sr.checkpoints_total,
      incidentsCount: sr.incidents_count,
      status: sr.status === 'completed' ? 'completed' as const : 'pending' as const,
      emailSent: false,
    }));
  }, [shiftReports]);

  // Convertir les rapports contrôleurs Supabase
  // Mapping des secteurs pour affichage
  const sectorNames: Record<string, string> = {
    'secteur-1': 'Secteur 1',
    'secteur-2': 'Secteur 2',
    'secteur-3': 'Secteur 3',
  };
  
  const controllerReports: ControllerReport[] = useMemo(() => {
    return supabaseControllerReports.map((cr: any) => ({
      id: cr.id,
      controllerId: cr.controller_id,
      controllerName: cr.controller_name || 'Contrôleur',
      siteId: cr.site_id || cr.sector,
      siteName: cr.sector ? (sectorNames[cr.sector] || cr.sector) : (cr.sites?.name || 'Site inconnu'),
      date: cr.date,
      timestamp: cr.timestamp,
      location: { lat: cr.location_lat, lng: cr.location_lng, address: cr.location_address },
      agentPresent: cr.agent_present,
      agentWorkingProperly: cr.agent_working_properly,
      agentName: cr.agent_name,
      report: cr.report,
      photos: cr.photos || [],
    }));
  }, [supabaseControllerReports]);

  // Stats combinées (temps réel + mock pour démo)
  const stats = useMemo(() => ({
    totalReports: reports.length + mockReports.length,
    completedToday: realtimeStats.totalShiftsToday,
    totalIncidents: realtimeStats.totalIncidentsToday,
    completionRate: realtimeStats.averageCompletionRate,
    controllerReportsCount: controllerReports.length + mockControllerReports.length,
    controllerReportsToday: realtimeStats.controllerReportsToday,
    activeAgents: activeAgents.length,
  }), [reports, controllerReports, realtimeStats, activeAgents]);

  // IMPORTANT: Tous les hooks doivent être avant les returns conditionnels
  const handleLogout = useCallback(async () => {
    await signOut();
    toast.success('Déconnexion réussie');
    navigate('/login', { replace: true });
  }, [navigate, signOut]);

  const handleRefresh = useCallback(() => {
    refetch();
    toast.success('Données actualisées en temps réel');
  }, [refetch]);

  const handleViewControllerReport = useCallback((report: ControllerReport) => {
    setSelectedControllerReport(report);
  }, []);

  const handleDownloadControllerPDF = useCallback((report: ControllerReport) => {
    // Échapper toutes les données utilisateur pour prévenir XSS
    const safeControllerName = escapeHtml(report.controllerName);
    const safeSiteName = escapeHtml(report.siteName);
    const safeAgentName = escapeHtml(report.agentName);
    const safeReport = escapeHtml(report.report);
    const safeAddress = report.location.address ? escapeHtml(report.location.address) : null;
    
    const element = document.createElement('div');
    element.innerHTML = `
      <div style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px;">
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 3px solid #1e3a5f; padding-bottom: 20px;">
          <h1 style="color: #1e3a5f; margin: 0; font-size: 28px;">Rapport de Contrôle</h1>
          <p style="color: #666; margin-top: 10px;">SecureRounds - KGS</p>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #1e3a5f; font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">Informations Générales</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr><td style="padding: 8px 0; color: #666; width: 40%;">Contrôleur:</td><td style="font-weight: bold;">${safeControllerName}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Site:</td><td style="font-weight: bold;">${safeSiteName}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Agent contrôlé:</td><td style="font-weight: bold;">${safeAgentName}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Date:</td><td>${new Date(report.timestamp).toLocaleDateString('fr-FR')}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Heure:</td><td>${new Date(report.timestamp).toLocaleTimeString('fr-FR')}</td></tr>
          </table>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #1e3a5f; font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">Statut de l'Agent</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #666; width: 40%;">Présent sur site:</td>
              <td><span style="padding: 4px 12px; border-radius: 4px; background: ${report.agentPresent ? '#22c55e' : '#ef4444'}; color: white; font-weight: bold;">${report.agentPresent ? 'OUI' : 'NON'}</span></td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #666;">Travail conforme:</td>
              <td><span style="padding: 4px 12px; border-radius: 4px; background: ${report.agentWorkingProperly ? '#22c55e' : '#ef4444'}; color: white; font-weight: bold;">${report.agentWorkingProperly ? 'OUI' : 'NON'}</span></td>
            </tr>
          </table>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #1e3a5f; font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">Localisation GPS (Anti-fraude)</h2>
          ${safeAddress ? `<p style="background: #e8f5e9; padding: 12px; border-radius: 8px; margin-bottom: 8px; font-weight: 500; color: #2e7d32;">📍 ${safeAddress}</p>` : ''}
          <p style="background: #f0f9ff; padding: 12px; border-radius: 8px; font-family: monospace;">
            Latitude: ${report.location.lat.toFixed(6)}<br/>
            Longitude: ${report.location.lng.toFixed(6)}
          </p>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h2 style="color: #1e3a5f; font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">Observations</h2>
          <p style="background: #f8f9fa; padding: 15px; border-radius: 8px; line-height: 1.6;">${safeReport}</p>
        </div>
        
        ${report.photos.length > 0 ? `
          <div style="margin-bottom: 30px;">
            <h2 style="color: #1e3a5f; font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 10px;">Photos (${report.photos.length})</h2>
            <div style="display: flex; flex-wrap: wrap; gap: 10px;">
              ${report.photos.map(photo => `<img src="${escapeHtml(photo)}" style="width: 200px; height: 150px; object-fit: cover; border-radius: 8px; border: 1px solid #ddd;" />`).join('')}
            </div>
          </div>
        ` : ''}
        
        <div style="margin-top: 40px; text-align: center; color: #999; font-size: 12px; border-top: 1px solid #ddd; padding-top: 20px;">
          <p>Rapport généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
          <p>SecureRounds - KGS Professional Security</p>
        </div>
      </div>
    `;

    const opt = {
      margin: 10,
      filename: `rapport-controle-${safeSiteName.replace(/[^a-zA-Z0-9]/g, '-')}-${report.date}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save().then(() => {
      toast.success('PDF téléchargé avec succès');
    });
  }, []);

  const handleViewReport = useCallback(async (
    report: Report,
    options?: { autoDownload?: boolean }
  ) => {
    try {
      toast.info('Chargement du rapport...');

      // Récupérer les données complètes du shift depuis Supabase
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
        .eq('id', report.shiftId)
        .maybeSingle();

      if (shiftError) {
        console.error('Erreur shift:', shiftError);
        toast.error('Impossible de charger le rapport');
        return;
      }

      if (!shiftData) {
        toast.error('Rapport introuvable');
        return;
      }

      // Récupérer le profil de l'agent
      const { data: agentProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', shiftData.agent_id)
        .maybeSingle();

      // Transformer les données au format attendu par ShiftReport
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

      const shift = {
        id: shiftData.id,
        agentId: shiftData.agent_id,
        agentName: agentProfile?.full_name || report.agentName,
        siteId: shiftData.site_id,
        siteName: shiftData.sites?.name || report.siteName,
        startTime: shiftData.start_time,
        endTime: shiftData.end_time,
        date: shiftData.date,
        checkpoints: allCheckpoints,
        incidents: allIncidents,
        rounds: shiftData.rounds || [],
        status: shiftData.status,
        signature: shiftData.signature,
      };

      const suffix = options?.autoDownload ? '?autoDownload=1' : '';
      navigate(`/shift-report/${report.shiftId}${suffix}`, {
        state: { shift },
      });
    } catch (error) {
      console.error('Erreur lors du chargement du rapport:', error);
      toast.error('Erreur lors du chargement du rapport');
    }
  }, [navigate]);

  const filteredReports = useMemo(() => reports.filter(report => {
    const matchesSearch = report.agentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.siteName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSite = filterSite === 'all' || report.siteName.includes(filterSite);
    const matchesDate = !filterDate || report.date === filterDate;
    return matchesSearch && matchesSite && matchesDate;
  }), [reports, searchTerm, filterSite, filterDate]);

  const filteredControllerReports = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return controllerReports.filter(report => {
      const matchesSearch = report.controllerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           report.siteName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           report.agentName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSite = filterSite === 'all' || report.siteName.includes(filterSite);
      const matchesDate = !filterDate || report.date === filterDate;
      
      // Filtre par période
      let matchesPeriod = true;
      const reportDate = new Date(report.date);
      if (controllerPeriodFilter === 'today') {
        matchesPeriod = report.date === todayStr;
      } else if (controllerPeriodFilter === 'week') {
        matchesPeriod = reportDate >= weekAgo;
      } else if (controllerPeriodFilter === 'month') {
        matchesPeriod = reportDate >= monthAgo;
      }

      return matchesSearch && matchesSite && matchesDate && matchesPeriod;
    });
  }, [controllerReports, searchTerm, filterSite, filterDate, controllerPeriodFilter]);

  // Grouper les rapports contrôleurs par date
  const groupedControllerReports = useMemo(() => {
    const groups: Record<string, ControllerReport[]> = {};
    filteredControllerReports.forEach(report => {
      const date = report.date;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(report);
    });
    // Trier les dates du plus récent au plus ancien
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredControllerReports]);

  const getStatusBadge = useCallback((status: Report['status']) => {
    return status === 'completed' ? (
      <Badge variant="success" className="shadow-sm">
        <CheckCircle2 className="w-3 h-3 mr-1" />
        Terminé
      </Badge>
    ) : (
      <Badge variant="warning" className="shadow-sm">
        <AlertCircle className="w-3 h-3 mr-1" />
        En attente
      </Badge>
    );
  }, []);

  const handleDownloadPDF = useCallback((report: Report) => {
    // Ouvre le rapport puis déclenche le téléchargement automatiquement
    handleViewReport(report, { autoDownload: true });
  }, [handleViewReport]);

  // Handlers pour la sélection des rapports agents
  const toggleAgentReportSelection = useCallback((reportId: string) => {
    setSelectedAgentReports(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reportId)) {
        newSet.delete(reportId);
      } else {
        newSet.add(reportId);
      }
      return newSet;
    });
  }, []);

  const toggleAllAgentReports = useCallback(() => {
    if (selectedAgentReports.size === filteredReports.length) {
      setSelectedAgentReports(new Set());
    } else {
      setSelectedAgentReports(new Set(filteredReports.map(r => r.shiftId)));
    }
  }, [filteredReports, selectedAgentReports.size]);

  // Handlers pour la sélection des rapports contrôleurs
  const toggleControllerReportSelection = useCallback((reportId: string) => {
    setSelectedControllerReports(prev => {
      const newSet = new Set(prev);
      if (newSet.has(reportId)) {
        newSet.delete(reportId);
      } else {
        newSet.add(reportId);
      }
      return newSet;
    });
  }, []);

  const toggleAllControllerReports = useCallback(() => {
    if (selectedControllerReports.size === filteredControllerReports.length) {
      setSelectedControllerReports(new Set());
    } else {
      setSelectedControllerReports(new Set(filteredControllerReports.map(r => r.id)));
    }
  }, [filteredControllerReports, selectedControllerReports.size]);

  // Handler pour ouvrir la confirmation de suppression
  const handleOpenDeleteConfirm = useCallback((type: 'agent' | 'controller') => {
    setDeleteType(type);
    setDeleteConfirmOpen(true);
  }, []);

  // Handler pour supprimer les rapports sélectionnés
  const handleDeleteSelected = useCallback(async () => {
    setIsDeleting(true);
    try {
      if (deleteType === 'agent') {
        const shiftIds = Array.from(selectedAgentReports);
        
        // Pour chaque shift, supprimer en ordre: incidents, checkpoint_validations, rounds, puis shift
        for (const shiftId of shiftIds) {
          // 1. Récupérer les rounds de ce shift
          const { data: rounds } = await supabase
            .from('rounds')
            .select('id')
            .eq('shift_id', shiftId);
          
          if (rounds && rounds.length > 0) {
            const roundIds = rounds.map(r => r.id);
            
            // 2. Supprimer les incidents liés aux rounds
            await supabase
              .from('incidents')
              .delete()
              .in('round_id', roundIds);
            
            // 3. Supprimer les checkpoint_validations liées aux rounds
            await supabase
              .from('checkpoint_validations')
              .delete()
              .in('round_id', roundIds);
            
            // 4. Supprimer les rounds
            await supabase
              .from('rounds')
              .delete()
              .eq('shift_id', shiftId);
          }
          
          // 5. Supprimer le shift
          const { error: shiftError } = await supabase
            .from('shifts')
            .delete()
            .eq('id', shiftId);
          
          if (shiftError) throw shiftError;
        }
        
        toast.success(`${shiftIds.length} rapport(s) agent supprimé(s)`);
        setSelectedAgentReports(new Set());
      } else {
        // Suppression des rapports contrôleurs
        const reportIds = Array.from(selectedControllerReports);
        
        const { error } = await supabase
          .from('controller_reports')
          .delete()
          .in('id', reportIds);
        
        if (error) throw error;
        
        toast.success(`${reportIds.length} rapport(s) contrôleur supprimé(s)`);
        setSelectedControllerReports(new Set());
      }
      
      refetch();
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      toast.error('Erreur lors de la suppression des rapports');
    } finally {
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
    }
  }, [deleteType, selectedAgentReports, selectedControllerReports, refetch]);

  // Early returns après tous les hooks
  if (authLoading || dataLoading || (user && !profile?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20 pb-20 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-72 h-72 bg-success/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>
      </div>
      
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4 animate-slide-in-right">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold gradient-text leading-tight">
              Dashboard Manager
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg">Bonjour, <span className="font-semibold text-foreground">{currentUser.name}</span></p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => navigate('/qr-generator')}
              className="hover-lift hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
            >
              <QrCode className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">QR Codes</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              className="hover-lift hover:border-primary/50 hover:bg-primary/5 transition-all duration-300 group"
            >
              <RefreshCw className="w-4 h-4 mr-2 transition-transform group-hover:rotate-180 duration-500" />
              <span className="hidden sm:inline">Actualiser</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="hover-lift hover:border-danger/50 hover:bg-danger/5 hover:text-danger transition-all duration-300"
            >
              <LogOut className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Déconnexion</span>
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 animate-scale-in" style={{ animationDelay: '0.1s' }}>
          <Card className="glass-effect hover-lift border-2 border-primary/30 group overflow-hidden relative transition-all duration-500 hover:border-primary/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Rapports Agents</p>
                <p className="text-3xl sm:text-4xl font-display font-bold gradient-text">{stats.totalReports}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-2 border-warning/30 group overflow-hidden relative transition-all duration-500 hover:border-warning/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-warning to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Rapports Contrôle</p>
                <p className="text-3xl sm:text-4xl font-display font-bold text-warning">{stats.controllerReportsCount}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-2 border-success/30 group overflow-hidden relative transition-all duration-500 hover:border-success/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-success to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Aujourd'hui</p>
                <p className="text-3xl sm:text-4xl font-display font-bold text-success">{stats.completedToday}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-2 border-danger/30 group overflow-hidden relative transition-all duration-500 hover:border-danger/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-danger to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Incidents</p>
                <p className="text-3xl sm:text-4xl font-display font-bold text-danger">{stats.totalIncidents}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-2 border-accent/30 group overflow-hidden relative transition-all duration-500 hover:border-accent/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Complétion</p>
                <p className="text-3xl sm:text-4xl font-display font-bold text-accent">{stats.completionRate}%</p>
              </div>
            </CardContent>
          </Card>

          <Card className={`glass-effect hover-lift border-2 group overflow-hidden relative transition-all duration-500 ${
            stats.activeAgents > 0 ? 'border-success/50 bg-success/5' : 'border-muted/30'
          }`}>
            <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent ${
              stats.activeAgents > 0 ? 'via-success animate-pulse' : 'via-muted'
            } to-transparent`}></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Agents Actifs</p>
                <p className={`text-3xl sm:text-4xl font-display font-bold ${
                  stats.activeAgents > 0 ? 'text-success' : 'text-muted-foreground'
                }`}>{stats.activeAgents}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <DashboardCharts reports={filteredReports} />

        {/* Filters */}
        <Card className="glass-effect-strong border-2 border-primary/30 shadow-xl animate-slide-in-right hover-lift transition-all duration-500 hover:border-primary/50" style={{ animationDelay: '0.2s' }}>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-lg sm:text-xl font-display">
              <div className="p-2 sm:p-2.5 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-lg">
                <Filter className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <span className="gradient-text">Filtres</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="space-y-2 group">
                <label className="text-sm font-semibold text-foreground/80 group-hover:text-primary transition-colors">Recherche</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground transition-all group-hover:text-primary group-hover:scale-110" />
                  <Input
                    placeholder="Agent, site, contrôleur..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-12 border-2 border-border hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-300 bg-background/50"
                  />
                </div>
              </div>

              <div className="space-y-2 group">
                <label className="text-sm font-semibold text-foreground/80 group-hover:text-primary transition-colors">Site</label>
                <Select value={filterSite} onValueChange={setFilterSite}>
                  <SelectTrigger className="h-12 border-2 border-border hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-300 bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-2 bg-background">
                    <SelectItem value="all" className="hover:bg-primary/10 cursor-pointer">Tous les sites</SelectItem>
                    {sites.map(site => (
                      <SelectItem key={site.id} value={site.name} className="hover:bg-primary/10 cursor-pointer">
                        {site.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 group">
                <label className="text-sm font-semibold text-foreground/80 group-hover:text-primary transition-colors">Date</label>
                <Input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="h-12 border-2 border-border hover:border-primary/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-300 bg-background/50"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Agent and Controller Reports */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <TabsList className="grid w-full grid-cols-4 mb-4 h-14 p-1 bg-muted/50">
            <TabsTrigger 
              value="live" 
              className="data-[state=active]:bg-success data-[state=active]:text-success-foreground h-full text-sm sm:text-base font-medium flex items-center gap-1 sm:gap-2"
            >
              <Activity className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Agents Actifs</span>
              <span className="sm:hidden">Live</span>
              {activeAgents.length > 0 && (
                <Badge variant="success" className="ml-1">{activeAgents.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="agents" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground h-full text-sm sm:text-base font-medium flex items-center gap-1 sm:gap-2"
            >
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Rapports</span>
              <span className="sm:hidden">Agents</span>
              <Badge variant="secondary" className="ml-1 hidden sm:inline-flex">{filteredReports.length}</Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="controllers" 
              className="data-[state=active]:bg-warning data-[state=active]:text-warning-foreground h-full text-sm sm:text-base font-medium flex items-center gap-1 sm:gap-2"
            >
              <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Contrôles</span>
              <span className="sm:hidden">Contrôle</span>
              <Badge variant="secondary" className="ml-1 hidden sm:inline-flex">{filteredControllerReports.length}</Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="users" 
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground h-full text-sm sm:text-base font-medium flex items-center gap-1 sm:gap-2"
            >
              <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">Utilisateurs</span>
              <span className="sm:hidden">Users</span>
            </TabsTrigger>
          </TabsList>

          {/* Live Agents Tab */}
          <TabsContent value="live">
            <Card className="glass-effect-strong border-2 border-success/30 shadow-xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-success/10 via-success/5 to-success/10 border-b border-border/50">
                <CardTitle className="text-xl sm:text-2xl font-display flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-br from-success to-success/70 rounded-lg relative">
                    <Activity className="w-5 h-5 text-success-foreground" />
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-success rounded-full animate-ping"></div>
                  </div>
                  <span className="text-success animate-pulse">Agents en Service</span>
                  <Badge variant="success" className="ml-auto">TEMPS RÉEL</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                {activeAgents.length === 0 ? (
                  <div className="text-center py-12">
                    <User className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                    <p className="text-lg font-medium text-muted-foreground">Aucun agent en service actuellement</p>
                    <p className="text-sm text-muted-foreground/60 mt-2">Les agents actifs apparaîtront ici en temps réel</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {activeAgents.map(agent => (
                      <Card key={agent.id} className={`border-2 transition-all duration-300 hover-lift ${
                        agent.status === 'active' 
                          ? 'border-success/50 bg-gradient-to-br from-success/5 to-success/10' 
                          : 'border-warning/50 bg-gradient-to-br from-warning/5 to-warning/10'
                      }`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                                agent.status === 'active' ? 'bg-success' : 'bg-warning'
                              }`}>
                                {agent.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="font-bold text-foreground">{agent.name}</p>
                                <p className="text-xs text-muted-foreground flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {agent.site_name}
                                </p>
                              </div>
                            </div>
                            {agent.status === 'active' ? (
                              <Badge variant="success" className="text-xs">
                                En ronde
                              </Badge>
                            ) : (
                              <div className="text-right">
                                <p className="text-xs font-medium text-warning">
                                  {agent.completed_rounds_count > 0 
                                    ? `Fin ronde n°${agent.completed_rounds_count}`
                                    : 'Début: ' + new Date(agent.shift_start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
                                  }
                                </p>
                                {agent.last_round_end && (
                                  <p className="text-xs text-muted-foreground">
                                    à {new Date(agent.last_round_end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between p-2 bg-background/50 rounded-lg">
                              <span className="text-muted-foreground flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Début
                              </span>
                              <span className="font-medium">
                                {new Date(agent.shift_start).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-background/50 rounded-lg">
                              <span className="text-muted-foreground">Rondes</span>
                              <span className="font-bold text-primary">{agent.rounds_count}</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-background/50 rounded-lg">
                              <span className="text-muted-foreground">Checkpoints</span>
                              <span className="font-bold text-success">
                                {agent.checkpoints_validated}/{agent.total_checkpoints}
                              </span>
                            </div>
                            {agent.incidents_count > 0 && (
                              <div className="flex items-center justify-between p-2 bg-danger/10 rounded-lg border border-danger/30">
                                <span className="text-danger flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" /> Incidents
                                </span>
                                <span className="font-bold text-danger">{agent.incidents_count}</span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="agents">
            <Card className="glass-effect-strong border-2 border-primary/30 shadow-xl overflow-hidden transition-all duration-500 hover:border-primary/50">
              <CardHeader className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-b border-border/50">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <CardTitle className="text-xl sm:text-2xl font-display flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="p-2 sm:p-2.5 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-lg">
                      <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                    </div>
                    <span className="gradient-text">Rapports des Agents</span>
                  </CardTitle>
                  
                  {/* Bouton de suppression des sélectionnés */}
                  {selectedAgentReports.size > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleOpenDeleteConfirm('agent')}
                      className="gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Supprimer ({selectedAgentReports.size})
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-b-2 border-border/50 bg-muted/30">
                        <TableHead className="w-12 py-4">
                          <Checkbox
                            checked={filteredReports.length > 0 && selectedAgentReports.size === filteredReports.length}
                            onCheckedChange={toggleAllAgentReports}
                            aria-label="Sélectionner tout"
                          />
                        </TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Date</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Agent</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Site</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Horaires</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Checkpoints</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Incidents</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Statut</TableHead>
                        <TableHead className="text-right font-bold text-foreground pr-6 text-xs sm:text-sm">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReports.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={10} className="text-center py-12">
                            <div className="flex flex-col items-center gap-3 text-muted-foreground">
                              <FileText className="w-12 h-12 opacity-30" />
                              <p className="text-lg font-medium">Aucun rapport agent trouvé</p>
                              <p className="text-sm">Ajustez vos filtres pour voir plus de résultats</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredReports.map((report, index) => (
                          <TableRow 
                            key={report.id} 
                            className={`hover:bg-primary/5 transition-all duration-300 cursor-pointer border-b border-border/30 group animate-fade-in ${
                              selectedAgentReports.has(report.shiftId) ? 'bg-primary/10' : ''
                            }`}
                            style={{ animationDelay: `${index * 0.05}s` }}
                          >
                            <TableCell className="py-4" onClick={(e) => e.stopPropagation()}>
                              <Checkbox
                                checked={selectedAgentReports.has(report.shiftId)}
                                onCheckedChange={() => toggleAgentReportSelection(report.shiftId)}
                                aria-label={`Sélectionner ${report.agentName}`}
                              />
                            </TableCell>
                            <TableCell className="text-sm font-medium whitespace-nowrap">
                              {new Date(report.date).toLocaleDateString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric'
                              })}
                            </TableCell>
                            <TableCell className="font-semibold text-foreground group-hover:text-primary transition-colors">
                              {report.agentName}
                            </TableCell>
                            <TableCell className="text-sm font-medium max-w-[200px] truncate">
                              <Badge variant="outline" className="font-medium border-primary/30 bg-primary/5">
                                {report.siteName}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground font-medium whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <span>{report.startTime}</span>
                                <span className="text-xs">-</span>
                                <span>{report.endTime}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-br from-background to-muted/30 border border-border/50">
                                <span className={`font-bold text-lg ${
                                  report.checkpointsCompleted === report.checkpointsTotal
                                    ? 'text-success'
                                    : 'text-warning'
                                }`}>
                                  {report.checkpointsCompleted}
                                </span>
                                <span className="text-muted-foreground text-sm font-medium">/</span>
                                <span className="text-foreground font-semibold">{report.checkpointsTotal}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge 
                                variant={report.incidentsCount > 0 ? 'destructive' : 'outline'} 
                                className={`font-bold text-base px-3 py-1 ${
                                  report.incidentsCount > 0 
                                    ? 'shadow-md shadow-danger/20' 
                                    : 'border-muted text-muted-foreground'
                                }`}
                              >
                                {report.incidentsCount}
                              </Badge>
                            </TableCell>
                            <TableCell>{getStatusBadge(report.status)}</TableCell>
                            <TableCell className="text-right pr-4">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleViewReport(report)}
                                  className="hover-lift hover:bg-primary/10 hover:text-primary transition-all duration-300 hover:shadow-md group/btn"
                                >
                                  <Eye className="w-4 h-4 mr-1.5 transition-transform group-hover/btn:scale-110" />
                                  <span className="font-medium">Ouvrir</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDownloadPDF(report)}
                                  className="hover-lift hover:bg-success/10 hover:text-success transition-all duration-300 hover:shadow-md group/btn"
                                >
                                  <Download className="w-4 h-4 mr-1.5 transition-transform group-hover/btn:scale-110" />
                                  <span className="font-medium">PDF</span>
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Controller Reports Tab */}
          <TabsContent value="controllers">
            <Card className="glass-effect-strong border-2 border-warning/30 shadow-xl overflow-hidden transition-all duration-500 hover:border-warning/50">
              <CardHeader className="bg-gradient-to-r from-warning/5 via-accent/5 to-warning/5 border-b border-border/50">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <CardTitle className="text-xl sm:text-2xl font-display flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="p-2 sm:p-2.5 bg-gradient-to-br from-warning-light to-warning-light/50 rounded-lg">
                      <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-warning" />
                    </div>
                    <span className="text-warning">Rapports des Contrôleurs</span>
                    <Badge variant="outline" className="ml-2 text-xs">
                      {filteredControllerReports.length} rapport{filteredControllerReports.length > 1 ? 's' : ''}
                    </Badge>
                  </CardTitle>
                  
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Bouton de suppression des sélectionnés */}
                    {selectedControllerReports.size > 0 && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleOpenDeleteConfirm('controller')}
                        className="gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Supprimer ({selectedControllerReports.size})
                      </Button>
                    )}
                    
                    {/* Checkbox tout sélectionner */}
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-warning/30 bg-warning/5">
                      <Checkbox
                        checked={filteredControllerReports.length > 0 && selectedControllerReports.size === filteredControllerReports.length}
                        onCheckedChange={toggleAllControllerReports}
                        aria-label="Sélectionner tout"
                      />
                      <span className="text-sm font-medium">Tout</span>
                    </div>
                    
                    {/* Filtres rapides par période */}
                    <Button
                      variant={controllerPeriodFilter === 'today' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setControllerPeriodFilter('today')}
                      className={controllerPeriodFilter === 'today' ? 'bg-warning text-warning-foreground hover:bg-warning/90' : 'border-warning/30 hover:bg-warning/10'}
                    >
                      Aujourd'hui
                    </Button>
                    <Button
                      variant={controllerPeriodFilter === 'week' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setControllerPeriodFilter('week')}
                      className={controllerPeriodFilter === 'week' ? 'bg-warning text-warning-foreground hover:bg-warning/90' : 'border-warning/30 hover:bg-warning/10'}
                    >
                      7 jours
                    </Button>
                    <Button
                      variant={controllerPeriodFilter === 'month' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setControllerPeriodFilter('month')}
                      className={controllerPeriodFilter === 'month' ? 'bg-warning text-warning-foreground hover:bg-warning/90' : 'border-warning/30 hover:bg-warning/10'}
                    >
                      30 jours
                    </Button>
                    <Button
                      variant={controllerPeriodFilter === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setControllerPeriodFilter('all')}
                      className={controllerPeriodFilter === 'all' ? 'bg-warning text-warning-foreground hover:bg-warning/90' : 'border-warning/30 hover:bg-warning/10'}
                    >
                      Tout
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 sm:p-6">
                {groupedControllerReports.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 text-muted-foreground py-12">
                    <Shield className="w-12 h-12 opacity-30" />
                    <p className="text-lg font-medium">Aucun rapport contrôleur trouvé</p>
                    <p className="text-sm">Ajustez vos filtres pour voir plus de résultats</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedControllerReports.map(([date, reports]) => (
                      <div key={date} className="space-y-3">
                        {/* En-tête de date */}
                        <div className="flex items-center gap-3 sticky top-0 bg-background/95 backdrop-blur-sm py-2 z-10">
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-warning/10 border border-warning/20">
                            <Clock className="w-4 h-4 text-warning" />
                            <span className="font-semibold text-warning">
                              {new Date(date).toLocaleDateString('fr-FR', { 
                                weekday: 'long', 
                                day: 'numeric', 
                                month: 'long',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                          <Badge variant="outline" className="border-warning/30">
                            {reports.length} rapport{reports.length > 1 ? 's' : ''}
                          </Badge>
                          <div className="flex-1 h-px bg-border/50" />
                        </div>
                        
                        {/* Cartes de rapports pour cette date */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {reports.map((report, index) => (
                            <Card 
                              key={report.id}
                              className={`group hover:shadow-lg transition-all duration-300 border-warning/20 hover:border-warning/40 animate-fade-in cursor-pointer relative ${
                                selectedControllerReports.has(report.id) ? 'ring-2 ring-warning bg-warning/5' : ''
                              }`}
                              style={{ animationDelay: `${index * 0.05}s` }}
                              onClick={() => handleViewControllerReport(report)}
                            >
                              {/* Checkbox en haut à gauche */}
                              <div 
                                className="absolute top-2 left-2 z-10"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Checkbox
                                  checked={selectedControllerReports.has(report.id)}
                                  onCheckedChange={() => toggleControllerReportSelection(report.id)}
                                  aria-label={`Sélectionner rapport ${report.siteName}`}
                                  className="bg-background border-2"
                                />
                              </div>
                              
                              <CardContent className="p-4 pl-10 space-y-3">
                                {/* Header avec heure et site */}
                                <div className="flex items-start justify-between">
                                  <div>
                                    <Badge variant="outline" className="font-medium border-warning/30 bg-warning/5 mb-2">
                                      {report.siteName}
                                    </Badge>
                                    <p className="text-sm text-muted-foreground">
                                      {new Date(report.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  </div>
                                  <div className="flex gap-1">
                                    {report.agentPresent ? (
                                      <div className="p-1.5 rounded-full bg-success/10" title="Agent présent">
                                        <CheckCircle2 className="w-4 h-4 text-success" />
                                      </div>
                                    ) : (
                                      <div className="p-1.5 rounded-full bg-danger/10" title="Agent absent">
                                        <XCircle className="w-4 h-4 text-danger" />
                                      </div>
                                    )}
                                    {report.agentWorkingProperly ? (
                                      <div className="p-1.5 rounded-full bg-success/10" title="Travail conforme">
                                        <CheckCircle2 className="w-4 h-4 text-success" />
                                      </div>
                                    ) : (
                                      <div className="p-1.5 rounded-full bg-danger/10" title="Travail non conforme">
                                        <XCircle className="w-4 h-4 text-danger" />
                                      </div>
                                    )}
                                  </div>
                                </div>

                                {/* Agent info */}
                                <div className="flex items-center gap-2">
                                  <User className="w-4 h-4 text-muted-foreground" />
                                  <span className="font-medium text-sm">{report.agentName}</span>
                                </div>

                                {/* Observations (tronqué) */}
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                  {report.report}
                                </p>

                                {/* Footer */}
                                <div className="flex items-center justify-between pt-2 border-t border-border/50">
                                  <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                      <MapPin className="w-3 h-3 text-success" />
                                      <span>GPS</span>
                                    </div>
                                    {report.photos.length > 0 && (
                                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <Camera className="w-3 h-3" />
                                        <span>{report.photos.length}</span>
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleViewControllerReport(report);
                                      }}
                                      className="h-7 px-2 hover:bg-warning/10 hover:text-warning"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDownloadControllerPDF(report);
                                      }}
                                      className="h-7 px-2 hover:bg-success/10 hover:text-success"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* User Management Tab */}
          <TabsContent value="users">
            <UserManagement />
          </TabsContent>
        </Tabs>

        {/* Controller Report Detail Modal */}
        <Dialog open={!!selectedControllerReport} onOpenChange={() => setSelectedControllerReport(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {selectedControllerReport && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3 text-xl font-display">
                    <div className="p-2 bg-warning/10 rounded-lg">
                      <Shield className="w-5 h-5 text-warning" />
                    </div>
                    Rapport de Contrôle
                  </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-6 mt-4">
                  {/* General Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Contrôleur</p>
                      <p className="font-semibold">{selectedControllerReport.controllerName}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Site</p>
                      <p className="font-semibold">{selectedControllerReport.siteName}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Agent contrôlé</p>
                      <p className="font-semibold">{selectedControllerReport.agentName}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Date & Heure</p>
                      <p className="font-semibold">
                        {new Date(selectedControllerReport.timestamp).toLocaleDateString('fr-FR')} à {new Date(selectedControllerReport.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30 border">
                      <div className={`p-2 rounded-full ${selectedControllerReport.agentPresent ? 'bg-success/10' : 'bg-danger/10'}`}>
                        {selectedControllerReport.agentPresent ? (
                          <CheckCircle2 className="w-5 h-5 text-success" />
                        ) : (
                          <XCircle className="w-5 h-5 text-danger" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Agent Présent</p>
                        <p className="font-semibold">{selectedControllerReport.agentPresent ? 'Oui' : 'Non'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30 border">
                      <div className={`p-2 rounded-full ${selectedControllerReport.agentWorkingProperly ? 'bg-success/10' : 'bg-danger/10'}`}>
                        {selectedControllerReport.agentWorkingProperly ? (
                          <CheckCircle2 className="w-5 h-5 text-success" />
                        ) : (
                          <XCircle className="w-5 h-5 text-danger" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Travail Conforme</p>
                        <p className="font-semibold">{selectedControllerReport.agentWorkingProperly ? 'Oui' : 'Non'}</p>
                      </div>
                    </div>
                  </div>

                  {/* GPS Location */}
                  <div className="p-4 rounded-lg bg-success/5 border border-success/20">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="w-4 h-4 text-success" />
                      <p className="text-sm font-medium text-success">Localisation GPS (Anti-fraude)</p>
                    </div>
                    {selectedControllerReport.location.address && (
                      <p className="font-semibold text-success mb-2">
                        📍 {selectedControllerReport.location.address}
                      </p>
                    )}
                    <p className="font-mono text-sm text-muted-foreground">
                      Lat: {selectedControllerReport.location.lat.toFixed(6)}, Lng: {selectedControllerReport.location.lng.toFixed(6)}
                    </p>
                  </div>

                  {/* Observations */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Observations</p>
                    <p className="p-4 rounded-lg bg-muted/30 border">{selectedControllerReport.report}</p>
                  </div>

                  {/* Photos */}
                  {selectedControllerReport.photos.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                        <Camera className="w-4 h-4" />
                        Photos ({selectedControllerReport.photos.length})
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {selectedControllerReport.photos.map((photo, idx) => (
                          <img 
                            key={idx} 
                            src={photo} 
                            alt={`Photo ${idx + 1}`} 
                            className="w-full h-32 object-cover rounded-lg border"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download Button */}
                  <div className="flex justify-end pt-4 border-t">
                    <Button 
                      onClick={() => handleDownloadControllerPDF(selectedControllerReport)}
                      className="bg-success hover:bg-success/90"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Télécharger PDF
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 text-xl font-display text-danger">
                <div className="p-2 bg-danger/10 rounded-lg">
                  <Trash2 className="w-5 h-5 text-danger" />
                </div>
                Confirmer la suppression
              </DialogTitle>
              <DialogDescription className="pt-4 text-base">
                {deleteType === 'agent' ? (
                  <>
                    Vous êtes sur le point de supprimer <strong>{selectedAgentReports.size} rapport(s) agent</strong>.
                    <br /><br />
                    <span className="text-warning font-medium">⚠️ Cette action supprimera également toutes les rondes, validations de checkpoints et incidents associés.</span>
                  </>
                ) : (
                  <>
                    Vous êtes sur le point de supprimer <strong>{selectedControllerReports.size} rapport(s) contrôleur</strong>.
                  </>
                )}
                <br /><br />
                Cette action est <strong className="text-danger">irréversible</strong>. Assurez-vous d'avoir téléchargé les PDF avant de supprimer.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:gap-0 mt-4">
              <Button
                variant="outline"
                onClick={() => setDeleteConfirmOpen(false)}
                disabled={isDeleting}
              >
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteSelected}
                disabled={isDeleting}
                className="gap-2"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Supprimer définitivement
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
});

ManagerDashboard.displayName = 'ManagerDashboard';

export default ManagerDashboard;
