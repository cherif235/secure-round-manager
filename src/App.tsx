import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

// Use HashRouter in preview/embedded contexts (Lovable iframe) where History API can throw SecurityError.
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

// Eager load critical routes
import Home from "./pages/Home";
import Login from "./pages/Login";

// Lazy load other routes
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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes - keep cache longer
      refetchOnWindowFocus: false, // Avoid unnecessary refetches
      retry: 1, // Only retry once for faster failure
    },
  },
});

// Loading component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-pulse text-primary text-lg font-medium">Chargement...</div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Router>
          <AppErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/documentation" element={<DocumentationPDF />} />

                {/* Agent routes */}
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

                {/* Manager routes */}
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

                {/* Controller routes */}
                <Route
                  path="/controller"
                  element={
                    <ProtectedRoute allowedRoles={['controller']}>
                      <ControllerDashboard />
                    </ProtectedRoute>
                  }
                />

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
