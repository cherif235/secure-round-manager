import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock } from 'lucide-react';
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-success/5 to-accent/10 p-4 animate-fade-in">
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <Card className="w-full max-w-md shadow-2xl border-primary/20 animate-scale-in relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-success/5 pointer-events-none"></div>
        <CardHeader className="text-center space-y-6 relative">
          <div className="mx-auto w-32 h-32 rounded-full overflow-hidden shadow-lg ring-4 ring-primary/20 animate-scale-in hover-scale">
            <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-cover" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-success bg-clip-text text-transparent">
              KGS Security
            </CardTitle>
            <CardDescription className="text-base">Gestion des rondes de sécurité</CardDescription>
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
            
            <Button type="submit" className="w-full shadow-lg hover-scale" disabled={loading}>
              <Lock className="w-4 h-4 mr-2" />
              {loading ? 'Connexion...' : 'Se connecter'}
            </Button>

            <div className="mt-6 p-4 bg-muted rounded-lg space-y-2 text-sm">
              <p className="font-semibold text-foreground">Comptes de démo:</p>
              <div className="space-y-1 text-muted-foreground">
                <p>👮 Agent: agent@security.com / agent123</p>
                <p>👔 Manager: manager@security.com / manager123</p>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
