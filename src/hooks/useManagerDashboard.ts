/**
 * Hook pour le dashboard manager avec données temps réel depuis Supabase.
 */

import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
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
  const [realtimeUpdates, setRealtimeUpdates] = useState(0);

  // Fetch ALL data in a SINGLE parallel query for maximum speed
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['manager-dashboard-data', realtimeUpdates],
    queryFn: async () => {
      // Parallel fetch for speed
      const [shiftsResult, profilesResult, controllerResult] = await Promise.all([
        supabase
          .from('shifts')
          .select(`
            *,
            sites (name, address),
            rounds (
              id,
              status,
              checkpoint_validations (id, status),
              incidents (id, severity)
            )
          `)
          .order('start_time', { ascending: false })
          .limit(100),
        supabase
          .from('profiles')
          .select('id, full_name'),
        supabase
          .from('controller_reports')
          .select(`*, sites (name), sector`)
          .order('timestamp', { ascending: false })
          .limit(50)
      ]);

      if (shiftsResult.error) throw shiftsResult.error;
      if (profilesResult.error) throw profilesResult.error;
      if (controllerResult.error) throw controllerResult.error;

      // Map controller names from profiles
      const controllerReportsWithNames = (controllerResult.data || []).map((report: any) => {
        const controllerProfile = profilesResult.data?.find(p => p.id === report.controller_id);
        return {
          ...report,
          controller_name: controllerProfile?.full_name || 'Contrôleur'
        };
      });

      return {
        shifts: shiftsResult.data || [],
        profiles: profilesResult.data || [],
        controllerReports: controllerReportsWithNames
      };
    },
    staleTime: 30 * 1000, // 30 seconds
  });

  const shifts = data?.shifts || [];
  const profiles = data?.profiles || [];
  const controllerReports = data?.controllerReports || [];

  // Abonnement temps réel aux changements
  useEffect(() => {
    const channel = supabase
      .channel('manager-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, () => {
        setRealtimeUpdates(prev => prev + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds' }, () => {
        setRealtimeUpdates(prev => prev + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkpoint_validations' }, () => {
        setRealtimeUpdates(prev => prev + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, () => {
        setRealtimeUpdates(prev => prev + 1);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'controller_reports' }, () => {
        setRealtimeUpdates(prev => prev + 1);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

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
