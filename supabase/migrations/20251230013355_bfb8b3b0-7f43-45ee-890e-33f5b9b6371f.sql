-- Permettre à tous les utilisateurs authentifiés de voir tous les sites
DROP POLICY IF EXISTS "Users can view sites they have access to" ON sites;
CREATE POLICY "Authenticated users can view all sites"
ON sites
FOR SELECT
USING (auth.uid() IS NOT NULL);