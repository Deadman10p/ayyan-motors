-- Initial migration for Ayyan Motors Supabase setup
-- Created from file-based database schema

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'customer',
  status TEXT NOT NULL DEFAULT 'active',
  name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Vehicles table
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  publication TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Products table (accessories)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  publication TEXT NOT NULL DEFAULT 'published',
  stock INTEGER NOT NULL DEFAULT 999,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Auctions table
CREATE TABLE IF NOT EXISTS public.auctions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID REFERENCES public.vehicles ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  start_price INTEGER NOT NULL DEFAULT 0,
  current_price INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'scheduled',
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Applications table (seller + auction applications)
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  kind TEXT NOT NULL, -- 'seller' or 'auction'
  user_id UUID REFERENCES public.profiles ON DELETE SET NULL,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  detail TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Feedback table
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  email TEXT,
  user_id UUID REFERENCES public.profiles ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in-app',
  audience TEXT NOT NULL DEFAULT 'all', -- 'all', 'sellers', 'auction-bidders'
  status TEXT NOT NULL DEFAULT 'active',
  read_by UUID[],
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 9. Audit log table
CREATE TABLE IF NOT EXISTS public.audit (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  at TIMESTAMPTZ DEFAULT now(),
  admin UUID REFERENCES public.profiles,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. Stock moves table
CREATE TABLE IF NOT EXISTS public.stock_moves (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID REFERENCES public.products ON DELETE CASCADE,
  reason TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 11. Row Level Security policies

-- Profiles: everyone can read, users can update own row
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Vehicles: everyone can read published
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published vehicles" ON public.vehicles FOR SELECT USING (publication = 'published');

-- Products: everyone can read published
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published products" ON public.products FOR SELECT USING (publication = 'published');

-- Auctions: everyone can read
ALTER TABLE public.auctions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read auctions" ON public.auctions FOR SELECT USING (true);

-- Applications: authenticated users can insert, everyone can read
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read applications" ON public.applications FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert applications" ON public.applications FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Feedback: authenticated users can insert, everyone can read
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read feedback" ON public.feedback FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert feedback" ON public.feedback FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Notifications: admin can manage, users can read matching ones
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read notifications" ON public.notifications FOR SELECT USING (true);

-- Audit: everyone can read
ALTER TABLE public.audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read audit" ON public.audit FOR SELECT USING (true);

-- Stock moves: authenticated users can manage
ALTER TABLE public.stock_moves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage stock moves" ON public.stock_moves FOR ALL USING (auth.role() = 'authenticated');

-- 12. Update timestamps trigger
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER handle_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER handle_vehicles_updated BEFORE UPDATE ON public.vehicles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER handle_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER handle_applications_updated BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
CREATE TRIGGER handle_feedback_updated BEFORE UPDATE ON public.feedback FOR EACH ROW EXECUTE FUNCTION handle_updated_at();