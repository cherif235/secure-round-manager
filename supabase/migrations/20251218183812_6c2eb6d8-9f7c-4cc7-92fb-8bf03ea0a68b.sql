-- 1. SÉCURISER LA TABLE profiles
-- Supprimer l'ancienne politique qui permettait à tous les utilisateurs authentifiés de voir les profils
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

-- Recréer avec une politique plus restrictive
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

-- 2. SÉCURISER LA TABLE user_roles - CRITIQUE
-- Supprimer la politique dangereuse qui permet aux utilisateurs d'insérer leurs propres rôles
DROP POLICY IF EXISTS "Users can insert their own role" ON public.user_roles;

-- Seuls les managers peuvent assigner des rôles
CREATE POLICY "Managers can insert roles" 
ON public.user_roles 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'manager'::app_role));

-- Seuls les managers peuvent modifier des rôles
CREATE POLICY "Managers can update roles" 
ON public.user_roles 
FOR UPDATE 
USING (has_role(auth.uid(), 'manager'::app_role));

-- Seuls les managers peuvent supprimer des rôles
CREATE POLICY "Managers can delete roles" 
ON public.user_roles 
FOR DELETE 
USING (has_role(auth.uid(), 'manager'::app_role));