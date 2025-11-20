import { Site, Checkpoint, Report, Incident, User } from '@/types/security';

export const mockUser: User = {
  id: '1',
  email: 'agent@security.com',
  name: 'Jean Dupont',
  role: 'agent',
};

export const mockManager: User = {
  id: '2',
  email: 'manager@security.com',
  name: 'Marie Martin',
  role: 'manager',
};

export const mockSites: Site[] = [
  {
    id: 'site-1',
    name: 'PAM',
    address: 'Programme Alimentaire Mondial',
    checkpoints: [
      {
        id: 'cp-1',
        name: 'Entrée principale',
        order: 1,
        lat: 45.757814,
        lng: 4.832011,
        photoRequired: true,
        status: 'pending',
        qrCode: 'QR-ENTRANCE-001',
      },
      {
        id: 'cp-2',
        name: 'Parking sous-sol',
        order: 2,
        lat: 45.757614,
        lng: 4.832211,
        photoRequired: true,
        status: 'pending',
        qrCode: 'QR-PARKING-001',
      },
      {
        id: 'cp-3',
        name: 'Étage 1 - Boutiques',
        order: 3,
        lat: 45.757914,
        lng: 4.832111,
        photoRequired: false,
        status: 'pending',
        nfcTag: 'NFC-FLOOR1-001',
      },
      {
        id: 'cp-4',
        name: 'Salle des serveurs',
        order: 4,
        lat: 45.757714,
        lng: 4.832311,
        photoRequired: true,
        status: 'pending',
        qrCode: 'QR-SERVER-001',
      },
      {
        id: 'cp-5',
        name: 'Sortie de secours',
        order: 5,
        lat: 45.757514,
        lng: 4.832411,
        photoRequired: true,
        status: 'pending',
        nfcTag: 'NFC-EXIT-001',
      },
    ],
  },
  {
    id: 'site-2',
    name: 'UNICEF',
    address: 'Fonds des Nations Unies pour l\'Enfance',
    checkpoints: [],
  },
  {
    id: 'site-3',
    name: 'UNION EUROPEENNE',
    address: 'Délégation de l\'Union Européenne',
    checkpoints: [],
  },
  {
    id: 'site-4',
    name: 'BEAC',
    address: 'Banque des États de l\'Afrique Centrale',
    checkpoints: [],
  },
  {
    id: 'site-5',
    name: 'PNUD',
    address: 'Programme des Nations Unies pour le Développement',
    checkpoints: [],
  },
];

export const mockIncidents: Incident[] = [
  {
    id: 'inc-1',
    description: 'Porte de secours déverrouillée au niveau 2',
    severity: 'high',
    timestamp: new Date().toISOString(),
    photos: [],
    location: {
      lat: 45.757714,
      lng: 4.832311,
    },
  },
];

export const mockReports: Report[] = [
  {
    id: 'rpt-001',
    shiftId: 'shift-001',
    agentName: 'Jean Dupont',
    siteName: 'PAM',
    date: '2025-11-20',
    startTime: '08:00',
    endTime: '16:00',
    checkpointsCompleted: 5,
    checkpointsTotal: 5,
    incidentsCount: 1,
    status: 'completed',
    emailSent: true,
  },
  {
    id: 'rpt-002',
    shiftId: 'shift-002',
    agentName: 'Pierre Martin',
    siteName: 'UNICEF',
    date: '2025-11-19',
    startTime: '20:00',
    endTime: '04:00',
    checkpointsCompleted: 8,
    checkpointsTotal: 8,
    incidentsCount: 0,
    status: 'completed',
    emailSent: true,
  },
  {
    id: 'rpt-003',
    shiftId: 'shift-003',
    agentName: 'Sophie Dubois',
    siteName: 'BEAC',
    date: '2025-11-18',
    startTime: '06:00',
    endTime: '14:00',
    checkpointsCompleted: 4,
    checkpointsTotal: 6,
    incidentsCount: 2,
    status: 'completed',
    emailSent: false,
  },
];
