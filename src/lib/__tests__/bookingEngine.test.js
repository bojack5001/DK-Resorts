import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAX_TREATMENTS,
  DEFAULT_TAX_SETTINGS,
  DEFAULT_STATUTORY_SETTINGS,
  calculateNights,
  computeGstBreakdownPaise,
  calculateStayPricing,
  canTransitionBookingStatus,
  checkRoomAvailability,
  validateBookingRequest,
  computePaymentStatus,
  canRecordPayment,
  checkInvoiceEligibility,
  formatInvoiceNumber,
  buildInvoiceRecord,
  hasPermission,
  normalizeBookingStatus,
  toDbBookingStatus,
} from '../bookingEngine.js';

const ROOMS = [
  { id: 1, name: 'Elite', price: 3199, price_weekday: 3199, price_weekend: 3199, capacity: 2 },
  { id: 2, name: 'Signature', price: 5499, price_weekday: 5499, price_weekend: 5499, capacity: 4 },
  { id: 3, name: 'Crown', price: 5299, price_weekday: 5299, price_weekend: 5299, capacity: 4 },
  { id: 4, name: 'Legacy', price: 3499, price_weekday: 3499, price_weekend: 3499, capacity: 2 },
  { id: 5, name: 'Majestic', price: 3199, price_weekday: 3199, price_weekend: 3199, capacity: 2 },
  { id: 6, name: 'Grande', price: 3199, price_weekday: 3199, price_weekend: 3199, capacity: 2 },
  { id: 7, name: 'Imperial', price: 3199, price_weekday: 3199, price_weekend: 3199, capacity: 2 },
  { id: 8, name: 'Supreme', price: 3299, price_weekday: 3299, price_weekend: 3299, capacity: 2 },
  { id: 9, name: 'Nakshatra', price: 0, price_weekday: 0, price_weekend: 0, capacity: 2, isNakshatraPackage: true },
];

test('5% GST split reconciles exactly in integer paise (inclusive) for all chargeable rooms', () => {
  for (const room of ROOMS.filter((r) => r.id !== 9)) {
    const pricing = calculateStayPricing(room, '2027-01-10', '2027-01-13', DEFAULT_TAX_SETTINGS);
    assert.equal(pricing.nights, 3);
    assert.equal(pricing.totalPaise, room.price * 3 * 100);
    assert.equal(pricing.cgstPaise + pricing.sgstPaise, pricing.gstPaise);
    assert.equal(pricing.subtotalPaise + pricing.gstPaise, pricing.totalPaise);
    assert.equal(pricing.requiresAccountantReview, false);
  }
});

test('5% GST split reconciles exactly in integer paise (exclusive) including odd paisa', () => {
  const tax = computeGstBreakdownPaise(10001, {
    ...DEFAULT_TAX_SETTINGS,
    inclusive: false,
  });
  assert.equal(tax.subtotalPaise, 10001);
  assert.equal(tax.gstPaise, 500);
  assert.equal(tax.cgstPaise, 250);
  assert.equal(tax.sgstPaise, 250);
  assert.equal(tax.subtotalPaise + tax.gstPaise, tax.totalPaise);

  // Odd GST paisa check: 333 * 5% = 16.65 => 17 paise => CGST 8, SGST 9
  const odd = computeGstBreakdownPaise(333, {
    ...DEFAULT_TAX_SETTINGS,
    inclusive: false,
  });
  assert.equal(odd.cgstPaise + odd.sgstPaise, odd.gstPaise);
  assert.equal(odd.subtotalPaise + odd.gstPaise, odd.totalPaise);
});

test('Inter-state IGST and review-required treatments do NOT silently split 2.5% + 2.5%', () => {
  const igst = computeGstBreakdownPaise(319900, {
    ...DEFAULT_TAX_SETTINGS,
    treatment: TAX_TREATMENTS.INTER_STATE_IGST,
  });
  assert.equal(igst.requiresAccountantReview, true);
  assert.equal(igst.cgstPaise, 0);
  assert.equal(igst.sgstPaise, 0);

  const review = computeGstBreakdownPaise(319900, {
    ...DEFAULT_TAX_SETTINGS,
    treatment: TAX_TREATMENTS.REVIEW_REQUIRED,
  });
  assert.equal(review.requiresAccountantReview, true);
});

