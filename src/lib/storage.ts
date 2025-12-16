import { Shift, User, ControllerReport, Round, Checkpoint } from '@/types/security';
import { mockSites } from '@/lib/mockData';

const STORAGE_KEYS = {
  CURRENT_USER: 'security_current_user',
  CURRENT_SHIFT: 'security_current_shift',
  OFFLINE_MODE: 'security_offline_mode',
  COMPLETED_SHIFTS: 'security_completed_shifts',
  CONTROLLER_REPORTS: 'security_controller_reports',
};

export const storage = {
  setCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  },

  getCurrentUser: (): User | null => {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  },

  setCurrentShift: (shift: Shift | null): boolean => {
    try {
      if (shift) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_SHIFT, JSON.stringify(shift));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_SHIFT);
      }
      return true;
    } catch (error) {
      console.error("Erreur lors de la sauvegarde du shift courant (quota localStorage dépassé ?)", error);
      return false;
    }
  },

  getCurrentShift: (): Shift | null => {
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_SHIFT);
    return data ? JSON.parse(data) : null;
  },

  // Démarrer une nouvelle ronde dans le shift actuel
  startNewRound: (siteId: string): Round | null => {
    const shift = storage.getCurrentShift();
    if (!shift) return null;

    const site = mockSites.find(s => s.id === siteId);
    if (!site) return null;

    // Créer une nouvelle ronde avec les checkpoints réinitialisés
    const newRound: Round = {
      id: `round-${Date.now()}`,
      startTime: new Date().toISOString(),
      status: 'in-progress',
      checkpoints: site.checkpoints.map(cp => ({
        ...cp,
        status: 'pending' as const,
        validatedAt: undefined,
        photo: undefined,
        notes: undefined,
      })),
      incidents: [],
    };

    // Ajouter la ronde au shift
    const updatedShift: Shift = {
      ...shift,
      rounds: [...shift.rounds, newRound],
      currentRoundIndex: shift.rounds.length,
    };

    const saved = storage.setCurrentShift(updatedShift);
    return saved ? newRound : null;
  },

  // Terminer la ronde en cours
  endCurrentRound: (): boolean => {
    const shift = storage.getCurrentShift();
    if (!shift || shift.currentRoundIndex === undefined || shift.currentRoundIndex < 0) {
      return false;
    }

    const updatedRounds = [...shift.rounds];
    updatedRounds[shift.currentRoundIndex] = {
      ...updatedRounds[shift.currentRoundIndex],
      endTime: new Date().toISOString(),
      status: 'completed',
    };

    const updatedShift: Shift = {
      ...shift,
      rounds: updatedRounds,
      currentRoundIndex: undefined,
    };

    return storage.setCurrentShift(updatedShift);
  },

  // Obtenir la ronde en cours
  getCurrentRound: (): Round | null => {
    const shift = storage.getCurrentShift();
    if (!shift || shift.currentRoundIndex === undefined || shift.currentRoundIndex < 0) {
      return null;
    }
    return shift.rounds[shift.currentRoundIndex] || null;
  },

  // Mettre à jour un checkpoint dans la ronde en cours
  updateCheckpointInCurrentRound: (checkpointId: string, updates: Partial<Checkpoint>): boolean => {
    const shift = storage.getCurrentShift();
    if (!shift || shift.currentRoundIndex === undefined || shift.currentRoundIndex < 0) {
      return false;
    }

    const roundIndex = shift.currentRoundIndex;
    const currentRound = shift.rounds[roundIndex];
    
    const updatedCheckpoints = currentRound.checkpoints.map(cp =>
      cp.id === checkpointId ? { ...cp, ...updates } : cp
    );

    const updatedRounds = [...shift.rounds];
    updatedRounds[roundIndex] = {
      ...currentRound,
      checkpoints: updatedCheckpoints,
    };

    const updatedShift: Shift = {
      ...shift,
      rounds: updatedRounds,
    };

    return storage.setCurrentShift(updatedShift);
  },

  // Ajouter un incident à la ronde en cours
  addIncidentToCurrentRound: (incident: Round['incidents'][0]): boolean => {
    const shift = storage.getCurrentShift();
    if (!shift || shift.currentRoundIndex === undefined || shift.currentRoundIndex < 0) {
      return false;
    }

    const roundIndex = shift.currentRoundIndex;
    const currentRound = shift.rounds[roundIndex];
    
    const updatedRounds = [...shift.rounds];
    updatedRounds[roundIndex] = {
      ...currentRound,
      incidents: [...currentRound.incidents, incident],
    };

    const updatedShift: Shift = {
      ...shift,
      rounds: updatedRounds,
    };

    return storage.setCurrentShift(updatedShift);
  },

  // Calculer les statistiques totales du shift
  getShiftStats: (shift: Shift) => {
    let totalCheckpoints = 0;
    let completedCheckpoints = 0;
    let totalIncidents = 0;

    shift.rounds.forEach(round => {
      totalCheckpoints += round.checkpoints.length;
      completedCheckpoints += round.checkpoints.filter(cp => cp.status === 'completed').length;
      totalIncidents += round.incidents.length;
    });

    return {
      totalRounds: shift.rounds.length,
      completedRounds: shift.rounds.filter(r => r.status === 'completed').length,
      totalCheckpoints,
      completedCheckpoints,
      totalIncidents,
    };
  },

  setOfflineMode: (offline: boolean) => {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_MODE, String(offline));
  },

  isOfflineMode: (): boolean => {
    return localStorage.getItem(STORAGE_KEYS.OFFLINE_MODE) === 'true';
  },

  setCompletedShifts: (shifts: Shift[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SHIFTS, JSON.stringify(shifts));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des shifts terminés (quota localStorage dépassé ?)', error);
      throw error;
    }
  },

  getCompletedShifts: (): Shift[] => {
    const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_SHIFTS);
    return data ? JSON.parse(data) : [];
  },

  addCompletedShift: (shift: Shift): boolean => {
    const shifts = storage.getCompletedShifts();
    shifts.push(shift);

    try {
      storage.setCompletedShifts(shifts);
      return true;
    } catch (error) {
      console.error('Impossible d\'ajouter un shift terminé : quota de stockage atteint.', error);
      return false;
    }
  },

  setControllerReports: (reports: ControllerReport[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTROLLER_REPORTS, JSON.stringify(reports));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des rapports contrôleur', error);
      throw error;
    }
  },

  getControllerReports: (): ControllerReport[] => {
    const data = localStorage.getItem(STORAGE_KEYS.CONTROLLER_REPORTS);
    return data ? JSON.parse(data) : [];
  },
};
