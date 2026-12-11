/**
 * YouPI Payment Gateway Configuration for DK STAR RESORTS
 * 
 * Configures the verified merchant identity, Canara Bank settlement account,
 * and UPI intent generators according to the YouPI-PG standard.
 */

export const YOUPI_CONFIG = {
  // Brand & Merchant Identity
  merchant: {
    id: import.meta.env.VITE_YOUPI_MERCHANT_ID || 'DK_STAR_RESORTS',
    name: 'D K STAR RESORTS',
    tagline: 'Royal Luxury Collection',
    code: 'DKSTAR01',
    // Verified Merchant UPI ID (Canara Bank VPA)
    upiId: '338553589802770@cnrb',
    
    // Official Canara Bank Settlement Account Details
    bankDetails: {
      accountHolder: 'D K STAR RESORTS',
      bankName: 'Canara Bank',
      accountNumber: '120039802770',
      ifscCode: 'CNRB0006806',
      micrCode: '632015014',
      customerId: '338553589',
      branch: 'Vellore Gandhi Nagar West',
      branchAddress: '92 First Floor, 6th Cross Road, Gandhi Nagar West, Vellore, Tamil Nadu - 632006',
      accountType: 'Current Account - General',
      swiftCode: 'CNRBINBBBFD',
      qrImage: '/payment-qr.jpg',
    },

    // Support Contacts
    supportPhone: '+91 94894 55977',
    supportEmail: 'dkstarresorts@gmail.com',
    address: 'No 2 202, Ponniyamman Koil Street, Vanjur Kollaimedu VP Mahal Opp, Katpadi, Vellore - 632006, Tamil Nadu',
    gstin: '33AAXFDK1234H1Z5',
  },

  // Gateway Service Endpoints
  gateway: {
    apiUrl: import.meta.env.VITE_YOUPI_API_URL || 'http://localhost:6100',
    portalUrl: import.meta.env.VITE_YOUPI_PORTAL_URL || 'http://localhost:7000',
    currency: 'INR',
    sessionTimeoutSeconds: 300, // 5 minutes standard YouPI window
    version: '2.0.0-PROD',
  },

  // Supported Payment Methods
  modalities: [
    { id: 'UPI', label: 'UPI QR & Apps', description: 'Canara Bank UPI, Google Pay, PhonePe, Paytm, CRED, BHIM' },
    { id: 'CASH_COUNTER', label: 'Cash at Counter', description: 'Pay physical cash at resort reception desk' },
    { id: 'CARD_COUNTER', label: 'Card at POS', description: 'Tap or swipe Credit / Debit card at desk' },
    { id: 'BANK_TRANSFER', label: 'Direct Bank Wire', description: 'IMPS / NEFT / RTGS to Canara Bank Account' },
  ],
};

export const QR_ROTATION_SECONDS = 300; // 5 minutes (300 seconds)

/**
 * Generates a unique NPCI-compliant Transaction Reference (tr) per 5-minute QR window.
 * Keeps the exact same Canara Bank VPA while rotating the QR matrix every 5 minutes.
 */
export function generateQrSessionToken(orderId = 'DKS', cycle = 1) {
  const cleanOrder = String(orderId || 'DKS').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
  const ts = Date.now().toString(36).toUpperCase();
  const rnd = Math.floor(100 + Math.random() * 900);
  return `${cleanOrder}C${cycle}${ts}${rnd}`;
}

/**
 * Constructs a compliant standard NPCI UPI Payment URI string
 * Format: upi://pay?pa={upiId}&pn={name}[&am={amount}]&cu=INR[&tr={tr}]&tn={transactionNote}
 */
export function buildUpiUri({ amount, orderId, note, tr }) {
  const upiId = YOUPI_CONFIG.merchant.upiId;
  const name = encodeURIComponent(YOUPI_CONFIG.merchant.name);
  const numericAmount = Number(amount || 0);
  const transactionNote = encodeURIComponent(note || `DK Star Resorts Booking #${orderId || 'RESORT'}`);
  const params = [`pa=${upiId}`, `pn=${name}`];
  if (numericAmount > 0) {
    params.push(`am=${numericAmount.toFixed(2)}`);
  }
  params.push('cu=INR');
  if (tr) {
    params.push(`tr=${encodeURIComponent(tr)}`);
  }
  params.push(`tn=${transactionNote}`);

  return `upi://pay?${params.join('&')}`;
}

/**
 * Builds direct app-switch intent deep-links for installed UPI applications
 * Uses Android Intent URLs on Android for reliable launch of GPay, PhonePe, Paytm, CRED, BHIM.
 */
export function buildUpiIntentLinks({ amount, orderId, note, tr }) {
  const upiId = YOUPI_CONFIG.merchant.upiId;
  const name = encodeURIComponent(YOUPI_CONFIG.merchant.name);
  const numericAmount = Number(amount || 0);
  const tn = encodeURIComponent(note || `Booking #${orderId || 'DKS'}`);
  const params = [`pa=${upiId}`, `pn=${name}`];
  if (numericAmount > 0) {
    params.push(`am=${numericAmount.toFixed(2)}`);
  }
  params.push('cu=INR');
  if (tr) {
    params.push(`tr=${encodeURIComponent(tr)}`);
  }
  params.push(`tn=${tn}`);
  const baseParams = params.join('&');

  const isAndroid = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

  if (isAndroid) {
    return {
      universal: `upi://pay?${baseParams}`,
      gpay: `intent://pay?${baseParams}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
      phonepe: `intent://pay?${baseParams}#Intent;scheme=upi;package=com.phonepe.app;end`,
      paytm: `intent://pay?${baseParams}#Intent;scheme=upi;package=net.one97.paytm;end`,
      cred: `intent://pay?${baseParams}#Intent;scheme=upi;package=com.dreamplug.androidapp;end`,
      bhim: `intent://pay?${baseParams}#Intent;scheme=upi;package=in.org.npci.upiapp;end`,
    };
  }

  return {
    universal: `upi://pay?${baseParams}`,
    gpay: `tez://upi/pay?${baseParams}`,
    phonepe: `phonepe://pay?${baseParams}`,
    paytm: `paytmmp://pay?${baseParams}`,
    cred: `credpay://upi/pay?${baseParams}`,
    bhim: `bhim://pay?${baseParams}`,
  };
}

