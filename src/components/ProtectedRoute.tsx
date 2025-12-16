/**
 * Composant de protection des routes.
 * Redirige vers /login si l'utilisateur n'est pas authentifié.
 */

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('agent' | 'manager' | 'controller')[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role if specified
  if (allowedRoles) {
    // Tant que le rôle n'est pas chargé, éviter les redirections/flashs
    if (!profile?.role) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
        </div>
      );
    }

    if (!allowedRoles.includes(profile.role)) {
      // Redirect to appropriate dashboard based on role
      const redirectPath = profile.role === 'manager' 
        ? '/manager' 
        : profile.role === 'controller' 
          ? '/controller' 
          : '/dashboard';
      return <Navigate to={redirectPath} replace />;
    }
  }

  return <>{children}</>;
}
