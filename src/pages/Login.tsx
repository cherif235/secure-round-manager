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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary p-4 animate-fade-in relative overflow-hidden">
      {/* Logo en fond flou */}
      <div className="absolute inset-0 flex items-center justify-center opacity-50">
        <img
          src={logoKgs}
          alt="KGS Background"
          className="w-full h-full object-cover blur-sm"
        />
      </div>
      
      <Card className="w-full max-w-md shadow-2xl border-primary/20 relative z-10">
        <CardHeader className="space-y-3 text-center pb-8">
          <div className="flex justify-center mb-4">
            <div className="w-32 h-32 rounded-full overflow-hidden shadow-2xl ring-4 ring-primary/40 bg-white p-2">
              <img src={logoKgs} alt="KGS Logo" className="w-full h-full object-contain" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
            KGS
          </CardTitle>
          <CardDescription className="text-base">Gestion des rondes de sécurité</CardDescription>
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
