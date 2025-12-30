/**
 * Hook pour gérer les shifts avec persistance Supabase.
 * Supporte le mode offline avec synchronisation localStorage.
 */

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { storage } from '@/lib/storage';
import { toast } from 'sonner';
import type { Site } from '@/types/security';

export interface ShiftData {
  id: string;
  agent_id: string;
  site_id: string;
  date: string;
  start_time: string;
  end_time: string | null;
  status: string;
  signature: string | null;
}

export interface RoundData {
  id: string;
  shift_id: string;
  start_time: string;
  end_time: string | null;
  status: string;
}

export interface CheckpointValidationData {
  id: string;
  round_id: string;
  checkpoint_id: string;
  status: string;
  notes: string | null;
  photo: string | null;
  validated_at: string | null;
  distance: number | null;
}

export interface IncidentData {
  id: string;
  round_id: string;
  description: string;
  severity: string;
  actions: string | null;
  photos: string[] | null;
  timestamp: string;
  location_lat: number | null;
  location_lng: number | null;
}

export function useShift(userId?: string) {
  const queryClient = useQueryClient();
  const [isOnline] = useState(() => navigator.onLine);

  // Récupérer le shift actif de l'utilisateur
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
  });

  // Récupérer les rondes du shift actif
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
  });

  // Récupérer la ronde active
  const activeRound = rounds.find(r => r.status === 'in-progress') || null;

  // Récupérer les validations ET incidents en PARALLEL pour la ronde active
  const { data: roundData } = useQuery({
    queryKey: ['round-data', activeRound?.id],
    queryFn: async () => {
      if (!activeRound?.id) return { validations: [], incidents: [] };
      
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
    staleTime: 15 * 1000, // 15 seconds
  });

  const checkpointValidations = roundData?.validations || [];
  const incidents = roundData?.incidents || [];

  // Mutation: Créer un nouveau shift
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
      queryClient.invalidateQueries({ queryKey: ['active-shift'] });
    },
  });

  // Mutation: Créer une nouvelle ronde
  const createRoundMutation = useMutation({
    mutationFn: async ({ shiftId, checkpoints }: { shiftId: string; checkpoints: { id: string }[] }) => {
      // Créer la ronde
      const { data: round, error: roundError } = await supabase
        .from('rounds')
        .insert({
          shift_id: shiftId,
          status: 'in-progress',
        })
        .select()
        .single();
      
      if (roundError) throw roundError;

      // Si la liste de checkpoints est vide (cache/permissions), la récupérer directement depuis la base
      let checkpointIds = checkpoints.map(c => c.id).filter(Boolean);
      if (checkpointIds.length === 0) {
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

      // Créer les validations de checkpoints (status pending)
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
      // Optimistic cache: rendre la ronde active immédiatement (évite le “2e clic” / redirection)
      queryClient.setQueryData(['shift-rounds', round.shift_id], (old: any) => {
        const arr = Array.isArray(old) ? old : [];
        if (arr.some((r: any) => r?.id === round.id)) return arr;
        return [...arr, round];
      });

      queryClient.invalidateQueries({ queryKey: ['shift-rounds', round.shift_id] });
      queryClient.invalidateQueries({ queryKey: ['round-validations'] });
      // Important: la page Checkpoints utilise le hook useCheckpoints (queryKey: ['checkpoint-validations', roundId])
      queryClient.invalidateQueries({ queryKey: ['checkpoint-validations', round.id] });
      queryClient.invalidateQueries({ queryKey: ['checkpoints-with-validations'] });
    },
  });

  // Mutation: Terminer la ronde active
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

  // Mutation: Annuler la ronde active et optionnellement le shift (pour changer de site)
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

      // Si on veut aussi annuler le shift (pour changer de site), supprimer toutes les autres rondes et le shift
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

  // Mutation: Valider un checkpoint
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
      // Important: la liste Checkpoints est basée sur useCheckpoints
      queryClient.invalidateQueries({ queryKey: ['checkpoints-with-validations'] });
    },
  });

  // Mutation: Signaler un incident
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

  // Mutation: Terminer le shift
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
      // Nettoyer le localStorage
      storage.setCurrentShift(null);
    },
  });

  // Fonctions de haut niveau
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

  return {
    // État
    activeShift,
    activeRound,
    rounds,
    checkpointValidations,
    incidents,
    isLoading: shiftLoading || roundsLoading,
    
    // Actions
    startShift,
    startRound,
    endRound,
    cancelRound,
    validateCheckpoint,
    reportIncident,
    endShift,
    
    // État des mutations
    isCreatingShift: createShiftMutation.isPending,
    isCreatingRound: createRoundMutation.isPending,
    isEndingRound: endRoundMutation.isPending,
    isCancellingRound: cancelRoundMutation.isPending,
    isValidatingCheckpoint: validateCheckpointMutation.isPending,
    isReportingIncident: reportIncidentMutation.isPending,
    isEndingShift: endShiftMutation.isPending,
  };
}