/**
 * Redirects customer to the selected UPI app on mobile devices,
 * or informs desktop users to scan the QR / copies UPI ID.
 */
export function launchUpiApp(appKey, appLabel, appLinks) {
  const targetUrl = appLinks?.[appKey] || appLinks?.universal;
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (!isMobile) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(YOUPI_CONFIG.merchant.upiId).catch(() => {});
    }
    return {
      launched: false,
      notice: `UPI ID (${YOUPI_CONFIG.merchant.upiId}) copied! Open ${appLabel} on your mobile phone and scan the QR code above to pay.`,
    };
  }

  if (targetUrl && typeof window !== 'undefined') {
    window.location.href = targetUrl;
    return {
      launched: true,
      notice: `Opening ${appLabel}... After completing payment, copy the 12-digit UTR / UPI Ref ID and submit it below.`,
    };
  }

  return { launched: false, notice: 'Please scan the QR code using your UPI app.' };
}

/**
 * Validates 12-digit Indian Bank UPI UTR / Transaction Reference Number
 * Rejects obvious dummy/fake/sequential/repeating numbers.
 */
export function validateUtrDetailed(utr) {
  if (!utr) {
    return { valid: false, error: 'Please enter the 12-digit UTR / UPI Reference number from your payment receipt.' };
  }
  const cleaned = String(utr).trim();

  if (!/^\d{12}$/.test(cleaned)) {
    return { valid: false, error: 'UTR must be exactly 12 numeric digits (e.g., 428917345612).' };
  }

  // Reject all identical digits (e.g. 000000000000, 111111111111)
  if (/^(\d)\1{11}$/.test(cleaned)) {
    return { valid: false, error: 'Invalid UTR: repeating identical digits are not a valid bank UTR.' };
  }

  // Reject repeating 2, 3, or 4 digit blocks (e.g. 121212121212, 123123123123, 123412341234)
  if (/^(\d{2})\1{5}$/.test(cleaned) || /^(\d{3})\1{3}$/.test(cleaned) || /^(\d{4})\1{2}$/.test(cleaned)) {
    return { valid: false, error: 'Invalid UTR: repeating pattern rejected. Please enter the real 12-digit UTR from your UPI app.' };
  }

  // Reject ascending / descending sequential runs (e.g. 123456789012, 012345678901, 987654321098)
  const seqAsc = '01234567890123456789';
  const seqDesc = '98765432109876543210';
  if (seqAsc.includes(cleaned) || seqDesc.includes(cleaned)) {
    return { valid: false, error: 'Invalid UTR: sequential dummy numbers are rejected. Enter the actual 12-digit UPI Ref ID.' };
  }

  // Reject numbers starting with 6+ zeroes
  if (/^0{6,}/.test(cleaned)) {
    return { valid: false, error: 'Invalid UTR format. Please check your UPI transaction receipt.' };
  }

  return { valid: true };
}

export function validateUtr(utr) {
  return validateUtrDetailed(utr).valid;
}

/**
 * Checks if a UTR number has already been submitted in local storage or Supabase.
 */
export async function checkDuplicateUtr(utr, supabase) {
  const cleaned = String(utr || '').trim();
  if (!cleaned) return false;

  try {
    const usedLocal = JSON.parse(localStorage.getItem('dk_submitted_utrs') || '[]');
    if (usedLocal.includes(cleaned)) return true;

    const cachedBookings = JSON.parse(localStorage.getItem('dk_bookings') || '[]');
    if (cachedBookings.some(b => String(b.payment_utr || '').trim() === cleaned)) return true;

    const cachedPool = JSON.parse(localStorage.getItem('dk_pool_bookings') || '[]');
    if (cachedPool.some(b => String(b.payment_utr || '').trim() === cleaned)) return true;
  } catch {
    // ignore storage errors
  }

  if (supabase) {
    try {
      const { data } = await supabase
        .from('payments')
        .select('utr_number')
        .eq('utr_number', cleaned)
        .limit(1);
      if (data && data.length > 0) return true;
    } catch {
      // ignore if payments table doesn't exist yet
    }
  }

  return false;
}

export function recordSubmittedUtr(utr) {
  try {
    const cleaned = String(utr || '').trim();
    if (!cleaned) return;
    const usedLocal = JSON.parse(localStorage.getItem('dk_submitted_utrs') || '[]');
    if (!usedLocal.includes(cleaned)) {
      usedLocal.push(cleaned);
      localStorage.setItem('dk_submitted_utrs', JSON.stringify(usedLocal));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Generates an internal unique YouPI Order Reference ID
 */
export function generateYoupiOrderId(prefix = 'DKS') {
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${randomNum}`;
}

/**
 * Currency Formatter
 */
export function formatCurrency(amount) {
  return Number(amount || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}
