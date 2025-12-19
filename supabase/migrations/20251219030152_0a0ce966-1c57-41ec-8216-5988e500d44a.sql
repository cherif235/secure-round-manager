-- Add address column to controller_reports table
ALTER TABLE public.controller_reports 
ADD COLUMN location_address TEXT;