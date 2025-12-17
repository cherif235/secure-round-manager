-- Enable realtime for shifts table
ALTER PUBLICATION supabase_realtime ADD TABLE public.shifts;

-- Enable realtime for rounds table
ALTER PUBLICATION supabase_realtime ADD TABLE public.rounds;

-- Enable realtime for checkpoint_validations table
ALTER PUBLICATION supabase_realtime ADD TABLE public.checkpoint_validations;

-- Enable realtime for incidents table
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;

-- Enable realtime for controller_reports table
ALTER PUBLICATION supabase_realtime ADD TABLE public.controller_reports;