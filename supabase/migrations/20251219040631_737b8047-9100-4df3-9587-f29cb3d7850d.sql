-- Drop existing policies on incidents
DROP POLICY IF EXISTS "Users can view incidents" ON public.incidents;
DROP POLICY IF EXISTS "Agents can create incidents" ON public.incidents;
DROP POLICY IF EXISTS "Agents can update their own incidents" ON public.incidents;
DROP POLICY IF EXISTS "Managers can delete incidents" ON public.incidents;

-- Recreate policies with explicit authentication check
CREATE POLICY "Users can view incidents" 
ON public.incidents 
FOR SELECT 
USING (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM rounds
    JOIN shifts ON shifts.id = rounds.shift_id
    WHERE rounds.id = incidents.round_id 
    AND (shifts.agent_id = auth.uid() OR has_role(auth.uid(), 'manager'::app_role))
  )
);

CREATE POLICY "Agents can create incidents" 
ON public.incidents 
FOR INSERT 
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND EXISTS (
    SELECT 1 FROM rounds
    JOIN shifts ON shifts.id = rounds.shift_id
    WHERE rounds.id = incidents.round_id 
    AND shifts.agent_id = auth.uid()
  )
);

CREATE POLICY "Agents can update their own incidents" 
ON public.incidents 
FOR UPDATE 
USING (
  auth.uid() IS NOT NULL 
  AND (
    EXISTS (
      SELECT 1 FROM rounds
      JOIN shifts ON shifts.id = rounds.shift_id
      WHERE rounds.id = incidents.round_id 
      AND shifts.agent_id = auth.uid()
    ) 
    OR has_role(auth.uid(), 'manager'::app_role)
  )
);

CREATE POLICY "Managers can delete incidents" 
ON public.incidents 
FOR DELETE 
USING (auth.uid() IS NOT NULL AND has_role(auth.uid(), 'manager'::app_role));