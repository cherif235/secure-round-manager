/**
 * Composant de protection des routes.
 * Redirige vers /login si l'utilisateur n'est pas authentifié.
 * Attend que le profil soit chargé avant d'afficher le contenu.
 */

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useEffect, useState } from 'react';
import logoKgs from '@/assets/logo-kgs.jpg';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('agent' | 'manager' | 'controller')[];
}

// Loading component with KGS branding
function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary via-primary-dark to-secondary">
      <div className="flex flex-col items-center gap-6 animate-fade-in">
        <div className="w-20 h-20 rounded-2xl overflow-hidden shadow-xl ring-4 ring-white/20 bg-white/10 backdrop-blur-sm p-2 animate-pulse">
          <img src={logoKgs} alt="KGS" className="w-full h-full object-contain" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="text-white text-lg font-medium">Chargement...</div>
          <div className="w-32 h-1 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white/80 rounded-full animate-[loading_1s_ease-in-out_infinite]" 
                 style={{ width: '50%', animation: 'loading 1s ease-in-out infinite' }} />
          </div>
        </div>
      </div>
      <style>{`
        @keyframes loading {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
      `}</style>
    </div>
  );
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const [waitingTooLong, setWaitingTooLong] = useState(false);

  // Timeout de sécurité : si on attend trop longtemps le profil, forcer le reload
  useEffect(() => {
    let timeoutId: NodeJS.Timeout | null = null;
    
    // Si on a un user mais pas de profil et qu'on n'est plus en loading,
    // c'est qu'il y a eu un problème - attendre un peu puis forcer reload
    if (user && !profile && !loading) {
      timeoutId = setTimeout(() => {
        console.warn('[ProtectedRoute] Profile not loaded after timeout, reloading...');
        setWaitingTooLong(true);
        // Forcer un rechargement de la page pour récupérer le profil
        window.location.reload();
      }, 3000);
    }
    
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [user, profile, loading]);

  // Show loading while auth state is being determined
  if (loading) {
    return <LoadingScreen />;
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Wait for profile to be loaded before showing content
  // This prevents the blank screen issue
  if (!profile || !profile.role) {
    // Si on attend trop longtemps, le useEffect ci-dessus forcera un reload
    return <LoadingScreen />;
  }

  // Check role if specified
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    // Redirect to appropriate dashboard based on role
    const redirectPath = profile.role === 'manager' 
      ? '/manager' 
      : profile.role === 'controller' 
        ? '/controller' 
        : '/dashboard';
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
}
