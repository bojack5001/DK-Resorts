# DK Star Resorts — Final Production Launch Checklist (10 / 10)

## 1. Supabase Database & Security
1. Open **Supabase Dashboard → DKStarResorts (`octgytjcnjlxynwfjcwo`) → SQL Editor**.
2. Paste and run `supabase/migrations/001_production_ops.sql`.
3. Create staff users in **Authentication → Users** (one `admin`, one `reception`).
4. Insert their roles into `public.staff_roles`:
   ```sql
   INSERT INTO public.staff_roles (user_id, email, role, name)
   VALUES ('<USER_UUID>', 'admin@yourdomain.com', 'admin', 'Deena');
   ```
5. Switch `Admin.jsx` and `Reception.jsx` login handlers to `supabase.auth.signInWithPassword(...)` once those users exist.
6. Confirm the exposed Secret key was deleted in **Project Settings → API Keys**.

## 2. Vercel Environment Variables
Already configured for **Production**:
- `VITE_SUPABASE_URL` = `https://octgytjcnjlxynwfjcwo.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` = your `sb_publishable_...` key

## 3. Business & Statutory Invoice Details
Open **Admin → Tax & Invoice** and enter your verified details:
- Registered Legal Name
- GSTIN (15-character)
- Registered Business Address
- Tax Invoice Series Prefix (e.g. `DKS-INV`)
- Confirm with your accountant: `Tax Inclusive` vs. `Tax Exclusive` and intra-state 5% GST (`CGST 2.5%` + `SGST 2.5%`).

## 4. Live Smoke Test (and cleanup)
1. Submit 1 test booking on `/booking` for a future date → confirm unique ID, `Confirmed` + `Unpaid`, downloadable Proforma.
2. Open `/reception` → **Guest Directory** → find the booking → click **Cash** → mark `Paid` → click **Doc** → verify **Paid Receipt / Tax Invoice**.
3. Open `/admin` → confirm the booking, payment, and audit trail entry appear → **Delete** the test booking and refresh to confirm it is removed from Supabase.
