import { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Eye, Search, Filter, LogOut, CheckCircle2, AlertCircle, Mail, MailX, TrendingUp, Users, AlertTriangle, RefreshCw } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockReports, mockSites } from '@/lib/mockData';
import { Report } from '@/types/security';
import { toast } from 'sonner';
import { DashboardCharts } from '@/components/DashboardCharts';

const ManagerDashboard = memo(() => {
  const navigate = useNavigate();
  const [currentUser] = useState(storage.getCurrentUser());
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');

  const loadReports = useCallback(() => {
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
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'manager') {
      navigate('/login');
      return;
    }

    loadReports();

    // Rafraîchissement automatique toutes les 5 secondes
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
    ) || 0
  }), [reports]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20 pb-20">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-display font-bold gradient-text">
              Dashboard Manager
            </h1>
            <p className="text-muted-foreground text-lg">Bonjour, {currentUser.name}</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => {
                loadReports();
                toast.success('Données actualisées');
              }}
              className="hover-lift hover:border-primary/50"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualiser
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="hover-lift hover:border-primary/50"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 animate-scale-in">
          <Card className="glass-effect hover-lift border-primary/30 group overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium uppercase tracking-wider">Total rapports</p>
                  <p className="text-5xl font-display font-bold gradient-text transition-transform duration-300 group-hover:scale-105">{stats.totalReports}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-2xl shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <FileText className="w-9 h-9 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-success/30 group overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium uppercase tracking-wider">Shifts aujourd'hui</p>
                  <p className="text-5xl font-display font-bold text-success transition-transform duration-300 group-hover:scale-105">{stats.completedToday}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-success-light to-success-light/50 rounded-2xl shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <CheckCircle2 className="w-9 h-9 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-danger/30 group overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-danger/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium uppercase tracking-wider">Incidents totaux</p>
                  <p className="text-5xl font-display font-bold text-danger transition-transform duration-300 group-hover:scale-105">{stats.totalIncidents}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-danger-light to-danger-light/50 rounded-2xl shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <AlertTriangle className="w-9 h-9 text-danger" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-accent/30 group overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium uppercase tracking-wider">Taux de complétion</p>
                  <p className="text-5xl font-display font-bold text-accent transition-transform duration-300 group-hover:scale-105">{stats.completionRate}%</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-accent-light to-accent-light/50 rounded-2xl shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
                  <TrendingUp className="w-9 h-9 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <DashboardCharts reports={filteredReports} />

        {/* Filters */}
        <Card className="glass-effect-strong border-primary/30 shadow-xl animate-slide-in-right hover-lift">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl font-display">
              <div className="p-2.5 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-lg">
                <Filter className="w-5 h-5 text-primary" />
              </div>
              <span className="gradient-text">Filtres</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2 group">
                <label className="text-sm font-semibold text-foreground/80 group-hover:text-primary transition-colors">Recherche</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground transition-all group-hover:text-primary group-hover:scale-110" />
                  <Input
                    placeholder="Agent, site, ID..."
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
                  <SelectContent className="border-2">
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

        {/* Reports Table */}
        <Card className="glass-effect-strong border-primary/30 shadow-xl animate-fade-in overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 border-b border-border/50">
            <CardTitle className="text-2xl font-display flex items-center gap-3">
              <div className="p-2.5 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-lg">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <span className="gradient-text">Rapports récents</span>
              <Badge variant="outline" className="ml-auto text-base px-4 py-1 border-primary/30 bg-primary/5">
                {filteredReports.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b-2 border-border/50 bg-muted/30">
                    <TableHead className="font-bold text-foreground py-4">ID</TableHead>
                    <TableHead className="font-bold text-foreground">Date</TableHead>
                    <TableHead className="font-bold text-foreground">Agent</TableHead>
                    <TableHead className="font-bold text-foreground">Site</TableHead>
                    <TableHead className="font-bold text-foreground">Horaires</TableHead>
                    <TableHead className="text-center font-bold text-foreground">Checkpoints</TableHead>
                    <TableHead className="text-center font-bold text-foreground">Incidents</TableHead>
                    <TableHead className="text-center font-bold text-foreground">Email</TableHead>
                    <TableHead className="font-bold text-foreground">Statut</TableHead>
                    <TableHead className="text-right font-bold text-foreground pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-12">
                        <div className="flex flex-col items-center gap-3 text-muted-foreground">
                          <FileText className="w-12 h-12 opacity-30" />
                          <p className="text-lg font-medium">Aucun rapport trouvé</p>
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
      </div>
    </div>
  );
});

ManagerDashboard.displayName = 'ManagerDashboard';

export default ManagerDashboard;
