import { createClient } from '@supabase/supabase-js';

/**
 * Strip accidental surrounding quotes from env values copied from .env files.
 */
const stripQuotes = (raw) => {
  const trimmed = String(raw || '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
};

const isValidHttpUrl = (str) => {
  try {
    const url = new URL(str);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const isPlaceholder = (str) =>
  !str || /your-project-ref|your-publishable-key|your-anon-key|placeholder|example/i.test(str);

/**
 * Best-effort check to prevent accidentally shipping a Supabase secret / service_role key
 * in a public browser VITE_ variable. Never logs or returns the key itself.
 */
const isLikelySecretKey = (key) => {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;
  if (key.startsWith('eyJ')) {
    const parts = key.split('.');
    if (parts.length === 3) {
      try {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const json = JSON.parse(atob(base64));
        return json?.role === 'service_role';
      } catch {
        return false;
      }
    }
  }
  return false;
};

const supabaseUrl = stripQuotes(import.meta.env.VITE_SUPABASE_URL);
const supabasePublishableKey = stripQuotes(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);

const missingVars = [];
if (isPlaceholder(supabaseUrl) || !isValidHttpUrl(supabaseUrl)) {
  missingVars.push('VITE_SUPABASE_URL');
}
if (isPlaceholder(supabasePublishableKey) || supabasePublishableKey.length < 20) {
  missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');
}

const usesSecretKey = isLikelySecretKey(supabasePublishableKey);
const configured = missingVars.length === 0 && !usesSecretKey;

/**
 * Safe public status object for admin/reception UI diagnostics.
 * Never contains credential values or secrets.
 */
export const supabaseStatus = {
  configured,
  missingVars,
  reason: usesSecretKey
    ? 'VITE_SUPABASE_PUBLISHABLE_KEY appears to be a server-only secret/service_role key. Replace it with the browser-safe Publishable key and redeploy.'
    : configured
    ? null
    : `Missing or invalid environment variable(s): ${missingVars.join(', ')}. Database features are disabled until configured.`,
};

if (!configured) {
  console.warn(`[Supabase] ${supabaseStatus.reason}`);
}

// Client uses ONLY the browser-safe Publishable key (never Secret or service_role keys).
export const supabase = configured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
