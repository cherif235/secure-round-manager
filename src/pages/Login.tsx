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
      <div className="min-h-screen flex items-center justify-center bg-[#080f1a]">
        <div className="flex flex-col items-center gap-5">
          <div className="w-18 h-18 rounded-2xl overflow-hidden animate-pulse shadow-2xl">
            <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dark min-h-screen flex flex-col bg-[#080f1a] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Main gradient orb */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/3 w-[600px] h-[600px] rounded-full blur-[100px] opacity-35"
          style={{ background: 'radial-gradient(circle, hsl(215 85% 45% / 0.6) 0%, hsl(186 85% 46% / 0.3) 50%, transparent 70%)' }}
        />
        
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]" style={{ 
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '48px 48px'
        }} />
      </div>

      {/* Header */}
      <header className="relative z-10 p-4 sm:p-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="text-white/50 hover:text-white hover:bg-white/5 transition-all duration-200"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour
        </Button>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pb-12 relative z-10">
        {/* Logo & Title */}
        <div className="flex flex-col items-center mb-10 animate-fade-in">
          <div className="relative mb-7">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/50 to-accent/40 rounded-[1.75rem] blur-xl opacity-40 scale-110" />
            <div className="relative w-22 h-22 sm:w-26 sm:h-26 rounded-[1.75rem] overflow-hidden ring-1 ring-white/10 bg-gradient-to-br from-[#0f1a2d] to-[#0a1220] p-3 shadow-2xl">
              <img 
                src={logoKgs} 
                alt="KGS Logo" 
                className="w-full h-full object-contain drop-shadow-lg"
              />
            </div>
          </div>
          
          <h1 className="text-3xl sm:text-4xl font-display font-bold mb-3 leading-tight">
            <span className="bg-gradient-to-b from-white to-white/80 bg-clip-text text-transparent">Secure</span>
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Rounds</span>
          </h1>
          <p className="text-white/40 text-sm sm:text-base tracking-wide">Connexion à votre espace sécurisé</p>
        </div>

        {/* Login Form */}
        <div className="w-full max-w-sm animate-scale-in" style={{ animationDelay: '0.1s' }}>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Email Field */}
            <div className="space-y-2.5">
              <Label htmlFor="email" className="text-white/70 text-sm font-medium flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary/60" />
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.com"
                value={email}
                onChange={handleEmailChange}
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={`h-12 bg-white/[0.03] border-white/10 text-white placeholder:text-white/25 focus:bg-white/[0.05] focus:border-primary/50 ${errors.email ? 'border-destructive/50' : ''}`}
              />
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive/90 flex items-center gap-1 mt-1.5">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2.5">
              <Label htmlFor="password" className="text-white/70 text-sm font-medium flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-primary/60" />
                Mot de passe
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={handlePasswordChange}
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className={`h-12 bg-white/[0.03] border-white/10 text-white placeholder:text-white/25 focus:bg-white/[0.05] focus:border-primary/50 ${errors.password ? 'border-destructive/50' : ''}`}
              />
              {errors.password && (
                <p id="password-error" className="text-xs text-destructive/90 flex items-center gap-1 mt-1.5">
                  {errors.password}
                </p>
              )}
            </div>
            
            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white font-semibold text-base shadow-lg shadow-primary/20 transition-all duration-200 hover:shadow-xl hover:shadow-primary/25 hover:-translate-y-0.5 mt-2"
              disabled={loading}
            >
              <Lock className="w-4 h-4 mr-2" />
              {loading ? 'Connexion en cours...' : 'Se connecter'}
            </Button>

            {/* Help Text */}
            <p className="text-xs text-center text-white/30 pt-3">
              Contactez votre manager pour obtenir vos identifiants
            </p>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 pb-8 text-center">
        <p className="text-xs text-white/20 font-light tracking-widest uppercase">
          v2.0 • Karda Globale Sécurité
        </p>
      </footer>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
