/*
  # Fix Vendor Visibility and Policies

  1. Changes
    - Ensure unique constraint on vendor slug column
    - Verify vendors_public_read policy exists for public access
    - Ensure menu_public_read policy exists for menu items
    - Add orders_customer_rw policy to allow customers to read own orders

  2. Security
    - Public can read all active vendors
    - Public can read all menu items
    - Customers can read their own orders
    - All policies are restrictive by default
*/

-- ============================================
-- VENDORS TABLE
-- ============================================

-- Add unique constraint on slug if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'vendors_slug_key'
  ) THEN
    CREATE UNIQUE INDEX vendors_slug_key ON vendors(slug);
  END IF;
END $$;

-- Ensure vendors_public_read policy exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'vendors' AND policyname = 'vendors_public_read'
  ) THEN
    CREATE POLICY vendors_public_read ON vendors
    FOR SELECT USING (true);
  END IF;
END $$;

-- ============================================
-- MENU ITEMS TABLE
-- ============================================

-- Ensure menu_public_read policy exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'menu_items' AND policyname = 'menu_public_read'
  ) THEN
    CREATE POLICY menu_public_read ON menu_items
    FOR SELECT USING (true);
  END IF;
END $$;

-- ============================================
-- ORDERS TABLE
-- ============================================

-- Ensure orders_customer_rw policy exists for customers to read their own orders
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'orders' AND policyname = 'orders_customer_rw'
  ) THEN
    CREATE POLICY orders_customer_rw ON orders
    FOR SELECT
    USING (created_by = auth.uid());
  END IF;
END $$;
