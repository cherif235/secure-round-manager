/**
 * =============================================================================
 * HOOK D'AUTHENTIFICATION - useAuth
 * =============================================================================
 * 
 * Ce hook gère toute l'authentification de l'application KGS SecureRounds.
 * 
 * FONCTIONNALITÉS :
 * - Connexion (signIn) : Email + mot de passe
 * - Inscription (signUp) : Création de compte avec rôle
 * - Déconnexion (signOut) : Suppression de la session
 * - Récupération du profil utilisateur et de son rôle
 * 
 * SÉCURITÉ :
 * - Timeout de 8 secondes pour éviter les blocages infinis
 * - Gestion des erreurs réseau
 * - Nettoyage automatique du localStorage à la déconnexion
 * 
 * UTILISATION :
 * ```tsx
 * const { user, profile, loading, signIn, signOut } = useAuth();
 * 
 * // Vérifier si l'utilisateur est connecté
 * if (user && profile?.role === 'agent') {
 *   // L'utilisateur est un agent connecté
 * }
 * ```
 * 
 * @author KGS Sécurité
 * @version 1.0.0
 * =============================================================================
 */

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { storage } from '@/lib/storage';

// =============================================================================
// TYPES ET INTERFACES
// =============================================================================

/**
 * Rôles disponibles dans l'application.
 * - agent : Agent de sécurité sur le terrain
 * - manager : Responsable/administrateur
 * - controller : Contrôleur terrain
 */
type AppRole = 'agent' | 'manager' | 'controller';

/**
 * Profil utilisateur récupéré depuis la base de données.
 */
interface UserProfile {
  id: string;           // Identifiant unique (UUID)
  full_name: string;    // Nom complet de l'utilisateur
  role: AppRole | null; // Rôle de l'utilisateur
}

/**
 * Interface du contexte d'authentification.
 * Contient toutes les données et fonctions disponibles.
 */
interface AuthContextType {
  user: User | null;              // Utilisateur Supabase (contient email, id, etc.)
  session: Session | null;        // Session active (contient le token JWT)
  profile: UserProfile | null;    // Profil utilisateur (nom, rôle)
  loading: boolean;               // Indicateur de chargement
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

// Création du contexte React
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// =============================================================================
// CONSTANTES DE CONFIGURATION
// =============================================================================

/**
 * Timeout maximum pour la récupération du profil (en millisecondes).
 * Évite les écrans blancs en cas de réseau lent.
 */
const PROFILE_FETCH_TIMEOUT = 8000;

// =============================================================================
// FONCTIONS UTILITAIRES
// =============================================================================

/**
 * Enveloppe une Promise avec un timeout.
 * Si la Promise ne se résout pas dans le délai, une erreur est levée.
 * 
 * @param promise - La Promise à exécuter
 * @param ms - Le délai maximum en millisecondes
 * @returns La valeur résolue ou une erreur TIMEOUT
 */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('TIMEOUT')), ms)
    ),
  ]);
}

// =============================================================================
// PROVIDER D'AUTHENTIFICATION
// =============================================================================

