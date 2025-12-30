/**
 * Hook pour récupérer les checkpoints avec leur statut de validation.
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface CheckpointWithValidation {
  id: string;
  checkpoint_id: string;
  name: string;
  order: number;
  lat: number;
  lng: number;
  qr_code: string | null;
  photo_required: boolean;
  status: 'pending' | 'completed' | 'skipped';
  validated_at: string | null;
  notes: string | null;
  photo: string | null;
  distance: number | null;
  validation_id: string;
}

export function useCheckpoints(roundId?: string, siteId?: string) {
  // Fetch checkpoints AND validations, and auto-repair missing validations
  const { data, isLoading } = useQuery({
    queryKey: ['checkpoints-with-validations', siteId, roundId],
    queryFn: async () => {
      if (!siteId || !roundId) return { checkpoints: [], validations: [] };

      const [checkpointsResult, validationsResult] = await Promise.all([
        supabase
          .from('checkpoints')
          .select('*')
          .eq('site_id', siteId)
          .order('order', { ascending: true }),
        supabase
          .from('checkpoint_validations')
          .select('*')
          .eq('round_id', roundId),
      ]);

      if (checkpointsResult.error) throw checkpointsResult.error;
      if (validationsResult.error) throw validationsResult.error;

      const checkpoints = checkpointsResult.data || [];
      let validations = validationsResult.data || [];

      // Auto-fix: si validations manquantes, les créer (ex: cache ancien, création de ronde avec liste vide)
      if (checkpoints.length > 0) {
        const existing = new Set(validations.map(v => v.checkpoint_id));
        const missing = checkpoints
          .filter(cp => !existing.has(cp.id))
          .map(cp => ({ round_id: roundId, checkpoint_id: cp.id, status: 'pending' as const }));

        if (missing.length > 0) {
          const { error: insertError } = await supabase
            .from('checkpoint_validations')
            .insert(missing);

          if (insertError) throw insertError;

          // Re-fetch validations to get IDs
          const { data: freshValidations, error: freshError } = await supabase
            .from('checkpoint_validations')
            .select('*')
            .eq('round_id', roundId);

          if (freshError) throw freshError;
          validations = freshValidations || [];
        }
      }

      return { checkpoints, validations };
    },
    enabled: !!siteId && !!roundId,
    staleTime: 10 * 1000,
  });

  const checkpoints = data?.checkpoints || [];
  const validations = data?.validations || [];

  // Fusionner checkpoints et validations (si une validation manque, on affiche quand même le checkpoint en pending)
  const checkpointsWithValidation = useMemo<CheckpointWithValidation[]>(() => {
    if (!checkpoints.length) return [];

    const validationsByCheckpoint = new Map<string, any>();
    validations.forEach(v => validationsByCheckpoint.set(v.checkpoint_id, v));

    return checkpoints.map(cp => {
      const validation = validationsByCheckpoint.get(cp.id);
      return {
        id: cp.id,
        checkpoint_id: cp.id,
        name: cp.name,
        order: cp.order,
        lat: cp.lat,
        lng: cp.lng,
        qr_code: cp.qr_code,
        photo_required: cp.photo_required,
        status: (validation?.status || 'pending') as 'pending' | 'completed' | 'skipped',
        validated_at: validation?.validated_at || null,
        notes: validation?.notes || null,
        photo: validation?.photo || null,
        distance: validation?.distance || null,
        validation_id: validation?.id || '',
      };
    });
  }, [checkpoints, validations]);

  const completedCount = checkpointsWithValidation.filter(c => c.status === 'completed').length;
  const totalCount = checkpointsWithValidation.length;
  const allCompleted = completedCount === totalCount && totalCount > 0;

  return {
    checkpoints: checkpointsWithValidation,
    isLoading,
    completedCount,
    totalCount,
    allCompleted,
  };
}
