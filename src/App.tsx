import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Checkpoints from "./pages/Checkpoints";
import ValidateCheckpoint from "./pages/ValidateCheckpoint";
import ReportIncident from "./pages/ReportIncident";
import EndShift from "./pages/EndShift";
import ShiftReport from "./pages/ShiftReport";
import ManagerDashboard from "./pages/ManagerDashboard";
import NotFound from "./pages/NotFound";
import DocumentationPDF from "./pages/DocumentationPDF";
import DevisPDF from "./pages/DevisPDF";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/checkpoints" element={<Checkpoints />} />
          <Route path="/validate-checkpoint/:checkpointId" element={<ValidateCheckpoint />} />
          <Route path="/report-incident" element={<ReportIncident />} />
          <Route path="/end-shift" element={<EndShift />} />
          <Route path="/shift-report" element={<ShiftReport />} />
          <Route path="/manager" element={<ManagerDashboard />} />
          <Route path="/documentation" element={<DocumentationPDF />} />
          <Route path="/devis" element={<DevisPDF />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
