/**
 * Composant de gestion des utilisateurs.
 * Permet au manager de créer et supprimer des comptes agents et contrôleurs.
 */

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { UserPlus, Users, Shield, Eye, Trash2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { isValidEmail, isValidPassword, sanitizeString } from '@/lib/validation';

type UserRole = 'agent' | 'controller';

interface UserData {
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
  const [users, setUsers] = useState<UserData[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string; fullName?: string }>({});

  // Charger tous les utilisateurs (agents et contrôleurs)
  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      // Récupérer les rôles (seulement agents et controllers)
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['agent', 'controller']);

      if (rolesError) {
        console.error('Error loading roles:', rolesError);
        return;
      }

      if (!roles || roles.length === 0) {
        setUsers([]);
        return;
      }

      // Récupérer les profils correspondants
      const userIds = roles.map(r => r.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error loading profiles:', profilesError);
        return;
      }

      // Combiner les données
      const userData: UserData[] = roles.map(r => {
        const profile = profiles?.find(p => p.id === r.user_id);
        return {
          id: r.user_id,
          email: '', // Email non accessible via profiles
          fullName: profile?.full_name || 'Inconnu',
          role: r.role as UserRole
        };
      });

      setUsers(userData);
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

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
        
        // Reset form
        setEmail('');
        setPassword('');
        setFullName('');
        setRole('agent');
        setErrors({});
        
        // Recharger la liste
        loadUsers();
      }
    } catch (err) {
      console.error('Unexpected error:', err);
      toast.error('Une erreur inattendue est survenue');
    } finally {
      setLoading(false);
    }
  }, [email, password, fullName, role, validateForm, loadUsers]);

  const handleDeleteUser = useCallback(async (userId: string, userName: string) => {
    // Mise à jour optimiste immédiate (UX rapide)
    setUsers(prev => prev.filter(u => u.id !== userId));
    setDeletingUserId(userId);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error('Session expirée. Veuillez vous reconnecter.');
        loadUsers(); // Recharger en cas d'erreur
        return;
      }

      // Appel en arrière-plan
      supabase.functions.invoke('delete-user', {
        body: { userId }
      }).then(response => {
        if (response.error || response.data?.error) {
          console.error('Delete error:', response.error || response.data?.error);
          toast.error('Erreur lors de la suppression');
          loadUsers(); // Recharger la vraie liste
        } else {
          toast.success(`${userName} supprimé`);
        }
      }).catch(() => {
        toast.error('Erreur réseau');
        loadUsers();
      });
    } catch (err) {
      console.error('Unexpected error:', err);
      loadUsers();
    } finally {
      setDeletingUserId(null);
    }
  }, [loadUsers]);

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

  const agentCount = users.filter(u => u.role === 'agent').length;
  const controllerCount = users.filter(u => u.role === 'controller').length;

  return (
    <div className="space-y-6">
      {/* Formulaire de création */}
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

      {/* Liste des utilisateurs existants */}
      <Card className="glass-effect border-2 border-muted/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Utilisateurs ({users.length})
              </CardTitle>
              <CardDescription>
                {agentCount} agent{agentCount > 1 ? 's' : ''} • {controllerCount} contrôleur{controllerCount > 1 ? 's' : ''}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadUsers}
              disabled={loadingUsers}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loadingUsers ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loadingUsers ? (
            <div className="text-center py-8 text-muted-foreground">
              Chargement...
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Aucun agent ou contrôleur créé
            </div>
          ) : (
            <div className="space-y-2">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border hover:bg-muted/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {user.role === 'agent' ? (
                      <Users className="w-4 h-4 text-primary" />
                    ) : (
                      <Shield className="w-4 h-4 text-warning" />
                    )}
                    <div>
                      <p className="font-medium text-sm">{user.fullName}</p>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                        user.role === 'agent' 
                          ? 'bg-primary/10 text-primary' 
                          : 'bg-warning/10 text-warning'
                      }`}>
                        {user.role === 'agent' ? 'Agent' : 'Contrôleur'}
                      </span>
                    </div>
                  </div>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        disabled={deletingUserId === user.id}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
                        <AlertDialogDescription>
                          Êtes-vous sûr de vouloir supprimer <strong>{user.fullName}</strong> ?
                          Cette action est irréversible.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Annuler</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeleteUser(user.id, user.fullName)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Supprimer
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
