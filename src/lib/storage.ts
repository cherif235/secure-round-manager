import { Shift, User } from '@/types/security';

const STORAGE_KEYS = {
  CURRENT_USER: 'security_current_user',
  CURRENT_SHIFT: 'security_current_shift',
  OFFLINE_MODE: 'security_offline_mode',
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
};
