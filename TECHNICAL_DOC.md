# SecureRounds - Application de Gestion des Rondes de Sécurité

## 📋 Vue d'ensemble du prototype

**SecureRounds** est une application mobile et web complète pour la gestion des rondes de sécurité avec validation de checkpoints, signalement d'incidents et génération automatique de rapports PDF.

## 🎯 Livrables

### ✅ 1. Maquette mobile interactive complète
- Navigation fluide entre tous les écrans
- Interactions cliquables et réalistes
- Simulations GPS, photos, signature digitale
- Mode offline (badge indicatif)

### ✅ 2. Dashboard web manager
- Vue d'ensemble des rapports
- Filtres par site, date, agent
- Téléchargement et consultation PDF
- Indicateurs d'envoi email

### ✅ 3. Prototype rapport PDF
- Aperçu complet avec toutes les sections
- Design professionnel A4 portrait
- Export simulé (bouton download)

### ✅ 4. Kit UI complet
- Design system dans `src/index.css` et `tailwind.config.ts`
- Couleurs sémantiques HSL
- Composants réutilisables
- Icônes Lucide React

### ✅ 5. Document technique (ce fichier)
- Architecture et API
- Champs obligatoires
- Contraintes offline/GPS

---

## 👥 Rôles utilisateurs

### 🔐 Comptes de démonstration

| Rôle | Email | Mot de passe | Accès |
|------|-------|--------------|-------|
| **Agent** | agent@security.com | agent123 | App mobile complète |
| **Manager** | manager@security.com | manager123 | Dashboard web |

### Agent (Mobile)
- ✅ Démarrer/terminer shift
- ✅ Sélection du site d'intervention
- ✅ Réaliser des rondes
- ✅ Valider checkpoints (GPS/QR/NFC)
- ✅ Prendre des photos
- ✅ Signaler des incidents
- ✅ Signature digitale
- ✅ Voir progression en temps réel

### Manager (Web)
- ✅ Consulter rapports PDF
- ✅ Filtrer par site/date/agent
- ✅ Télécharger rapports
- ✅ Voir historique complet
- ✅ Statistiques globales

### Admin (Placeholder)
- Gestion sites
- Gestion checkpoints
- Gestion utilisateurs

---

## 🎨 Navigation et écrans

### Parcours agent (ordre prioritaire MVP)

1. **Login** → `/`
   - Email/mot de passe
   - Option 2FA (placeholder)
   - Gestion erreurs 401

2. **Dashboard Shift** → `/dashboard`
   - Bouton "Démarrer le shift"
   - Sélection site
   - Affichage shift en cours
   - Statistiques agent

3. **Liste Checkpoints** → `/checkpoints`
   - Liste ordonnée avec #
   - Distance GPS (ex: 23m)
   - Statut: à faire/fait
   - Barre de progression
   - Bouton "Signaler incident"
   - Bouton "Terminer" (si tous validés)

4. **Validation Checkpoint** → `/validate-checkpoint/:id`
   - Validation GPS automatique
   - Distance affichée
   - Alternatives QR/NFC (boutons)
   - Upload photo (obligatoire si requis)
   - Champ notes
   - Timestamp auto

5. **Formulaire Incident** → `/report-incident`
   - Description (textarea)
   - Gravité (select: low/medium/high/critical)
   - Upload photos multiples
   - Timestamp automatique
   - Localisation GPS

6. **Fin de Shift** → `/end-shift`
   - Résumé: checkpoints/incidents/durée
   - Signature au doigt (canvas HTML5)
   - Bouton "Terminer le shift"
   - Modal confirmation

7. **Rapport Généré** → `/shift-report`
   - Confirmation succès
   - Aperçu miniature PDF
   - Actions: télécharger/renvoyer email
   - Retour dashboard

### Parcours manager

8. **Dashboard Manager** → `/manager`
   - Stats globales (cards)
   - Filtres: recherche/site/date
   - Tableau rapports récents
   - Colonnes: ID, date, agent, site, horaires, checkpoints, incidents, email, statut
   - Actions: voir/télécharger PDF

