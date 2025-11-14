/*
  # Production Orders with Bank Transfer

  1. Orders Table Updates
    - Add payment fields and reference tracking
    - Add PINs for pickup/delivery verification
    - Add payment proof and confirmation tracking

  2. Order Items Table
    - Create if not exists
    - Simple structure for order line items

  3. Courier Jobs Table
    - Create if not exists
    - Track courier assignments

  4. RLS Policies
    - Customer can read their orders
    - Vendor can read/update their orders
    - Courier can update assigned orders
    - Order items accessible by customer/vendor

  5. Helper Functions
    - create_order_bank_transfer: Create order with fixed delivery fee
    - attach_payment_proof: Customer uploads receipt
    - confirm_payment_by_ref: Verify payment (n8n/admin)
    - rnd4: Generate random 4-digit codes
*/

-- ============================================
-- ORDERS TABLE UPDATES
-- ============================================

ALTER TABLE orders ADD COLUMN IF NOT EXISTS reference text UNIQUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'unpaid';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pay_to_iban text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS proof_url text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_source text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_confirmed_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_code text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_code text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_by uuid DEFAULT auth.uid();
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_type text;

CREATE INDEX IF NOT EXISTS idx_orders_reference ON orders(reference);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);

-- Add payment_status constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage 
    WHERE table_name = 'orders' AND constraint_name LIKE '%payment_status%'
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check 
    CHECK (payment_status IN ('unpaid', 'awaiting_confirm', 'paid_verified', 'refunded'));
  END IF;
END $$;

-- ============================================
-- ORDER ITEMS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  menu_item_id uuid NOT NULL,
  quantity int NOT NULL CHECK (quantity > 0),
  price_cve int NOT NULL CHECK (price_cve >= 0),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- ============================================
-- COURIER JOBS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS courier_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id uuid NOT NULL,
  order_id uuid NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'picked_up', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courier_jobs_courier_id ON courier_jobs(courier_id);
CREATE INDEX IF NOT EXISTS idx_courier_jobs_order_id ON courier_jobs(order_id);

-- ============================================
-- RLS POLICIES
-- ============================================

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE courier_jobs ENABLE ROW LEVEL SECURITY;

-- Orders: Customer can read their own orders
DROP POLICY IF EXISTS orders_customer_rw ON orders;
CREATE POLICY orders_customer_rw ON orders
FOR SELECT
USING (created_by = auth.uid());

-- Orders: Vendor can read their orders
DROP POLICY IF EXISTS orders_vendor_read ON orders;
CREATE POLICY orders_vendor_read ON orders
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM vendors v 
    WHERE v.id = orders.vendor_id 
    AND (v.user_id = auth.uid() OR v.owner_user_id = auth.uid())
  )
);

-- Orders: Vendor can update their orders
DROP POLICY IF EXISTS orders_vendor_update ON orders;
CREATE POLICY orders_vendor_update ON orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM vendors v 
    WHERE v.id = orders.vendor_id 
    AND (v.user_id = auth.uid() OR v.owner_user_id = auth.uid())
  )
);

-- Orders: Courier can update assigned orders
DROP POLICY IF EXISTS orders_courier_update ON orders;
CREATE POLICY orders_courier_update ON orders
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM courier_jobs cj 
    WHERE cj.order_id = orders.id 
    AND cj.courier_id = auth.uid()
  )
);

-- Order Items: Accessible by customer and vendor
DROP POLICY IF EXISTS order_items_access ON order_items;
CREATE POLICY order_items_access ON order_items
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM orders o 
    WHERE o.id = order_items.order_id 
    AND (
      o.created_by = auth.uid()
      OR EXISTS (
        SELECT 1 FROM vendors v 
        WHERE v.id = o.vendor_id 
        AND (v.user_id = auth.uid() OR v.owner_user_id = auth.uid())
      )
    )
  )
);

-- Courier Jobs: Courier can manage their own jobs
DROP POLICY IF EXISTS courier_jobs_self ON courier_jobs;
CREATE POLICY courier_jobs_self ON courier_jobs
FOR ALL
USING (courier_id = auth.uid())
WITH CHECK (courier_id = auth.uid());

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Random 4-digit code generator
CREATE OR REPLACE FUNCTION rnd4()
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lpad((floor(random() * 10000))::int::text, 4, '0');
$$;

