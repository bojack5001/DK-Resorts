/**
 * bookingEngine.js — Centralized domain logic for DK Star Resorts.
 * Handles:
 *  - Integer-paise room & 5% GST (CGST 2.5% + SGST 2.5%) arithmetic
 *  - Booking request validation (dates, capacity, required fields, Room 09 rule)
 *  - Availability conflict detection
 *  - Strict booking status transitions
 *  - Separate payment status computation (Due / Partially Paid / Paid)
 *  - Invoice eligibility (Tax Invoice vs Booking Confirmation / Proforma)
 *  - Sequential unique invoice numbering & immutable snapshots
 *  - Audit trail entry factory
 *
 * Pure JS (no React or browser globals required) so it can be unit tested directly.
 */

export const BOOKING_STATUSES = [
  'Pending',
  'Confirmed',
  'Checked-in',
  'Completed',
  'Cancelled',
];

export const PAYMENT_STATUSES = ['Unpaid', 'Partially Paid', 'Paid'];

export const TAX_TREATMENTS = {
  INTRA_STATE_GST_5: 'intra_state_gst_5',
  INTER_STATE_IGST: 'inter_state_igst',
  EXEMPT: 'exempt',
  REVIEW_REQUIRED: 'review_required',
};

export const DEFAULT_TAX_SETTINGS = {
  ratePercent: 5,
  cgstPercent: 2.5,
  sgstPercent: 2.5,
  inclusive: true, // Preserves existing site wording ("Tax Inclusive")
  treatment: TAX_TREATMENTS.INTRA_STATE_GST_5,
  state: 'Tamil Nadu',
};

/**
 * Statutory details are intentionally blank by default — do NOT invent legal name,
 * GSTIN, registered address, or invoice series. Admin must configure them before
 * a GST Tax Invoice can be issued.
 */
export const DEFAULT_STATUTORY_SETTINGS = {
  legalName: '',
  gstin: '',
  registeredAddress: '',
  invoiceSeries: '',
  proformaSeries: 'DKS-PRO',
};

/**
 * Convert rupees (number or numeric string) safely to integer paise.
 */
export const toPaise = (rupees) => {
  const n = Number(rupees);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
};

/**
 * Convert integer paise to numeric rupees with exactly 2 decimal places.
 */
export const fromPaise = (paise) => Math.round(paise) / 100;

/**
 * Format integer paise as Indian currency string with 2 decimals.
 */
export const formatPaiseINR = (paise) =>
  fromPaise(paise).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/**
 * Calculate number of nights between two YYYY-MM-DD strings.
 * Uses UTC midnight so DST/timezone offsets never alter night counts.
 */
