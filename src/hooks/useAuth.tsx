/**
 * Hook d'authentification avec Supabase.
 * Gère la session utilisateur, les rôles et la redirection.
 */

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { storage } from '@/lib/storage';

type AppRole = 'agent' | 'manager' | 'controller';

interface UserProfile {
  id: string;
  full_name: string;
  role: AppRole | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch user profile and role - PARALLEL for speed
  const fetchProfile = useCallback(async (userId: string) => {
    try {
      // Fetch profile AND role in parallel
      const [profileResult, roleResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, full_name')
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .maybeSingle()
      ]);

      if (profileResult.error) {
        console.error('Error fetching profile:', profileResult.error);
        return null;
      }

      if (roleResult.error) {
        console.error('Error fetching role:', roleResult.error);
      }

      if (profileResult.data) {
        return {
          id: profileResult.data.id,
          full_name: profileResult.data.full_name,
          role: roleResult.data?.role as AppRole | null,
        };
      }
      return null;
    } catch (error) {
      console.error('Error in fetchProfile:', error);
      return null;
    }
  }, []);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer profile fetch with setTimeout to prevent deadlocks
        if (session?.user) {
          setTimeout(() => {
            fetchProfile(session.user.id).then(setProfile);
          }, 0);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        fetchProfile(session.user.id).then(setProfile);
      }
      
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  // Synchroniser l'utilisateur "local" (offline/localStorage) avec l'utilisateur authentifié
  // pour éviter les boucles de redirection entre /login et les dashboards.
  useEffect(() => {
    if (!user) {
      storage.setCurrentUser(null);
      return;
    }

    if (profile?.role) {
      storage.setCurrentUser({
        id: user.id,
        email: user.email ?? '',
        name: profile.full_name,
        role: profile.role,
      });
    }
  }, [user, profile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error as Error | null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string, role: AppRole) => {
    const redirectUrl = `${window.location.origin}/`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      return { error: error as Error };
    }

    // If signup successful and user exists, create their profile + role
    if (data.user) {
      const userId = data.user.id;

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          full_name: fullName,
        });

      if (profileError) {
        console.error('Error creating user profile:', profileError);
        return { error: new Error('Erreur lors de la création du profil. Veuillez réessayer.') };
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role,
        });

      if (roleError) {
        console.error('Error setting user role:', roleError);
        return { error: new Error('Erreur lors de la création du compte. Veuillez réessayer.') };
      }
    }

    return { error: null };
  }, []);

  const signOut = useCallback(async () => {
    // Nettoyer le localStorage KGS avant la déconnexion
    storage.setCurrentUser(null);
    storage.setCurrentShift(null);
    
    // Réinitialiser l'état local immédiatement
    setUser(null);
    setSession(null);
    setProfile(null);
    
    // Déconnecter de toutes les sessions (global scope)
    await supabase.auth.signOut({ scope: 'global' });
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
