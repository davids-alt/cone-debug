/*
  # Add user_id column to partner_requests

  1. Changes
    - Add `user_id` column to `partner_requests` table
    - Link to auth.users
    - Allow null (for cases where user hasn't been created yet)
  
  2. Purpose
    - Track which auth user created each partner request
    - Enable proper request management after user creation
*/

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'partner_requests' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE partner_requests 
    ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;
