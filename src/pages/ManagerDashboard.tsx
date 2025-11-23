import { useState, useEffect } from 'react';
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

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [currentUser] = useState(storage.getCurrentUser());
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');

  const loadReports = () => {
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
  };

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
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  const handleLogout = () => {
    storage.setCurrentUser(null);
    toast.success('Déconnexion réussie');
    navigate('/login');
  };

  const handleDownloadPDF = (reportId: string) => {
    toast.success('Téléchargement du rapport en cours...');
  };

  const handleViewReport = (report: Report) => {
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
  };

  const filteredReports = reports.filter(report => {
    const matchesSearch = report.agentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.siteName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         report.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSite = filterSite === 'all' || report.siteName.includes(filterSite);
    const matchesDate = !filterDate || report.date === filterDate;
    return matchesSearch && matchesSite && matchesDate;
  });

  const getStatusBadge = (status: Report['status']) => {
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
  };

  const totalReports = reports.length;
  const completedToday = reports.filter(r => r.date === new Date().toISOString().split('T')[0]).length;
  const totalIncidents = reports.reduce((sum, r) => sum + r.incidentsCount, 0);
  const completionRate = Math.round(
    (reports.reduce((sum, r) => sum + (r.checkpointsCompleted / r.checkpointsTotal), 0) / reports.length) * 100
  ) || 0;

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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-scale-in">
          <Card className="glass-effect hover-lift border-primary/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Total rapports</p>
                  <p className="text-4xl font-display font-bold gradient-text">{totalReports}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-2xl">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-success/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Shifts aujourd'hui</p>
                  <p className="text-4xl font-display font-bold text-success">{completedToday}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-success-light to-success-light/50 rounded-2xl">
                  <CheckCircle2 className="w-8 h-8 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-danger/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Incidents totaux</p>
                  <p className="text-4xl font-display font-bold text-danger">{totalIncidents}</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-danger-light to-danger-light/50 rounded-2xl">
                  <AlertTriangle className="w-8 h-8 text-danger" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-effect hover-lift border-accent/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Taux de complétion</p>
                  <p className="text-4xl font-display font-bold text-accent">{completionRate}%</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-accent-light to-accent-light/50 rounded-2xl">
                  <TrendingUp className="w-8 h-8 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <DashboardCharts reports={filteredReports} />

        {/* Filters */}
        <Card className="shadow-lg border-primary/20 animate-slide-in-right">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Filter className="w-5 h-5 text-primary" />
              Filtres
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground/90">Recherche</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Agent, site, ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-11 border-2 hover:border-primary/50 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground/90">Site</label>
                <Select value={filterSite} onValueChange={setFilterSite}>
                  <SelectTrigger className="h-11 border-2 hover:border-primary/50 transition-colors">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les sites</SelectItem>
                    {mockSites.map(site => (
                      <SelectItem key={site.id} value={site.name}>
                        {site.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground/90">Date</label>
                <Input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="h-11 border-2 hover:border-primary/50 transition-colors"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reports Table */}
        <Card className="shadow-lg border-primary/20 animate-fade-in">
          <CardHeader>
            <CardTitle className="text-xl">
              Rapports récents 
              <span className="ml-2 text-muted-foreground font-normal">({filteredReports.length})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-border/50">
                    <TableHead className="font-semibold">ID</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                    <TableHead className="font-semibold">Agent</TableHead>
                    <TableHead className="font-semibold">Site</TableHead>
                    <TableHead className="font-semibold">Horaires</TableHead>
                    <TableHead className="text-center font-semibold">Checkpoints</TableHead>
                    <TableHead className="text-center font-semibold">Incidents</TableHead>
                    <TableHead className="text-center font-semibold">Email</TableHead>
                    <TableHead className="font-semibold">Statut</TableHead>
                    <TableHead className="text-right font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((report) => (
                    <TableRow key={report.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="font-mono text-xs">{report.id}</TableCell>
                      <TableCell className="text-sm font-medium">
                        {new Date(report.date).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell className="font-semibold">{report.agentName}</TableCell>
                      <TableCell className="text-sm max-w-[200px] truncate">
                        {report.siteName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground font-medium">
                        {report.startTime} - {report.endTime}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`font-bold text-lg ${
                          report.checkpointsCompleted === report.checkpointsTotal
                            ? 'text-success'
                            : 'text-warning'
                        }`}>
                          {report.checkpointsCompleted}/{report.checkpointsTotal}
                        </span>
                      </TableCell>
                       <TableCell className="text-center">
                         <Badge 
                           variant={report.incidentsCount > 0 ? 'destructive' : 'ghost'} 
                           className={`font-bold ${report.incidentsCount > 0 ? 'shadow-sm' : ''}`}
                         >
                           {report.incidentsCount}
                         </Badge>
                       </TableCell>
                      <TableCell className="text-center">
                        {report.emailSent ? (
                          <Mail className="w-5 h-5 text-success mx-auto" />
                        ) : (
                          <MailX className="w-5 h-5 text-muted-foreground mx-auto" />
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(report.status)}</TableCell>
                       <TableCell className="text-right">
                         <div className="flex items-center justify-end gap-2">
                           <Button
                             variant="ghost"
                             size="sm"
                             onClick={() => handleViewReport(report)}
                             className="hover-lift hover:bg-primary/10 hover:text-primary transition-all"
                           >
                             <Eye className="w-4 h-4 mr-1" />
                             Ouvrir
                           </Button>
                           <Button
                             variant="ghost"
                             size="sm"
                             onClick={() => handleDownloadPDF(report.id)}
                             className="hover-lift hover:bg-success/10 hover:text-success transition-all"
                           >
                             <Download className="w-4 h-4 mr-1" />
                             PDF
                           </Button>
                         </div>
                       </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ManagerDashboard;
