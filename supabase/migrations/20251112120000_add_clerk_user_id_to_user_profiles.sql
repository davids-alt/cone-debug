/*
  # Add Clerk user id reference to user_profiles

  1. Changes
    - Add `clerk_user_id` column when missing
    - Ensure uniqueness for quick lookups from the app context
*/

ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS clerk_user_id text UNIQUE;
