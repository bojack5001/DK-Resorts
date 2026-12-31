import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const isValidHttpUrl = (str) => {
  try {
    const url = new URL(str);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const isPlaceholder = (str) =>
  !str || /your-project-ref|your-anon-key|placeholder|example/i.test(str);

const missingVars = [];
if (isPlaceholder(supabaseUrl) || !isValidHttpUrl(supabaseUrl)) {
  missingVars.push('VITE_SUPABASE_URL');
}
if (isPlaceholder(supabaseAnonKey) || supabaseAnonKey.length < 20) {
  missingVars.push('VITE_SUPABASE_ANON_KEY');
}

const configured = missingVars.length === 0;

/**
 * Safe public status object for admin/reception UI diagnostics.
 * Never contains credential values or secrets.
 */
export const supabaseStatus = {
  configured,
  missingVars,
  reason: configured
    ? null
    : `Missing or invalid environment variable(s): ${missingVars.join(', ')}. Database features are disabled until configured.`,
};

if (!configured) {
  console.warn(`[Supabase] ${supabaseStatus.reason}`);
}

// Client uses ONLY the public anon key (never service-role keys in frontend code).
export const supabase = configured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
