import { Shift, User } from '@/types/security';

const STORAGE_KEYS = {
  CURRENT_USER: 'security_current_user',
  CURRENT_SHIFT: 'security_current_shift',
  OFFLINE_MODE: 'security_offline_mode',
  COMPLETED_SHIFTS: 'security_completed_shifts',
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

  setCurrentShift: (shift: Shift | null) => {
    if (shift) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_SHIFT, JSON.stringify(shift));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_SHIFT);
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
    localStorage.setItem(STORAGE_KEYS.COMPLETED_SHIFTS, JSON.stringify(shifts));
  },

  getCompletedShifts: (): Shift[] => {
    const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_SHIFTS);
    return data ? JSON.parse(data) : [];
  },

  addCompletedShift: (shift: Shift) => {
    const shifts = storage.getCompletedShifts();
    shifts.push(shift);
    storage.setCompletedShifts(shifts);
  },
};
