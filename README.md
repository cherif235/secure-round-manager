# KGS SecureRounds – Gestion des Rondes de Sécurité

Application web progressive (PWA) développée dans le cadre d'un projet d'étude pour **KGS Sécurité**, afin de digitaliser la gestion des rondes de sécurité sur le terrain.

## 🎯 Objectif

Remplacer les rapports papier par une solution mobile/web permettant aux agents de réaliser, valider et finaliser leurs rondes en temps réel, avec génération automatique de rapports PDF.

## 🚀 Fonctionnalités clés

- **Gestion des rondes** : démarrage, validation des points de contrôle, fin de vacation
- **Validation GPS + QR code** : vérification de la position de l'agent et scan des checkpoints
- **Photos et incidents** : capture photo obligatoire et signalement d'incidents géolocalisés
- **Signature digitale** : signature de l'agent en fin de shift
- **Rapports PDF** : génération automatique des rapports de vacation et de contrôle
- **Dashboard manager** : supervision en temps réel, statistiques, filtres, téléchargement PDF
- **Contrôleurs terrain** : rapports de contrôle inopiné avec position GPS et photos
- **Mode hors-ligne** : PWA avec mise en cache des données et ressources

## 👥 Rôles utilisateurs

- **Agent** : effectue les rondes et valide les checkpoints
- **Manager** : supervise les agents, consulte les rapports et les statistiques
- **Contrôleur** : effectue des contrôles inopinés sur les sites

## 🛠 Stack technique

| Domaine | Technologie |
|---------|-------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **UI / Composants** | shadcn/ui, Radix UI, Lucide Icons |
| **Graphiques** | Recharts |
| **Backend / BDD** | Supabase (PostgreSQL) |
| **Authentification** | Supabase Auth (email/mot de passe) |
| **Storage** | Supabase Storage (photos, signatures) |
| **Serverless** | Supabase Edge Functions (Node.js/TypeScript) |
| **Déploiement** | Vercel (frontend), Supabase (backend) |
| **PWA** | Vite PWA Plugin (manifest, service worker) |

## 🔒 Sécurité

- Authentification sécurisée avec JWT et gestion des sessions
- Row Level Security (RLS) sur toutes les tables de la base de données
- Edge Functions protégées avec vérification du rôle manager
- Validation et échappement des entrées utilisateurs (XSS)
- Aucune donnée mock en production

## 📦 Installation locale

```bash
git clone https://github.com/ton-repo/kgs-securounds.git
cd kgs-securounds
npm install
npm run dev
```

## 🌐 URL en production

https://kgsrounds.app

## 📄 Contexte

Projet d'étude (Master) – prototype fonctionnel proposé à KGS Sécurité pour moderniser le suivi des rondes de sécurité.
