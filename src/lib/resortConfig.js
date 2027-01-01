/**
 * resortConfig.js — Non-gateway resort identity, display contact info, and helpers.
 * Statutory invoice details (legal name, GSTIN, registered address, invoice series)
 * are intentionally NOT hardcoded here — they are configured by an authorized admin
 * in the Admin portal's "Invoice & Tax Settings" tab.
 */

export const RESORT_INFO = {
  name: 'DK STAR RESORTS',
  tagline: 'Royal Luxury Collection',
  supportPhone: '+91 94894 55977',
  supportEmail: 'dkstarresorts@gmail.com',
  address:
    'No 202/2, PONNIYAMMAN Kovil Street, KOLLAIMEDU VP MAHAL Backside, Vanjur, Vellore - 632006, Tamil Nadu, India',
  state: 'Tamil Nadu',
  paymentPolicy:
    'Payment is collected in cash at the resort reception during check-in. No online payment is required.',
};

/**
 * Default display label preserved from the existing site setting ("Tax Inclusive").
 * Actual GST rate (5%: CGST 2.5% + SGST 2.5%) and statutory settings live in bookingEngine / Admin Settings.
 */
export const TAX_CONFIG = {
  inclusive: true,
  label: 'Tax Inclusive (5% GST)',
  ratePercent: 5,
  cgstPercent: 2.5,
  sgstPercent: 2.5,
};

/**
 * Email delivery capability flag.
 * Set to true only after wiring a real transactional email backend (e.g. Resend / Supabase Edge Function).
 * Until then, the UI never claims an invoice or confirmation was emailed.
 */
export const EMAIL_SERVICE_CONFIGURED = false;

/**
 * True only when a room/hall rate is a valid numeric amount (including 0 for complimentary packages).
 */
export const hasConfiguredRate = (rate) =>
  rate !== null && rate !== undefined && rate !== '' && Number.isFinite(Number(rate));

/**
 * Formats a numeric INR amount cleanly without decimals when whole.
 */
export const formatINR = (amount) =>
  Number(amount).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