-- Create order with bank transfer
CREATE OR REPLACE FUNCTION create_order_bank_transfer(
  p_vendor_slug text,
  p_items jsonb,
  p_delivery_type text,
  p_address text,
  p_notes text
)
RETURNS TABLE(
  order_id uuid,
  reference text,
  amount_cve int,
  iban text,
  account_name text,
  qr_payload text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_vendor_id uuid;
  v_subtotal int := 0;
  v_fee int := 0;
  v_total int := 0;
  v_ref text;
  v_pick text;
  v_drop text;
BEGIN
  -- Find vendor
  SELECT id INTO v_vendor_id 
  FROM vendors 
  WHERE slug = p_vendor_slug 
  LIMIT 1;
  
  IF v_vendor_id IS NULL THEN
    RAISE EXCEPTION 'Vendor not found';
  END IF;

  -- Calculate subtotal
  SELECT COALESCE(SUM(mi.price_cve * (elem->>'qty')::int), 0) INTO v_subtotal
  FROM jsonb_array_elements(p_items) elem
  JOIN menu_items mi ON mi.id = (elem->>'menu_item_id')::uuid;

  -- Fixed delivery fee: 100 CVE
  v_fee := CASE WHEN p_delivery_type = 'delivery' THEN 100 ELSE 0 END;
  v_total := v_subtotal + v_fee;

  -- Generate codes
  v_ref := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || rnd4();
  v_pick := 'P' || rnd4();
  v_drop := 'D' || rnd4();

  -- Insert order
  INSERT INTO orders (
    vendor_id,
    status,
    delivery_type,
    payment_status,
    delivery_fee_cve,
    subtotal_cve,
    total_cve,
    address,
    notes,
    reference,
    pay_to_iban,
    pickup_code,
    delivery_code
  ) VALUES (
    v_vendor_id,
    'unpaid',
    p_delivery_type,
    'unpaid',
    v_fee,
    v_subtotal,
    v_total,
    p_address,
    p_notes,
    v_ref,
    'CV64 0001 0000 0000 0000 0000',
    v_pick,
    v_drop
  ) RETURNING id INTO order_id;

  -- Insert order items
  INSERT INTO order_items (order_id, menu_item_id, quantity, price_cve)
  SELECT 
    order_id,
    (elem->>'menu_item_id')::uuid,
    (elem->>'qty')::int,
    mi.price_cve
  FROM jsonb_array_elements(p_items) elem
  JOIN menu_items mi ON mi.id = (elem->>'menu_item_id')::uuid;

  -- Return payment details
  reference := v_ref;
  amount_cve := v_total;
  iban := 'CV64 0001 0000 0000 0000 0000';
  account_name := 'Coné Serviços';
  qr_payload := iban || '|' || amount_cve::text || '|' || reference || '|' || account_name;
  
  RETURN NEXT;
END;
$$;

GRANT EXECUTE ON FUNCTION create_order_bank_transfer TO authenticated;

-- Attach payment proof
CREATE OR REPLACE FUNCTION attach_payment_proof(
  p_order uuid,
  p_url text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE orders 
  SET payment_status = 'awaiting_confirm', 
      proof_url = p_url 
  WHERE id = p_order;
$$;

GRANT EXECUTE ON FUNCTION attach_payment_proof TO authenticated;

-- Confirm payment by reference (admin/n8n)
CREATE OR REPLACE FUNCTION confirm_payment_by_ref(
  p_reference text,
  p_amount int,
  p_source text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE orders
  SET payment_status = 'paid_verified',
      status = 'paid_verified',
      payment_source = p_source,
      payment_confirmed_at = now()
  WHERE reference = p_reference
    AND total_cve BETWEEN p_amount - 1 AND p_amount + 1;
$$;

GRANT EXECUTE ON FUNCTION confirm_payment_by_ref TO authenticated;

-- ============================================
-- MENU ITEMS RLS
-- ============================================

ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS menu_vendor_rw ON menu_items;
CREATE POLICY menu_vendor_rw ON menu_items
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM vendors v 
    WHERE v.id = menu_items.vendor_id 
    AND (v.user_id = auth.uid() OR v.owner_user_id = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM vendors v 
    WHERE v.id = menu_items.vendor_id 
    AND (v.user_id = auth.uid() OR v.owner_user_id = auth.uid())
  )
);

-- ============================================
-- UPDATE LOCATION HELPER
-- ============================================

CREATE OR REPLACE FUNCTION set_vendor_location(
  p_user uuid,
  p_lat double precision,
  p_lng double precision
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
AS $$
  UPDATE vendors
  SET latitude = p_lat,
      longitude = p_lng,
      location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)
  WHERE user_id = p_user OR owner_user_id = p_user;
$$;

GRANT EXECUTE ON FUNCTION set_vendor_location TO anon, authenticated;