---

## 🛠 Architecture technique

### Frontend
- **Framework**: React 18 + TypeScript
- **Build**: Vite
- **Routing**: React Router v6
- **Styling**: Tailwind CSS + shadcn/ui
- **Icons**: Lucide React
- **State**: LocalStorage (mock persistence)

### Structure des fichiers
```
src/
├── components/
│   ├── ui/              # Shadcn components
│   └── OfflineBadge.tsx # Badge mode offline
├── lib/
│   ├── mockData.ts      # Données de démonstration
│   ├── storage.ts       # LocalStorage helpers
│   └── utils.ts         # Utilitaires
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   ├── Checkpoints.tsx
│   ├── ValidateCheckpoint.tsx
│   ├── ReportIncident.tsx
│   ├── EndShift.tsx
│   ├── ShiftReport.tsx
│   └── ManagerDashboard.tsx
├── types/
│   └── security.ts      # Interfaces TypeScript
├── index.css            # Design system
└── App.tsx              # Routes
```

---

## 📡 API à prévoir (Backend)

### Authentification
```typescript
POST /api/auth/login
Body: { email: string, password: string, twoFactorCode?: string }
Response: { token: string, user: User, refreshToken: string }

POST /api/auth/refresh
Body: { refreshToken: string }
Response: { token: string }

POST /api/auth/logout
Headers: Authorization: Bearer {token}
```

### Shifts
```typescript
POST /api/shifts/start
Body: { agentId: string, siteId: string }
Response: { shift: Shift }

PATCH /api/shifts/:id/end
Body: { signature: string }
Response: { shift: Shift, reportId: string }

GET /api/shifts/:id
Response: { shift: Shift }
```

### Checkpoints
```typescript
POST /api/checkpoints/:id/validate
Body: {
  checkpointId: string,     // REQUIRED
  shiftId: string,          // REQUIRED
  timestamp: string,        // REQUIRED (ISO 8601)
  lat: number,              // REQUIRED
  lng: number,              // REQUIRED
  agentId: string,          // REQUIRED
  validationMethod: 'gps' | 'qr' | 'nfc',  // REQUIRED
  photo?: string,           // REQUIRED si photoRequired=true (base64)
  notes?: string,
  qrCode?: string,          // si validationMethod='qr'
  nfcTag?: string           // si validationMethod='nfc'
}
Response: { checkpoint: Checkpoint, updated: Shift }
```

### Incidents
```typescript
POST /api/incidents
Body: {
  shiftId: string,          // REQUIRED
  description: string,      // REQUIRED (max 1000 chars)
  severity: 'low' | 'medium' | 'high' | 'critical',  // REQUIRED
  timestamp: string,        // REQUIRED (ISO 8601)
  agentId: string,          // REQUIRED
  location: {               // OPTIONAL
    lat: number,
    lng: number
  },
  photos: string[],         // OPTIONAL (base64 array)
  actions?: string          // OPTIONAL
}
Response: { incident: Incident }
```

### Rapports
```typescript
GET /api/reports
Query: { siteId?, agentId?, startDate?, endDate?, status? }
Response: { reports: Report[], total: number }

GET /api/reports/:id/pdf
Response: PDF file (application/pdf)

POST /api/reports/:id/resend-email
Response: { success: boolean }
```

### Sites & Checkpoints (Admin)
```typescript
GET /api/sites
Response: { sites: Site[] }

POST /api/sites
Body: { name: string, address: string, checkpoints: CheckpointInput[] }

PATCH /api/sites/:id/checkpoints
Body: { checkpoints: CheckpointInput[] }
```

---

## 📦 Champs obligatoires

