/**
 * =============================================================================
 * HOOK DE GESTION DES SHIFTS (VACATIONS) - useShift
 * =============================================================================
 * 
 * Ce hook gère tout le cycle de vie d'un shift (vacation) de sécurité :
 * - Démarrage/fin de shift
 * - Création/fin de rondes
 * - Validation des checkpoints
 * - Signalement des incidents
 * 
 * ARCHITECTURE :
 * - Utilise React Query pour le cache et la synchronisation
 * - Toutes les données sont persistées dans Supabase
 * - Support du mode hors-ligne via localStorage
 * 
 * UTILISATION :
 * ```tsx
 * const {
 *   activeShift,        // Shift en cours
 *   activeRound,        // Ronde en cours
 *   startShift,         // Démarrer un shift
 *   startRound,         // Démarrer une ronde
 *   validateCheckpoint, // Valider un checkpoint
 *   reportIncident,     // Signaler un incident
 *   endShift,           // Terminer le shift
 * } = useShift(userId);
 * ```
 * 
 * @author KGS Sécurité
 * @version 1.0.0
 * =============================================================================
 */

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import type { Site } from '@/types/security';

// =============================================================================
// TYPES ET INTERFACES
// =============================================================================

/**
 * Données d'un shift (vacation de sécurité).
 */
export interface ShiftData {
  id: string;              // Identifiant unique
  agent_id: string;        // ID de l'agent
  site_id: string;         // ID du site
  date: string;            // Date du shift (YYYY-MM-DD)
  start_time: string;      // Heure de début (ISO 8601)
  end_time: string | null; // Heure de fin (null si en cours)
  status: string;          // Statut : 'in-progress' | 'completed'
  signature: string | null;// Signature de fin (base64)
}

/**
 * Données d'une ronde de surveillance.
 */
export interface RoundData {
  id: string;              // Identifiant unique
  shift_id: string;        // ID du shift parent
  start_time: string;      // Heure de début
  end_time: string | null; // Heure de fin (null si en cours)
  status: string;          // Statut : 'in-progress' | 'completed'
}

/**
 * Données de validation d'un checkpoint.
 */
export interface CheckpointValidationData {
  id: string;                  // Identifiant unique
  round_id: string;            // ID de la ronde
  checkpoint_id: string;       // ID du checkpoint
  status: string;              // Statut : 'pending' | 'completed' | 'skipped'
  notes: string | null;        // Notes de l'agent
  photo: string | null;        // Photo (base64)
  validated_at: string | null; // Date/heure de validation
  distance: number | null;     // Distance GPS au checkpoint
}

/**
 * Données d'un incident signalé.
 */
export interface IncidentData {
  id: string;                  // Identifiant unique
  round_id: string;            // ID de la ronde
  description: string;         // Description de l'incident
  severity: string;            // Gravité : 'low' | 'medium' | 'high' | 'critical'
  actions: string | null;      // Actions correctives prises
  photos: string[] | null;     // Photos de l'incident
  timestamp: string;           // Date/heure de l'incident
  location_lat: number | null; // Latitude GPS
  location_lng: number | null; // Longitude GPS
}

// =============================================================================
// HOOK PRINCIPAL
// =============================================================================

/**
 * Hook de gestion des shifts.
 * 
 * @param userId - ID de l'utilisateur connecté
 * @returns Toutes les données et fonctions de gestion du shift
 */
