-- Permettre à tous les utilisateurs authentifiés de voir tous les checkpoints
DROP POLICY IF EXISTS "Users can view checkpoints for authorized sites" ON checkpoints;
CREATE POLICY "Authenticated users can view all checkpoints"
ON checkpoints
FOR SELECT
USING (auth.uid() IS NOT NULL);