### Validation Checkpoint (Événement)
```typescript
interface CheckpointValidationEvent {
  checkpointId: string;     // REQUIRED - UUID
  timestamp: string;        // REQUIRED - ISO 8601 (ex: "2025-11-20T14:30:00Z")
  lat: number;              // REQUIRED - Latitude GPS
  lng: number;              // REQUIRED - Longitude GPS
  agentId: string;          // REQUIRED - UUID de l'agent
  validationMethod: 'gps' | 'qr' | 'nfc';  // REQUIRED
  photo?: string;           // REQUIRED SI checkpoint.photoRequired === true
  notes?: string;           // OPTIONAL
  distance?: number;        // OPTIONAL - calculé côté serveur
}
```

### Incident
```typescript
interface IncidentInput {
  description: string;      // REQUIRED - min 10 chars, max 1000
  severity: 'low' | 'medium' | 'high' | 'critical';  // REQUIRED
  timestamp: string;        // REQUIRED - ISO 8601
  agentId: string;          // REQUIRED
  shiftId: string;          // REQUIRED
  photos?: string[];        // OPTIONAL
  location?: {              // OPTIONAL mais recommandé
    lat: number,
    lng: number
  };
  actions?: string;         // OPTIONAL
}
```

### Shift
```typescript
interface ShiftInput {
  agentId: string;          // REQUIRED
  siteId: string;           // REQUIRED
  startTime: string;        // REQUIRED - ISO 8601
}

interface ShiftEndInput {
  endTime: string;          // REQUIRED - ISO 8601
  signature: string;        // REQUIRED - base64 PNG
  checkpoints: Checkpoint[]; // REQUIRED - tous les checkpoints
  incidents: Incident[];    // REQUIRED (peut être vide)
}
```

---

## 🌐 Contraintes Offline & GPS

### Mode Offline
- **Détection**: `navigator.onLine` ou timeout API
- **Badge UI**: "Hors ligne – données en attente"
- **Queue locale**: Stocker événements dans IndexedDB
- **Sync**: Envoi automatique au retour online
- **Conflits**: Timestamp pour résolution

### Validation GPS
1. **Distance maximale**: 50m du checkpoint
2. **Précision**: < 20m requis
3. **Timeout**: 30 secondes
4. **Fallback**: QR/NFC si GPS indisponible
5. **Erreurs**:
   - GPS désactivé → Demander activation
   - Position denied → Forcer QR/NFC
   - Trop loin → Afficher distance + direction

### Photos
- **Format**: JPEG/PNG
- **Taille max**: 5 MB par photo
- **Compression**: Côté client avant upload
- **Vignettes**: 80×60 px pour liste
- **PDF**: Max 1200 px largeur
- **EXIF**: Conserver metadata GPS si disponible

### Performance
- **Cache**: Images en base64 dans LocalStorage (< 10MB)
- **Lazy loading**: Checkpoints à mesure de scroll
- **Debounce**: Recherche manager (300ms)

---

## 📄 Spécifications Rapport PDF

### Format
- **Taille**: A4 portrait (210×297mm)
- **Police**: 11-14px (Helvetica/Arial)
- **Marges**: 15mm
- **Sections**:

#### En-tête
- Logo entreprise (coin haut gauche)
- Nom site + adresse
- Nom agent
- Date/heure shift
- ID rapport unique (coin haut droit)

#### Résumé
- Checkpoints prévus vs complétés
- Nombre incidents
- Durée totale (HH:MM)
- Statut global

#### Tableau Checkpoints
| # | Nom | Timestamp | GPS | Photo | Notes |
|---|-----|-----------|-----|-------|-------|

#### Section Incidents
Pour chaque incident:
- Badge gravité (couleur)
- Description complète
- Photos en grille 2×2
- Actions correctives
- Timestamp

#### Signatures
- Signature agent (image)
- Signature manager (optionnel)
- Date/heure signatures

#### Pied de page
- ID rapport + date génération
- Page X/Y
- "Document confidentiel"

### Génération
- **Backend**: Node.js + PDFKit ou Puppeteer
- **Template**: HTML/CSS → PDF
- **Stockage**: S3 ou équivalent
- **URL**: Signée (expire 7 jours)
- **Email**: Envoi automatique au manager

---

