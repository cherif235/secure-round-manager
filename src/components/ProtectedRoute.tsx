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

// Écran de chargement professionnel avec branding KGS
const LoadingScreen = memo(({ label = 'Chargement...' }: { label?: string }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
    {/* Effet de fond subtil */}
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-accent/10 rounded-full blur-3xl" />
    </div>
    
    <div className="relative flex flex-col items-center gap-5 animate-fade-in">
      {/* Logo compact et élégant */}
      <div className="relative">
        <div className="absolute inset-0 bg-primary/30 rounded-xl blur-xl scale-110" />
        <div className="relative w-14 h-14 rounded-xl overflow-hidden shadow-lg ring-2 ring-white/10 bg-white/5 backdrop-blur-sm p-1.5">
          <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
        </div>
      </div>
      
      {/* Texte et indicateur de chargement */}
      <div className="flex flex-col items-center gap-3">
        <p className="text-white/90 text-sm font-medium tracking-wide">{label}</p>
        
        {/* Barre de progression animée */}
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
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

  // Précharger les données spécifiques au rôle (sans toucher au cache des sites)
  useEffect(() => {
    if (!user || !profile?.role) return;

    // Précharger les données spécifiques au rôle uniquement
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
