/**
 * Gestion du stockage local pour l'application KGS.
 * 
 * Ce fichier gère la persistance des données dans le navigateur.
 * Toutes les opérations sont sécurisées avec validation et gestion d'erreurs.
 */

import { Shift, User, ControllerReport, Round, Checkpoint } from '@/types/security';
import { mockSites } from '@/lib/mockData';

// Clés de stockage (préfixées pour éviter les conflits)
const STORAGE_KEYS = {
  CURRENT_USER: 'kgs_current_user',
  CURRENT_SHIFT: 'kgs_current_shift',
  OFFLINE_MODE: 'kgs_offline_mode',
  COMPLETED_SHIFTS: 'kgs_completed_shifts',
  CONTROLLER_REPORTS: 'kgs_controller_reports',
} as const;

// Limite de taille pour éviter le dépassement du quota localStorage (5MB max)
const MAX_STORAGE_SIZE = 4 * 1024 * 1024; // 4MB pour garder une marge

/**
 * Vérifie si le localStorage est disponible et fonctionnel.
 */
function isStorageAvailable(): boolean {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
}

/**
 * Calcule la taille approximative des données en localStorage.
 */
function getStorageSize(): number {
  let total = 0;
  for (const key in localStorage) {
    if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
      total += localStorage[key].length * 2; // UTF-16 = 2 bytes par caractère
    }
  }
  return total;
}

/**
 * Parse JSON de manière sécurisée.
 * Retourne null si les données sont invalides.
 */
function safeJsonParse<T>(data: string | null): T | null {
  if (!data) return null;
  
  try {
    const parsed = JSON.parse(data);
    return parsed as T;
  } catch {
    console.warn('Données corrompues détectées dans le stockage');
    return null;
  }
}

/**
 * Valide la structure d'un utilisateur.
 */
function isValidUser(user: unknown): user is User {
  if (!user || typeof user !== 'object') return false;
  const u = user as Record<string, unknown>;
  
  return (
    typeof u.id === 'string' &&
    typeof u.email === 'string' &&
    typeof u.name === 'string' &&
    ['agent', 'manager', 'admin', 'controller'].includes(u.role as string)
  );
}

/**
 * Valide la structure d'un shift.
 */
function isValidShift(shift: unknown): shift is Shift {
  if (!shift || typeof shift !== 'object') return false;
  const s = shift as Record<string, unknown>;
  
  return (
    typeof s.id === 'string' &&
    typeof s.agentId === 'string' &&
    typeof s.agentName === 'string' &&
    typeof s.siteId === 'string' &&
    typeof s.siteName === 'string' &&
    typeof s.startTime === 'string' &&
    typeof s.date === 'string' &&
    Array.isArray(s.rounds)
  );
}

/**
 * Valide la structure d'un rapport contrôleur.
 */
function isValidControllerReport(report: unknown): report is ControllerReport {
  if (!report || typeof report !== 'object') return false;
  const r = report as Record<string, unknown>;
  
  return (
    typeof r.id === 'string' &&
    typeof r.controllerId === 'string' &&
    typeof r.siteId === 'string' &&
    typeof r.timestamp === 'string'
  );
}

/**
 * Nettoie les anciennes données si le stockage est presque plein.
 * Supprime les shifts terminés les plus anciens.
 */
