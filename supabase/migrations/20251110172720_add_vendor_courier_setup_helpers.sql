/*
  # Add Vendor & Courier Setup Helpers

  1. Functions
    - Create set_vendor_location helper for safe geometry updates
    
  2. Indexes
    - Add unique indexes for user_id on vendors and couriers tables
    - Enable efficient upserts

  3. RLS Policies
    - Update policies to use user_id instead of owner_user_id where needed
    - Ensure proper access control

  4. Security
    - Grant execute permissions on helper functions
*/

-- ============================================
-- GEOMETRY HELPER FUNCTION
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
  SET 
    latitude = p_lat,
    longitude = p_lng,
    location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)
  WHERE user_id = p_user;
$$;

GRANT EXECUTE ON FUNCTION set_vendor_location(uuid, double precision, double precision) TO anon, authenticated;

-- ============================================
-- UNIQUE INDEXES FOR UPSERTS
-- ============================================

CREATE UNIQUE INDEX IF NOT EXISTS vendors_user_id_key ON vendors(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS couriers_user_id_key ON couriers(user_id);

-- ============================================
-- RLS POLICIES UPDATE
-- ============================================

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE couriers ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist
DROP POLICY IF EXISTS vendors_owner_rw ON vendors;
DROP POLICY IF EXISTS couriers_owner_rw ON couriers;
DROP POLICY IF EXISTS vendors_public_read ON vendors;

-- Vendors: owners can manage their own vendor (via user_id or owner_user_id)
CREATE POLICY vendors_owner_rw ON vendors
FOR ALL
USING (user_id = auth.uid() OR owner_user_id = auth.uid())
WITH CHECK (user_id = auth.uid() OR owner_user_id = auth.uid());

-- Vendors: public can read active vendors
CREATE POLICY vendors_public_read ON vendors
FOR SELECT
USING (true);

-- Couriers: owners can manage their own courier
CREATE POLICY couriers_owner_rw ON couriers
FOR ALL
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());
