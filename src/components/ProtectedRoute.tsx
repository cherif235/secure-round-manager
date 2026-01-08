/**
 * Composant de protection des routes.
 * Redirige vers /login si l'utilisateur n'est pas authentifié.
 * Affiche un écran de récupération si le profil ne charge pas (au lieu d'un écran blanc).
 */

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState, useMemo, memo } from 'react';
import logoKgs from '@/assets/logo-kgs.jpg';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('agent' | 'manager' | 'controller')[];
}

// Écran de chargement avec branding KGS - mémorisé pour éviter les re-renders
const LoadingScreen = memo(({ label = 'Chargement...' }: { label?: string }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary">
    <div className="flex flex-col items-center gap-6 animate-fade-in">
      <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-xl ring-4 ring-white/20 bg-white/10 backdrop-blur-sm p-2 animate-pulse">
        <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="text-white text-lg font-medium">{label}</div>
        <div className="w-32 h-1 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-white/80 rounded-full animate-loading-bar"
          />
        </div>
      </div>
    </div>
    <style>{`
      @keyframes loading-bar {
        0% { transform: translateX(-100%); }
        50% { transform: translateX(100%); }
        100% { transform: translateX(-100%); }
      }
      .animate-loading-bar {
        width: 50%;
        animation: loading-bar 1s ease-in-out infinite;
      }
    `}</style>
  </div>
));
LoadingScreen.displayName = 'LoadingScreen';

// Écran de récupération quand le profil ne charge pas
function RecoveryScreen() {
  const [retrying, setRetrying] = useState(false);
  const [autoRetryCount, setAutoRetryCount] = useState(0);

  // Tentative automatique de rechargement du profil
  useEffect(() => {
    if (autoRetryCount >= 2) return; // Max 2 tentatives auto

    const timer = setTimeout(async () => {
      setAutoRetryCount(prev => prev + 1);
      // Forcer un refresh de la session
      try {
        await supabase.auth.refreshSession();
        window.location.reload();
      } catch {
        // Ignore
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [autoRetryCount]);

  const handleRetry = () => {
    setRetrying(true);
    window.location.reload();
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut({ scope: 'global' });
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      window.location.href = '#/login';
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full shadow-xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl overflow-hidden">
            <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
          </div>
          <CardTitle>Chargement bloqué</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            La session est active mais le profil n'a pas pu être chargé. 
            {autoRetryCount < 2 && " Nouvelle tentative en cours..."}
          </p>
          <div className="grid gap-3">
            <Button onClick={handleRetry} disabled={retrying} className="w-full">
              {retrying ? 'Rechargement...' : 'Réessayer'}
            </Button>
            <Button variant="outline" onClick={handleLogout} className="w-full">
              Se déconnecter
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [showRecovery, setShowRecovery] = useState(false);

  // Précharger les données dès qu'on a un user valide (avant même le rendu)
  useEffect(() => {
    if (!user || !profile?.role) return;

    // Précharger les sites (utilisés partout)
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

    // Précharger les données spécifiques au rôle
    if (profile.role === 'manager') {
      queryClient.prefetchQuery({
        queryKey: ['manager-dashboard-data'],
        staleTime: 60 * 1000,
      });
    } else if (profile.role === 'agent') {
      queryClient.prefetchQuery({
        queryKey: ['active-shift', user.id],
        staleTime: 2 * 60 * 1000,
      });
    }
  }, [user, profile?.role, queryClient]);

  // Timeout: si on a un user mais pas de profil après 5 secondes, afficher l'écran de récupération
  useEffect(() => {
    if (!user) {
      setShowRecovery(false);
      return;
    }

    // Si on charge encore, pas de timeout
    if (loading) {
      setShowRecovery(false);
      return;
    }

    // Si on a un profil valide, pas besoin de récupération
    if (profile?.role) {
      setShowRecovery(false);
      return;
    }

    // User existe mais pas de profil/role => attendre puis montrer récupération
    const timeoutId = window.setTimeout(() => {
      setShowRecovery(true);
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [user, profile, loading]);

  // Calcul de la redirection par rôle
  const roleRedirectPath = useMemo(() => {
    if (!profile?.role) return '/dashboard';
    return profile.role === 'manager'
      ? '/manager'
      : profile.role === 'controller'
        ? '/controller'
        : '/dashboard';
  }, [profile?.role]);

  // Afficher loading pendant le chargement initial
  if (loading) {
    return <LoadingScreen />;
  }

  // Pas d'utilisateur => redirection login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Utilisateur mais pas de profil
  if (!profile || !profile.role) {
    // Si on attend depuis trop longtemps, montrer l'écran de récupération
    if (showRecovery) {
      return <RecoveryScreen />;
    }
    // Sinon, continuer à afficher le chargement
    return <LoadingScreen label="Initialisation..." />;
  }

  // Vérification des rôles autorisés
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to={roleRedirectPath} replace />;
  }

  return <>{children}</>;
}
