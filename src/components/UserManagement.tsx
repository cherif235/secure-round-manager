/**
 * Composant de gestion des utilisateurs.
 * Permet au manager de créer des comptes agents et contrôleurs.
 */

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Users, Shield, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { isValidEmail, isValidPassword, sanitizeString } from '@/lib/validation';

type UserRole = 'agent' | 'controller';

interface CreatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export const UserManagement = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('agent');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createdUsers, setCreatedUsers] = useState<CreatedUser[]>([]);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});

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

    if (!fullName.trim()) {
      newErrors.fullName = 'Nom complet requis';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [email, password, fullName]);

  const handleCreateUser = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    const cleanEmail = sanitizeString(email).toLowerCase();

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const response = await supabase.functions.invoke('create-user', {
        body: {
          email: cleanEmail,
          password,
          fullName: fullName.trim(),
          role
        }
      });

      if (response.error) {
        console.error('Edge function error:', response.error);
        toast.error(response.error.message || 'Erreur lors de la création du compte');
        return;
      }

      if (response.data?.error) {
        toast.error(response.data.error);
        return;
      }

      if (response.data?.success) {
        toast.success(`Compte ${role === 'agent' ? 'agent' : 'contrôleur'} créé avec succès!`);
        
        // Add to created users list
        setCreatedUsers(prev => [...prev, {
          id: response.data.user.id,
          email: cleanEmail,
          fullName: fullName.trim(),
          role
        }]);

        // Reset form
        setEmail('');
        setPassword('');
        setFullName('');
        setRole('agent');
        setErrors({});
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast.error('Une erreur inattendue est survenue');
    } finally {
      setLoading(false);
    }
  }, [email, password, fullName, role, validateForm]);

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

  return (
    <div className="space-y-6">
      <Card className="glass-effect border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Créer un nouveau compte
          </CardTitle>
          <CardDescription>
            Créez des comptes pour vos agents de sécurité et contrôleurs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Nom complet</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Jean Dupont"
                  value={fullName}
                  onChange={handleFullNameChange}
                  className={errors.fullName ? 'border-destructive' : ''}
                />
                {errors.fullName && (
                  <p className="text-xs text-destructive">{errors.fullName}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Rôle</Label>
                <Select value={role} onValueChange={(value: UserRole) => setRole(value)}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Sélectionner un rôle" />
                  </SelectTrigger>
                  <SelectContent className="bg-background border shadow-lg z-50">
                    <SelectItem value="agent">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        Agent de sécurité
                      </div>
                    </SelectItem>
                    <SelectItem value="controller">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-warning" />
                        Contrôleur
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="utilisateur@email.com"
                  value={email}
                  onChange={handleEmailChange}
                  className={errors.email ? 'border-destructive' : ''}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={handlePasswordChange}
                    className={errors.password ? 'border-destructive pr-10' : 'pr-10'}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password}</p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full sm:w-auto btn-premium"
              disabled={loading}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              {loading ? 'Création en cours...' : 'Créer le compte'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Liste des utilisateurs créés dans cette session */}
      {createdUsers.length > 0 && (
        <Card className="glass-effect border-2 border-success/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-success">
              <Users className="w-5 h-5" />
              Comptes créés ({createdUsers.length})
            </CardTitle>
            <CardDescription>
              Comptes créés pendant cette session. Communiquez les identifiants aux utilisateurs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {createdUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border"
                >
                  <div className="flex items-center gap-3">
                    {user.role === 'agent' ? (
                      <Users className="w-4 h-4 text-primary" />
                    ) : (
                      <Shield className="w-4 h-4 text-warning" />
                    )}
                    <div>
                      <p className="font-medium text-sm">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded ${
                    user.role === 'agent' 
                      ? 'bg-primary/10 text-primary' 
                      : 'bg-warning/10 text-warning'
                  }`}>
                    {user.role === 'agent' ? 'Agent' : 'Contrôleur'}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
