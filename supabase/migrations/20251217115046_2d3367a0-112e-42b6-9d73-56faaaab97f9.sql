
-- Table des sites
CREATE TABLE public.sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des checkpoints (points de contrôle par site)
CREATE TABLE public.checkpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  "order" INTEGER NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  qr_code TEXT,
  photo_required BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des shifts (périodes de travail des agents)
CREATE TABLE public.shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_time TIMESTAMP WITH TIME ZONE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'in-progress' CHECK (status IN ('in-progress', 'completed')),
  signature TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des rondes (patrouilles pendant un shift)
CREATE TABLE public.rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_time TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'in-progress' CHECK (status IN ('in-progress', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des validations de checkpoints (pendant une ronde)
CREATE TABLE public.checkpoint_validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
  checkpoint_id UUID NOT NULL REFERENCES public.checkpoints(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'skipped')),
  validated_at TIMESTAMP WITH TIME ZONE,
  photo TEXT,
  notes TEXT,
  distance DOUBLE PRECISION,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des incidents
CREATE TABLE public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  photos TEXT[] DEFAULT '{}',
  location_lat DOUBLE PRECISION,
  location_lng DOUBLE PRECISION,
  actions TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table des rapports contrôleurs
CREATE TABLE public.controller_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  controller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  site_id UUID NOT NULL REFERENCES public.sites(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  report TEXT NOT NULL,
  photos TEXT[] DEFAULT '{}',
  location_lat DOUBLE PRECISION NOT NULL,
  location_lng DOUBLE PRECISION NOT NULL,
  agent_present BOOLEAN NOT NULL,
  agent_working_properly BOOLEAN NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Activer RLS sur toutes les tables
ALTER TABLE public.sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkpoint_validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.controller_reports ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour sites (tous peuvent lire, manager peut modifier)
CREATE POLICY "Authenticated users can view sites"
  ON public.sites FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can insert sites"
  ON public.sites FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers can update sites"
  ON public.sites FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers can delete sites"
  ON public.sites FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'manager'::app_role));

-- Politiques RLS pour checkpoints (tous peuvent lire, manager peut modifier)
CREATE POLICY "Authenticated users can view checkpoints"
  ON public.checkpoints FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Managers can insert checkpoints"
  ON public.checkpoints FOR INSERT
  TO authenticated
  WITH CHECK (has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers can update checkpoints"
  ON public.checkpoints FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Managers can delete checkpoints"
  ON public.checkpoints FOR DELETE
  TO authenticated
  USING (has_role(auth.uid(), 'manager'::app_role));

-- Politiques RLS pour shifts
CREATE POLICY "Agents can view their own shifts"
  ON public.shifts FOR SELECT
  TO authenticated
  USING (agent_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Agents can create their own shifts"
  ON public.shifts FOR INSERT
  TO authenticated
  WITH CHECK (agent_id = auth.uid());

CREATE POLICY "Agents can update their own shifts"
  ON public.shifts FOR UPDATE
  TO authenticated
  USING (agent_id = auth.uid());

-- Politiques RLS pour rounds
CREATE POLICY "Users can view rounds of their shifts"
  ON public.rounds FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shifts 
      WHERE shifts.id = rounds.shift_id 
      AND (shifts.agent_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role))
    )
  );

CREATE POLICY "Agents can create rounds in their shifts"
  ON public.rounds FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.shifts 
      WHERE shifts.id = shift_id 
      AND shifts.agent_id = auth.uid()
    )
  );

CREATE POLICY "Agents can update their rounds"
  ON public.rounds FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shifts 
      WHERE shifts.id = rounds.shift_id 
      AND shifts.agent_id = auth.uid()
    )
  );

-- Politiques RLS pour checkpoint_validations
CREATE POLICY "Users can view checkpoint validations"
  ON public.checkpoint_validations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rounds
      JOIN public.shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = checkpoint_validations.round_id
      AND (shifts.agent_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role))
    )
  );

CREATE POLICY "Agents can create checkpoint validations"
  ON public.checkpoint_validations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rounds
      JOIN public.shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = round_id
      AND shifts.agent_id = auth.uid()
    )
  );

CREATE POLICY "Agents can update checkpoint validations"
  ON public.checkpoint_validations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rounds
      JOIN public.shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = checkpoint_validations.round_id
      AND shifts.agent_id = auth.uid()
    )
  );

-- Politiques RLS pour incidents
CREATE POLICY "Users can view incidents"
  ON public.incidents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rounds
      JOIN public.shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = incidents.round_id
      AND (shifts.agent_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role))
    )
  );

CREATE POLICY "Agents can create incidents"
  ON public.incidents FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rounds
      JOIN public.shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = round_id
      AND shifts.agent_id = auth.uid()
    )
  );

-- Politiques RLS pour controller_reports
CREATE POLICY "Controllers can view their own reports"
  ON public.controller_reports FOR SELECT
  TO authenticated
  USING (controller_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role));

CREATE POLICY "Controllers can create their own reports"
  ON public.controller_reports FOR INSERT
  TO authenticated
  WITH CHECK (controller_id = auth.uid() AND has_role(auth.uid(), 'controller'::app_role));

-- Trigger pour updated_at
CREATE TRIGGER update_sites_updated_at
  BEFORE UPDATE ON public.sites
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_checkpoints_updated_at
  BEFORE UPDATE ON public.checkpoints
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_shifts_updated_at
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index pour performances
CREATE INDEX idx_checkpoints_site_id ON public.checkpoints(site_id);
CREATE INDEX idx_shifts_agent_id ON public.shifts(agent_id);
CREATE INDEX idx_shifts_site_id ON public.shifts(site_id);
CREATE INDEX idx_shifts_date ON public.shifts(date);
CREATE INDEX idx_rounds_shift_id ON public.rounds(shift_id);
CREATE INDEX idx_checkpoint_validations_round_id ON public.checkpoint_validations(round_id);
CREATE INDEX idx_incidents_round_id ON public.incidents(round_id);
CREATE INDEX idx_controller_reports_controller_id ON public.controller_reports(controller_id);
CREATE INDEX idx_controller_reports_date ON public.controller_reports(date);
