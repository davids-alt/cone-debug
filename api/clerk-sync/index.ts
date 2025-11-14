import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

    const event = req.body;

    // Clerk user data
    const { id: clerk_user_id, email_addresses, first_name, last_name, phone_numbers } = event.data;

    const email = email_addresses?.[0]?.email_address || null;
    const full_name = [first_name, last_name].filter(Boolean).join(' ') || null;
    const phone_number = phone_numbers?.[0]?.phone_number || null;

    // Optional: you can assign a default user_type (e.g. "client")
    const user_type = 'client';

    const { error } = await supabase.from('user_profiles').upsert(
      { clerk_user_id, email, full_name, phone_number, user_type },
      { onConflict: 'clerk_user_id' }
    );

    if (error) throw error;

    return res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('❌ Clerk webhook error:', error.message);
    return res.status(500).json({ error: error.message });
  }
}