export const calculateNights = (checkInStr, checkOutStr) => {
  if (!checkInStr || !checkOutStr) return 0;
  const start = Date.parse(`${checkInStr}T00:00:00Z`);
  const end = Date.parse(`${checkOutStr}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
};

/**
 * Return YYYY-MM-DD date string for today (local timezone).
 */
export const getTodayISO = (now = new Date()) => {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Add days to a YYYY-MM-DD string safely in UTC.
 */
const addDaysISO = (isoDate, offset) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

/**
 * Compute GST split in integer paise without floating-point errors.
 * Guarantees:
 *   cgstPaise + sgstPaise === gstPaise
 *   subtotalPaise + gstPaise === totalPaise
 */
export const computeGstBreakdownPaise = (roomAmountPaise, taxSettings = DEFAULT_TAX_SETTINGS) => {
  const treatment = taxSettings.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5;
  const inclusive = taxSettings.inclusive !== false;
  const ratePercent = Number(taxSettings.ratePercent ?? 5);

  if (roomAmountPaise <= 0) {
    return {
      subtotalPaise: 0,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      totalPaise: 0,
      ratePercent: 0,
      cgstPercent: 0,
      sgstPercent: 0,
      inclusive,
      treatment,
      requiresAccountantReview: false,
      reviewReason: null,
    };
  }

  // Non-intra-state or review-required cases must NOT silently split 2.5% + 2.5%.
  if (treatment === TAX_TREATMENTS.INTER_STATE_IGST) {
    return {
      subtotalPaise: roomAmountPaise,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      totalPaise: roomAmountPaise,
      ratePercent,
      cgstPercent: 0,
      sgstPercent: 0,
      inclusive,
      treatment,
      requiresAccountantReview: true,
      reviewReason: 'Inter-state supply requires IGST treatment — flagged for accountant review.',
    };
  }

  if (treatment === TAX_TREATMENTS.REVIEW_REQUIRED) {
    return {
      subtotalPaise: roomAmountPaise,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      totalPaise: roomAmountPaise,
      ratePercent,
      cgstPercent: 0,
      sgstPercent: 0,
      inclusive,
      treatment,
      requiresAccountantReview: true,
      reviewReason: 'Tax treatment requires accountant review before issuing a tax invoice.',
    };
  }

  if (treatment === TAX_TREATMENTS.EXEMPT) {
    return {
      subtotalPaise: roomAmountPaise,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      totalPaise: roomAmountPaise,
      ratePercent: 0,
      cgstPercent: 0,
      sgstPercent: 0,
      inclusive,
      treatment,
      requiresAccountantReview: false,
      reviewReason: null,
    };
  }

  // Intra-state Tamil Nadu accommodation supply: 5% GST (CGST 2.5% + SGST 2.5%)
  // Integer arithmetic using basis points (ratePercent * 100): 5% => 500 bps, base 10000
  const rateBps = Math.round(ratePercent * 100);
  let subtotalPaise;
  let gstPaise;
  let totalPaise;

  if (inclusive) {
    totalPaise = roomAmountPaise;
    // subtotal = total * 10000 / (10000 + rateBps), rounded to nearest paisa
    subtotalPaise = Math.round((totalPaise * 10000) / (10000 + rateBps));
    gstPaise = totalPaise - subtotalPaise;
  } else {
    subtotalPaise = roomAmountPaise;
    gstPaise = Math.round((subtotalPaise * rateBps) / 10000);
    totalPaise = subtotalPaise + gstPaise;
  }

  // Split GST equally so cgstPaise + sgstPaise ALWAYS equals gstPaise exactly.
  const cgstPaise = Math.floor(gstPaise / 2);
  const sgstPaise = gstPaise - cgstPaise;

  return {
    subtotalPaise,
    gstPaise,
    cgstPaise,
    sgstPaise,
    totalPaise,
    ratePercent,
    cgstPercent: ratePercent / 2,
    sgstPercent: ratePercent / 2,
    inclusive,
    treatment,
    requiresAccountantReview: false,
    reviewReason: null,
  };
};

/**
 * Full stay pricing breakdown from room object, check-in, check-out, and tax settings.
 */
export const calculateStayPricing = (item, checkInStr, checkOutStr, taxSettings = DEFAULT_TAX_SETTINGS) => {
  const nights = calculateNights(checkInStr, checkOutStr);
  if (!item || nights <= 0) {
    return {
      nights: 0,
      nightlyBreakdown: [],
      roomAmountPaise: 0,
      subtotalPaise: 0,
      gstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      totalPaise: 0,
      subtotal: 0,
      gst: 0,
      cgst: 0,
      sgst: 0,
      total: 0,
      hasMissingRate: false,
      isComplimentary: false,
      ratePercent: Number(taxSettings?.ratePercent ?? 5),
      cgstPercent: Number(taxSettings?.cgstPercent ?? 2.5),
      sgstPercent: Number(taxSettings?.sgstPercent ?? 2.5),
      inclusive: taxSettings?.inclusive !== false,
      treatment: taxSettings?.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5,
      requiresAccountantReview: false,
      reviewReason: null,
    };
  }

  const isComplimentary = item.id === 9 || Boolean(item.isNakshatraPackage);
  let roomAmountPaise = 0;
  let hasMissingRate = false;
  const nightlyBreakdown = [];

  for (let i = 0; i < nights; i++) {
    const dateISO = addDaysISO(checkInStr, i);
    const day = new Date(`${dateISO}T00:00:00Z`).getUTCDay();
    const isWeekend = day === 0 || day === 6;
    const rawRate = isWeekend
      ? (item.price_weekend ?? item.price)
      : (item.price_weekday ?? item.price);

    if (isComplimentary) {
      nightlyBreakdown.push({ date: dateISO, isWeekend, ratePaise: 0, rate: 0 });
    } else if (rawRate === null || rawRate === undefined || rawRate === '' || !Number.isFinite(Number(rawRate))) {
      hasMissingRate = true;
      nightlyBreakdown.push({ date: dateISO, isWeekend, ratePaise: null, rate: null });
    } else {
      const ratePaise = toPaise(rawRate);
      roomAmountPaise += ratePaise;
      nightlyBreakdown.push({ date: dateISO, isWeekend, ratePaise, rate: fromPaise(ratePaise) });
    }
  }

  const tax = hasMissingRate
    ? {
        subtotalPaise: 0,
        gstPaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        totalPaise: 0,
        ratePercent: Number(taxSettings?.ratePercent ?? 5),
        cgstPercent: Number(taxSettings?.cgstPercent ?? 2.5),
        sgstPercent: Number(taxSettings?.sgstPercent ?? 2.5),
        inclusive: taxSettings?.inclusive !== false,
        treatment: taxSettings?.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5,
        requiresAccountantReview: false,
        reviewReason: null,
      }
    : computeGstBreakdownPaise(roomAmountPaise, taxSettings);

  return {
    nights,
    nightlyBreakdown,
    roomAmountPaise,
    ...tax,
    subtotal: fromPaise(tax.subtotalPaise),
    gst: fromPaise(tax.gstPaise),
    cgst: fromPaise(tax.cgstPaise),
    sgst: fromPaise(tax.sgstPaise),
    total: fromPaise(tax.totalPaise),
    hasMissingRate,
    isComplimentary,
  };
};

/**
 * Normalize legacy statuses ('Checked-out' -> 'Completed').
 */
export const normalizeBookingStatus = (status) => {
  if (status === 'Checked-out') return 'Completed';
  return status || 'Pending';
};

/**
 * Map app-level booking status back to the existing Supabase CHECK constraint.
 */
export const toDbBookingStatus = (status) => {
  const normalized = normalizeBookingStatus(status);
  return normalized === 'Completed' ? 'Checked-out' : normalized;
};

/**
 * Strict allowed booking status transitions to prevent duplicate confirmations
 * or invalid regressions.
 */
const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Checked-in', 'Completed', 'Cancelled'],
  'Checked-in': ['Completed'],
  Completed: [],
  'Checked-out': [],
  Cancelled: [],
};

export const canTransitionBookingStatus = (currentStatus, nextStatus) => {
  const cur = normalizeBookingStatus(currentStatus);
  const nxt = normalizeBookingStatus(nextStatus);
  if (cur === nxt) return false;
  return (ALLOWED_TRANSITIONS[cur] || []).includes(nxt);
};

/**
 * Check if a room/hall is available for [checkIn, checkOut).
 * Adjacent stays (existing.checkOut === req.checkIn) do NOT conflict.
 * Cancelled and Completed bookings never block availability.
 * Pending bookings can optionally be excluded or included (default: block only Confirmed/Checked-in,
 * and return pendingConflicts separately so staff can review).
 */
export const checkRoomAvailability = ({
  itemId,
  itemType = 'room',
  checkIn,
  checkOut,
  bookings = [],
  excludeBookingId = null,
  blockPending = false,
}) => {
  if (!itemId || !checkIn || !checkOut || checkOut <= checkIn) {
    return { available: false, conflicts: [], pendingConflicts: [] };
  }

  const targetId = itemType === 'room' ? String(Number(itemId)) : String(itemId);
  const conflicts = [];
  const pendingConflicts = [];

  for (const b of bookings) {
    if (excludeBookingId && b.id === excludeBookingId) continue;
    const status = normalizeBookingStatus(b.status);
    if (status === 'Cancelled' || status === 'Completed') continue;

    const bType = b.itemType || 'room';
    const bId = bType === 'room' ? String(Number(b.itemId)) : String(b.itemId);
    if (bType !== itemType || bId !== targetId) continue;

    // Half-open overlap check: [checkIn, checkOut) overlaps [b.checkIn, b.checkOut)
    if (checkIn < b.checkOut && checkOut > b.checkIn) {
      if (status === 'Pending') {
        pendingConflicts.push(b);
      } else {
        conflicts.push(b);
      }
    }
  }

  const available = conflicts.length === 0 && (!blockPending || pendingConflicts.length === 0);
  return { available, conflicts, pendingConflicts };
};

/**
 * Validate a client room booking request thoroughly.
 */
export const validateBookingRequest = ({
  room,
  checkIn,
  checkOut,
  guests,
  guestName,
  guestEmail,
  guestPhone,
  bookings = [],
  todayISO = getTodayISO(),
}) => {
  const errors = {};

  if (!room) {
    errors.room = 'Please select a valid room.';
  } else if (room.id === 9 || room.isNakshatraPackage || room.isSunHallPackage) {
    errors.room = 'Room 09 (Nakshatra) is complimentary only with Nakshatra Hall 2 bookings and cannot be booked separately.';
  }

  if (!checkIn) {
    errors.checkIn = 'Please select a check-in date.';
  } else if (checkIn < todayISO) {
    errors.checkIn = 'Check-in date cannot be in the past.';
  }

  if (!checkOut) {
    errors.checkOut = 'Please select a check-out date.';
  } else if (checkIn && checkOut <= checkIn) {
    errors.checkOut = 'Check-out date must be after the check-in date.';
  }

  const guestCount = Number(guests);
  if (!Number.isInteger(guestCount) || guestCount < 1) {
    errors.guests = 'Please enter at least 1 guest.';
  } else if (room && guestCount > Number(room.capacity)) {
    errors.guests = `${room.name} accommodates a maximum of ${room.capacity} guest${room.capacity === 1 ? '' : 's'}.`;
  }

  if (!String(guestName || '').trim() || String(guestName).trim().length < 2) {
    errors.guestName = 'Please enter the guest’s full name.';
  }

  const emailStr = String(guestEmail || '').trim();
  if (!emailStr || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
    errors.guestEmail = 'Please enter a valid email address.';
  }

  const phoneDigits = String(guestPhone || '').replace(/\D/g, '');
  if (phoneDigits.length < 10) {
    errors.guestPhone = 'Please enter a valid phone number (at least 10 digits).';
  }

  if (room && checkIn && checkOut && checkOut > checkIn && !errors.room) {
    const avail = checkRoomAvailability({
      itemId: room.id,
      itemType: 'room',
      checkIn,
      checkOut,
      bookings,
    });
    if (!avail.available) {
      errors.availability = `${room.name} is already booked for the selected dates. Please choose different dates or another room.`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstError: Object.values(errors)[0] || '',
  };
};

/**
 * Payment status is ALWAYS tracked separately from booking status.
 */
export const computePaymentStatus = (amountPaidPaise, totalPaise) => {
  const paid = Math.max(0, Math.round(Number(amountPaidPaise || 0)));
  const total = Math.max(0, Math.round(Number(totalPaise || 0)));
  if (total === 0) return 'Paid';
  if (paid <= 0) return 'Unpaid';
  if (paid < total) return 'Partially Paid';
  return 'Paid';
};

/**
 * Prevent duplicate payment entries once a booking is already Paid or amount exceeds balance.
 */
export const canRecordPayment = (booking, addedPaise) => {
  if (!booking) return { allowed: false, error: 'Booking not found.' };
  const totalPaise = booking.pricingSnapshot?.totalPaise ?? toPaise(booking.amount || 0);
  const currentPaidPaise = booking.amountPaidPaise ?? 0;
  if (totalPaise > 0 && currentPaidPaise >= totalPaise) {
    return { allowed: false, error: 'This booking is already marked Paid. Duplicate payment entry blocked.' };
  }
  if (!Number.isFinite(addedPaise) || addedPaise <= 0) {
    return { allowed: false, error: 'Payment amount must be greater than ₹0.' };
  }
  if (totalPaise > 0 && currentPaidPaise + addedPaise > totalPaise) {
    return {
      allowed: false,
      error: `Amount exceeds remaining balance of ₹${((totalPaise - currentPaidPaise) / 100).toFixed(2)}.`,
    };
  }
  return { allowed: true, error: null };
};

/**
 * Check which statutory invoice settings are still missing.
 */
export const getMissingStatutoryFields = (statutory = DEFAULT_STATUTORY_SETTINGS) => {
  const missing = [];
  if (!String(statutory?.legalName || '').trim()) missing.push('Legal Name');
  if (!String(statutory?.gstin || '').trim()) missing.push('GSTIN');
  if (!String(statutory?.registeredAddress || '').trim()) missing.push('Registered Address');
  if (!String(statutory?.invoiceSeries || '').trim()) missing.push('Invoice Series Prefix');
  return missing;
};

/**
 * Determine whether a booking is eligible for a GST Tax Invoice or must receive
 * a Booking Confirmation / Proforma document instead.
 */
export const checkInvoiceEligibility = (booking, statutory = DEFAULT_STATUTORY_SETTINGS, taxSettings = DEFAULT_TAX_SETTINGS) => {
  const status = normalizeBookingStatus(booking?.status);
  const totalPaise = booking?.pricingSnapshot?.totalPaise ?? toPaise(booking?.amount || 0);
  const paidPaise = booking?.amountPaidPaise ?? toPaise(booking?.amountPaid || 0);
  const paymentStatus = booking?.paymentStatus || computePaymentStatus(paidPaise, totalPaise);
  const missingFields = getMissingStatutoryFields(statutory);
  const reasons = [];

  if (paymentStatus !== 'Paid') {
    reasons.push(`Payment status is "${paymentStatus}" (must be Paid at reception before issuing a Tax Invoice / Paid Receipt).`);
  }
  if (status !== 'Confirmed' && status !== 'Checked-in' && status !== 'Completed') {
    reasons.push(`Booking status is "${status}" (must be Confirmed, Checked-in, or Completed).`);
  }
  if (missingFields.length > 0) {
    reasons.push(`Missing statutory details: ${missingFields.join(', ')}.`);
  }
  const treatment = booking?.pricingSnapshot?.treatment || taxSettings?.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5;
  if (treatment === TAX_TREATMENTS.INTER_STATE_IGST || treatment === TAX_TREATMENTS.REVIEW_REQUIRED) {
    reasons.push('Tax treatment flagged for accountant review.');
  }

  const eligibleForTaxInvoice = reasons.length === 0;
  let documentType = 'proforma';
  let documentTitle = 'BOOKING CONFIRMATION / PROFORMA';

  if (eligibleForTaxInvoice) {
    documentType = 'tax_invoice';
    documentTitle = 'TAX INVOICE / PAID RECEIPT';
  } else if (paymentStatus === 'Paid') {
    documentType = 'paid_receipt';
    documentTitle = 'PAID RECEIPT (NOT A TAX INVOICE)';
  }

  return {
    eligibleForTaxInvoice,
    documentType,
    documentTitle,
    paymentStatus,
    missingFields,
    reasons,
  };
};

/**
 * Format a unique sequential invoice number, e.g. DKS-INV-2026-0001
 */
export const formatInvoiceNumber = (seriesPrefix, sequenceNumber, year = new Date().getFullYear()) => {
  const cleanPrefix = String(seriesPrefix || 'DKS-INV').trim().replace(/[^A-Za-z0-9/-]/g, '');
  const seq = String(Math.max(1, Math.floor(sequenceNumber))).padStart(4, '0');
  return `${cleanPrefix}/${year}/${seq}`;
};

/**
 * Build an immutable invoice record with rate & tax snapshot.
 * Returns null if the booking already has an invoice of the same type (duplicate guard).
 */
export const buildInvoiceRecord = ({
  booking,
  existingInvoices = [],
  statutory = DEFAULT_STATUTORY_SETTINGS,
  taxSettings = DEFAULT_TAX_SETTINGS,
  issuedBy = 'System',
  issuedAt = new Date().toISOString(),
}) => {
  if (!booking) throw new Error('Booking is required to issue an invoice.');

  const eligibility = checkInvoiceEligibility(booking, statutory, taxSettings);
  const existing = existingInvoices.find(
    (inv) => inv.bookingId === booking.id && inv.documentType === eligibility.documentType
  );
  if (existing) {
    return { duplicate: true, invoice: existing };
  }

  const sameTypeCount = existingInvoices.filter((inv) => inv.documentType === eligibility.documentType).length;
  const year = new Date(issuedAt).getFullYear();
  const series = eligibility.documentType === 'tax_invoice'
    ? statutory.invoiceSeries
    : (statutory.proformaSeries || 'DKS-PRO');

  // Ensure uniqueness even if rows were deleted
  let seq = sameTypeCount + 1;
  let invoiceNumber = formatInvoiceNumber(series, seq, year);
  const usedNumbers = new Set(existingInvoices.map((i) => i.invoiceNumber));
  while (usedNumbers.has(invoiceNumber)) {
    seq += 1;
    invoiceNumber = formatInvoiceNumber(series, seq, year);
  }

  const snapshot = booking.pricingSnapshot || computeGstBreakdownPaise(toPaise(booking.amount || 0), taxSettings);
  const totalPaise = snapshot.totalPaise ?? toPaise(booking.amount || 0);
  const amountPaidPaise = booking.amountPaidPaise ?? toPaise(booking.amountPaid || 0);

  const invoice = {
    id: `INV-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    invoiceNumber,
    bookingId: booking.id,
    documentType: eligibility.documentType,
    documentTitle: eligibility.documentTitle,
    eligibilityReasons: eligibility.reasons,
    issuedAt,
    issuedBy,
    statutorySnapshot: {
      legalName: statutory.legalName || '',
      gstin: statutory.gstin || '',
      registeredAddress: statutory.registeredAddress || '',
      invoiceSeries: series,
    },
    bookingSnapshot: {
      guestName: booking.guestName,
      guestEmail: booking.guestEmail || '',
      guestPhone: booking.guestPhone || '',
      itemId: booking.itemId,
      itemName: booking.itemName,
      itemType: booking.itemType || 'room',
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: snapshot.nights || calculateNights(booking.checkIn, booking.checkOut),
      guests: booking.guests,
      bookingStatus: normalizeBookingStatus(booking.status),
    },
    pricingSnapshot: {
      subtotalPaise: snapshot.subtotalPaise,
      cgstPaise: snapshot.cgstPaise,
      sgstPaise: snapshot.sgstPaise,
      gstPaise: snapshot.gstPaise,
      totalPaise,
      ratePercent: snapshot.ratePercent ?? taxSettings.ratePercent ?? 5,
      cgstPercent: snapshot.cgstPercent ?? 2.5,
      sgstPercent: snapshot.sgstPercent ?? 2.5,
      inclusive: snapshot.inclusive !== false,
      treatment: snapshot.treatment || taxSettings.treatment || TAX_TREATMENTS.INTRA_STATE_GST_5,
      requiresAccountantReview: Boolean(snapshot.requiresAccountantReview),
      reviewReason: snapshot.reviewReason || null,
      amountPaidPaise,
      balanceDuePaise: Math.max(0, totalPaise - amountPaidPaise),
      paymentStatus: computePaymentStatus(amountPaidPaise, totalPaise),
    },
  };

  return { duplicate: false, invoice };
};

