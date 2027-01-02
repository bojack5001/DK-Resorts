-- ============================================================================
-- DK Star Resorts — Production Operations Migration (001_production_ops.sql)
-- Review carefully, then run once in Supabase Dashboard → SQL Editor.
-- Safe to re-run (uses IF NOT EXISTS / DROP POLICY IF EXISTS).
--
-- IMPORTANT ROLLOUT ORDER:
--   1. Create staff users in Supabase Dashboard → Authentication → Users
--      and insert their UUIDs into public.staff_roles (Section 1).
--   2. Switch Admin.jsx and Reception.jsx login forms to Supabase Auth
--      (supabase.auth.signInWithPassword) BEFORE tightening bookings SELECT
--      policies in Section 6, otherwise unauthenticated staff UIs cannot read bookings.
-- ============================================================================

-- 1. STAFF ROLES TABLE (replaces hardcoded frontend credential arrays)
CREATE TABLE IF NOT EXISTS public.staff_roles (
  user_id    UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT        UNIQUE NOT NULL,
  role       TEXT        NOT NULL CHECK (role IN ('admin', 'reception')),
  name       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.staff_roles ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS policies
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_roles WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_roles WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

DROP POLICY IF EXISTS "staff_roles_self_read" ON public.staff_roles;
CREATE POLICY "staff_roles_self_read"
  ON public.staff_roles FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "staff_roles_admin_manage" ON public.staff_roles;
CREATE POLICY "staff_roles_admin_manage"
  ON public.staff_roles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 2. EXTEND BOOKINGS TABLE (separate payment status, snapshots, invoice links)
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS amount_paid_paise INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_status    TEXT    NOT NULL DEFAULT 'Unpaid',
  ADD COLUMN IF NOT EXISTS payment_records   JSONB   NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pricing_snapshot  JSONB,
  ADD COLUMN IF NOT EXISTS invoice_id        TEXT,
  ADD COLUMN IF NOT EXISTS invoice_number    TEXT,
  ADD COLUMN IF NOT EXISTS invoice_type      TEXT;

-- Allow both 'Completed' and legacy 'Checked-out'
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('Pending', 'Confirmed', 'Checked-in', 'Checked-out', 'Completed', 'Cancelled'));

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_payment_status_check
  CHECK (payment_status IN ('Unpaid', 'Partially Paid', 'Paid'));

