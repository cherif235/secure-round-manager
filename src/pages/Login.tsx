/**
 * Page de connexion KGS.
 * Permet aux agents, managers et contrôleurs de se connecter.
 * L'inscription est réservée au manager uniquement.
 */

import { useState, memo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, ArrowLeft, Mail, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { isValidEmail, isValidPassword, sanitizeString } from '@/lib/validation';
import { useAuth } from '@/hooks/useAuth';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import logoKgs from '@/assets/logo-kgs.jpg';

const Login = memo(() => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile, loading: authLoading, signIn } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  // Précharger les sites dès le montage de la page login (données publiques, utiles pour tout le monde)
  useEffect(() => {
    queryClient.prefetchQuery({
      queryKey: ['sites'],
      queryFn: async () => {
        const [sitesResult, checkpointsResult] = await Promise.all([
          supabase.from('sites').select('id, name, address'),
          supabase.from('checkpoints').select('id, site_id, name, "order", lat, lng, qr_code, photo_required').order('order', { ascending: true })
        ]);
        return { sites: sitesResult.data || [], checkpoints: checkpointsResult.data || [] };
      },
      staleTime: 5 * 60 * 1000,
    });
  }, [queryClient]);

  // Redirect if already logged in
  useEffect(() => {
    if (user && profile?.role) {
      const redirectPath = profile.role === 'manager' 
        ? '/manager' 
        : profile.role === 'controller' 
          ? '/controller' 
          : '/dashboard';
      navigate(redirectPath);
    }
  }, [user, profile, navigate]);

  // Validation des champs
  const validateForm = useCallback((): boolean => {
    const newErrors: { email?: string; password?: string } = {};
    
    const cleanEmail = sanitizeString(email);
    if (!cleanEmail) {
      newErrors.email = 'Email requis';
    } else if (!isValidEmail(cleanEmail)) {
      newErrors.email = 'Email invalide';
    }
    
    if (!password) {
      newErrors.password = 'Mot de passe requis';
    } else if (!isValidPassword(password)) {
      newErrors.password = 'Mot de passe trop court (min. 6 caractères)';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    const cleanEmail = sanitizeString(email).toLowerCase();

    try {
      const { error } = await signIn(cleanEmail, password);
      
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          toast.error('Email ou mot de passe incorrect');
        } else {
          toast.error(error.message || 'Erreur de connexion');
        }
      } else {
        toast.success('Connexion réussie!');
      }
    } catch (err) {
      toast.error('Une erreur inattendue est survenue');
    } finally {
      setLoading(false);
    }
  }, [email, password, validateForm, signIn]);

  // Mise à jour des champs avec nettoyage d'erreurs
  const handleEmailChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
  }, [errors.email]);

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
  }, [errors.password]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0a1628] via-[#0d2137] to-[#0a1628]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl overflow-hidden animate-pulse">
            <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
          </div>
          <div className="text-white/60 text-sm font-medium">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="dark min-h-screen flex flex-col bg-gradient-to-br from-[#0a1628] via-[#0d2137] to-[#0a1628] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Radial gradient glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial from-primary/15 via-primary/5 to-transparent rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-radial from-accent/10 via-transparent to-transparent rounded-full blur-3xl"></div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{ 
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="text-white/60 hover:text-white hover:bg-white/10 transition-all duration-300"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour
        </Button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-12 relative z-10">
        {/* Logo & Title */}
        <div className="flex flex-col items-center mb-10 animate-fade-in">
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent rounded-3xl blur-xl opacity-30 scale-110"></div>
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden ring-2 ring-white/10 bg-gradient-to-br from-[#1a2a40] to-[#0d1a2d] p-3 shadow-2xl">
              <img 
                src={logoKgs} 
                alt="KGS Logo" 
                className="w-full h-full object-contain drop-shadow-lg"
              />
            </div>
          </div>
          
          <h1 className="text-3xl sm:text-4xl font-display font-bold mb-2">
            <span className="bg-gradient-to-r from-white via-white/95 to-white/80 bg-clip-text text-transparent">Secure</span>
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">Rounds</span>
          </h1>
          <p className="text-white/50 text-sm sm:text-base">Connexion à votre espace sécurisé</p>
        </div>

        {/* Login Form */}
        <div className="w-full max-w-sm animate-scale-in" style={{ animationDelay: '0.1s' }}>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white/80 text-sm font-medium flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary/70" />
                Email
              </Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={handleEmailChange}
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  className={`h-12 bg-[#0d1a2d] border-white/10 text-white placeholder:text-white/30 focus:bg-[#0d1a2d] focus:border-primary/50 focus:ring-primary/20 transition-all duration-300 ${errors.email ? 'border-destructive/50' : ''}`}
                />
              </div>
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive/90 flex items-center gap-1">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white/80 text-sm font-medium flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary/70" />
                Mot de passe
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={handlePasswordChange}
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  className={`h-12 bg-[#0d1a2d] border-white/10 text-white placeholder:text-white/30 focus:bg-[#0d1a2d] focus:border-primary/50 focus:ring-primary/20 transition-all duration-300 ${errors.password ? 'border-destructive/50' : ''}`}
                />
              </div>
              {errors.password && (
                <p id="password-error" className="text-xs text-destructive/90 flex items-center gap-1">
                  {errors.password}
                </p>
              )}
            </div>
            
            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white font-semibold text-base shadow-lg shadow-primary/25 transition-all duration-300 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5"
              disabled={loading}
            >
              <Lock className="w-4 h-4 mr-2" />
              {loading ? 'Connexion en cours...' : 'Se connecter'}
            </Button>

            {/* Help Text */}
            <p className="text-xs text-center text-white/40 pt-2">
              Contactez votre manager pour obtenir vos identifiants
            </p>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 pb-6 text-center">
        <p className="text-xs text-white/30 font-light tracking-wider">
          v2.0 • Karda Globale Sécurité
        </p>
      </footer>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
