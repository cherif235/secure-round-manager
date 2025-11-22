import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, Shield } from 'lucide-react';
import { storage } from '@/lib/storage';
import { mockUser, mockManager } from '@/lib/mockData';
import { toast } from 'sonner';
import logoKgs from '@/assets/logo-kgs.jpg';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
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
      } else {
        toast.error('Email ou mot de passe incorrect');
      }
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary p-4 animate-fade-in relative overflow-hidden">
      {/* Logo en fond flou */}
      <div className="absolute inset-0 flex items-center justify-center opacity-50">
        <img
          src={logoKgs}
          alt="KGS Background"
          className="w-full h-full object-cover blur-sm"
        />
      </div>
      
        <Card className="w-full max-w-md glass-effect-strong shadow-2xl border-primary/30 relative z-10 animate-scale-in backdrop-blur-3xl">
          <CardHeader className="space-y-4 text-center pb-8">
            <div className="flex justify-center mb-2">
              <div className="w-32 h-32 rounded-3xl overflow-hidden shadow-2xl ring-4 ring-primary/30 bg-gradient-to-br from-card to-card/90 p-3 animate-float">
                <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
              </div>
            </div>
            <div className="space-y-2">
              <CardTitle className="text-4xl font-display font-bold gradient-text">
                KGS
              </CardTitle>
              <CardDescription className="text-base text-muted-foreground">
                Gestion des rondes de sécurité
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
            
            <Button type="submit" className="w-full btn-premium shadow-glow-primary h-12 text-base" size="lg" disabled={loading}>
              <Lock className="w-5 h-5 mr-2" />
              {loading ? 'Connexion en cours...' : 'Se connecter'}
            </Button>

            <div className="mt-6 p-5 glass-effect rounded-xl space-y-3 text-sm border border-primary/10">
              <p className="font-semibold text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                Comptes de démonstration
              </p>
              <div className="space-y-2 text-muted-foreground pl-6">
                <p className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse-glow" />
                  <span className="font-medium">Agent:</span> agent@security.com / agent123
                </p>
                <p className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse-glow" />
                  <span className="font-medium">Manager:</span> manager@security.com / manager123
                </p>
              </div>
            </div>

            <div className="text-center">
              <Button 
                type="button"
                variant="outline" 
                size="sm"
                onClick={() => window.location.href = '/documentation'}
                className="gap-2 hover:bg-primary/10 hover:border-primary/50"
              >
                📄 Consulter la documentation complète
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
