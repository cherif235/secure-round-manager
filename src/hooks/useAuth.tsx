/**
 * Hook d'authentification avec Supabase/Lovable Cloud.
 * VERSION ULTRA-ROBUSTE: Zéro écran blanc, timeout de sécurité.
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

// Timeout pour éviter le blocage infini
const PROFILE_FETCH_TIMEOUT = 8000;

// Helper: Promise avec timeout
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('TIMEOUT')), ms)
    ),
  ]);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch profile avec timeout de sécurité
  const fetchProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      const fetchWork = Promise.all([
        supabase.from('profiles').select('id, full_name').eq('id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      ]);

      const [profileResult, roleResult] = await withTimeout(fetchWork, PROFILE_FETCH_TIMEOUT);

      if (profileResult.error) {
        console.error('[Auth] Profile fetch error:', profileResult.error);
        return null;
      }

      if (!profileResult.data) {
        console.warn('[Auth] No profile data found for user:', userId);
        return null;
      }

      return {
        id: profileResult.data.id,
        full_name: profileResult.data.full_name,
        role: (roleResult.data?.role as AppRole) ?? null,
      };
    } catch (error) {
      console.error('[Auth] fetchProfile failed:', error);
      return null;
    }
  }, []);

  // Mise à jour synchrone de session/user
  const applySession = useCallback((s: Session | null) => {
    setSession(s);
    setUser(s?.user ?? null);
    if (!s?.user) {
      setProfile(null);
    }
  }, []);

  // Initialisation
  useEffect(() => {
    let mounted = true;

    // 1. Listener d'auth (SYNCHRONE, pas d'async dans le callback direct)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      console.log('[Auth] Event:', event);
      applySession(newSession);

      if (event === 'SIGNED_OUT') {
        setLoading(false);
        return;
      }

      // Pour SIGNED_IN, INITIAL_SESSION, TOKEN_REFRESHED: charger le profil
      if (newSession?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
        setLoading(true);
        // setTimeout(0) pour éviter le deadlock Supabase
        setTimeout(async () => {
          if (!mounted) return;
          const p = await fetchProfile(newSession.user.id);
          if (mounted) {
            setProfile(p);
            setLoading(false);
          }
        }, 0);
      }
    });

    // 2. Vérifier session existante au démarrage
    (async () => {
      try {
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        if (!mounted) return;

        applySession(existingSession);

        if (existingSession?.user) {
          const p = await fetchProfile(existingSession.user.id);
          if (mounted) {
            setProfile(p);
          }
        }
      } catch (error) {
        console.error('[Auth] Init error:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applySession, fetchProfile]);

  // Sync localStorage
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

  // SignIn
  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        setLoading(false);
        return { error: error as Error };
      }

      // Loading sera mis à false par onAuthStateChange
      return { error: null };
    } catch (error) {
      setLoading(false);
      return { error: error as Error };
    }
  }, []);

  // SignUp
  const signUp = useCallback(async (email: string, password: string, fullName: string, role: AppRole) => {
    const redirectUrl = `${window.location.origin}/`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName },
      },
    });

    if (error) {
      return { error: error as Error };
    }

    if (data.user) {
      const userId = data.user.id;

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ id: userId, full_name: fullName });

      if (profileError) {
        console.error('Error creating profile:', profileError);
        return { error: new Error('Erreur lors de la création du profil.') };
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role });

      if (roleError) {
        console.error('Error setting role:', roleError);
        return { error: new Error('Erreur lors de la création du compte.') };
      }
    }

    return { error: null };
  }, []);

  // SignOut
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
