-- App state table for JSONB-based data storage
-- This maintains compatibility with the existing read/update contract

CREATE TABLE IF NOT EXISTS public.app_state (
  id TEXT PRIMARY KEY DEFAULT 'current',
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Allow anyone to read (for now, restrict in production)
ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read app_state" ON public.app_state FOR SELECT USING (true);
CREATE POLICY "Anyone can update app_state" ON public.app_state FOR UPDATE USING (true);
CREATE POLICY "Anyone can insert app_state" ON public.app_state FOR INSERT WITH CHECK (true);

-- Update timestamp trigger
CREATE TRIGGER handle_app_state_updated BEFORE UPDATE ON public.app_state FOR EACH ROW EXECUTE FUNCTION handle_updated_at();