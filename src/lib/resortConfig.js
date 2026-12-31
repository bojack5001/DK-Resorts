/**
 * resortConfig.js — Non-gateway resort identity, tax display setting, and helpers.
 * Single place to adjust resort contact info and tax-included / tax-extra status.
 */

export const RESORT_INFO = {
  name: 'DK STAR RESORTS',
  legalName: 'D K STAR RESORTS',
  tagline: 'Royal Luxury Collection',
  supportPhone: '+91 94894 55977',
  supportEmail: 'dkstarresorts@gmail.com',
  address:
    'No 202/2, PONNIYAMMAN Kovil Street, KOLLAIMEDU VP MAHAL Backside, Vanjur, Vellore - 632006, Tamil Nadu, India',
  gstin: '33AAXFDK1234H1Z5',
};

/**
 * Tax display configuration preserved from the existing site setting.
 * Set `inclusive: false` and update `label` if rates should be displayed as taxes extra.
 */
export const TAX_CONFIG = {
  inclusive: true,
  label: 'Tax Inclusive',
};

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
