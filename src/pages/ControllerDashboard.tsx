import { useState, useEffect, memo, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { 
  LogOut, MapPin, Camera, Send, CheckCircle2, XCircle, 
  Clock, Building2, User, AlertTriangle, Loader2, Shield,
  FileText, History
} from 'lucide-react';

import { toast } from 'sonner';
import CameraCapture from '@/components/CameraCapture';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const ControllerDashboard = memo(() => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  // Secteurs statiques au lieu des sites
  const sectors = useMemo(() => [
    { id: 'secteur-1', name: 'Secteur 1' },
    { id: 'secteur-2', name: 'Secteur 2' },
    { id: 'secteur-3', name: 'Secteur 3' },
  ], []);

  const currentUser = useMemo(() => {
    if (!user || !profile?.role) return null;
    return {
      id: user.id,
      email: user.email ?? '',
      name: profile.full_name,
      role: profile.role,
    };
  }, [user, profile]);
  const [selectedSite, setSelectedSite] = useState<string>('');
  const [agentName, setAgentName] = useState('');
  const [report, setReport] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [agentPresent, setAgentPresent] = useState(false);
  const [agentWorkingProperly, setAgentWorkingProperly] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [myReports, setMyReports] = useState<Array<{
    id: string;
    sector?: string;
    sectorName?: string;
    agent_name: string;
    timestamp: string;
    agent_present: boolean;
    agent_working_properly: boolean;
  }>>([]);

  // Load controller's reports from Supabase
  useEffect(() => {
    if (authLoading || !currentUser) return;

    const loadReports = async () => {
      const { data } = await supabase
        .from('controller_reports')
        .select('id, sector, agent_name, timestamp, agent_present, agent_working_properly')
        .eq('controller_id', currentUser.id)
        .order('timestamp', { ascending: false })
        .limit(3);
      
      if (data) {
        setMyReports(data.map(r => ({
          ...r,
          sectorName: sectors.find(s => s.id === r.sector)?.name || r.sector || ''
        })));
      }
    };

    loadReports();
  }, [authLoading, currentUser]);

  // Get GPS location on mount
  useEffect(() => {
    getLocation();
  }, []);

  const reverseGeocode = useCallback(async (lat: number, lng: number): Promise<string | undefined> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept-Language': 'fr',
            'User-Agent': 'KGS-SecureRounds/1.0'
          }
        }
      );
      
      if (!response.ok) return undefined;
      
      const data = await response.json();
      
      if (data.address) {
        const { road, house_number, neighbourhood, suburb, city, town, village } = data.address;
        const parts = [
          house_number,
          road || neighbourhood,
          suburb,
          city || town || village
        ].filter(Boolean);
        
        return parts.length > 0 ? parts.join(', ') : data.display_name?.split(',').slice(0, 3).join(',');
      }
      
      return data.display_name?.split(',').slice(0, 3).join(',');
    } catch {
      return undefined;
    }
  }, []);

  const getLocation = useCallback(() => {
    setLocationLoading(true);
    setLocationError(null);
    
    if (!navigator.geolocation) {
      setLocationError('Géolocalisation non supportée');
      setLocationLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        // Fetch address in parallel (non-blocking)
        const address = await reverseGeocode(lat, lng);
        
        setLocation({ lat, lng, address });
        setLocationLoading(false);
        toast.success(address ? 'Position et adresse capturées' : 'Position GPS capturée');
      },
      (error) => {
        setLocationError('Impossible d\'obtenir la position GPS');
        setLocationLoading(false);
        toast.error('Erreur GPS: ' + error.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [reverseGeocode]);

  const handleLogout = useCallback(async () => {
    await signOut();
    toast.success('Déconnexion réussie');
    navigate('/login', { replace: true });
  }, [navigate, signOut]);

  const handlePhotoCapture = useCallback((photoData: string) => {
    setPhotos(prev => [...prev, photoData]);
    setShowCamera(false);
    toast.success('Photo ajoutée');
  }, []);

  const removePhoto = useCallback((index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedSite) {
      toast.error('Veuillez sélectionner un secteur');
      return;
    }
    
    if (!agentName.trim()) {
      toast.error('Veuillez entrer le nom de l\'agent');
      return;
    }
    
    if (!report.trim()) {
      toast.error('Veuillez rédiger votre rapport');
      return;
    }
    
    if (!location) {
      toast.error('Position GPS requise pour valider le contrôle');
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await supabase
        .from('controller_reports')
        .insert({
          controller_id: currentUser!.id,
          sector: selectedSite, // Maintenant on stocke le secteur au lieu du site_id
          agent_name: agentName.trim(),
          report: report.trim(),
          photos: photos,
          location_lat: location.lat,
          location_lng: location.lng,
          location_address: location.address || null,
          agent_present: agentPresent,
          agent_working_properly: agentWorkingProperly,
        })
        .select('id, sector, agent_name, timestamp, agent_present, agent_working_properly')
        .single();

      if (error) {
        console.error('Error saving controller report:', error);
        toast.error('Erreur lors de l\'envoi du rapport');
        setSubmitting(false);
        return;
      }

       toast.success('Rapport envoyé au manager!');

       const sector = sectors.find(s => s.id === selectedSite);

       // Reset form
       setSelectedSite('');
       setAgentName('');
       setReport('');
       setPhotos([]);
       setAgentPresent(false);
       setAgentWorkingProperly(false);

       // Add to local list
       setMyReports(prev => [{
         ...data,
         sectorName: sector?.name || ''
       }, ...prev]);
    } catch (err) {
      console.error('Error:', err);
      toast.error('Erreur lors de l\'envoi du rapport');
    } finally {
      setSubmitting(false);
    }
  }, [selectedSite, agentName, report, photos, location, agentPresent, agentWorkingProperly, currentUser, sectors]);

  if (authLoading || (user && !profile?.role)) {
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
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-warning-light to-warning-light/50 rounded-lg">
                <Shield className="w-5 h-5 text-warning" />
              </div>
              <Badge variant="warning" className="text-xs">Contrôleur</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold gradient-text">
              Espace Contrôleur
            </h1>
            <p className="text-muted-foreground">Bonjour, <span className="font-semibold text-foreground">{currentUser.name}</span></p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleLogout}
            className="hover-lift hover:border-danger/50 hover:bg-danger/5 hover:text-danger transition-all"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Déconnexion
          </Button>
        </div>

        {/* GPS Status Card */}
        <Card className={`glass-effect border-2 ${location ? 'border-success/30' : 'border-warning/30'}`}>
          <CardContent className="py-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`p-2 rounded-lg flex-shrink-0 ${location ? 'bg-success-light' : 'bg-warning-light'}`}>
                  <MapPin className={`w-5 h-5 ${location ? 'text-success' : 'text-warning'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Position GPS</p>
                  {locationLoading ? (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Acquisition en cours...
                    </p>
                  ) : location ? (
                    <div className="space-y-0.5">
                      {location.address && (
                        <p className="text-xs text-success font-medium break-words">
                          {location.address}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-warning">{locationError || 'En attente...'}</p>
                  )}
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={getLocation}
                disabled={locationLoading}
                className="w-full sm:w-auto flex-shrink-0"
              >
                {locationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Actualiser'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Control Form */}
        <Card className="glass-effect-strong border-2 border-primary/30 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Nouveau rapport de contrôle
            </CardTitle>
            <CardDescription>
              Remplissez ce formulaire après avoir contrôlé l'agent sur site
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Sector Selection */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Secteur *
                </Label>
                <Select value={selectedSite} onValueChange={setSelectedSite}>
                  <SelectTrigger className="h-12 border-2">
                    <SelectValue placeholder="Sélectionner le secteur" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectors.map(sector => (
                      <SelectItem key={sector.id} value={sector.id}>
                        {sector.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Agent Name */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Nom de l'agent contrôlé *
                </Label>
                <Input
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  placeholder="Ex: Abdoulaye YOUSSOUF"
                  className="h-12 border-2"
                />
              </div>

              {/* Agent Status Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start space-x-3 p-3 sm:p-4 rounded-lg border-2 border-border hover:border-primary/50 transition-colors">
                  <Checkbox
                    id="agentPresent"
                    checked={agentPresent}
                    onCheckedChange={(checked) => setAgentPresent(checked as boolean)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="agentPresent" className="flex items-center gap-2 cursor-pointer text-sm leading-tight">
                    {agentPresent ? (
                      <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <span>Agent présent sur site</span>
                  </Label>
                </div>
                
                <div className="flex items-start space-x-3 p-3 sm:p-4 rounded-lg border-2 border-border hover:border-primary/50 transition-colors">
                  <Checkbox
                    id="agentWorking"
                    checked={agentWorkingProperly}
                    onCheckedChange={(checked) => setAgentWorkingProperly(checked as boolean)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="agentWorking" className="flex items-center gap-2 cursor-pointer text-sm leading-tight">
                    {agentWorkingProperly ? (
                      <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <span>Travail conforme</span>
                  </Label>
                </div>
              </div>

              {/* Report Text */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Rapport de contrôle *
                </Label>
                <Textarea
                  value={report}
                  onChange={(e) => setReport(e.target.value)}
                  placeholder="Décrivez vos observations : état de l'agent, comportement, équipements, anomalies constatées..."
                  className="min-h-[120px] border-2"
                />
              </div>

              {/* Photos Section */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  Photos (optionnel)
                </Label>
                
                {showCamera ? (
                  <CameraCapture 
                    onCapture={handlePhotoCapture} 
                    onClose={() => setShowCamera(false)} 
                  />
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCamera(true)}
                    className="w-full h-12 border-dashed border-2"
                  >
                    <Camera className="w-4 h-4 mr-2" />
                    Prendre une photo
                  </Button>
                )}

                {/* Photos Preview */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={photo}
                          alt={`Photo ${index + 1}`}
                          className="w-full h-20 object-cover rounded-lg border-2 border-border"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          className="absolute -top-2 -right-2 w-6 h-6 bg-danger text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={submitting || !location}
                className="w-full h-12 btn-premium"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Envoyer le rapport au manager
                  </>
                )}
              </Button>

              {!location && (
                <p className="text-xs text-center text-warning flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Position GPS requise pour valider le contrôle
                </p>
              )}
            </form>
          </CardContent>
        </Card>

        {/* Recent Reports */}
        {myReports.length > 0 && (
          <Card className="glass-effect border-2 border-border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <History className="w-5 h-5 text-primary" />
                Mes 3 derniers rapports
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                L'historique complet est conservé pour le manager
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {myReports.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-lg border border-border bg-background/50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {r.sectorName}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(r.timestamp).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.agent_present ? (
                        <Badge variant="success" className="text-xs">Présent</Badge>
                      ) : (
                        <Badge variant="destructive" className="text-xs">Absent</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">Agent: {r.agent_name}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
});

ControllerDashboard.displayName = 'ControllerDashboard';

export default ControllerDashboard;
