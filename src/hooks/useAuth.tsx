/**
 * Hook d'authentification avec Supabase.
 * Gère la session utilisateur, les rôles et la redirection.
 */

import { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from 'react';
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
  
  // Track if we're currently fetching profile to avoid race conditions
  const fetchingProfileRef = useRef<string | null>(null);

  // Fetch user profile and role - PARALLEL for speed
  const fetchProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    // Prevent duplicate fetches for the same user
    if (fetchingProfileRef.current === userId) {
      return null;
    }
    fetchingProfileRef.current = userId;
    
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
        fetchingProfileRef.current = null;
        return null;
      }

      if (roleResult.error) {
        console.error('Error fetching role:', roleResult.error);
      }

      fetchingProfileRef.current = null;
      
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
      fetchingProfileRef.current = null;
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        if (!mounted) return;
        
        setSession(newSession);
        setUser(newSession?.user ?? null);
        
        if (newSession?.user) {
          // Keep loading true until profile is fetched
          // Use setTimeout to prevent Supabase deadlock
          setTimeout(async () => {
            if (!mounted) return;
            const fetchedProfile = await fetchProfile(newSession.user.id);
            if (mounted && fetchedProfile) {
              setProfile(fetchedProfile);
            }
            if (mounted) {
              setLoading(false);
            }
          }, 0);
        } else {
          setProfile(null);
          setLoading(false);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(async ({ data: { session: existingSession } }) => {
      if (!mounted) return;
      
      setSession(existingSession);
      setUser(existingSession?.user ?? null);
      
      if (existingSession?.user) {
        const fetchedProfile = await fetchProfile(existingSession.user.id);
        if (mounted && fetchedProfile) {
          setProfile(fetchedProfile);
        }
      }
      
      if (mounted) {
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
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
    // Set loading to true when sign in starts
    setLoading(true);
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    // If there's an error, stop loading
    if (error) {
      setLoading(false);
    }
    // Otherwise, loading will be set to false after profile is fetched in onAuthStateChange
    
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