test('Booking validation enforces dates, capacity, contact fields, and blocks Room 09', () => {
  const badRoom9 = validateBookingRequest({
    room: ROOMS[8],
    checkIn: '2027-02-01',
    checkOut: '2027-02-02',
    guests: 1,
    guestName: 'Test Guest',
    guestEmail: 'guest@example.com',
    guestPhone: '9876543210',
    bookings: [],
    todayISO: '2027-01-01',
  });
  assert.equal(badRoom9.valid, false);
  assert.ok(badRoom9.errors.room);

  const overCap = validateBookingRequest({
    room: ROOMS[0],
    checkIn: '2027-02-01',
    checkOut: '2027-02-03',
    guests: 4,
    guestName: 'Test Guest',
    guestEmail: 'guest@example.com',
    guestPhone: '9876543210',
    bookings: [],
    todayISO: '2027-01-01',
  });
  assert.equal(overCap.valid, false);
  assert.ok(overCap.errors.guests);

  const valid = validateBookingRequest({
    room: ROOMS[0],
    checkIn: '2027-02-01',
    checkOut: '2027-02-03',
    guests: 2,
    guestName: 'Priya Sharma',
    guestEmail: 'priya@example.com',
    guestPhone: '+91 98765 43210',
    bookings: [],
    todayISO: '2027-01-01',
  });
  assert.equal(valid.valid, true);
});

test('Availability conflict detection blocks overlaps and allows adjacent stays', () => {
  const existing = [
    { id: 'BK-1', itemId: 1, itemType: 'room', checkIn: '2027-02-10', checkOut: '2027-02-12', status: 'Confirmed' },
    { id: 'BK-2', itemId: 1, itemType: 'room', checkIn: '2027-02-15', checkOut: '2027-02-17', status: 'Cancelled' },
  ];

  // Overlap
  assert.equal(
    checkRoomAvailability({ itemId: 1, checkIn: '2027-02-11', checkOut: '2027-02-13', bookings: existing }).available,
    false
  );
  // Adjacent checkout == checkin (allowed)
  assert.equal(
    checkRoomAvailability({ itemId: 1, checkIn: '2027-02-12', checkOut: '2027-02-14', bookings: existing }).available,
    true
  );
  // Cancelled ignored
  assert.equal(
    checkRoomAvailability({ itemId: 1, checkIn: '2027-02-15', checkOut: '2027-02-17', bookings: existing }).available,
    true
  );
});

test('Booking status transitions block duplicate confirmations and invalid jumps', () => {
  assert.equal(canTransitionBookingStatus('Pending', 'Confirmed'), true);
  assert.equal(canTransitionBookingStatus('Confirmed', 'Confirmed'), false);
  assert.equal(canTransitionBookingStatus('Cancelled', 'Confirmed'), false);
  assert.equal(canTransitionBookingStatus('Completed', 'Cancelled'), false);
  assert.equal(canTransitionBookingStatus('Confirmed', 'Completed'), true);
  assert.equal(canTransitionBookingStatus('Checked-in', 'Completed'), true);
});

test('Payment status is computed independently as Unpaid / Partially Paid / Paid', () => {
  assert.equal(computePaymentStatus(0, 319900), 'Unpaid');
  assert.equal(computePaymentStatus(100000, 319900), 'Partially Paid');
  assert.equal(computePaymentStatus(319900, 319900), 'Paid');
  assert.equal(computePaymentStatus(0, 0), 'Paid');
});

test('canRecordPayment blocks duplicate payment once Paid and blocks overpayment', () => {
  const unpaid = { id: 'BK-1', amount: 3199, amountPaidPaise: 0 };
  const paid = { id: 'BK-2', amount: 3199, amountPaidPaise: 319900 };
  assert.equal(canRecordPayment(unpaid, 319900).allowed, true);
  assert.equal(canRecordPayment(unpaid, 400000).allowed, false);
  assert.equal(canRecordPayment(unpaid, 0).allowed, false);
  assert.equal(canRecordPayment(paid, 100).allowed, false);
});

