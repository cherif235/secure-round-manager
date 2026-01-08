/**
 * Hook pour le dashboard manager avec données temps réel depuis Supabase.
 * Optimisé pour la performance : requêtes plates + debounce realtime.
 */

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ActiveAgent {
  id: string;
  name: string;
  site_name: string;
  site_id: string;
  shift_start: string;
  rounds_count: number;
  checkpoints_validated: number;
  total_checkpoints: number;
  incidents_count: number;
  status: 'active' | 'idle';
  current_round_start?: string;
  last_round_end?: string;
  completed_rounds_count: number;
}

export interface ShiftReport {
  id: string;
  agent_id: string;
  agent_name: string;
  site_id: string;
  site_name: string;
  date: string;
  start_time: string;
  end_time: string | null;
  status: string;
  rounds_count: number;
  checkpoints_completed: number;
  checkpoints_total: number;
  incidents_count: number;
}

export interface DashboardStats {
  totalShiftsToday: number;
  activeShifts: number;
  completedShifts: number;
  totalIncidentsToday: number;
  totalCheckpointsValidated: number;
  averageCompletionRate: number;
  controllerReportsToday: number;
}

export function useManagerDashboard() {
  // Fetch ALL data in a SINGLE parallel query for maximum speed
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['manager-dashboard-data'],
    queryFn: async () => {
      // Parallel fetch for speed - requêtes légères sans sous-jointures lourdes
      const [shiftsResult, roundsResult, profilesResult, controllerResult] = await Promise.all([
        supabase
          .from('shifts')
          .select('*, sites (name, address)')
          .order('start_time', { ascending: false })
          .limit(100),
        supabase
          .from('rounds')
          .select('id, shift_id, status')
          .order('start_time', { ascending: false })
          .limit(500),
        supabase
          .from('profiles')
          .select('id, full_name'),
        supabase
          .from('controller_reports')
          .select('*, sites (name), sector')
          .order('timestamp', { ascending: false })
          .limit(50)
      ]);

      if (shiftsResult.error) throw shiftsResult.error;
      if (roundsResult.error) throw roundsResult.error;
      if (profilesResult.error) throw profilesResult.error;
      if (controllerResult.error) throw controllerResult.error;

      // Récupérer les validations et incidents en parallèle (seulement counts)
      const roundIds = (roundsResult.data || []).map(r => r.id);
      
      const [validationsResult, incidentsResult] = await Promise.all([
        roundIds.length > 0
          ? supabase
              .from('checkpoint_validations')
              .select('id, round_id, status')
              .in('round_id', roundIds)
          : Promise.resolve({ data: [], error: null }),
        roundIds.length > 0
          ? supabase
              .from('incidents')
              .select('id, round_id, severity')
              .in('round_id', roundIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

      // Grouper les données par shift_id pour accès rapide
      const roundsByShift = new Map<string, any[]>();
      for (const round of roundsResult.data || []) {
        const list = roundsByShift.get(round.shift_id) || [];
        list.push(round);
        roundsByShift.set(round.shift_id, list);
      }

      const validationsByRound = new Map<string, any[]>();
      for (const v of validationsResult.data || []) {
        const list = validationsByRound.get(v.round_id) || [];
        list.push(v);
        validationsByRound.set(v.round_id, list);
      }

      const incidentsByRound = new Map<string, any[]>();
      for (const i of incidentsResult.data || []) {
        const list = incidentsByRound.get(i.round_id) || [];
        list.push(i);
        incidentsByRound.set(i.round_id, list);
      }

      // Enrichir les shifts avec leurs rounds/validations/incidents
      const enrichedShifts = (shiftsResult.data || []).map(shift => {
        const shiftRounds = roundsByShift.get(shift.id) || [];
        return {
          ...shift,
          rounds: shiftRounds.map(r => ({
            ...r,
            checkpoint_validations: validationsByRound.get(r.id) || [],
            incidents: incidentsByRound.get(r.id) || [],
          })),
        };
      });

      // Map controller names from profiles
      const profileMap = new Map((profilesResult.data || []).map(p => [p.id, p.full_name]));
      const controllerReportsWithNames = (controllerResult.data || []).map((report: any) => ({
        ...report,
        controller_name: profileMap.get(report.controller_id) || 'Contrôleur'
      }));

      return {
        shifts: enrichedShifts,
        profiles: profilesResult.data || [],
        controllerReports: controllerReportsWithNames
      };
    },
    staleTime: 60 * 1000, // 1 minute - données rafraîchies moins souvent
    gcTime: 10 * 60 * 1000, // 10 minutes en cache
    refetchOnWindowFocus: false,
  });

  const shifts = data?.shifts || [];
  const profiles = data?.profiles || [];
  const controllerReports = data?.controllerReports || [];

  // Abonnement temps réel - debounced pour éviter les rafales de re-renders
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    
    const debouncedRefetch = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        refetch();
      }, 2000); // Attendre 2s de silence avant de refetch
    };

    const channel = supabase
      .channel('manager-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, debouncedRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds' }, debouncedRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkpoint_validations' }, debouncedRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, debouncedRefetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'controller_reports' }, debouncedRefetch)
      .subscribe();

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  // Fonction pour obtenir le nom d'un agent
  const getAgentName = (agentId: string) => {
    const profile = profiles.find(p => p.id === agentId);
    return profile?.full_name || 'Agent inconnu';
  };

  // Transformer les shifts en rapports formatés
  const shiftReports: ShiftReport[] = shifts.map((shift: any) => {
    const rounds = shift.rounds || [];
    const allValidations = rounds.flatMap((r: any) => r.checkpoint_validations || []);
    const allIncidents = rounds.flatMap((r: any) => r.incidents || []);
    
    return {
      id: shift.id,
      agent_id: shift.agent_id,
      agent_name: getAgentName(shift.agent_id),
      site_id: shift.site_id,
      site_name: shift.sites?.name || 'Site inconnu',
      date: shift.date,
      start_time: shift.start_time,
      end_time: shift.end_time,
      status: shift.status,
      rounds_count: rounds.length,
      checkpoints_completed: allValidations.filter((v: any) => v.status === 'completed').length,
      checkpoints_total: allValidations.length,
      incidents_count: allIncidents.length,
    };
  });

  // Agents actifs (shifts en cours)
  const activeAgents: ActiveAgent[] = shifts
    .filter((shift: any) => shift.status === 'in-progress')
    .map((shift: any) => {
      const rounds = shift.rounds || [];
      const allValidations = rounds.flatMap((r: any) => r.checkpoint_validations || []);
      const allIncidents = rounds.flatMap((r: any) => r.incidents || []);
      const activeRound = rounds.find((r: any) => r.status === 'in-progress');
      const completedRounds = rounds.filter((r: any) => r.status === 'completed');
      const lastCompletedRound = completedRounds.length > 0 
        ? completedRounds.sort((a: any, b: any) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime())[0]
        : null;
      
      return {
        id: shift.agent_id,
        name: getAgentName(shift.agent_id),
        site_name: shift.sites?.name || 'Site inconnu',
        site_id: shift.site_id,
        shift_start: shift.start_time,
        rounds_count: rounds.length,
        checkpoints_validated: allValidations.filter((v: any) => v.status === 'completed').length,
        total_checkpoints: allValidations.length,
        incidents_count: allIncidents.length,
        status: activeRound ? 'active' as const : 'idle' as const,
        current_round_start: activeRound?.start_time,
        last_round_end: lastCompletedRound?.end_time,
        completed_rounds_count: completedRounds.length,
      };
    });

  // Statistiques du dashboard
  const today = new Date().toISOString().split('T')[0];
  const todayShifts = shifts.filter((s: any) => s.date === today);
  
  const stats: DashboardStats = {
    totalShiftsToday: todayShifts.length,
    activeShifts: shifts.filter((s: any) => s.status === 'in-progress').length,
    completedShifts: shifts.filter((s: any) => s.status === 'completed').length,
    totalIncidentsToday: todayShifts.reduce((sum: number, shift: any) => {
      const rounds = shift.rounds || [];
      return sum + rounds.reduce((rSum: number, r: any) => rSum + (r.incidents?.length || 0), 0);
    }, 0),
    totalCheckpointsValidated: shifts.reduce((sum: number, shift: any) => {
      const rounds = shift.rounds || [];
      const validations = rounds.flatMap((r: any) => r.checkpoint_validations || []);
      return sum + validations.filter((v: any) => v.status === 'completed').length;
    }, 0),
    averageCompletionRate: shiftReports.length > 0
      ? Math.round(shiftReports.reduce((sum, r) => {
          const rate = r.checkpoints_total > 0 ? (r.checkpoints_completed / r.checkpoints_total) * 100 : 0;
          return sum + rate;
        }, 0) / shiftReports.length)
      : 0,
    controllerReportsToday: controllerReports.filter((r: any) => r.date === today).length,
  };

  // Données pour les graphiques (7 derniers jours)
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const dateStr = date.toISOString().split('T')[0];
    const dayShifts = shifts.filter((s: any) => s.date === dateStr);
    
    const incidents = dayShifts.reduce((sum: number, shift: any) => {
      const rounds = shift.rounds || [];
      return sum + rounds.reduce((rSum: number, r: any) => rSum + (r.incidents?.length || 0), 0);
    }, 0);
    
    const validations = dayShifts.reduce((sum: number, shift: any) => {
      const rounds = shift.rounds || [];
      const vals = rounds.flatMap((r: any) => r.checkpoint_validations || []);
      return sum + vals.filter((v: any) => v.status === 'completed').length;
    }, 0);

    return {
      date: date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }),
      shifts: dayShifts.length,
      incidents,
      checkpoints: validations,
    };
  });

  return {
    shiftReports,
    activeAgents,
    controllerReports,
    stats,
    chartData,
    isLoading,
    refetch,
  };
}
