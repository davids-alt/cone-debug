import { Webhook } from "svix";
import { createClient } from "@supabase/supabase-js";

/** Read raw body for signature verification */
async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8");
}

export default async function handler(req, res) {
  // CORS (allow Clerk)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, svix-id, svix-signature, svix-timestamp");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookSecret || !supabaseUrl || !supabaseServiceRoleKey) {
    return res.status(500).json({ error: "Missing env vars (CLERK_WEBHOOK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)" });
  }

  let payload;
  try {
    const rawBody = await readRawBody(req);

    const headers = {
      "svix-id": req.headers["svix-id"],
      "svix-timestamp": req.headers["svix-timestamp"],
      "svix-signature": req.headers["svix-signature"]
    };

    const wh = new Webhook(webhookSecret);
    // Verify throws if invalid
    wh.verify(rawBody, headers);

    payload = JSON.parse(rawBody);
  } catch (err) {
    console.error("Webhook verification failed:", err);
    return res.status(400).json({ error: "Invalid signature or JSON" });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
    const evt = payload;

    // Supported events: user.created, user.updated
    // Clerk user fields: evt.data.id, .first_name, .last_name, .email_addresses[]
    const data = evt?.data || {};
    const clerkId = data.id;
    const first = data.first_name || "";
    const last = data.last_name || "";
    const email = Array.isArray(data.email_addresses) && data.email_addresses.length > 0
      ? data.email_addresses[0].email_address
      : null;
    const fullName = [first, last].filter(Boolean).join(" ");

    const { error } = await supabase
      .from("user_profiles")
      .upsert(
        {
          clerk_user_id: clerkId,
          full_name: fullName || null,
          email: email || null,
          user_type: "customer" // default; can be updated later by your app
        },
        { onConflict: "clerk_user_id" }
      );

    if (error) {
      console.error("Supabase upsert error:", error);
      return res.status(500).json({ error: "Supabase upsert failed" });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Handler error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}
