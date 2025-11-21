import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Eye, Search, Filter, LogOut, CheckCircle2, AlertCircle, Mail, MailX } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockReports, mockSites } from '@/lib/mockData';
import { Report } from '@/types/security';
import { toast } from 'sonner';

const ManagerDashboard = () => {
  const navigate = useNavigate();
  const [currentUser] = useState(storage.getCurrentUser());
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'manager') {
      navigate('/');
      return;
    }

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
  }, [currentUser, navigate]);

  if (!currentUser) return null;

  const handleLogout = () => {
    storage.setCurrentUser(null);
    toast.success('Déconnexion réussie');
    navigate('/');
  };

  const handleDownloadPDF = (reportId: string) => {
    toast.success('Téléchargement du rapport en cours...');
  };

  const handleViewReport = (report: Report) => {
    // Récupérer ou créer le shift correspondant
    let shifts = storage.getCompletedShifts();
    let shift = shifts.find(s => s.id === report.shiftId);
    
    // Si le shift n'existe pas, le créer à partir du rapport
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
        // Sauvegarder le shift créé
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
      <Badge className="bg-success/10 text-success border-success/30">
        <CheckCircle2 className="w-3 h-3 mr-1" />
        Terminé
      </Badge>
    ) : (
      <Badge className="bg-warning/10 text-warning border-warning/30">
        <AlertCircle className="w-3 h-3 mr-1" />
        En attente
      </Badge>
    );
  };

  const totalReports = reports.length;
  const completedToday = reports.filter(r => r.date === new Date().toISOString().split('T')[0]).length;
  const totalIncidents = reports.reduce((sum, r) => sum + r.incidentsCount, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background pb-20">
      <div className="max-w-7xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard Manager</h1>
            <p className="text-muted-foreground">Bonjour, {currentUser.name}</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Déconnexion
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total rapports</p>
                  <p className="text-3xl font-bold text-primary">{totalReports}</p>
                </div>
                <FileText className="w-10 h-10 text-primary/30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Shifts aujourd'hui</p>
                  <p className="text-3xl font-bold text-success">{completedToday}</p>
                </div>
                <CheckCircle2 className="w-10 h-10 text-success/30" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Incidents totaux</p>
                  <p className="text-3xl font-bold text-danger">{totalIncidents}</p>
                </div>
                <AlertCircle className="w-10 h-10 text-danger/30" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtres
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Recherche</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Agent, site, ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Site</label>
                <Select value={filterSite} onValueChange={setFilterSite}>
                  <SelectTrigger>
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
                <label className="text-sm font-medium">Date</label>
                <Input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reports Table */}
        <Card>
          <CardHeader>
            <CardTitle>Rapports récents ({filteredReports.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead>Site</TableHead>
                    <TableHead>Horaires</TableHead>
                    <TableHead className="text-center">Checkpoints</TableHead>
                    <TableHead className="text-center">Incidents</TableHead>
                    <TableHead className="text-center">Email</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-mono text-xs">{report.id}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(report.date).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell className="font-medium">{report.agentName}</TableCell>
                      <TableCell className="text-sm max-w-[200px] truncate">
                        {report.siteName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {report.startTime} - {report.endTime}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`font-semibold ${
                          report.checkpointsCompleted === report.checkpointsTotal
                            ? 'text-success'
                            : 'text-warning'
                        }`}>
                          {report.checkpointsCompleted}/{report.checkpointsTotal}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={report.incidentsCount > 0 ? 'destructive' : 'outline'}>
                          {report.incidentsCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {report.emailSent ? (
                          <Mail className="w-4 h-4 text-success mx-auto" />
                        ) : (
                          <MailX className="w-4 h-4 text-muted-foreground mx-auto" />
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(report.status)}</TableCell>
                       <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewReport(report)}
                            className="hover:bg-primary/10"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            Ouvrir
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadPDF(report.id)}
                            className="hover:bg-success/10"
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Télécharger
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
