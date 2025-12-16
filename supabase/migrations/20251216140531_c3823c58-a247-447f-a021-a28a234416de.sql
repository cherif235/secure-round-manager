-- Add INSERT policy for user_roles so users can set their own role during signup
CREATE POLICY "Users can insert their own role"
ON public.user_roles
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Add INSERT policy for profiles (backup - trigger usually handles this, but needed for edge cases)
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);