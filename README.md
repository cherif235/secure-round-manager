# KGS Sécurité - Application de Gestion des Rondes

## Description

Application web progressive (PWA) de gestion des rondes de sécurité pour KGS Sécurité.

### Fonctionnalités principales

- **Gestion des rondes** : Démarrage, validation des points de contrôle, fin de ronde
- **Validation GPS/QR** : Double validation par géolocalisation et scan de QR code
- **Photos obligatoires** : Capture photo pour chaque point de contrôle
- **Signalement d'incidents** : Avec géolocalisation et photos
- **Rapports PDF** : Génération automatique de rapports de vacation
- **Tableau de bord** : Statistiques en temps réel pour managers
- **Mode hors-ligne** : Fonctionnement sans connexion internet (PWA)

### Rôles utilisateurs

1. **Agent** : Effectue les rondes et valide les points de contrôle
2. **Manager** : Supervise les agents, consulte les rapports
3. **Contrôleur** : Effectue des contrôles inopinés sur le terrain

## Technologies utilisées

- **Frontend** : React 18, TypeScript, Tailwind CSS
- **Backend** : Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- **PWA** : Vite PWA Plugin
- **UI** : Shadcn/ui, Lucide Icons
- **Graphiques** : Recharts

## Installation locale

```bash
# Cloner le repository
git clone [URL_DU_REPO]

# Installer les dépendances
npm install

# Lancer en développement
npm run dev
```

## Structure du projet

```
src/
├── components/     # Composants React réutilisables
├── hooks/          # Hooks personnalisés (useAuth, useShift, etc.)
├── pages/          # Pages de l'application
├── lib/            # Utilitaires et fonctions helper
├── integrations/   # Configuration Supabase
└── types/          # Types TypeScript
```

## Déploiement

L'application est configurée pour un déploiement automatique.

## Sécurité

- Authentification par email/mot de passe
- Politiques RLS (Row Level Security) sur toutes les tables
- Edge Functions sécurisées avec vérification des rôles
- Protection XSS et validation des entrées

## Contact

KGS Sécurité - Application développée sur mesure.
