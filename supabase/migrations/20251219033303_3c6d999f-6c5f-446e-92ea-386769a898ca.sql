-- Add DELETE policies for managers on shifts and related tables

-- Policy for managers to delete shifts
CREATE POLICY "Managers can delete shifts"
ON public.shifts
FOR DELETE
USING (has_role(auth.uid(), 'manager'::app_role));

-- Policy for managers to delete rounds (needed for cascade)
CREATE POLICY "Managers can delete rounds"
ON public.rounds
FOR DELETE
USING (has_role(auth.uid(), 'manager'::app_role));

-- Policy for managers to delete checkpoint_validations (needed for cascade)
CREATE POLICY "Managers can delete checkpoint validations"
ON public.checkpoint_validations
FOR DELETE
USING (has_role(auth.uid(), 'manager'::app_role));

-- Policy for managers to delete incidents (needed for cascade)
CREATE POLICY "Managers can delete incidents"
ON public.incidents
FOR DELETE
USING (has_role(auth.uid(), 'manager'::app_role));

-- Policy for managers to delete controller reports
CREATE POLICY "Managers can delete controller reports"
ON public.controller_reports
FOR DELETE
USING (has_role(auth.uid(), 'manager'::app_role));