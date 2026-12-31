# DK Star Resorts Website

React + Vite web application for DK Star Resorts (client booking portal, admin center, and reception desk).

## Environment Variable Setup (Supabase)

The app reads two **build-time** Vite environment variables in `src/lib/supabaseClient.js`:

- `VITE_SUPABASE_URL` — Your Supabase Project URL (`https://<project-ref>.supabase.co`)
- `VITE_SUPABASE_ANON_KEY` — Your Supabase browser-safe public key (`anon` JWT or `sb_publishable_...`)

> **Security:** Never place a Supabase `service_role` or `sb_secret_` key in `.env`, source control, or any `VITE_*` variable. Client code must only use the public anon/publishable key with Row Level Security (RLS) enabled in Supabase.

### Local Development

1. Copy `.env.example` to `.env` (already gitignored).
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Supabase Dashboard → Project Settings → API**.
3. Restart `npm run dev` or re-run `npm run build` after changing `.env`.

### Vercel Deployment Setup

Because Vite embeds `VITE_*` variables into the bundle during the **build step**:

1. Open **Vercel Dashboard → Your Project → Settings → Environment Variables**.
2. Add both exact variable names:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Enable them for **Production** and **Preview** (and **Development** if you use `vercel dev`).
4. Trigger a **new deployment** (**Deployments → Redeploy**) after adding or updating the variables — existing deployments will not pick them up automatically.

## Common Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Build production bundle into `dist/`
- `npm test` — Run unit tests (`node --test src/lib/__tests__/*.test.js`)
- `npm run lint` — Run ESLint on active site code