export function useShift(userId?: string) {
  const queryClient = useQueryClient();
  const [isOnline] = useState(() => navigator.onLine);

  // ===========================================================================
  // REQUÊTES DE LECTURE (QUERIES)
  // ===========================================================================

  /**
   * Récupère le shift actif de l'utilisateur.
   * Un seul shift peut être actif à la fois par agent.
   */
  const { data: activeShift, isLoading: shiftLoading } = useQuery({
    queryKey: ['active-shift', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data, error } = await supabase
        .from('shifts')
        .select('*')
        .eq('agent_id', userId)
        .eq('status', 'in-progress')
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId && isOnline,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  /**
   * Récupère toutes les rondes du shift actif.
   */
  const { data: rounds = [], isLoading: roundsLoading } = useQuery({
    queryKey: ['shift-rounds', activeShift?.id],
    queryFn: async () => {
      if (!activeShift?.id) return [];
      
      const { data, error } = await supabase
        .from('rounds')
        .select('*')
        .eq('shift_id', activeShift.id)
        .order('start_time', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!activeShift?.id,
    staleTime: 30 * 1000, // 30 secondes
  });

  // Trouver la ronde active (status = 'in-progress')
  const activeRound = rounds.find(r => r.status === 'in-progress') || null;

  /**
   * Récupère les validations de checkpoints ET les incidents de la ronde active.
   * Les deux requêtes sont exécutées en parallèle pour optimiser les performances.
   */
  const { data: roundData } = useQuery({
    queryKey: ['round-data', activeRound?.id],
    queryFn: async () => {
      if (!activeRound?.id) return { validations: [], incidents: [] };
      
      // Requêtes parallèles
      const [validationsResult, incidentsResult] = await Promise.all([
        supabase
          .from('checkpoint_validations')
          .select('*')
          .eq('round_id', activeRound.id),
        supabase
          .from('incidents')
          .select('*')
          .eq('round_id', activeRound.id)
      ]);
      
      if (validationsResult.error) throw validationsResult.error;
      if (incidentsResult.error) throw incidentsResult.error;
      
      return {
        validations: validationsResult.data || [],
        incidents: incidentsResult.data || []
      };
    },
    enabled: !!activeRound?.id,
    staleTime: 15 * 1000, // Cache valide 15 secondes
  });

  const checkpointValidations = roundData?.validations || [];
  const incidents = roundData?.incidents || [];

  // ===========================================================================
  // MUTATIONS (ÉCRITURE)
  // ===========================================================================

  /**
   * Mutation : Créer un nouveau shift.
   */
  const createShiftMutation = useMutation({
    mutationFn: async ({ agentId, siteId }: { agentId: string; siteId: string }) => {
      const { data, error } = await supabase
        .from('shifts')
        .insert({
          agent_id: agentId,
          site_id: siteId,
          status: 'in-progress',
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalider le cache pour forcer un rechargement
      queryClient.invalidateQueries({ queryKey: ['active-shift'] });
    },
  });

  /**
   * Mutation : Créer une nouvelle ronde.
   * Crée automatiquement les validations de checkpoints en statut 'pending'.
   */
  const createRoundMutation = useMutation({
    mutationFn: async ({ shiftId, checkpoints }: { shiftId: string; checkpoints: { id: string }[] }) => {
      // 1. Créer la ronde
      const { data: round, error: roundError } = await supabase
        .from('rounds')
        .insert({
          shift_id: shiftId,
          status: 'in-progress',
        })
        .select()
        .single();
      
      if (roundError) throw roundError;

      // 2. Récupérer les checkpoints si la liste est vide
      let checkpointIds = checkpoints.map(c => c.id).filter(Boolean);
      if (checkpointIds.length === 0) {
        // Fallback : récupérer les checkpoints du site depuis la BDD
        const { data: shiftRow, error: shiftError } = await supabase
          .from('shifts')
          .select('site_id')
          .eq('id', shiftId)
          .maybeSingle();

        if (shiftError) throw shiftError;

        if (shiftRow?.site_id) {
          const { data: cps, error: cpsError } = await supabase
            .from('checkpoints')
            .select('id')
            .eq('site_id', shiftRow.site_id)
            .order('order', { ascending: true });

          if (cpsError) throw cpsError;
          checkpointIds = (cps || []).map(c => c.id);
        }
      }

      // 3. Créer les validations de checkpoints (toutes en 'pending')
      const validations = checkpointIds.map((checkpointId) => ({
        round_id: round.id,
        checkpoint_id: checkpointId,
        status: 'pending',
      }));

      if (validations.length > 0) {
        const { error: validationsError } = await supabase
          .from('checkpoint_validations')
          .insert(validations);
        
        if (validationsError) throw validationsError;
      }

      return round;
    },
    onSuccess: (round) => {
      // Mise à jour optimiste du cache (évite le "double clic")
      queryClient.setQueryData(['shift-rounds', round.shift_id], (old: any) => {
        const arr = Array.isArray(old) ? old : [];
        if (arr.some((r: any) => r?.id === round.id)) return arr;
        return [...arr, round];
      });

      // Invalider les caches concernés
      queryClient.invalidateQueries({ queryKey: ['shift-rounds', round.shift_id] });
      queryClient.invalidateQueries({ queryKey: ['round-validations'] });
      queryClient.invalidateQueries({ queryKey: ['checkpoint-validations', round.id] });
      queryClient.invalidateQueries({ queryKey: ['checkpoints-with-validations'] });
    },
  });

  /**
   * Mutation : Terminer la ronde active.
   */
  const endRoundMutation = useMutation({
    mutationFn: async (roundId: string) => {
      const { data, error } = await supabase
        .from('rounds')
        .update({
          status: 'completed',
          end_time: new Date().toISOString(),
        })
        .eq('id', roundId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shift-rounds'] });
    },
  });

  /**
   * Mutation : Annuler la ronde active.
   * Supprime toutes les validations et incidents associés.
   * Peut aussi annuler le shift complet si demandé.
   */
  const cancelRoundMutation = useMutation({
    mutationFn: async ({ roundId, cancelShift, shiftId }: { roundId: string; cancelShift?: boolean; shiftId?: string }) => {
      // Supprimer les validations de checkpoints
      const { error: validationsError } = await supabase
        .from('checkpoint_validations')
        .delete()
        .eq('round_id', roundId);
      
      if (validationsError) throw validationsError;

      // Supprimer les incidents de la ronde
      const { error: incidentsError } = await supabase
        .from('incidents')
        .delete()
        .eq('round_id', roundId);
      
      if (incidentsError) throw incidentsError;

      // Supprimer la ronde
      const { error: roundError } = await supabase
        .from('rounds')
        .delete()
        .eq('id', roundId);
      
      if (roundError) throw roundError;

      // Si on veut annuler le shift (pour changer de site)
      if (cancelShift && shiftId) {
        // Supprimer toutes les autres rondes du shift
        const { data: otherRounds } = await supabase
          .from('rounds')
          .select('id')
          .eq('shift_id', shiftId);
        
        if (otherRounds && otherRounds.length > 0) {
          for (const r of otherRounds) {
            await supabase.from('checkpoint_validations').delete().eq('round_id', r.id);
            await supabase.from('incidents').delete().eq('round_id', r.id);
            await supabase.from('rounds').delete().eq('id', r.id);
          }
        }

        // Supprimer le shift
        const { error: shiftError } = await supabase
          .from('shifts')
          .delete()
          .eq('id', shiftId);
        
        if (shiftError) throw shiftError;
      }

      return { cancelledShift: cancelShift };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['shift-rounds'] });
      queryClient.invalidateQueries({ queryKey: ['round-data'] });
      if (result?.cancelledShift) {
        queryClient.invalidateQueries({ queryKey: ['active-shift'] });
        storage.setCurrentShift(null);
      }
    },
  });

  /**
   * Mutation : Valider un checkpoint.
   */
  const validateCheckpointMutation = useMutation({
    mutationFn: async ({
      validationId,
      photo,
      notes,
      distance,
    }: {
      validationId: string;
      photo?: string;
      notes?: string;
      distance?: number;
    }) => {
      const { data, error } = await supabase
        .from('checkpoint_validations')
        .update({
          status: 'completed',
          validated_at: new Date().toISOString(),
          photo: photo || null,
          notes: notes || null,
          distance: distance || null,
        })
        .eq('id', validationId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['round-data'] });
      queryClient.invalidateQueries({ queryKey: ['checkpoints-with-validations'] });
    },
  });

  /**
   * Mutation : Signaler un incident.
   */
  const reportIncidentMutation = useMutation({
    mutationFn: async ({
      roundId,
      description,
      severity,
      actions,
      photos,
      locationLat,
      locationLng,
    }: {
      roundId: string;
      description: string;
      severity: string;
      actions?: string;
      photos?: string[];
      locationLat?: number;
      locationLng?: number;
    }) => {
      const { data, error } = await supabase
        .from('incidents')
        .insert({
          round_id: roundId,
          description,
          severity,
          actions: actions || null,
          photos: photos || [],
          location_lat: locationLat || null,
          location_lng: locationLng || null,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['round-data'] });
    },
  });

  /**
   * Mutation : Terminer le shift.
   */
  const endShiftMutation = useMutation({
    mutationFn: async ({ shiftId, signature }: { shiftId: string; signature?: string }) => {
      const { data, error } = await supabase
        .from('shifts')
        .update({
          status: 'completed',
          end_time: new Date().toISOString(),
          signature: signature || null,
        })
        .eq('id', shiftId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-shift'] });
      storage.setCurrentShift(null);
    },
  });

  // ===========================================================================
  // FONCTIONS DE HAUT NIVEAU (AVEC GESTION D'ERREURS)
  // ===========================================================================

  /**
   * Démarre un nouveau shift pour l'agent sur le site sélectionné.
   */
  const startShift = useCallback(async (agentId: string, siteId: string) => {
    try {
      const shift = await createShiftMutation.mutateAsync({ agentId, siteId });
      return shift;
    } catch (error) {
      console.error('Erreur création shift:', error);
      toast.error('Impossible de démarrer le shift');
      return null;
    }
  }, [createShiftMutation]);

  /**
   * Démarre une nouvelle ronde dans le shift actif.
   */
  const startRound = useCallback(async (shiftId: string, checkpoints: { id: string }[]) => {
    try {
      const round = await createRoundMutation.mutateAsync({ shiftId, checkpoints });
      return round;
    } catch (error) {
      console.error('Erreur création ronde:', error);
      toast.error('Impossible de démarrer la ronde');
      return null;
    }
  }, [createRoundMutation]);

  /**
   * Termine la ronde active.
   */
  const endRound = useCallback(async (roundId: string) => {
    try {
      await endRoundMutation.mutateAsync(roundId);
      return true;
    } catch (error) {
      console.error('Erreur fin de ronde:', error);
      toast.error('Impossible de terminer la ronde');
      return false;
    }
  }, [endRoundMutation]);

  /**
   * Annule la ronde active et optionnellement le shift.
   */
  const cancelRound = useCallback(async (roundId: string, cancelShift?: boolean, shiftId?: string) => {
    try {
      await cancelRoundMutation.mutateAsync({ roundId, cancelShift, shiftId });
      return true;
    } catch (error) {
      console.error('Erreur annulation ronde:', error);
      toast.error('Impossible d\'annuler la ronde');
      return false;
    }
  }, [cancelRoundMutation]);

  /**
   * Valide un checkpoint avec photo et notes optionnelles.
   */
  const validateCheckpoint = useCallback(async (
    validationId: string,
    photo?: string,
    notes?: string,
    distance?: number
  ) => {
    try {
      await validateCheckpointMutation.mutateAsync({ validationId, photo, notes, distance });
      return true;
    } catch (error) {
      console.error('Erreur validation checkpoint:', error);
      toast.error('Impossible de valider le checkpoint');
      return false;
    }
  }, [validateCheckpointMutation]);

  /**
   * Signale un incident pendant la ronde.
   */
  const reportIncident = useCallback(async (
    roundId: string,
    description: string,
    severity: string,
    actions?: string,
    photos?: string[],
    locationLat?: number,
    locationLng?: number
  ) => {
    try {
      await reportIncidentMutation.mutateAsync({
        roundId,
        description,
        severity,
        actions,
        photos,
        locationLat,
        locationLng,
      });
      return true;
    } catch (error) {
      console.error('Erreur signalement incident:', error);
      toast.error('Impossible de signaler l\'incident');
      return false;
    }
  }, [reportIncidentMutation]);

  /**
   * Termine le shift avec signature optionnelle.
   */
  const endShift = useCallback(async (shiftId: string, signature?: string) => {
    try {
      await endShiftMutation.mutateAsync({ shiftId, signature });
      return true;
    } catch (error) {
      console.error('Erreur fin de shift:', error);
      toast.error('Impossible de terminer le shift');
      return false;
    }
  }, [endShiftMutation]);

  // ===========================================================================
  // RETOUR DU HOOK
  // ===========================================================================

  return {
    // Données
    activeShift,                                    // Shift en cours
    activeRound,                                    // Ronde en cours
    rounds,                                         // Toutes les rondes du shift
    checkpointValidations,                          // Validations de la ronde active
    incidents,                                      // Incidents de la ronde active
    
    // États de chargement
    isLoading: shiftLoading || roundsLoading,       // Chargement général
    isCreatingShift: createShiftMutation.isPending, // Création de shift en cours
    isCreatingRound: createRoundMutation.isPending, // Création de ronde en cours
    isEndingRound: endRoundMutation.isPending,      // Fin de ronde en cours
    isCancellingRound: cancelRoundMutation.isPending, // Annulation en cours
    isValidatingCheckpoint: validateCheckpointMutation.isPending, // Validation en cours
    isEndingShift: endShiftMutation.isPending,      // Fin de shift en cours
    isReportingIncident: reportIncidentMutation.isPending, // Signalement en cours
    
    // Fonctions
    startShift,           // Démarrer un shift
    startRound,           // Démarrer une ronde
    endRound,             // Terminer une ronde
    cancelRound,          // Annuler une ronde
    validateCheckpoint,   // Valider un checkpoint
    reportIncident,       // Signaler un incident
    endShift,             // Terminer le shift
  };
}