## 🔒 Sécurité

### Authentification
- JWT tokens (access: 15min, refresh: 7 jours)
- 2FA TOTP (optionnel, placeholder dans maquette)
- Rate limiting: 5 tentatives / 15min

### Permissions
- Agents: lecture shift propre + checkpoints site
- Managers: lecture tous rapports
- Admins: CRUD complet

### Données sensibles
- Photos: scan malware avant stockage
- Localisation: précision réduite dans logs (100m)
- Signatures: watermark invisible
- RGPD: anonymisation après 3 ans

---

## 🚀 Instructions de démarrage

### Prototype actuel (Frontend uniquement)
```bash
# Installer dépendances
npm install

# Lancer en dev
npm run dev

# Build production
npm run build
```

### Comptes de test
- Agent: `agent@security.com` / `agent123`
- Manager: `manager@security.com` / `manager123`

### Données mockées
Toutes les données sont dans `src/lib/mockData.ts` :
- 3 sites avec checkpoints
- Rapports historiques
- Incidents exemples

---

## 📱 Responsive & Mobile

### Breakpoints
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

### Mobile-first
- Touch targets: min 44×44px
- Swipe gestures sur checkpoints
- Keyboard natif adapté (email, number, text)
- Fullscreen camera API
- Vibration feedback sur succès

---

## 🎯 Prochaines étapes

### Phase 1: Backend API
- [ ] Setup Node.js + Express/NestJS
- [ ] Base de données PostgreSQL/MongoDB
- [ ] Authentification JWT
- [ ] CRUD shifts/checkpoints/incidents
- [ ] Génération PDF automatique

### Phase 2: Fonctionnalités avancées
- [ ] Vrai GPS avec Google Maps API
- [ ] Scanner QR code (react-qr-reader)
- [ ] NFC (Web NFC API - Android Chrome)
- [ ] Notifications push
- [ ] Mode offline réel (IndexedDB + Service Worker)

### Phase 3: Administration
- [ ] Dashboard admin
- [ ] Gestion sites/checkpoints
- [ ] Gestion utilisateurs
- [ ] Analytics et KPIs

### Phase 4: Production
- [ ] Tests E2E (Playwright)
- [ ] CI/CD pipeline
- [ ] Monitoring (Sentry)
- [ ] Déploiement iOS/Android (Capacitor)

---

## 📞 Contact & Support

**Prototype créé par**: [Votre Nom]  
**Date**: Novembre 2025  
**Version**: 1.0.0 (MVP Prototype)

---

## 🎨 Design Tokens

Voir fichiers:
- `src/index.css` - Variables CSS
- `tailwind.config.ts` - Configuration Tailwind

### Couleurs principales
- **Primary**: Bleu sécurité (`hsl(215 85% 35%)`)
- **Success**: Vert validation (`hsl(145 65% 45%)`)
- **Warning**: Orange alerte (`hsl(35 90% 55%)`)
- **Danger**: Rouge critique (`hsl(0 75% 50%)`)

---

## ✅ Checklist Cahier des charges

- [x] Login avec 2FA placeholder
- [x] Démarrer/terminer shift
- [x] Sélection site
- [x] Liste checkpoints ordonnée
- [x] Distance GPS
- [x] Statut checkpoints
- [x] Barre progression
- [x] Validation GPS/QR/NFC
- [x] Photos obligatoires/optionnelles
- [x] Notes + timestamp
- [x] Formulaire incident
- [x] Gravité incident
- [x] Résumé shift
- [x] Signature digitale
- [x] Confirmation fin shift
- [x] Aperçu rapport PDF
- [x] Dashboard manager
- [x] Filtres rapports
- [x] Téléchargement PDF
- [x] Email automatique
- [x] Badge mode offline
- [x] Fallback GPS → QR/NFC
- [x] Vignettes photos
- [x] Notification push (placeholder)
- [x] JWT mock
- [x] Design responsive
- [x] Kit UI complet

**Prototype complet prêt pour présentation client! ✨**
