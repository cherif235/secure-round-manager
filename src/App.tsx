/**
 * =============================================================================
 * APPLICATION PRINCIPALE - KGS SecureRounds
 * =============================================================================
 * 
 * Ce fichier est le point d'entrée de l'application React.
 * Il configure :
 * - Le routage (navigation entre les pages)
 * - L'authentification (connexion/déconnexion)
 * - Les providers globaux (cache, tooltips, notifications)
 * 
 * STRUCTURE DES ROUTES :
 * - Routes publiques : Accueil, Connexion, Documentation
 * - Routes Agent : Dashboard, Checkpoints, Validation, Incidents, Fin de shift
 * - Routes Manager : Dashboard manager, Générateur QR
 * - Routes Contrôleur : Dashboard contrôleur
 * 
 * @author Lovable
 * @version 1.0.0
 * =============================================================================
 */

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

/**
 * Sélection automatique du type de routeur.
 * - HashRouter : utilisé dans les contextes embarqués (iframe Lovable)
 * - BrowserRouter : utilisé en production normale
 */
const Router: React.ComponentType<{ children: React.ReactNode }> = (() => {
  const host = window.location.hostname;
  const isLovablePreview = host.endsWith('lovableproject.com') || host.endsWith('lovable.app');
  if (isLovablePreview) return HashRouter;

  let isEmbedded = false;
  try {
    isEmbedded = window.self !== window.top;
  } catch {
    isEmbedded = true;
  }

  return isEmbedded ? HashRouter : BrowserRouter;
})();

// =============================================================================
// IMPORTS DES PAGES
// =============================================================================

// Pages chargées immédiatement (critiques pour le premier affichage)
import Home from "./pages/Home";
import Login from "./pages/Login";

// Pages chargées à la demande (lazy loading pour optimiser les performances)
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Checkpoints = lazy(() => import("./pages/Checkpoints"));
const ValidateCheckpoint = lazy(() => import("./pages/ValidateCheckpoint"));
const ReportIncident = lazy(() => import("./pages/ReportIncident"));
const EndShift = lazy(() => import("./pages/EndShift"));
const ShiftReport = lazy(() => import("./pages/ShiftReport"));
const ManagerDashboard = lazy(() => import("./pages/ManagerDashboard"));
const ControllerDashboard = lazy(() => import("./pages/ControllerDashboard"));
const QRCodeGenerator = lazy(() => import("./pages/QRCodeGenerator"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DocumentationPDF = lazy(() => import("./pages/DocumentationPDF"));

/**
 * Configuration du client de requêtes (React Query).
 * Gère le cache des données et les requêtes API.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // Données considérées fraîches pendant 5 minutes
      gcTime: 1000 * 60 * 30,        // Cache conservé pendant 30 minutes
      refetchOnWindowFocus: false,   // Pas de rechargement au focus de la fenêtre
      retry: 1,                       // Une seule tentative de retry en cas d'erreur
    },
  },
});

/**
 * Composant d'affichage pendant le chargement des pages.
 */
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
  </div>
);

/**
 * Composant principal de l'application.
 * 
 * Hiérarchie des providers :
 * 1. QueryClientProvider : gestion du cache et des requêtes
 * 2. AuthProvider : gestion de l'authentification
 * 3. TooltipProvider : infobulles
 * 4. Router : navigation
 * 5. AppErrorBoundary : capture des erreurs React
 */
const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        {/* Notifications toast */}
        <Toaster />
        <Sonner />
        
        <Router>
          <AppErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* =========================================================
                    ROUTES PUBLIQUES
                    Accessibles sans connexion
                ========================================================= */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/documentation" element={<DocumentationPDF />} />

                {/* =========================================================
                    ROUTES AGENT
                    Réservées aux agents de sécurité
                ========================================================= */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/checkpoints"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <Checkpoints />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/validate-checkpoint/:checkpointId"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <ValidateCheckpoint />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/report-incident"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <ReportIncident />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/end-shift"
                  element={
                    <ProtectedRoute allowedRoles={['agent']}>
                      <EndShift />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/shift-report"
                  element={
                    <ProtectedRoute allowedRoles={['agent', 'manager']}>
                      <ShiftReport />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/shift-report/:shiftId"
                  element={
                    <ProtectedRoute allowedRoles={['agent', 'manager']}>
                      <ShiftReport />
                    </ProtectedRoute>
                  }
                />

                {/* =========================================================
                    ROUTES MANAGER
                    Réservées au responsable/manager
                ========================================================= */}
                <Route
                  path="/manager"
                  element={
                    <ProtectedRoute allowedRoles={['manager']}>
                      <ManagerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/qr-generator"
                  element={
                    <ProtectedRoute allowedRoles={['manager']}>
                      <QRCodeGenerator />
                    </ProtectedRoute>
                  }
                />

                {/* =========================================================
                    ROUTES CONTRÔLEUR
                    Réservées aux contrôleurs terrain
                ========================================================= */}
                <Route
                  path="/controller"
                  element={
                    <ProtectedRoute allowedRoles={['controller']}>
                      <ControllerDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Route 404 - Page non trouvée */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </AppErrorBoundary>
        </Router>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