/**
 * Role-based permission matrix for client, reception, and admin actions.
 */
export const ROLE_PERMISSIONS = {
  client: new Set(['create_booking_request', 'view_own_booking', 'cancel_own_booking']),
  reception: new Set([
    'view_bookings',
    'confirm_booking',
    'cancel_booking',
    'check_in',
    'complete_booking',
    'record_payment',
    'issue_invoice',
    'view_audit_trail',
  ]),
  staff: new Set([
    'view_bookings',
    'confirm_booking',
    'cancel_booking',
    'check_in',
    'complete_booking',
    'record_payment',
    'issue_invoice',
  ]),
  admin: new Set([
    'view_bookings',
    'confirm_booking',
    'cancel_booking',
    'check_in',
    'complete_booking',
    'record_payment',
    'issue_invoice',
    'manage_settings',
    'manage_inventory',
    'view_audit_trail',
  ]),
};

export const hasPermission = (role, action) => {
  const perms = ROLE_PERMISSIONS[String(role || '').toLowerCase()];
  return perms ? perms.has(action) : false;
};

/**
 * Build an audit trail entry for bookings, payments, invoices, or settings.
 */
export const createAuditEntry = ({
  bookingId = null,
  action,
  actor = 'Client',
  actorRole = 'client',
  summary,
  details = {},
  timestamp = new Date().toISOString(),
}) => ({
  id: `AUD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
  bookingId,
  action,
  actor,
  actorRole,
  summary,
  details,
  timestamp,
});
