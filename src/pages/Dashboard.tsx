import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Clock, MapPin, LogOut, CheckCircle2 } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockSites } from '@/lib/mockData';
import { OfflineBadge } from '@/components/OfflineBadge';
import { toast } from 'sonner';
import { Shift } from '@/types/security';

const Dashboard = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(storage.getCurrentUser());
  const [currentShift, setCurrentShift] = useState(storage.getCurrentShift());
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [isOffline] = useState(storage.isOfflineMode());

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'agent') {
      navigate('/');
    }
  }, [currentUser, navigate]);

  const handleStartShift = () => {
    if (!selectedSite) {
      toast.error('Veuillez sélectionner un site');
      return;
    }

    const site = mockSites.find(s => s.id === selectedSite);
    if (!site) return;

    const newShift: Shift = {
      id: `shift-${Date.now()}`,
      agentId: currentUser!.id,
      agentName: currentUser!.name,
      siteId: site.id,
      siteName: site.name,
      startTime: new Date().toISOString(),
      date: new Date().toISOString().split('T')[0],
      status: 'in-progress',
      checkpoints: site.checkpoints,
      incidents: [],
    };

    storage.setCurrentShift(newShift);
    setCurrentShift(newShift);
    toast.success('Shift démarré avec succès!');
    navigate('/checkpoints');
  };

  const handleLogout = () => {
    storage.setCurrentUser(null);
    storage.setCurrentShift(null);
    toast.success('Déconnexion réussie');
    navigate('/');
  };

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-background">
      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
            <p className="text-muted-foreground">Bonjour, {currentUser.name}</p>
          </div>
          <div className="flex items-center gap-3">
            {isOffline && <OfflineBadge />}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>

        {/* Current Shift Card */}
        {currentShift ? (
          <Card className="border-success/30 bg-success/5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-success flex items-center gap-2">
                    <Clock className="w-5 h-5 animate-pulse" />
                    Shift en cours
                  </CardTitle>
                  <CardDescription>Depuis {new Date(currentShift.startTime).toLocaleTimeString('fr-FR')}</CardDescription>
                </div>
                <Button onClick={() => navigate('/checkpoints')}>
                  Continuer
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center text-sm">
                  <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                  <span className="font-medium">{currentShift.siteName}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-card rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Checkpoints</p>
                    <p className="text-lg font-bold">
                      {currentShift.checkpoints.filter(c => c.status === 'completed').length} / {currentShift.checkpoints.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Incidents</p>
                    <p className="text-lg font-bold">{currentShift.incidents.length}</p>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Démarrer un nouveau shift</CardTitle>
              <CardDescription>Sélectionnez un site pour commencer votre ronde</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Site d'intervention</label>
                <Select value={selectedSite} onValueChange={setSelectedSite}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionnez un site" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockSites.map(site => (
                      <SelectItem key={site.id} value={site.id}>
                        <div className="flex items-center">
                          <MapPin className="w-4 h-4 mr-2" />
                          {site.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={handleStartShift} 
                className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90"
                size="lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Démarrer le shift
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-primary">12</p>
                <p className="text-sm text-muted-foreground mt-1">Shifts ce mois</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-success">98%</p>
                <p className="text-sm text-muted-foreground mt-1">Checkpoints validés</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
