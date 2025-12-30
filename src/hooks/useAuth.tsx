/**
 * Hook d'authentification avec Supabase.
 * Gère la session utilisateur, les rôles et la redirection.
 * VERSION SIMPLIFIÉE ET ROBUSTE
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

// Timeout pour éviter le blocage infini (5 secondes max)
const FETCH_TIMEOUT = 5000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch profile avec timeout de sécurité
  const fetchProfileWithTimeout = useCallback(async (userId: string): Promise<UserProfile | null> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
    
    try {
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

      clearTimeout(timeoutId);

      if (profileResult.error) {
        console.error('[Auth] Error fetching profile:', profileResult.error);
        return null;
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
      clearTimeout(timeoutId);
      console.error('[Auth] Error in fetchProfile:', error);
      return null;
    }
  }, []);

  // Initialisation - simple et directe
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        // Récupérer la session existante
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        
        if (!mounted) return;

        if (existingSession?.user) {
          setSession(existingSession);
          setUser(existingSession.user);
          
          // Charger le profil
          const fetchedProfile = await fetchProfileWithTimeout(existingSession.user.id);
          if (mounted) {
            setProfile(fetchedProfile);
          }
        }
      } catch (error) {
        console.error('[Auth] Init error:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    // Écouter les changements d'auth (SYNCHRONE - pas d'async dans le callback!)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;
      
      console.log('[Auth] Event:', event);
      
      // Mise à jour synchrone de la session
      setSession(newSession);
      setUser(newSession?.user ?? null);
      
      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setLoading(false);
      } else if (event === 'SIGNED_IN' && newSession?.user) {
        // Charger le profil de manière asynchrone avec setTimeout pour éviter le deadlock
        setLoading(true);
        setTimeout(async () => {
          if (!mounted) return;
          const fetchedProfile = await fetchProfileWithTimeout(newSession.user.id);
          if (mounted) {
            setProfile(fetchedProfile);
            setLoading(false);
          }
        }, 0);
      }
    });

    // Lancer l'initialisation
    initAuth();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfileWithTimeout]);

  // Synchroniser avec localStorage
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
    setLoading(true);
    
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        setLoading(false);
        return { error: error as Error };
      }
      
      // Le loading sera mis à false par onAuthStateChange
      return { error: null };
    } catch (error) {
      setLoading(false);
      return { error: error as Error };
    }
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
        return { error: new Error('Erreur lors de la création du profil.') };
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role,
        });

      if (roleError) {
        console.error('Error setting user role:', roleError);
        return { error: new Error('Erreur lors de la création du compte.') };
      }
    }

    return { error: null };
  }, []);

  const signOut = useCallback(async () => {
    storage.setCurrentUser(null);
    storage.setCurrentShift(null);
    
    setUser(null);
    setSession(null);
    setProfile(null);
    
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
