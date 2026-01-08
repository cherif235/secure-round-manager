-- Ajouter une colonne sector pour les contrôleurs
ALTER TABLE public.controller_reports 
ADD COLUMN sector text;

-- Rendre site_id nullable car les contrôleurs utilisent maintenant des secteurs
ALTER TABLE public.controller_reports 
ALTER COLUMN site_id DROP NOT NULL;