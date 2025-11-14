# Coné Webhooks (Vercel)

This tiny project exposes **/api/clerk-sync** to receive Clerk `user.created` / `user.updated` events and upsert users into Supabase.

## Deploy

1. From the repo root, deploy only this folder:
   ```bash
   cd api-server
   npx vercel
   ```
2. When Vercel asks for build settings, keep the defaults (the provided `vercel.json` already disables framework detection).
3. After the first deploy, open the project dashboard → **Settings → Environment Variables** and add:
   - `CLERK_WEBHOOK_SECRET` – from Clerk Dashboard → Webhooks → Endpoint → Signing secret.
   - `SUPABASE_URL` – e.g. `https://xxxx.supabase.co`.
   - `SUPABASE_SERVICE_ROLE_KEY` – the service role key from Supabase (keep it server-side only).
4. Re-deploy (`npx vercel --prod`) or trigger a redeploy so the new env vars take effect.

## Clerk setup

1. In Clerk Dashboard, create a webhook endpoint pointing to your deployed function URL, e.g. `https://<vercel-app>.vercel.app/api/clerk-sync`.
2. Subscribe to `user.created` and `user.updated` events.
3. Paste the generated signing secret into Vercel as `CLERK_WEBHOOK_SECRET`.

## Database requirements

Ensure the Supabase `user_profiles` table contains a unique `clerk_user_id` column:

```sql
ALTER TABLE user_profiles
ADD COLUMN IF NOT EXISTS clerk_user_id text UNIQUE;
```

(If you followed the main Expo project migrations this column already exists.)

## Local testing

You can run the handler locally with Vercel CLI:

```bash
cd api-server
npx vercel dev
```

Use Clerk's webhook testing tools or `svix-cli` to send signed requests against `http://localhost:3000/api/clerk-sync`.