/**
 * Provider qui englobe l'application et fournit le contexte d'authentification.
 * Doit être placé au niveau le plus haut de l'arbre de composants.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // État local
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * Récupère le profil utilisateur depuis la base de données.
   * Effectue deux requêtes en parallèle :
   * 1. Table 'profiles' : nom complet
   * 2. Table 'user_roles' : rôle de l'utilisateur
   */
  const fetchProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      // Requêtes parallèles pour optimiser les performances
      const fetchWork = Promise.all([
        supabase.from('profiles').select('id, full_name').eq('id', userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      ]);

      // Appliquer le timeout de sécurité
      const [profileResult, roleResult] = await withTimeout(fetchWork, PROFILE_FETCH_TIMEOUT);

      // Gestion des erreurs
      if (profileResult.error) {
        console.error('[Auth] Erreur récupération profil:', profileResult.error);
        return null;
      }

      if (!profileResult.data) {
        console.warn('[Auth] Aucun profil trouvé pour:', userId);
        return null;
      }

      // Retourner le profil complet
      return {
        id: profileResult.data.id,
        full_name: profileResult.data.full_name,
        role: (roleResult.data?.role as AppRole) ?? null,
      };
    } catch (error) {
      console.error('[Auth] Échec fetchProfile:', error);
      return null;
    }
  }, []);

  /**
   * Met à jour l'état de session de manière synchrone.
   * Appelé à chaque changement d'état d'authentification.
   */
  const applySession = useCallback((s: Session | null) => {
    setSession(s);
    setUser(s?.user ?? null);
    if (!s?.user) {
      setProfile(null);
    }
  }, []);

  /**
   * Effet d'initialisation.
   * - Configure le listener d'événements d'authentification
   * - Vérifie s'il existe une session au démarrage
   */
  useEffect(() => {
    let mounted = true;

    // 1. Écouter les changements d'état d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;

      console.log('[Auth] Événement:', event);
      applySession(newSession);

      // Déconnexion : arrêter le chargement
      if (event === 'SIGNED_OUT') {
        setLoading(false);
        return;
      }

      // Connexion ou rafraîchissement : charger le profil
      if (newSession?.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED')) {
        setLoading(true);
        
        // setTimeout(0) évite un deadlock avec Supabase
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

    // 2. Vérifier la session existante au démarrage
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
        console.error('[Auth] Erreur initialisation:', error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    // Nettoyage à la destruction du composant
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applySession, fetchProfile]);

  /**
   * Synchronise l'utilisateur avec le localStorage.
   * Permet de garder les données en mode hors-ligne.
   */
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

  /**
   * Connecte un utilisateur avec email et mot de passe.
   * 
   * @param email - Adresse email
   * @param password - Mot de passe
   * @returns Objet avec erreur potentielle
   */
  const signIn = useCallback(async (email: string, password: string) => {
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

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

  /**
   * Inscrit un nouvel utilisateur.
   * Crée également son profil et son rôle dans la base de données.
   * 
   * @param email - Adresse email
   * @param password - Mot de passe
   * @param fullName - Nom complet
   * @param role - Rôle attribué
   * @returns Objet avec erreur potentielle
   */
  const signUp = useCallback(async (email: string, password: string, fullName: string, role: AppRole) => {
    const redirectUrl = `${window.location.origin}/`;

    // Créer le compte utilisateur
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

    // Créer le profil et le rôle
    if (data.user) {
      const userId = data.user.id;

      // Insérer le profil
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({ id: userId, full_name: fullName });

      if (profileError) {
        console.error('Erreur création profil:', profileError);
        return { error: new Error('Erreur lors de la création du profil.') };
      }

      // Insérer le rôle
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert({ user_id: userId, role });

      if (roleError) {
        console.error('Erreur attribution rôle:', roleError);
        return { error: new Error('Erreur lors de la création du compte.') };
      }
    }

    return { error: null };
  }, []);

  /**
   * Déconnecte l'utilisateur.
   * Nettoie le localStorage et la session Supabase.
   */
  const signOut = useCallback(async () => {
    // Nettoyer le stockage local
    storage.setCurrentUser(null);
    storage.setCurrentShift(null);

    // Réinitialiser l'état
    setUser(null);
    setSession(null);
    setProfile(null);

    // Déconnecter de Supabase (global = tous les appareils)
    await supabase.auth.signOut({ scope: 'global' });
  }, []);

  // Fournir le contexte à tous les composants enfants
  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

// =============================================================================
// HOOK D'UTILISATION
// =============================================================================

/**
 * Hook pour accéder au contexte d'authentification.
 * Doit être utilisé dans un composant enfant de AuthProvider.
 * 
 * @returns Le contexte d'authentification complet
 * @throws Error si utilisé hors du AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
}
