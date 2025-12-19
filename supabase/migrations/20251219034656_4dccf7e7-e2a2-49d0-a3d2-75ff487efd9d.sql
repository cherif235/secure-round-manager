-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view sites" ON public.sites;

-- Create a more restrictive policy: only managers and users with shifts/reports on the site
CREATE POLICY "Users can view sites they have access to"
ON public.sites
FOR SELECT
USING (
  has_role(auth.uid(), 'manager'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.shifts 
    WHERE shifts.site_id = sites.id 
    AND shifts.agent_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.controller_reports 
    WHERE controller_reports.site_id = sites.id 
    AND controller_reports.controller_id = auth.uid()
  )
);