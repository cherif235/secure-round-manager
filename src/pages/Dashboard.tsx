/**
 * Tableau de bord de l'agent KGS.
 * Permet de démarrer un shift, gérer les rondes et voir les statistiques.
 */

import { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Play, Clock, MapPin, LogOut, CheckCircle2, TrendingUp, Shield, RotateCcw, Flag, AlertCircle, Trash2 } from 'lucide-react';
import { storage } from '@/lib/storage';
import { useSites } from '@/hooks/useSites';
import { useShift } from '@/hooks/useShift';
import { OfflineBadge } from '@/components/OfflineBadge';
import { toast } from 'sonner';
import { Shift } from '@/types/security';
import { useAuth } from '@/hooks/useAuth';

const Dashboard = memo(() => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const { data: sites = [], isLoading: sitesLoading } = useSites();

  // Hook Supabase pour les shifts
  const {
    activeShift,
    activeRound,
    rounds,
    checkpointValidations,
    incidents,
    isLoading: shiftLoading,
    startShift,
    startRound,
    isCreatingShift,
    isCreatingRound,
  } = useShift(user?.id);

  const authedUser = useMemo(() => {
    if (!user || !profile?.role) return null;
    return {
      id: user.id,
      email: user.email ?? '',
      name: profile.full_name,
      role: profile.role,
    };
  }, [user, profile]);

  const [currentUser, setCurrentUser] = useState(authedUser);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [isOffline] = useState(storage.isOfflineMode());

  // Synchroniser l'utilisateur affiché dès que le profil est disponible
  useEffect(() => {
    setCurrentUser(authedUser);
  }, [authedUser]);

  // Redirection si non connecté (source de vérité: auth)
  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate('/login', { replace: true });
  }, [authLoading, user, navigate]);

  // Site actuel du shift
  const currentSite = useMemo(() => {
    if (!activeShift) return null;
    return sites.find(s => s.id === activeShift.site_id) || null;
  }, [activeShift, sites]);

  // Statistiques du shift
  const shiftStats = useMemo(() => {
    const completedRounds = rounds.filter(r => r.status === 'completed').length;
    const completedCheckpoints = checkpointValidations.filter(v => v.status === 'completed').length;
    const totalCheckpoints = checkpointValidations.length;
    const totalIncidents = incidents.length;
    
    return {
      totalRounds: rounds.length,
      completedRounds,
      totalCheckpoints,
      completedCheckpoints,
      totalIncidents,
    };
  }, [rounds, checkpointValidations, incidents]);

  // Démarrer un nouveau shift
  const handleStartShift = useCallback(async () => {
    if (!selectedSite) {
      toast.error('Veuillez sélectionner un site');
      return;
    }

    if (!currentUser) {
      toast.error('Session expirée');
      navigate('/login');
      return;
    }

    const shift = await startShift(currentUser.id, selectedSite);
    if (shift) {
      toast.success('Shift démarré avec succès!');
    }
  }, [currentUser, selectedSite, navigate, startShift]);

  // Démarrer une nouvelle ronde - protection contre les clics multiples
  const [isStartingRound, setIsStartingRound] = useState(false);
  
  const handleStartRound = useCallback(async () => {
    // Protection contre les clics multiples
    if (isStartingRound || isCreatingRound) return;
    
    if (!activeShift || !currentSite) {
      toast.error('Aucun shift actif');
      return;
    }

    setIsStartingRound(true);
    try {
      const round = await startRound(activeShift.id, currentSite.checkpoints);
      if (round) {
        toast.success('Ronde démarrée!');
        navigate('/checkpoints');
      }
    } finally {
      setIsStartingRound(false);
    }
  }, [activeShift, currentSite, startRound, navigate, isStartingRound, isCreatingRound]);

  // Continuer la ronde en cours
  const handleContinueRound = useCallback(() => {
    navigate('/checkpoints');
  }, [navigate]);

  // Vider le cache localStorage
  const handleClearCache = useCallback(() => {
    if (confirm('Voulez-vous vraiment vider le cache ? Les anciens rapports non envoyés seront perdus.')) {
      localStorage.clear();
      toast.success('Cache vidé avec succès');
    }
  }, []);

  // Déconnexion
  const handleLogout = useCallback(async () => {
    // Nettoyage des données locales de shift, puis déconnexion réelle côté auth
    storage.setCurrentShift(null);
    await signOut();
    toast.success('Déconnexion réussie');
    navigate('/login', { replace: true });
  }, [navigate, signOut]);

  // Éviter un écran blanc pendant le chargement du profil
  if (authLoading || shiftLoading || (user && !profile?.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  // Si pas d'utilisateur, ne rien afficher (la redirection est gérée par l'effet)
  if (!currentUser) return null;

  const hasActiveRound = activeRound !== null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary-light/20 to-accent-light/20">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
        {/* En-tête */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-display font-bold gradient-text">
              Tableau de bord
            </h1>
            <p className="text-muted-foreground text-lg">Bonjour, {currentUser.name}</p>
          </div>
          <div className="flex items-center gap-2">
            {isOffline && <OfflineBadge />}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleClearCache}
              className="hover-lift hover:border-warning/50 hover:text-warning"
              title="Vider le cache"
            >
              <Trash2 className="w-4 h-4" />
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

        {/* Shift en cours */}
        {activeShift ? (
          <div className="space-y-4">
            {/* Carte du shift actif */}
            <Card className="border-success/30 bg-gradient-to-br from-success-light/50 to-success-light/20 shadow-lg hover-lift animate-scale-in">
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="space-y-2">
                    <CardTitle className="text-success flex items-center gap-2 text-xl">
                      <div className="relative">
                        <Clock className="w-6 h-6 animate-pulse" />
                      </div>
                      Shift en cours
                    </CardTitle>
                    <CardDescription className="text-base">
                      Depuis {new Date(activeShift.start_time).toLocaleTimeString('fr-FR', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })} • {currentSite?.name || 'Site inconnu'}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="glass-effect p-3 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">Rondes</p>
                    <p className="text-2xl font-bold text-primary">{shiftStats.completedRounds}</p>
                  </div>
                  <div className="glass-effect p-3 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">Checkpoints</p>
                    <p className="text-2xl font-bold text-success">{shiftStats.completedCheckpoints}</p>
                  </div>
                  <div className="glass-effect p-3 rounded-lg text-center">
                    <p className="text-xs text-muted-foreground mb-1">Incidents</p>
                    <p className="text-2xl font-bold text-warning">{shiftStats.totalIncidents}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Ronde en cours ou démarrer une ronde */}
            {hasActiveRound ? (
              <Card className="border-accent/30 bg-gradient-to-br from-accent-light/30 to-accent-light/10 shadow-lg hover-lift">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-accent">
                    <RotateCcw className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
                    Ronde #{rounds.length} en cours
                  </CardTitle>
                  <CardDescription>
                    {checkpointValidations.filter(v => v.status === 'completed').length} / {checkpointValidations.length} checkpoints validés
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={handleContinueRound}
                    className="w-full bg-gradient-to-r from-accent to-primary"
                    size="lg"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Continuer la ronde
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-primary/30 shadow-lg hover-lift">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <RotateCcw className="w-5 h-5 text-primary" />
                    Démarrer une nouvelle ronde
                  </CardTitle>
                  <CardDescription>
                    Commencez une nouvelle patrouille sur le site {currentSite?.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    onClick={handleStartRound}
                    className="w-full bg-gradient-to-r from-primary via-accent to-primary bg-[length:200%_100%] hover:bg-right transition-all duration-500"
                    size="lg"
                    disabled={isCreatingRound || isStartingRound}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    {isStartingRound || isCreatingRound ? 'Démarrage...' : `Démarrer la ronde #${rounds.length + 1}`}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Terminer le shift */}
            {!hasActiveRound && rounds.length > 0 && (
              <Card className="border-warning/30 shadow-lg hover-lift">
                <CardContent className="pt-6">
                  <Button 
                    onClick={() => navigate('/end-shift')}
                    variant="outline"
                    className="w-full border-warning text-warning hover:bg-warning/10"
                    size="lg"
                  >
                    <Flag className="w-5 h-5 mr-2" />
                    Terminer mon shift
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Liste des rondes terminées */}
            {rounds.filter(r => r.status === 'completed').length > 0 && (
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">Rondes terminées</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {rounds
                    .filter(r => r.status === 'completed')
                    .map((round, index) => (
                      <div key={round.id} className="flex items-center justify-between p-3 glass-effect rounded-lg">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="w-5 h-5 text-success" />
                          <div>
                            <p className="font-medium">Ronde #{index + 1}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(round.start_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                              {round.end_time && ` - ${new Date(round.end_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-success">Terminée</p>
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          /* Pas de shift - Démarrer un nouveau */
          <Card className="shadow-lg border-primary/20 hover-lift animate-scale-in">
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-br from-primary to-accent rounded-xl shadow-md">
                  <Shield className="w-7 h-7 text-primary-foreground" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Démarrer mon shift</CardTitle>
                  <CardDescription className="text-base mt-1">
                    Sélectionnez un site pour commencer votre vacation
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
                    {sites.map(site => (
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
                disabled={isCreatingShift || !selectedSite}
              >
                <Play className="w-5 h-5 mr-2" />
                {isCreatingShift ? 'Démarrage...' : 'Démarrer mon shift'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Statistiques rapides */}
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
