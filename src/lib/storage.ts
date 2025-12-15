import { Shift, User, ControllerReport } from '@/types/security';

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
