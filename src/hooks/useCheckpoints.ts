/**
 * =============================================================================
 * HOOK DE GESTION DES CHECKPOINTS - useCheckpoints
 * =============================================================================
 * 
 * Ce hook récupère les checkpoints d'un site avec leur statut de validation.
 * Il fusionne automatiquement les données de checkpoints et de validations.
 * 
 * FONCTIONNALITÉS :
 * - Récupération des checkpoints du site
 * - Fusion avec les validations de la ronde en cours
 * - Auto-réparation des validations manquantes
 * - Comptage des checkpoints validés/totaux
 * 
 * UTILISATION :
 * ```tsx
 * const { 
 *   checkpoints,     // Liste des checkpoints avec leur statut
 *   completedCount,  // Nombre de checkpoints validés
 *   totalCount,      // Nombre total de checkpoints
 *   allCompleted,    // true si tous les checkpoints sont validés
 *   isLoading 
 * } = useCheckpoints(roundId, siteId);
 * ```
 * 
 * @author KGS Sécurité
 * @version 1.0.0
 * =============================================================================
 */

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// =============================================================================
// TYPES
// =============================================================================

/**
 * Checkpoint enrichi avec ses données de validation.
 */
export interface CheckpointWithValidation {
  id: string;                                   // ID du checkpoint
  checkpoint_id: string;                        // ID du checkpoint (doublon pour compatibilité)
  name: string;                                 // Nom du checkpoint
  order: number;                                // Ordre d'affichage
  lat: number;                                  // Latitude GPS
  lng: number;                                  // Longitude GPS
  qr_code: string | null;                       // Code QR attendu (null si pas de QR)
  photo_required: boolean;                      // Photo obligatoire pour validation
  status: 'pending' | 'completed' | 'skipped';  // Statut de validation
  validated_at: string | null;                  // Date/heure de validation
  notes: string | null;                         // Notes de l'agent
  photo: string | null;                         // Photo prise (base64)
  distance: number | null;                      // Distance GPS lors de la validation
  validation_id: string;                        // ID de la validation dans la BDD
}

// =============================================================================
// HOOK
// =============================================================================

/**
 * Hook pour récupérer les checkpoints avec leur statut de validation.
 * 
 * @param roundId - ID de la ronde en cours
 * @param siteId - ID du site
 * @returns Liste des checkpoints avec statuts et compteurs
 */
export function useCheckpoints(roundId?: string, siteId?: string) {
  /**
   * Requête principale : récupère checkpoints ET validations.
   * Crée automatiquement les validations manquantes.
   */
  const { data, isLoading } = useQuery({
    queryKey: ['checkpoints-with-validations', siteId, roundId],
    queryFn: async () => {
      if (!siteId || !roundId) return { checkpoints: [], validations: [] };

      // Requêtes parallèles pour optimiser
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

      // Auto-réparation : créer les validations manquantes
      if (checkpoints.length > 0) {
        const existing = new Set(validations.map((v) => v.checkpoint_id));
        const missing = checkpoints
          .filter((cp) => !existing.has(cp.id))
          .map((cp) => ({ 
            round_id: roundId, 
            checkpoint_id: cp.id, 
            status: 'pending' as const 
          }));

        // Insérer les validations manquantes
        if (missing.length > 0) {
          const { data: inserted, error: insertError } = await supabase
            .from('checkpoint_validations')
            .insert(missing)
            .select('*');

          if (insertError) throw insertError;
          validations = [...validations, ...(inserted || [])];
        }
      }

      return { checkpoints, validations };
    },
    enabled: !!siteId && !!roundId,
    staleTime: 30 * 1000,        // Cache valide 30 secondes
    gcTime: 5 * 60 * 1000,       // 5 minutes en mémoire
    retry: 1,                     // Une seule tentative en cas d'erreur
    refetchOnWindowFocus: false,  // Pas de rechargement au focus
  });

  const checkpoints = data?.checkpoints || [];
  const validations = data?.validations || [];

  /**
   * Fusion des checkpoints et validations.
   * Crée une liste enrichie avec toutes les infos nécessaires à l'affichage.
   */
  const checkpointsWithValidation = useMemo<CheckpointWithValidation[]>(() => {
    if (!checkpoints.length) return [];

    // Indexer les validations par checkpoint_id
    const validationsByCheckpoint = new Map<string, any>();
    validations.forEach(v => validationsByCheckpoint.set(v.checkpoint_id, v));

    // Fusionner les données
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

  // Calculs de progression
  const completedCount = checkpointsWithValidation.filter(c => c.status === 'completed').length;
  const totalCount = checkpointsWithValidation.length;
  const allCompleted = completedCount === totalCount && totalCount > 0;

  return {
    checkpoints: checkpointsWithValidation,  // Liste enrichie des checkpoints
    isLoading,                                // Indicateur de chargement
    completedCount,                           // Nombre de checkpoints validés
    totalCount,                               // Nombre total de checkpoints
    allCompleted,                             // Tous les checkpoints sont validés
  };
}
