-- MASSIVE REFACTOR: Firebase UID Support & New Features
-- CAUTION: This will drop your existing MVP tables to apply the new TEXT-based schema.

DROP TABLE IF EXISTS public.advertisements CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.kitchen_polls CASCADE;
DROP TABLE IF EXISTS public.academy_modules CASCADE;
DROP TABLE IF EXISTS public.account_invites CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
DROP TABLE IF EXISTS public.feedback CASCADE;
DROP TABLE IF EXISTS public.subscriptions CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.food_items CASCADE;
DROP TABLE IF EXISTS public.restaurants CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Enable UUID extension just in case
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users table (Firebase UI is TEXT, Supabase Auth is UUID. We use TEXT to support both)
CREATE TABLE public.users (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK (role IN ('consumer', 'admin', 'partner', 'driver')),
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    wallet_balance NUMERIC DEFAULT 0.00,
    credits INTEGER DEFAULT 0, -- Driver rating credits
    location_lat NUMERIC,
    location_lng NUMERIC,
    pin TEXT,
    home_address TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Restaurants (Managed by Partners)
CREATE TABLE public.restaurants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_id TEXT REFERENCES public.users(id) NOT NULL,
    driver_id TEXT REFERENCES public.users(id), -- Dedicated delivery partner
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    location_lat NUMERIC,
    location_lng NUMERIC,
    is_active BOOLEAN DEFAULT false,
    rating NUMERIC DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Food Items
CREATE TABLE public.food_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID REFERENCES public.restaurants(id) NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL, -- Final price including markup
    base_price NUMERIC, -- Original partner price
    image_url TEXT,
    is_active BOOLEAN DEFAULT true,
    item_type TEXT NOT NULL CHECK (item_type IN ('thali', 'prasad', 'grocery', 'alacarte')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Orders
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consumer_id TEXT REFERENCES public.users(id) NOT NULL,
    restaurant_id UUID REFERENCES public.restaurants(id) NOT NULL,
    driver_id TEXT REFERENCES public.users(id),
    status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'preparing', 'ready', 'picked_up', 'arrived', 'completed', 'cancelled')),
    total_amount NUMERIC NOT NULL,
    delivery_fee NUMERIC NOT NULL DEFAULT 0.00,
    platform_fee NUMERIC NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('wallet', 'upi_screenshot', 'cod', 'prepaid')),
    payment_status TEXT NOT NULL CHECK (payment_status IN ('pending', 'verified', 'failed')),
    delivery_address TEXT,
    delivery_lat NUMERIC,
    delivery_lng NUMERIC,
    pickup_confirmed_by_partner BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Order Items
CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id) NOT NULL,
    food_item_id UUID REFERENCES public.food_items(id) NOT NULL,
    quantity INTEGER NOT NULL,
    price NUMERIC NOT NULL
);

-- 6. Subscriptions
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    consumer_id TEXT REFERENCES public.users(id) NOT NULL,
    restaurant_id UUID REFERENCES public.restaurants(id) NOT NULL,
    plan_name TEXT NOT NULL,
    daily_price NUMERIC NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'cancelled')),
    items_included TEXT, -- JSON string of customizable items
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Feedback
CREATE TABLE public.feedback (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES public.orders(id),
    user_id TEXT REFERENCES public.users(id) NOT NULL,
    target_id TEXT NOT NULL,
    target_type TEXT NOT NULL CHECK (target_type IN ('restaurant', 'driver')),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    reply TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Transactions
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT REFERENCES public.users(id) NOT NULL,
    amount NUMERIC NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('topup', 'deduction', 'earning', 'refund')),
    description TEXT,
    status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
    proof_image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 9. Notifications (NEW)
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id TEXT REFERENCES public.users(id) NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('wallet_request', 'order_status', 'feedback_request', 'system')),
    status TEXT NOT NULL CHECK (status IN ('unread', 'read', 'accepted', 'rejected')),
    related_id TEXT, -- e.g., order ID or requested amount
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. Advertisements (NEW)
CREATE TABLE public.advertisements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    image_url TEXT NOT NULL,
    link_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. CMS Extensions
CREATE TABLE public.account_invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL, email TEXT NOT NULL, password_temp TEXT NOT NULL, role TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TABLE public.academy_modules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL, video_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
CREATE TABLE public.kitchen_polls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question TEXT NOT NULL, is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Policies (Simplified for dev)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertisements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all public users" ON public.users FOR ALL USING (true);
CREATE POLICY "Allow all public restaurants" ON public.restaurants FOR ALL USING (true);
CREATE POLICY "Allow all public food_items" ON public.food_items FOR ALL USING (true);
CREATE POLICY "Allow all public orders" ON public.orders FOR ALL USING (true);
CREATE POLICY "Allow all public order_items" ON public.order_items FOR ALL USING (true);
CREATE POLICY "Allow all public subscriptions" ON public.subscriptions FOR ALL USING (true);
CREATE POLICY "Allow all public feedback" ON public.feedback FOR ALL USING (true);
CREATE POLICY "Allow all public transactions" ON public.transactions FOR ALL USING (true);
CREATE POLICY "Allow all public notifications" ON public.notifications FOR ALL USING (true);
CREATE POLICY "Allow all public advertisements" ON public.advertisements FOR ALL USING (true);

 - -   R E - A D D   T H I S   T R I G G E R   F O R   S U P A B A S E   A U T H   U S E R S   ( A d m i n ,   D r i v e r ,   P a r t n e r ) 
 C R E A T E   O R   R E P L A C E   F U N C T I O N   p u b l i c . h a n d l e _ n e w _ u s e r ( )   
 R E T U R N S   T R I G G E R   A S   \ $ \ $ 
 B E G I N 
     I N S E R T   I N T O   p u b l i c . u s e r s   ( i d ,   r o l e ,   n a m e ,   e m a i l ) 
     V A L U E S   ( 
         N E W . i d : : t e x t ,   
         C O A L E S C E ( N E W . r a w _ u s e r _ m e t a _ d a t a - > > ' r o l e ' ,   ' d r i v e r ' ) ,   
         C O A L E S C E ( N E W . r a w _ u s e r _ m e t a _ d a t a - > > ' n a m e ' ,   ' N e w   P a r t n e r ' ) ,   
         N E W . e m a i l 
     ) ; 
     R E T U R N   N E W ; 
 E N D ; 
 \ $ \ $   L A N G U A G E   p l p g s q l   S E C U R I T Y   D E F I N E R ; 
 
 D R O P   T R I G G E R   I F   E X I S T S   o n _ a u t h _ u s e r _ c r e a t e d   O N   a u t h . u s e r s ; 
 C R E A T E   T R I G G E R   o n _ a u t h _ u s e r _ c r e a t e d 
     A F T E R   I N S E R T   O N   a u t h . u s e r s 
     F O R   E A C H   R O W   E X E C U T E   P R O C E D U R E   p u b l i c . h a n d l e _ n e w _ u s e r ( ) ; 
  
 