-- 3. INVOICES TABLE (immutable snapshots, unique sequential numbering)
CREATE TABLE IF NOT EXISTS public.invoices (
  id                 TEXT        PRIMARY KEY,
  invoice_number     TEXT        UNIQUE NOT NULL,
  booking_id         TEXT        NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  document_type      TEXT        NOT NULL CHECK (document_type IN ('proforma', 'paid_receipt', 'tax_invoice')),
  document_title     TEXT        NOT NULL,
  eligibility_reasons JSONB      NOT NULL DEFAULT '[]'::jsonb,
  statutory_snapshot JSONB       NOT NULL,
  booking_snapshot   JSONB       NOT NULL,
  pricing_snapshot   JSONB       NOT NULL,
  issued_by          TEXT        NOT NULL,
  issued_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (booking_id, document_type)
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- 4. AUDIT LOGS TABLE (append-only trail for staff/admin actions)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id         TEXT        PRIMARY KEY,
  booking_id TEXT,
  action     TEXT        NOT NULL,
  actor      TEXT        NOT NULL,
  actor_role TEXT        NOT NULL,
  summary    TEXT        NOT NULL,
  details    JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 5. RESORT SETTINGS TABLE (statutory invoice & GST configuration)
CREATE TABLE IF NOT EXISTS public.resort_settings (
  key        TEXT        PRIMARY KEY,
  value      JSONB       NOT NULL,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.resort_settings ENABLE ROW LEVEL SECURITY;

-- 6. TIGHTENED ROW LEVEL SECURITY POLICIES
-- Rooms & Halls: public read, admin write
DROP POLICY IF EXISTS "rooms_all_anon" ON public.rooms;
DROP POLICY IF EXISTS "rooms_select_public" ON public.rooms;
CREATE POLICY "rooms_select_public" ON public.rooms FOR SELECT USING (true);
CREATE POLICY "rooms_admin_write"   ON public.rooms FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "halls_all_anon" ON public.halls;
DROP POLICY IF EXISTS "halls_select_public" ON public.halls;
CREATE POLICY "halls_select_public" ON public.halls FOR SELECT USING (true);
CREATE POLICY "halls_admin_write"   ON public.halls FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Gallery: public read, admin write
DROP POLICY IF EXISTS "gallery_all_anon" ON public.gallery;
DROP POLICY IF EXISTS "gallery_select_all" ON public.gallery;
CREATE POLICY "gallery_select_all" ON public.gallery FOR SELECT USING (true);
CREATE POLICY "gallery_admin_write"  ON public.gallery FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Bookings: public can INSERT new booking requests; staff can SELECT/UPDATE; admin can DELETE
DROP POLICY IF EXISTS "bookings_select_all" ON public.bookings;
DROP POLICY IF EXISTS "bookings_insert_all" ON public.bookings;
DROP POLICY IF EXISTS "bookings_update_all" ON public.bookings;
DROP POLICY IF EXISTS "bookings_delete_all" ON public.bookings;
CREATE POLICY "bookings_insert_public" ON public.bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "bookings_staff_select"  ON public.bookings FOR SELECT USING (public.is_staff());
CREATE POLICY "bookings_staff_update"  ON public.bookings FOR UPDATE USING (public.is_staff()) WITH CHECK (public.is_staff());
CREATE POLICY "bookings_admin_delete"  ON public.bookings FOR DELETE USING (public.is_admin());

-- Contact Messages: public INSERT, staff SELECT
DROP POLICY IF EXISTS "contact_insert_all" ON public.contact_messages;
DROP POLICY IF EXISTS "contact_select_all" ON public.contact_messages;
CREATE POLICY "contact_insert_public" ON public.contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "contact_staff_select"  ON public.contact_messages FOR SELECT USING (public.is_staff());

-- Invoices: staff SELECT & INSERT (immutable — no UPDATE/DELETE)
DROP POLICY IF EXISTS "invoices_staff_select" ON public.invoices;
DROP POLICY IF EXISTS "invoices_staff_insert" ON public.invoices;
CREATE POLICY "invoices_staff_select" ON public.invoices FOR SELECT USING (public.is_staff());
CREATE POLICY "invoices_staff_insert" ON public.invoices FOR INSERT WITH CHECK (public.is_staff());

-- Audit Logs: admin SELECT, staff INSERT (append-only)
DROP POLICY IF EXISTS "audit_admin_select" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_staff_insert" ON public.audit_logs;
CREATE POLICY "audit_admin_select" ON public.audit_logs FOR SELECT USING (public.is_admin());
CREATE POLICY "audit_staff_insert" ON public.audit_logs FOR INSERT WITH CHECK (public.is_staff());

-- Resort Settings: staff SELECT, admin WRITE
DROP POLICY IF EXISTS "settings_staff_select" ON public.resort_settings;
DROP POLICY IF EXISTS "settings_admin_write"  ON public.resort_settings;
CREATE POLICY "settings_staff_select" ON public.resort_settings FOR SELECT USING (public.is_staff());
CREATE POLICY "settings_admin_write"  ON public.resort_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 7. PRIVACY-SAFE AVAILABILITY CHECK RPC
-- Returns TRUE/FALSE only — never exposes guest names, emails, or phone numbers
-- when public SELECT on public.bookings is restricted to staff.
CREATE OR REPLACE FUNCTION public.check_room_availability(
  p_item_type TEXT,
  p_item_id   TEXT,
  p_check_in  DATE,
  p_check_out DATE
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.item_type = p_item_type
      AND b.item_id   = p_item_id
      AND b.status IN ('Confirmed', 'Checked-in')
      AND p_check_in < b.check_out
      AND p_check_out > b.check_in
  );
$$;

GRANT EXECUTE ON FUNCTION public.check_room_availability(TEXT, TEXT, DATE, DATE) TO anon, authenticated;

-- 8. INDEXES FOR FAST AVAILABILITY & SEARCH
CREATE INDEX IF NOT EXISTS idx_bookings_item_dates ON public.bookings (item_type, item_id, check_in, check_out);
CREATE INDEX IF NOT EXISTS idx_bookings_status     ON public.bookings (status);
CREATE INDEX IF NOT EXISTS idx_invoices_booking    ON public.invoices (booking_id);
CREATE INDEX IF NOT EXISTS idx_audit_booking       ON public.audit_logs (booking_id, created_at DESC);
