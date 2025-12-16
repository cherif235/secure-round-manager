import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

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
      gcTime: 1000 * 60 * 10, // 10 minutes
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
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/checkpoints" element={<Checkpoints />} />
            <Route path="/validate-checkpoint/:checkpointId" element={<ValidateCheckpoint />} />
            <Route path="/report-incident" element={<ReportIncident />} />
            <Route path="/end-shift" element={<EndShift />} />
            <Route path="/shift-report" element={<ShiftReport />} />
            <Route path="/manager" element={<ManagerDashboard />} />
            <Route path="/controller" element={<ControllerDashboard />} />
            <Route path="/qr-generator" element={<QRCodeGenerator />} />
            <Route path="/documentation" element={<DocumentationPDF />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
