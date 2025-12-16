/**
 * Page de connexion KGS.
 * Permet aux agents, managers et contrôleurs de se connecter.
 */

import { useState, memo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Lock, FileText, ArrowLeft, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { isValidEmail, isValidPassword, sanitizeString } from '@/lib/validation';
import { useAuth } from '@/hooks/useAuth';
import logoKgs from '@/assets/logo-kgs.jpg';

type AppRole = 'agent' | 'manager' | 'controller';

const Login = memo(() => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signIn, signUp } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [selectedRole, setSelectedRole] = useState<AppRole>('agent');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});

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
    const newErrors: { email?: string; password?: string; fullName?: string } = {};
    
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

    if (isSignUp && !fullName.trim()) {
      newErrors.fullName = 'Nom complet requis';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password, fullName, isSignUp]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    const cleanEmail = sanitizeString(email).toLowerCase();

    try {
      if (isSignUp) {
        // Sign up flow with selected role
        const { error } = await signUp(cleanEmail, password, fullName.trim(), selectedRole);
        
        if (error) {
          if (error.message.includes('already registered')) {
            toast.error('Cet email est déjà utilisé');
          } else {
            toast.error(error.message || 'Erreur lors de la création du compte');
          }
        } else {
          toast.success('Compte créé avec succès!');
          // Redirect will happen via useEffect when profile loads
        }
      } else {
        // Sign in flow
        const { error } = await signIn(cleanEmail, password);
        
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('Email ou mot de passe incorrect');
          } else {
            toast.error(error.message || 'Erreur de connexion');
          }
        } else {
          toast.success('Connexion réussie!');
          // Redirect will happen via useEffect when profile loads
        }
      }
    } catch (err) {
      toast.error('Une erreur inattendue est survenue');
    } finally {
      setLoading(false);
    }
  }, [email, password, fullName, selectedRole, isSignUp, navigate, validateForm, signIn, signUp]);

  // Mise à jour des champs avec nettoyage d'erreurs
  const handleEmailChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
  }, [errors.email]);

  const handlePasswordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
  }, [errors.password]);

  const handleFullNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setFullName(e.target.value);
    if (errors.fullName) setErrors(prev => ({ ...prev, fullName: undefined }));
  }, [errors.fullName]);

  const toggleMode = useCallback(() => {
    setIsSignUp(prev => !prev);
    setErrors({});
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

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
              {isSignUp ? 'Créer un compte' : 'Solution de gestion des rondes de sécurité'}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isSignUp && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Nom complet</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="Jean Dupont"
                    value={fullName}
                    onChange={handleFullNameChange}
                    autoComplete="name"
                    aria-invalid={!!errors.fullName}
                    aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                    className={errors.fullName ? 'border-destructive' : ''}
                  />
                  {errors.fullName && (
                    <p id="fullName-error" className="text-xs text-destructive">{errors.fullName}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="role">Rôle</Label>
                  <Select value={selectedRole} onValueChange={(value: AppRole) => setSelectedRole(value)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sélectionner un rôle" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="agent">Agent de sécurité</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="controller">Contrôleur</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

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
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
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
              className="w-full btn-premium shadow-glow-primary h-10 text-sm font-semibold"
              disabled={loading}
            >
              {isSignUp ? (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  {loading ? 'Création...' : 'Créer un compte'}
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 mr-2" />
                  {loading ? 'Connexion...' : 'Se connecter'}
                </>
              )}
            </Button>

            <div className="text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={toggleMode}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                {isSignUp ? 'Déjà un compte ? Se connecter' : "Pas de compte ? S'inscrire"}
              </Button>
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
