import { useState, useEffect, memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Clock, MapPin, LogOut, CheckCircle2, TrendingUp, Shield } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockSites } from '@/lib/mockData';
import { OfflineBadge } from '@/components/OfflineBadge';
import { toast } from 'sonner';
import { Shift } from '@/types/security';

const Dashboard = memo(() => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(storage.getCurrentUser());
  const [currentShift, setCurrentShift] = useState(storage.getCurrentShift());
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [isOffline] = useState(storage.isOfflineMode());

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'agent') {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const handleStartShift = useCallback(() => {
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

    const saved = storage.setCurrentShift(newShift);
    if (!saved) {
      toast.error("Le stockage de l'appareil est plein : impossible de démarrer un nouveau shift. Videz les données du navigateur pour cette application puis réessayez.");
      return;
    }

    setCurrentShift(newShift);
    toast.success('Shift démarré avec succès!');
    navigate('/checkpoints');
  }, [currentUser, selectedSite, navigate]);

  const handleLogout = useCallback(() => {
    storage.setCurrentUser(null);
    storage.setCurrentShift(null);
    toast.success('Déconnexion réussie');
    navigate('/login');
  }, [navigate]);

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-display font-bold gradient-text">
              Tableau de bord
            </h1>
            <p className="text-muted-foreground text-lg">Bonjour, {currentUser.name}</p>
          </div>
          <div className="flex items-center gap-3">
            {isOffline && <OfflineBadge />}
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

        {/* Current Shift Card */}
        {currentShift ? (
          <Card className="border-success/30 bg-gradient-to-br from-success-light/50 to-success-light/20 shadow-lg hover-lift animate-scale-in">
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="space-y-2">
                  <CardTitle className="text-success flex items-center gap-2 text-xl">
                    <div className="relative">
                      <Clock className="w-6 h-6 animate-pulse" />
                      <div className="absolute inset-0 animate-pulse-glow rounded-full" />
                    </div>
                    Shift en cours
                  </CardTitle>
                  <CardDescription className="text-base">
                    Depuis {new Date(currentShift.startTime).toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </CardDescription>
                </div>
                <Button 
                  onClick={() => navigate('/checkpoints')}
                  className="bg-gradient-to-r from-success to-success/80 hover:opacity-90 transition-opacity shadow-md"
                  size="lg"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Continuer
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center text-base glass-effect p-3 rounded-lg">
                  <MapPin className="w-5 h-5 mr-3 text-success" />
                  <span className="font-semibold">{currentShift.siteName}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-effect p-4 rounded-lg hover-lift">
                    <p className="text-sm text-muted-foreground mb-2">Checkpoints</p>
                    <div className="flex items-baseline gap-2">
                      <p className="text-3xl font-bold text-success">
                        {currentShift.checkpoints.filter(c => c.status === 'completed').length}
                      </p>
                      <p className="text-lg text-muted-foreground">
                        / {currentShift.checkpoints.length}
                      </p>
                    </div>
                  </div>
                  <div className="glass-effect p-4 rounded-lg hover-lift">
                    <p className="text-sm text-muted-foreground mb-2">Incidents</p>
                    <div className="flex items-center gap-2">
                      <p className="text-3xl font-bold text-warning">
                        {currentShift.incidents.length}
                      </p>
                      <CheckCircle2 className="w-6 h-6 text-success/50" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="shadow-lg border-primary/20 hover-lift animate-scale-in">
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-br from-primary to-accent rounded-xl shadow-md">
                  <Shield className="w-7 h-7 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Démarrer un nouveau shift</CardTitle>
                  <CardDescription className="text-base mt-1">
                    Sélectionnez un site pour commencer votre ronde
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-semibold text-foreground/90">
                  Site d'intervention
                </label>
                <Select value={selectedSite} onValueChange={setSelectedSite}>
                  <SelectTrigger className="h-12 border-2 hover:border-primary/50 transition-colors">
                    <SelectValue placeholder="Sélectionnez un site" />
                  </SelectTrigger>
                  <SelectContent>
                    {mockSites.map(site => (
                      <SelectItem key={site.id} value={site.id} className="py-3">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-primary" />
                          <span className="font-medium">{site.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button 
                onClick={handleStartShift} 
                className="w-full h-14 bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_100%] hover:bg-right transition-all duration-500 shadow-lg text-lg font-semibold"
                size="lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Démarrer le shift
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
          <Card className="glass-effect hover-lift border-primary/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Shifts ce mois</p>
                  <p className="text-4xl font-display font-bold gradient-text">12</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-primary-light to-primary-light/50 rounded-2xl">
                  <TrendingUp className="w-8 h-8 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-effect hover-lift border-success/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2 font-medium">Checkpoints validés</p>
                  <p className="text-4xl font-display font-bold text-success">98%</p>
                </div>
                <div className="p-4 bg-gradient-to-br from-success-light to-success-light/50 rounded-2xl">
                  <CheckCircle2 className="w-8 h-8 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
});

Dashboard.displayName = 'Dashboard';

export default Dashboard;
