/**
 * Page de connexion KGS.
 * Permet aux agents, managers et contrôleurs de se connecter.
 */

import { useState, memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, Shield, FileText, ArrowLeft } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockUser, mockManager, mockController } from '@/lib/mockData';
import { toast } from 'sonner';
import { isValidEmail, isValidPassword, sanitizeString } from '@/lib/validation';
import logoKgs from '@/assets/logo-kgs.jpg';

// Comptes de démonstration
const DEMO_ACCOUNTS = {
  agent: { email: 'agent@security.com', password: 'agent123', user: mockUser },
  manager: { email: 'manager@security.com', password: 'manager123', user: mockManager },
  controller: { email: 'controleur@security.com', password: 'ctrl123', user: mockController },
} as const;

const Login = memo(() => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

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
      newErrors.password = 'Mot de passe trop court';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password]);

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation avant envoi
    if (!validateForm()) return;
    
    setLoading(true);

    // Simulation d'appel API avec délai
    setTimeout(() => {
      const cleanEmail = sanitizeString(email).toLowerCase();
      
      // Vérifier les comptes de démonstration
      let matchedUser = null;
      
      if (cleanEmail === DEMO_ACCOUNTS.agent.email && password === DEMO_ACCOUNTS.agent.password) {
        matchedUser = DEMO_ACCOUNTS.agent.user;
      } else if (cleanEmail === DEMO_ACCOUNTS.manager.email && password === DEMO_ACCOUNTS.manager.password) {
        matchedUser = DEMO_ACCOUNTS.manager.user;
      } else if (cleanEmail === DEMO_ACCOUNTS.controller.email && password === DEMO_ACCOUNTS.controller.password) {
        matchedUser = DEMO_ACCOUNTS.controller.user;
      }

      if (matchedUser) {
        const saved = storage.setCurrentUser(matchedUser);
        if (!saved) {
          toast.error('Erreur de stockage, veuillez réessayer');
          setLoading(false);
          return;
        }
        
        toast.success('Connexion réussie!');
        
        // Redirection selon le rôle
        switch (matchedUser.role) {
          case 'manager':
            navigate('/manager');
            break;
          case 'controller':
            navigate('/controller');
            break;
          default:
            navigate('/dashboard');
        }
      } else {
        toast.error('Email ou mot de passe incorrect');
      }
      
      setLoading(false);
    }, 800);
  }, [email, password, navigate, validateForm]);

  // Mise à jour des champs avec nettoyage d'erreurs
  const handleEmailChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
  }, [errors.email]);

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
  }, [errors.password]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary p-4 animate-fade-in relative overflow-hidden">
      {/* Bouton retour */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/')}
        className="absolute top-4 left-4 z-20 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Retour
      </Button>
      
      {/* Fond avec logo */}
      <div className="absolute inset-0 flex items-center justify-center opacity-30">
        <img
          src={logoKgs}
          alt=""
          className="w-full h-full object-cover blur-md"
          aria-hidden="true"
        />
      </div>
      
      <Card className="w-full max-w-md glass-effect-strong shadow-2xl border-primary/30 relative z-10 animate-scale-in backdrop-blur-3xl">
        <CardHeader className="space-y-3 text-center pb-6">
          <div className="flex justify-center mb-2">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-xl ring-4 ring-primary/20 bg-gradient-to-br from-card to-card/95 p-2.5 animate-float">
              <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
            </div>
          </div>
          <div className="space-y-1.5">
            <CardTitle className="text-3xl sm:text-4xl font-display font-bold gradient-text">
              KGS
            </CardTitle>
            <CardDescription className="text-sm sm:text-base text-muted-foreground/90">
              Solution de gestion des rondes de sécurité
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="agent@security.com"
                value={email}
                onChange={handleEmailChange}
                autoComplete="email"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && (
                <p id="email-error" className="text-xs text-destructive">{errors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={handlePasswordChange}
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className={errors.password ? 'border-destructive' : ''}
              />
              {errors.password && (
                <p id="password-error" className="text-xs text-destructive">{errors.password}</p>
              )}
            </div>
            
            <Button
              type="submit"
              className="w-full sm:w-auto mx-auto btn-premium shadow-glow-primary h-10 text-sm font-semibold px-6 sm:px-8"
              disabled={loading}
            >
              <Lock className="w-4 h-4 mr-2" />
              {loading ? 'Connexion...' : 'Se connecter'}
            </Button>

            {/* Comptes de démonstration - visible uniquement sur desktop */}
            <div className="hidden sm:block mt-4 p-3 glass-effect rounded-lg space-y-1.5 text-xs border border-primary/10 opacity-80">
              <p className="font-medium text-foreground/80 flex items-center gap-1.5 text-[11px]">
                <Shield className="w-3.5 h-3.5 text-primary/70" />
                Comptes de test
              </p>
              <div className="space-y-1.5 text-muted-foreground/80 pl-5">
                <p className="flex items-center gap-2 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary/60" />
                  <span className="font-medium">Agent:</span> agent@security.com / agent123
                </p>
                <p className="flex items-center gap-2 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent/60" />
                  <span className="font-medium">Manager:</span> manager@security.com / manager123
                </p>
                <p className="flex items-center gap-2 text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-warning/60" />
                  <span className="font-medium">Contrôleur:</span> controleur@security.com / ctrl123
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate('/documentation')}
                className="text-xs sm:text-sm gap-1.5 h-9 px-4 sm:px-6 hover-lift border-primary/20 hover:border-primary/40 hover:bg-primary/5 w-full sm:w-auto"
              >
                <FileText className="w-3.5 h-3.5" />
                Voir la documentation
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
});

Login.displayName = 'Login';

export default Login;
