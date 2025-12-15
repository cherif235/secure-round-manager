import { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Download, Eye, Search, Filter, LogOut, CheckCircle2, AlertCircle, Mail, MailX, TrendingUp, Users, AlertTriangle, RefreshCw, Shield, MapPin, XCircle, Camera } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockReports, mockSites, mockControllerReports } from '@/lib/mockData';
import { Report, ControllerReport } from '@/types/security';
import { toast } from 'sonner';
import { DashboardCharts } from '@/components/DashboardCharts';

const ManagerDashboard = memo(() => {
  const navigate = useNavigate();
  const [currentUser] = useState(storage.getCurrentUser());
  const [reports, setReports] = useState<Report[]>([]);
  const [controllerReports, setControllerReports] = useState<ControllerReport[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('agents');

  const loadReports = useCallback(() => {
    // Load agent reports
    const completedShifts = storage.getCompletedShifts();
    const completedReports: Report[] = completedShifts.map(shift => {
      const completedCheckpoints = shift.checkpoints.filter(c => c.status === 'completed').length;

      return {
        id: shift.id,
        shiftId: shift.id,
        agentId: shift.agentId,
        agentName: shift.agentName,
        siteName: shift.siteName,
        date: shift.date,
        startTime: new Date(shift.startTime).toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        endTime: shift.endTime
          ? new Date(shift.endTime).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
        checkpointsCompleted: completedCheckpoints,
        checkpointsTotal: shift.checkpoints.length,
        incidentsCount: shift.incidents.length,
        status: shift.status === 'completed' ? 'completed' : 'pending',
        emailSent: false,
      };
    });

    setReports([...mockReports, ...completedReports]);

    // Load controller reports
    const storedControllerReports = storage.getControllerReports();
    setControllerReports([...mockControllerReports, ...storedControllerReports]);
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'manager') {
      navigate('/login');
      return;
    }

    loadReports();

    const interval = setInterval(() => {
      loadReports();
    }, 5000);

    return () => clearInterval(interval);
  }, [currentUser, navigate, loadReports]);

  if (!currentUser) return null;

  const handleLogout = useCallback(() => {
    storage.setCurrentUser(null);
    toast.success('Déconnexion réussie');
    navigate('/login');
  }, [navigate]);

  const handleDownloadPDF = useCallback((reportId: string) => {
    toast.success('Téléchargement du rapport en cours...');
  }, []);

  const handleViewReport = useCallback((report: Report) => {
    let shifts = storage.getCompletedShifts();
    let shift = shifts.find(s => s.id === report.shiftId);
    
    if (!shift) {
      const site = mockSites.find(s => s.name === report.siteName);
      if (site) {
        shift = {
          id: report.shiftId,
          agentId: report.agentId,
          agentName: report.agentName,
          siteId: site.id,
          siteName: site.name,
          startTime: report.startTime.includes('T')
            ? report.startTime
            : `${report.date}T${report.startTime}:00`,
          endTime: report.endTime
            ? report.endTime.includes('T')
              ? report.endTime
              : `${report.date}T${report.endTime}:00`
            : undefined,
          date: report.date,
          checkpoints: site.checkpoints.map((cp, index) => ({
            ...cp,
            status: index < report.checkpointsCompleted ? 'completed' : 'pending',
            validatedAt: index < report.checkpointsCompleted ? new Date().toISOString() : undefined,
            photo: index < report.checkpointsCompleted ? 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400' : undefined,
            notes: index < report.checkpointsCompleted ? 'Checkpoint validé' : undefined,
          })),
          incidents: [],
          status: 'completed',
        };
        shifts.push(shift);
        storage.setCompletedShifts(shifts);
      }
    }
    
    if (shift) {
      navigate('/shift-report', { state: { shift } });
    } else {
      toast.error('Rapport non trouvé');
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

  const filteredControllerReports = useMemo(() => controllerReports.filter(report => {
    const matchesSearch = report.controllerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.siteName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.agentName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSite = filterSite === 'all' || report.siteName.includes(filterSite);
    const matchesDate = !filterDate || report.date === filterDate;
    return matchesSearch && matchesSite && matchesDate;
  }), [controllerReports, searchTerm, filterSite, filterDate]);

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

  const stats = useMemo(() => ({
    totalReports: reports.length,
    completedToday: reports.filter(r => r.date === new Date().toISOString().split('T')[0]).length,
    totalIncidents: reports.reduce((sum, r) => sum + r.incidentsCount, 0),
    completionRate: Math.round(
      (reports.reduce((sum, r) => sum + (r.checkpointsCompleted / r.checkpointsTotal), 0) / reports.length) * 100
    ) || 0,
    controllerReportsCount: controllerReports.length,
    controllerReportsToday: controllerReports.filter(r => r.date === new Date().toISOString().split('T')[0]).length,
  }), [reports, controllerReports]);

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
              onClick={() => {
                loadReports();
                toast.success('Données actualisées');
              }}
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

          <Card className="glass-effect hover-lift border-2 border-primary/30 group overflow-hidden relative transition-all duration-500 hover:border-primary/60">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent"></div>
            <CardContent className="pt-4 relative z-10">
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Contrôles Jour</p>
                <p className="text-3xl sm:text-4xl font-display font-bold gradient-text">{stats.controllerReportsToday}</p>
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
                    {mockSites.map(site => (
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
          <TabsList className="grid w-full grid-cols-2 mb-4 h-14 p-1 bg-muted/50">
            <TabsTrigger 
              value="agents" 
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground h-full text-base font-medium flex items-center gap-2"
            >
              <Users className="w-5 h-5" />
              <span>Rapports Agents</span>
              <Badge variant="secondary" className="ml-1">{filteredReports.length}</Badge>
            </TabsTrigger>
            <TabsTrigger 
              value="controllers" 
              className="data-[state=active]:bg-warning data-[state=active]:text-warning-foreground h-full text-base font-medium flex items-center gap-2"
            >
              <Shield className="w-5 h-5" />
              <span>Rapports Contrôleurs</span>
              <Badge variant="secondary" className="ml-1">{filteredControllerReports.length}</Badge>
            </TabsTrigger>
          </TabsList>

          {/* Agent Reports Tab */}
          <TabsContent value="agents">
            <Card className="glass-effect-strong border-2 border-primary/30 shadow-xl overflow-hidden transition-all duration-500 hover:border-primary/50">
              <CardHeader className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-b border-border/50">
                <CardTitle className="text-xl sm:text-2xl font-display flex items-center gap-2 sm:gap-3 flex-wrap">
                  <div className="p-2 sm:p-2.5 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-lg">
                    <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                  </div>
                  <span className="gradient-text">Rapports des Agents</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-b-2 border-border/50 bg-muted/30">
                        <TableHead className="font-bold text-foreground py-4 text-xs sm:text-sm">ID</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Date</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Agent</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Site</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Horaires</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Checkpoints</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Incidents</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Email</TableHead>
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
                            className="hover:bg-primary/5 transition-all duration-300 cursor-pointer border-b border-border/30 group animate-fade-in"
                            style={{ animationDelay: `${index * 0.05}s` }}
                          >
                            <TableCell className="font-mono text-xs text-muted-foreground group-hover:text-primary transition-colors py-4">
                              {report.id}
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
                            <TableCell className="text-center">
                              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full transition-all duration-300 group-hover:scale-110">
                                {report.emailSent ? (
                                  <div className="p-2 bg-success-light rounded-full">
                                    <Mail className="w-5 h-5 text-success" />
                                  </div>
                                ) : (
                                  <div className="p-2 bg-muted/50 rounded-full">
                                    <MailX className="w-5 h-5 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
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
                                  onClick={() => handleDownloadPDF(report.id)}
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
                <CardTitle className="text-xl sm:text-2xl font-display flex items-center gap-2 sm:gap-3 flex-wrap">
                  <div className="p-2 sm:p-2.5 bg-gradient-to-br from-warning-light to-warning-light/50 rounded-lg">
                    <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-warning" />
                  </div>
                  <span className="text-warning">Rapports des Contrôleurs</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent border-b-2 border-border/50 bg-muted/30">
                        <TableHead className="font-bold text-foreground py-4 text-xs sm:text-sm">Date/Heure</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Contrôleur</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Site</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Agent contrôlé</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Présent</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Conforme</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">GPS</TableHead>
                        <TableHead className="text-center font-bold text-foreground text-xs sm:text-sm">Photos</TableHead>
                        <TableHead className="font-bold text-foreground text-xs sm:text-sm">Rapport</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredControllerReports.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-12">
                            <div className="flex flex-col items-center gap-3 text-muted-foreground">
                              <Shield className="w-12 h-12 opacity-30" />
                              <p className="text-lg font-medium">Aucun rapport contrôleur trouvé</p>
                              <p className="text-sm">Ajustez vos filtres pour voir plus de résultats</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredControllerReports.map((report, index) => (
                          <TableRow 
                            key={report.id} 
                            className="hover:bg-warning/5 transition-all duration-300 cursor-pointer border-b border-border/30 group animate-fade-in"
                            style={{ animationDelay: `${index * 0.05}s` }}
                          >
                            <TableCell className="text-sm font-medium whitespace-nowrap py-4">
                              <div className="space-y-1">
                                <p>{new Date(report.timestamp).toLocaleDateString('fr-FR')}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(report.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold text-foreground group-hover:text-warning transition-colors">
                              {report.controllerName}
                            </TableCell>
                            <TableCell className="text-sm font-medium">
                              <Badge variant="outline" className="font-medium border-warning/30 bg-warning/5">
                                {report.siteName}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm font-medium">
                              {report.agentName}
                            </TableCell>
                            <TableCell className="text-center">
                              {report.agentPresent ? (
                                <Badge variant="success" className="shadow-sm">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Oui
                                </Badge>
                              ) : (
                                <Badge variant="destructive" className="shadow-sm">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Non
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              {report.agentWorkingProperly ? (
                                <Badge variant="success" className="shadow-sm">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Oui
                                </Badge>
                              ) : (
                                <Badge variant="destructive" className="shadow-sm">
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Non
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="inline-flex items-center justify-center p-2 bg-success-light rounded-full" title={`${report.location.lat.toFixed(4)}, ${report.location.lng.toFixed(4)}`}>
                                <MapPin className="w-4 h-4 text-success" />
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className="text-xs">
                                <Camera className="w-3 h-3 mr-1" />
                                {report.photos.length}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[250px]">
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {report.report}
                              </p>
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
        </Tabs>
      </div>
    </div>
  );
});

ManagerDashboard.displayName = 'ManagerDashboard';

export default ManagerDashboard;
