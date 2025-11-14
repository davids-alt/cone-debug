import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { Webhook, type WebhookRequiredHeaders } from 'https://esm.sh/svix@1.21.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, svix-id, svix-signature, svix-timestamp',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type ClerkWebhookPayload = {
  data: {
    id: string;
    first_name?: string | null;
    last_name?: string | null;
    email_addresses?: { email_address: string }[];
    phone_numbers?: { phone_number: string }[];
  };
  type: 'user.created' | 'user.updated' | string;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
  }

  const webhookSecret = Deno.env.get('CLERK_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return new Response('Missing server environment variables', { status: 500, headers: corsHeaders });
  }

  const payload = await req.text();
  const headers = {
    'svix-id': req.headers.get('svix-id') ?? '',
    'svix-signature': req.headers.get('svix-signature') ?? '',
    'svix-timestamp': req.headers.get('svix-timestamp') ?? '',
  } satisfies WebhookRequiredHeaders;

  let event: ClerkWebhookPayload;
  try {
    event = new Webhook(webhookSecret).verify(payload, headers) as ClerkWebhookPayload;
  } catch (error) {
    console.error('Webhook verification failed', error);
    return new Response('Invalid signature', { status: 400, headers: corsHeaders });
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const clerkUser = event.data;
  const email = clerkUser.email_addresses?.[0]?.email_address ?? null;
  const phone = clerkUser.phone_numbers?.[0]?.phone_number ?? null;
  const fullName = [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(' ') || null;

  const { error } = await client.from('user_profiles').upsert(
    {
      clerk_user_id: clerkUser.id,
      email,
      phone_number: phone,
      full_name: fullName,
      user_type: 'customer',
    },
    { onConflict: 'clerk_user_id' },
  );

  if (error) {
    console.error('Supabase upsert failed', error);
    return new Response('Database error', { status: 500, headers: corsHeaders });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});

// Deploy with: supabase functions deploy clerk-sync
// Webhook endpoint (per project): https://<project-ref>.supabase.co/functions/v1/clerk-sync
