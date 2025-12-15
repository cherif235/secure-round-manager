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
import logoKgs from '@/assets/logo-kgs.jpg';

const Login = memo(() => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      if (email === 'agent@security.com' && password === 'agent123') {
        storage.setCurrentUser(mockUser);
        toast.success('Connexion réussie!');
        navigate('/dashboard');
      } else if (email === 'manager@security.com' && password === 'manager123') {
        storage.setCurrentUser(mockManager);
        toast.success('Connexion réussie!');
        navigate('/manager');
      } else if (email === 'controleur@security.com' && password === 'ctrl123') {
        storage.setCurrentUser(mockController);
        toast.success('Connexion réussie!');
        navigate('/controller');
      } else {
        toast.error('Email ou mot de passe incorrect');
      }
      setLoading(false);
    }, 1000);
  }, [email, password, navigate]);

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
      
      {/* Logo en fond flou */}
      <div className="absolute inset-0 flex items-center justify-center opacity-30">
        <img
          src={logoKgs}
          alt="KGS Background"
          className="w-full h-full object-cover blur-md"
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
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="agent@security.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            
            <Button
              type="submit"
              className="w-full sm:w-auto mx-auto btn-premium shadow-glow-primary h-10 text-sm font-semibold px-6 sm:px-8"
              disabled={loading}
            >
              <Lock className="w-4 h-4 mr-2" />
              {loading ? 'Connexion...' : 'Se connecter'}
            </Button>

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
