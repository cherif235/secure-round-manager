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
  // Récupérer les checkpoints du site
  const { data: checkpoints = [], isLoading: checkpointsLoading } = useQuery({
    queryKey: ['checkpoints', siteId],
    queryFn: async () => {
      if (!siteId) return [];
      
      const { data, error } = await supabase
        .from('checkpoints')
        .select('*')
        .eq('site_id', siteId)
        .order('order', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!siteId,
  });

  // Récupérer les validations de la ronde
  const { data: validations = [], isLoading: validationsLoading } = useQuery({
    queryKey: ['checkpoint-validations', roundId],
    queryFn: async () => {
      if (!roundId) return [];
      
      const { data, error } = await supabase
        .from('checkpoint_validations')
        .select('*')
        .eq('round_id', roundId);
      
      if (error) throw error;
      return data;
    },
    enabled: !!roundId,
  });

  // Fusionner checkpoints et validations
  const checkpointsWithValidation = useMemo<CheckpointWithValidation[]>(() => {
    if (!checkpoints.length || !validations.length) return [];

    return checkpoints.map(cp => {
      const validation = validations.find(v => v.checkpoint_id === cp.id);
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
    isLoading: checkpointsLoading || validationsLoading,
    completedCount,
    totalCount,
    allCompleted,
  };
}
