-- Allow agents to update their own incidents and managers to update any incident
CREATE POLICY "Agents can update their own incidents"
ON public.incidents
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM rounds
    JOIN shifts ON shifts.id = rounds.shift_id
    WHERE rounds.id = incidents.round_id
    AND shifts.agent_id = auth.uid()
  )
  OR has_role(auth.uid(), 'manager')
);