function cleanupOldData(): boolean {
  try {
    const shifts = storage.getCompletedShifts();
    if (shifts.length > 10) {
      // Garder seulement les 10 derniers shifts
      const recentShifts = shifts.slice(-10);
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SHIFTS, JSON.stringify(recentShifts));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const storage = {
  /**
   * Enregistre l'utilisateur connecté.
   */
  setCurrentUser: (user: User | null): boolean => {
    if (!isStorageAvailable()) return false;
    
    try {
      if (user) {
        if (!isValidUser(user)) {
          console.error('Tentative de sauvegarde d\'un utilisateur invalide');
          return false;
        }
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde utilisateur:', error);
      return false;
    }
  },

  /**
   * Récupère l'utilisateur connecté.
   * Retourne null si aucun utilisateur ou si les données sont corrompues.
   */
  getCurrentUser: (): User | null => {
    if (!isStorageAvailable()) return null;
    
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    const user = safeJsonParse<User>(data);
    
    if (user && !isValidUser(user)) {
      console.warn('Données utilisateur corrompues, nettoyage...');
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      return null;
    }
    
    return user;
  },

  /**
   * Enregistre le shift en cours.
   * Vérifie l'espace disponible avant la sauvegarde.
   */
  setCurrentShift: (shift: Shift | null): boolean => {
    if (!isStorageAvailable()) return false;
    
    try {
      if (shift) {
        // Vérifier l'espace disponible
        const dataSize = JSON.stringify(shift).length * 2;
        if (getStorageSize() + dataSize > MAX_STORAGE_SIZE) {
          // Tenter un nettoyage automatique
          cleanupOldData();
          if (getStorageSize() + dataSize > MAX_STORAGE_SIZE) {
            console.error('Stockage plein, impossible de sauvegarder le shift');
            return false;
          }
        }
        
        localStorage.setItem(STORAGE_KEYS.CURRENT_SHIFT, JSON.stringify(shift));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_SHIFT);
      }
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du shift:', error);
      return false;
    }
  },

  /**
   * Récupère le shift en cours.
   */
  getCurrentShift: (): Shift | null => {
    if (!isStorageAvailable()) return null;
    
    const data = localStorage.getItem(STORAGE_KEYS.CURRENT_SHIFT);
    const shift = safeJsonParse<Shift>(data);
    
    if (shift && !isValidShift(shift)) {
      console.warn('Données shift corrompues, nettoyage...');
      localStorage.removeItem(STORAGE_KEYS.CURRENT_SHIFT);
      return null;
    }
    
    return shift;
  },

  /**
   * Démarre une nouvelle ronde dans le shift actuel.
   * Crée les checkpoints à partir du site sélectionné.
   */
  startNewRound: (siteId: string): Round | null => {
    if (!siteId || typeof siteId !== 'string') {
      console.error('ID de site invalide');
      return null;
    }
    
    const shift = storage.getCurrentShift();
    if (!shift) {
      console.error('Aucun shift actif');
      return null;
    }

    const site = mockSites.find(s => s.id === siteId);
    if (!site) {
      console.error('Site non trouvé:', siteId);
      return null;
    }

    // Créer une nouvelle ronde avec des checkpoints réinitialisés
    const newRound: Round = {
      id: `round-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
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

    const updatedShift: Shift = {
      ...shift,
      rounds: [...shift.rounds, newRound],
      currentRoundIndex: shift.rounds.length,
    };

    const saved = storage.setCurrentShift(updatedShift);
    return saved ? newRound : null;
  },

  /**
   * Termine la ronde en cours.
   */
  endCurrentRound: (): boolean => {
    const shift = storage.getCurrentShift();
    if (!shift) return false;
    
    const roundIndex = shift.currentRoundIndex;
    if (roundIndex === undefined || roundIndex < 0 || roundIndex >= shift.rounds.length) {
      return false;
    }

    const updatedRounds = [...shift.rounds];
    updatedRounds[roundIndex] = {
      ...updatedRounds[roundIndex],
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

  /**
   * Récupère la ronde en cours.
   */
  getCurrentRound: (): Round | null => {
    const shift = storage.getCurrentShift();
    if (!shift) return null;
    
    const roundIndex = shift.currentRoundIndex;
    if (roundIndex === undefined || roundIndex < 0 || roundIndex >= shift.rounds.length) {
      return null;
    }
    
    return shift.rounds[roundIndex] || null;
  },

  /**
   * Met à jour un checkpoint dans la ronde en cours.
   */
  updateCheckpointInCurrentRound: (checkpointId: string, updates: Partial<Checkpoint>): boolean => {
    if (!checkpointId || typeof checkpointId !== 'string') {
      console.error('ID de checkpoint invalide');
      return false;
    }
    
    const shift = storage.getCurrentShift();
    if (!shift) return false;
    
    const roundIndex = shift.currentRoundIndex;
    if (roundIndex === undefined || roundIndex < 0 || roundIndex >= shift.rounds.length) {
      return false;
    }

    const currentRound = shift.rounds[roundIndex];
    const checkpointIndex = currentRound.checkpoints.findIndex(cp => cp.id === checkpointId);
    
    if (checkpointIndex === -1) {
      console.error('Checkpoint non trouvé:', checkpointId);
      return false;
    }
    
    const updatedCheckpoints = [...currentRound.checkpoints];
    updatedCheckpoints[checkpointIndex] = {
      ...updatedCheckpoints[checkpointIndex],
      ...updates,
    };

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

  /**
   * Ajoute un incident à la ronde en cours.
   */
  addIncidentToCurrentRound: (incident: Round['incidents'][0]): boolean => {
    if (!incident || !incident.id || !incident.description) {
      console.error('Incident invalide');
      return false;
    }
    
    const shift = storage.getCurrentShift();
    if (!shift) return false;
    
    const roundIndex = shift.currentRoundIndex;
    if (roundIndex === undefined || roundIndex < 0 || roundIndex >= shift.rounds.length) {
      return false;
    }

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

  /**
   * Calcule les statistiques totales d'un shift.
   */
  getShiftStats: (shift: Shift) => {
    if (!shift || !Array.isArray(shift.rounds)) {
      return {
        totalRounds: 0,
        completedRounds: 0,
        totalCheckpoints: 0,
        completedCheckpoints: 0,
        totalIncidents: 0,
      };
    }
    
    let totalCheckpoints = 0;
    let completedCheckpoints = 0;
    let totalIncidents = 0;

    shift.rounds.forEach(round => {
      if (Array.isArray(round.checkpoints)) {
        totalCheckpoints += round.checkpoints.length;
        completedCheckpoints += round.checkpoints.filter(cp => cp.status === 'completed').length;
      }
      if (Array.isArray(round.incidents)) {
        totalIncidents += round.incidents.length;
      }
    });

    return {
      totalRounds: shift.rounds.length,
      completedRounds: shift.rounds.filter(r => r.status === 'completed').length,
      totalCheckpoints,
      completedCheckpoints,
      totalIncidents,
    };
  },

  /**
   * Active ou désactive le mode hors ligne.
   */
  setOfflineMode: (offline: boolean): boolean => {
    if (!isStorageAvailable()) return false;
    
    try {
      localStorage.setItem(STORAGE_KEYS.OFFLINE_MODE, String(offline));
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Vérifie si le mode hors ligne est activé.
   */
  isOfflineMode: (): boolean => {
    if (!isStorageAvailable()) return false;
    return localStorage.getItem(STORAGE_KEYS.OFFLINE_MODE) === 'true';
  },

  /**
   * Enregistre les shifts terminés.
   */
  setCompletedShifts: (shifts: Shift[]): boolean => {
    if (!isStorageAvailable()) return false;
    if (!Array.isArray(shifts)) return false;
    
    try {
      localStorage.setItem(STORAGE_KEYS.COMPLETED_SHIFTS, JSON.stringify(shifts));
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des shifts:', error);
      return false;
    }
  },

  /**
   * Récupère les shifts terminés.
   */
  getCompletedShifts: (): Shift[] => {
    if (!isStorageAvailable()) return [];
    
    const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_SHIFTS);
    const shifts = safeJsonParse<Shift[]>(data);
    
    if (!Array.isArray(shifts)) return [];
    
    // Filtrer les shifts invalides
    return shifts.filter(isValidShift);
  },

  /**
   * Ajoute un shift terminé à l'historique.
   */
  addCompletedShift: (shift: Shift): boolean => {
    if (!isValidShift(shift)) {
      console.error('Shift invalide');
      return false;
    }
    
    const shifts = storage.getCompletedShifts();
    shifts.push(shift);
    
    return storage.setCompletedShifts(shifts);
  },

  /**
   * Enregistre les rapports des contrôleurs.
   */
  setControllerReports: (reports: ControllerReport[]): boolean => {
    if (!isStorageAvailable()) return false;
    if (!Array.isArray(reports)) return false;
    
    try {
      localStorage.setItem(STORAGE_KEYS.CONTROLLER_REPORTS, JSON.stringify(reports));
      return true;
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des rapports:', error);
      return false;
    }
  },

  /**
   * Récupère les rapports des contrôleurs.
   */
  getControllerReports: (): ControllerReport[] => {
    if (!isStorageAvailable()) return [];
    
    const data = localStorage.getItem(STORAGE_KEYS.CONTROLLER_REPORTS);
    const reports = safeJsonParse<ControllerReport[]>(data);
    
    if (!Array.isArray(reports)) return [];
    
    // Filtrer les rapports invalides
    return reports.filter(isValidControllerReport);
  },

  /**
   * Vérifie l'espace de stockage disponible.
   */
  getStorageInfo: () => {
    const used = getStorageSize();
    return {
      used,
      max: MAX_STORAGE_SIZE,
      available: MAX_STORAGE_SIZE - used,
      percentUsed: Math.round((used / MAX_STORAGE_SIZE) * 100),
    };
  },

  /**
   * Nettoie les données obsolètes.
   */
  cleanup: cleanupOldData,
};
