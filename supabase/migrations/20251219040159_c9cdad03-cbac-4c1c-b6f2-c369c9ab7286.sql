-- Drop the overly permissive policy on checkpoints
DROP POLICY IF EXISTS "Authenticated users can view checkpoints" ON public.checkpoints;

-- Create a more restrictive policy: only managers and agents with shifts at the site can view checkpoints
CREATE POLICY "Users can view checkpoints for authorized sites" 
ON public.checkpoints 
FOR SELECT 
USING (
  has_role(auth.uid(), 'manager'::app_role) 
  OR EXISTS (
    SELECT 1 FROM shifts 
    WHERE shifts.site_id = checkpoints.site_id 
    AND shifts.agent_id = auth.uid()
  )
);