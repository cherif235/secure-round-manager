-- Permettre aux agents de supprimer les validations de checkpoints de leurs rondes
DROP POLICY IF EXISTS "Agents can delete checkpoint validations" ON checkpoint_validations;
CREATE POLICY "Agents can delete checkpoint validations"
ON checkpoint_validations
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM rounds
    JOIN shifts ON shifts.id = rounds.shift_id
    WHERE rounds.id = checkpoint_validations.round_id
    AND shifts.agent_id = auth.uid()
  )
);

-- Permettre aux agents de supprimer les incidents de leurs rondes
DROP POLICY IF EXISTS "Agents can delete incidents" ON incidents;
CREATE POLICY "Agents can delete incidents"
ON incidents
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM rounds
    JOIN shifts ON shifts.id = rounds.shift_id
    WHERE rounds.id = incidents.round_id
    AND shifts.agent_id = auth.uid()
  )
);

-- Permettre aux agents de supprimer leurs propres rondes
DROP POLICY IF EXISTS "Agents can delete their rounds" ON rounds;
CREATE POLICY "Agents can delete their rounds"
ON rounds
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM shifts
    WHERE shifts.id = rounds.shift_id
    AND shifts.agent_id = auth.uid()
  )
);