export interface User {
  id: string;
  email: string;
  name: string;
  role: 'agent' | 'manager' | 'admin' | 'controller';
}

export interface ControllerReport {
  id: string;
  controllerId: string;
  controllerName: string;
  siteId: string;
  siteName: string;
  agentName: string;
  date: string;
  timestamp: string;
  report: string;
  photos: string[];
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  agentPresent: boolean;
  agentWorkingProperly: boolean;
}

export interface Site {
  id: string;
  name: string;
  address: string;
  checkpoints: Checkpoint[];
}

export interface Checkpoint {
  id: string;
  name: string;
  order: number;
  lat: number;
  lng: number;
  qrCode?: string;
  nfcTag?: string;
  photoRequired: boolean;
  status: 'pending' | 'completed' | 'skipped';
  validatedAt?: string;
  distance?: number;
  photo?: string;
  notes?: string;
}

// Nouvelle interface: Une ronde (patrouille) pendant un shift
export interface Round {
  id: string;
  startTime: string;
  endTime?: string;
  status: 'in-progress' | 'completed';
  checkpoints: Checkpoint[];
  incidents: Incident[];
}

// Shift modifié pour contenir plusieurs rondes
export interface Shift {
  id: string;
  agentId: string;
  agentName: string;
  siteId: string;
  siteName: string;
  startTime: string;
  endTime?: string;
  date: string;
  status: 'in-progress' | 'completed';
  rounds: Round[]; // Toutes les rondes du shift
  currentRoundIndex?: number; // Index de la ronde en cours (-1 ou undefined si aucune)
  signature?: string;
  // Legacy support - pour compatibilité avec ancien format
  checkpoints?: Checkpoint[];
  incidents?: Incident[];
}

export interface Incident {
  id: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  photos: string[];
  location?: {
    lat: number;
    lng: number;
  };
  actions?: string;
}

export interface Report {
  id: string;
  shiftId: string;
  agentId: string;
  agentName: string;
  siteName: string;
  date: string;
  startTime: string;
  endTime: string;
  checkpointsCompleted: number;
  checkpointsTotal: number;
  incidentsCount: number;
  status: 'completed' | 'pending';
  pdfUrl?: string;
  emailSent: boolean;
}