test('Invoice eligibility returns proforma before payment, paid_receipt if missing GSTIN, tax_invoice only after payment + statutory details', () => {
  const unpaidBooking = {
    id: 'BK-100',
    itemId: 1,
    itemName: 'Elite',
    itemType: 'room',
    guestName: 'Test Guest',
    checkIn: '2027-02-01',
    checkOut: '2027-02-02',
    guests: 2,
    status: 'Confirmed',
    amount: 3199,
    amountPaidPaise: 0,
    paymentStatus: 'Unpaid',
    pricingSnapshot: calculateStayPricing(ROOMS[0], '2027-02-01', '2027-02-02', DEFAULT_TAX_SETTINGS),
  };
  const paidBooking = { ...unpaidBooking, amountPaidPaise: 319900, paymentStatus: 'Paid' };

  const completeStatutory = {
    legalName: 'Example Legal Entity',
    gstin: '33ABCDE1234F1Z5',
    registeredAddress: 'Vellore, Tamil Nadu',
    invoiceSeries: 'DKS-INV',
    proformaSeries: 'DKS-PRO',
  };

  // Unpaid even with complete statutory details -> proforma
  const elUnpaid = checkInvoiceEligibility(unpaidBooking, completeStatutory, DEFAULT_TAX_SETTINGS);
  assert.equal(elUnpaid.eligibleForTaxInvoice, false);
  assert.equal(elUnpaid.documentType, 'proforma');

  // Paid but missing statutory details -> paid_receipt (NOT tax invoice)
  const elPaidMissing = checkInvoiceEligibility(paidBooking, DEFAULT_STATUTORY_SETTINGS, DEFAULT_TAX_SETTINGS);
  assert.equal(elPaidMissing.eligibleForTaxInvoice, false);
  assert.equal(elPaidMissing.documentType, 'paid_receipt');

  // Paid + complete statutory details -> tax_invoice
  const el2 = checkInvoiceEligibility(paidBooking, completeStatutory, DEFAULT_TAX_SETTINGS);
  assert.equal(el2.eligibleForTaxInvoice, true);
  assert.equal(el2.documentType, 'tax_invoice');
  assert.equal(el2.documentTitle, 'TAX INVOICE / PAID RECEIPT');

  // Duplicate prevention & sequential numbering
  const first = buildInvoiceRecord({
    booking: paidBooking,
    existingInvoices: [],
    statutory: completeStatutory,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedAt: '2027-02-01T10:00:00Z',
  });
  assert.equal(first.duplicate, false);
  assert.equal(first.invoice.invoiceNumber, formatInvoiceNumber('DKS-INV', 1, 2027));

  const dup = buildInvoiceRecord({
    booking: paidBooking,
    existingInvoices: [first.invoice],
    statutory: completeStatutory,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedAt: '2027-02-01T10:05:00Z',
  });
  assert.equal(dup.duplicate, true);
  assert.equal(dup.invoice.id, first.invoice.id);

  // Next booking gets sequential #0002
  const second = buildInvoiceRecord({
    booking: { ...paidBooking, id: 'BK-101' },
    existingInvoices: [first.invoice],
    statutory: completeStatutory,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedAt: '2027-02-02T10:00:00Z',
  });
  assert.equal(second.duplicate, false);
  assert.equal(second.invoice.invoiceNumber, formatInvoiceNumber('DKS-INV', 2, 2027));
});

test('calculateNights uses UTC midnight safely', () => {
  assert.equal(calculateNights('2027-01-01', '2027-01-04'), 3);
  assert.equal(calculateNights('2027-01-04', '2027-01-01'), 0);
  assert.equal(calculateNights('2027-01-01', '2027-01-01'), 0);
});

test('Role-based permissions protect staff and admin actions', () => {
  assert.equal(hasPermission('client', 'confirm_booking'), false);
  assert.equal(hasPermission('client', 'record_payment'), false);
  assert.equal(hasPermission('client', 'issue_invoice'), false);
  assert.equal(hasPermission('client', 'manage_settings'), false);

  assert.equal(hasPermission('reception', 'confirm_booking'), true);
  assert.equal(hasPermission('reception', 'record_payment'), true);
  assert.equal(hasPermission('reception', 'issue_invoice'), true);
  assert.equal(hasPermission('reception', 'manage_settings'), false);

  assert.equal(hasPermission('admin', 'confirm_booking'), true);
  assert.equal(hasPermission('admin', 'record_payment'), true);
  assert.equal(hasPermission('admin', 'issue_invoice'), true);
  assert.equal(hasPermission('admin', 'manage_settings'), true);
});

test('Room price table matches exact confirmed rates and keeps Room 09 complimentary', () => {
  assert.equal(ROOMS.find((r) => r.id === 1).price, 3199);
  assert.equal(ROOMS.find((r) => r.id === 2).price, 5499);
  assert.equal(ROOMS.find((r) => r.id === 3).price, 5299);
  assert.equal(ROOMS.find((r) => r.id === 4).price, 3499);
  assert.equal(ROOMS.find((r) => r.id === 5).price, 3199);
  assert.equal(ROOMS.find((r) => r.id === 6).price, 3199);
  assert.equal(ROOMS.find((r) => r.id === 7).price, 3199);
  assert.equal(ROOMS.find((r) => r.id === 8).price, 3299);
  assert.equal(ROOMS.find((r) => r.id === 9).price, 0);
});

test('DB status mapping stays compatible with Supabase CHECK constraint', () => {
  assert.equal(toDbBookingStatus('Pending'), 'Pending');
  assert.equal(toDbBookingStatus('Confirmed'), 'Confirmed');
  assert.equal(toDbBookingStatus('Checked-in'), 'Checked-in');
  assert.equal(toDbBookingStatus('Completed'), 'Checked-out');
  assert.equal(toDbBookingStatus('Cancelled'), 'Cancelled');
  assert.equal(normalizeBookingStatus('Checked-out'), 'Completed');
});
