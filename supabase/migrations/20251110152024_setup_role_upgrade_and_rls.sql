/*
  # Setup Role Upgrade and RLS Policies

  1. Partner Requests
    - Ensure user_id and status columns exist
    - Add RLS policies for insert (anyone) and select (own requests)

  2. Vendors Table
    - Add owner_user_id, slug, name, phone columns
    - Add RLS: public read, owner full access

  3. Couriers Table
    - Add full_name, phone_number, transport_mode, verified columns
    - Map delivery_mode to transport_mode
    - Add RLS: owner full access

  4. Menu Items
    - Add RLS: public read

  5. Security
    - Enable RLS on all tables
    - Restrictive policies for data safety
*/

-- ============================================
-- PARTNER REQUESTS
-- ============================================

ALTER TABLE partner_requests 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE partner_requests 
ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending'
CHECK (status IN ('pending', 'approved', 'rejected'));

ALTER TABLE partner_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pr_insert_any ON partner_requests;
CREATE POLICY pr_insert_any ON partner_requests 
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS pr_select_self ON partner_requests;
CREATE POLICY pr_select_self ON partner_requests 
FOR SELECT USING (auth.uid() = user_id);

-- ============================================
-- VENDORS TABLE
-- ============================================

ALTER TABLE vendors 
ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE vendors 
ADD COLUMN IF NOT EXISTS slug text;

ALTER TABLE vendors 
ADD COLUMN IF NOT EXISTS name text;

ALTER TABLE vendors 
ADD COLUMN IF NOT EXISTS phone text;

-- Update existing vendors if needed
UPDATE vendors SET name = business_name WHERE name IS NULL AND business_name IS NOT NULL;
UPDATE vendors SET phone = phone_number WHERE phone IS NULL AND phone_number IS NOT NULL;

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vendors_public_read ON vendors;
CREATE POLICY vendors_public_read ON vendors 
FOR SELECT USING (true);

DROP POLICY IF EXISTS vendors_owner_rw ON vendors;
CREATE POLICY vendors_owner_rw ON vendors 
FOR ALL USING (owner_user_id = auth.uid()) 
WITH CHECK (owner_user_id = auth.uid());

-- ============================================
-- COURIERS TABLE
-- ============================================

ALTER TABLE couriers 
ADD COLUMN IF NOT EXISTS full_name text;

ALTER TABLE couriers 
ADD COLUMN IF NOT EXISTS phone_number text;

ALTER TABLE couriers 
ADD COLUMN IF NOT EXISTS transport_mode text 
CHECK (transport_mode IN ('foot', 'bike', 'moto', 'car'));

ALTER TABLE couriers 
ADD COLUMN IF NOT EXISTS verified boolean DEFAULT false;

-- Migrate delivery_mode to transport_mode if needed
UPDATE couriers 
SET transport_mode = delivery_mode 
WHERE transport_mode IS NULL AND delivery_mode IS NOT NULL;

ALTER TABLE couriers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS couriers_owner_rw ON couriers;
CREATE POLICY couriers_owner_rw ON couriers 
FOR ALL USING (user_id = auth.uid()) 
WITH CHECK (user_id = auth.uid());

-- ============================================
-- MENU ITEMS
-- ============================================

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS menu_public_read ON menu_items;
CREATE POLICY menu_public_read ON menu_items 
FOR SELECT USING (true);

DROP POLICY IF EXISTS menu_vendor_manage ON menu_items;
CREATE POLICY menu_vendor_manage ON menu_items 
FOR ALL USING (
  vendor_id IN (
    SELECT id FROM vendors WHERE owner_user_id = auth.uid()
  )
) WITH CHECK (
  vendor_id IN (
    SELECT id FROM vendors WHERE owner_user_id = auth.uid()
  )
);
