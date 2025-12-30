-- Permettre aux agents de supprimer leurs propres shifts
DROP POLICY IF EXISTS "Agents can delete their shifts" ON shifts;
CREATE POLICY "Agents can delete their shifts"
ON shifts
FOR DELETE
USING (agent_id = auth.uid());