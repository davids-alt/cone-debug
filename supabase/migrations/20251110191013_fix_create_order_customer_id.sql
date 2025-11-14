/*
  # Fix customer_id in create_order_bank_transfer

  1. Changes
    - Set customer_id using auth.uid()
    - Make customer_id nullable or set a default
*/

-- First make customer_id nullable (orders can be created without login for some flows)
ALTER TABLE orders ALTER COLUMN customer_id DROP NOT NULL;

-- Update the function to set customer_id from auth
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
    RAISE EXCEPTION 'Vendor not found with slug: %', p_vendor_slug;
  END IF;

  -- Calculate subtotal - cast numeric to int
  SELECT COALESCE(SUM(FLOOR(mi.price_cve)::int * (elem->>'qty')::int), 0) INTO v_subtotal
  FROM jsonb_array_elements(p_items) elem
  JOIN menu_items mi ON mi.id = (elem->>'menu_item_id')::uuid;

  -- Fixed delivery fee: 100 CVE
  v_fee := CASE WHEN p_delivery_type = 'delivery' THEN 100 ELSE 0 END;
  v_total := v_subtotal + v_fee;

  -- Generate codes
  v_ref := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || rnd4();
  v_pick := 'P' || rnd4();
  v_drop := 'D' || rnd4();

  -- Insert order (using correct column names and setting customer_id)
  INSERT INTO orders (
    customer_id,
    vendor_id,
    status,
    delivery_type,
    payment_status,
    delivery_fee_cve,
    subtotal_cve,
    total_cve,
    delivery_address,
    notes,
    reference,
    pay_to_iban,
    pickup_code,
    delivery_code,
    created_by
  ) VALUES (
    auth.uid(),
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
    v_drop,
    auth.uid()
  ) RETURNING id INTO order_id;

  -- Insert order items - cast prices to int
  INSERT INTO order_items (order_id, menu_item_id, quantity, price_cve)
  SELECT 
    order_id,
    (elem->>'menu_item_id')::uuid,
    (elem->>'qty')::int,
    FLOOR(mi.price_cve)::int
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

GRANT EXECUTE ON FUNCTION create_order_bank_transfer TO authenticated, anon;