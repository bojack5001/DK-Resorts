import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TAX_SETTINGS,
  DEFAULT_STATUTORY_SETTINGS,
  calculateStayPricing,
  validateBookingRequest,
  checkRoomAvailability,
  canTransitionBookingStatus,
  canRecordPayment,
  computePaymentStatus,
  buildInvoiceRecord,
  createAuditEntry,
  toDbBookingStatus,
  normalizeBookingStatus,
} from '../bookingEngine.js';

const ELITE_ROOM = {
  id: 1,
  name: 'Elite',
  type: 'Standard Room',
  price: 3199,
  price_weekday: 3199,
  price_weekend: 3199,
  capacity: 2,
};

const NAKSHATRA_ROOM = {
  id: 9,
  name: 'Nakshatra',
  type: 'Hall Attached Room',
  price: 0,
  price_weekday: 0,
  price_weekend: 0,
  capacity: 2,
  isNakshatraPackage: true,
};

/**
 * Full simulated end-to-end lifecycle test (zero production DB pollution):
 *   1. Guest submits Room 01 Elite for 2 nights
 *   2. Availability verified -> booking saved as Confirmed + Unpaid
 *   3. Overlapping booking for same room/dates is rejected
 *   4. Adjacent booking (checkIn == previous checkOut) is allowed
 *   5. Room 09 (Nakshatra) standalone booking is rejected
 *   6. Proforma generated before payment (NOT labeled Tax Invoice)
 *   7. Reception records cash payment at check-in -> status becomes Checked-in + Paid
 *   8. Duplicate cash payment is blocked
 *   9. Paid Receipt (if statutory missing) vs Tax Invoice (if statutory complete)
 *  10. Check-out maps Completed -> Checked-out for Supabase CHECK constraint
 *  11. Audit trail records every event
 *  12. Test booking deleted cleanly (store returns to empty)
 */
test('End-to-end booking flow: save -> conflict -> cash payment -> duplicate block -> invoice -> cleanup', () => {
  const bookings = [];
  const invoices = [];
  const auditLogs = [];

  // 1. Validate & save guest booking (2 nights @ ₹3,199 = ₹6,398 inclusive of 5% GST)
  const validation = validateBookingRequest({
    room: ELITE_ROOM,
    checkIn: '2027-06-10',
    checkOut: '2027-06-12',
    guests: 2,
    guestName: 'Test Guest',
    guestEmail: 'test@example.com',
    guestPhone: '9876543210',
    bookings,
    todayISO: '2027-01-01',
  });
  assert.equal(validation.valid, true);

  const pricing = calculateStayPricing(ELITE_ROOM, '2027-06-10', '2027-06-12', DEFAULT_TAX_SETTINGS);
  assert.equal(pricing.nights, 2);
  assert.equal(pricing.totalPaise, 639800);
  assert.equal(pricing.cgstPaise + pricing.sgstPaise, pricing.gstPaise);
  assert.equal(pricing.subtotalPaise + pricing.gstPaise, pricing.totalPaise);

  const booking = {
    id: 'BK-TEST-001',
    itemId: ELITE_ROOM.id,
    itemName: ELITE_ROOM.name,
    itemType: 'room',
    guestName: 'Test Guest',
    guestEmail: 'test@example.com',
    guestPhone: '9876543210',
    checkIn: '2027-06-10',
    checkOut: '2027-06-12',
    guests: 2,
    amount: pricing.total,
    pricingSnapshot: pricing,
    amountPaidPaise: 0,
    paymentStatus: 'Unpaid',
    paymentRecords: [],
    status: 'Confirmed',
  };
  bookings.push(booking);
  auditLogs.push(createAuditEntry({
    bookingId: booking.id,
    action: 'booking_created',
    actor: booking.guestName,
    actorRole: 'client',
    summary: 'Confirmed booking created (Unpaid)',
  }));

  // 2. Overlapping booking must be rejected
  const overlap = checkRoomAvailability({
    itemId: ELITE_ROOM.id,
    itemType: 'room',
    checkIn: '2027-06-11',
    checkOut: '2027-06-13',
    bookings,
  });
  assert.equal(overlap.available, false);
  assert.equal(overlap.conflicts[0].id, 'BK-TEST-001');

  // 3. Adjacent stay (checkIn == previous checkOut) must be allowed
  const adjacent = checkRoomAvailability({
    itemId: ELITE_ROOM.id,
    itemType: 'room',
    checkIn: '2027-06-12',
    checkOut: '2027-06-14',
    bookings,
  });
  assert.equal(adjacent.available, true);

  // 4. Room 09 standalone booking must be rejected
  const room9Check = validateBookingRequest({
    room: NAKSHATRA_ROOM,
    checkIn: '2027-06-15',
    checkOut: '2027-06-16',
    guests: 2,
    guestName: 'Test Guest',
    guestEmail: 'test@example.com',
    guestPhone: '9876543210',
    bookings,
    todayISO: '2027-01-01',
  });
  assert.equal(room9Check.valid, false);
  assert.ok(room9Check.errors.room);

  // 5. Before payment: document must be Proforma (NOT Tax Invoice)
  const prePayDoc = buildInvoiceRecord({
    booking,
    existingInvoices: invoices,
    statutory: DEFAULT_STATUTORY_SETTINGS,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedBy: 'System',
    issuedAt: '2027-06-01T10:00:00Z',
  });
  assert.equal(prePayDoc.duplicate, false);
  assert.equal(prePayDoc.invoice.documentType, 'proforma');
  assert.equal(prePayDoc.invoice.documentTitle, 'BOOKING CONFIRMATION / PROFORMA');
  invoices.push(prePayDoc.invoice);

  // 6. Reception checks guest in & records full cash payment
  assert.equal(canTransitionBookingStatus(booking.status, 'Checked-in'), true);
  booking.status = 'Checked-in';

  const payGuard = canRecordPayment(booking, pricing.totalPaise);
  assert.equal(payGuard.allowed, true);
  booking.amountPaidPaise += pricing.totalPaise;
  booking.paymentStatus = computePaymentStatus(booking.amountPaidPaise, pricing.totalPaise);
  booking.paymentRecords.push({
    id: 'PAY-TEST-001',
    amountPaise: pricing.totalPaise,
    method: 'Cash at Reception',
    recordedBy: 'Deena',
    recordedAt: '2027-06-10T14:00:00Z',
  });
  assert.equal(booking.paymentStatus, 'Paid');
  auditLogs.push(createAuditEntry({
    bookingId: booking.id,
    action: 'payment_recorded',
    actor: 'Deena',
    actorRole: 'reception',
    summary: 'Recorded ₹6,398.00 cash at check-in',
  }));

  // 7. Duplicate cash payment must be blocked
  const dupPayGuard = canRecordPayment(booking, 100);
  assert.equal(dupPayGuard.allowed, false);

  // 8. After payment with missing statutory details -> PAID RECEIPT (NOT Tax Invoice)
  const paidMissingStatutory = buildInvoiceRecord({
    booking,
    existingInvoices: invoices,
    statutory: DEFAULT_STATUTORY_SETTINGS,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedBy: 'Deena',
    issuedAt: '2027-06-10T14:05:00Z',
  });
  assert.equal(paidMissingStatutory.invoice.documentType, 'paid_receipt');
  assert.equal(paidMissingStatutory.invoice.documentTitle, 'PAID RECEIPT (NOT A TAX INVOICE)');
  invoices.push(paidMissingStatutory.invoice);

  // 9. After payment with complete statutory details -> TAX INVOICE / PAID RECEIPT
  const completeStatutory = {
    legalName: 'Verified Resort Legal Name',
    gstin: '33ABCDE1234F1Z5',
    registeredAddress: 'Vanjur, Vellore, Tamil Nadu',
    invoiceSeries: 'DKS-INV',
    proformaSeries: 'DKS-PRO',
  };
  const taxInv = buildInvoiceRecord({
    booking,
    existingInvoices: invoices,
    statutory: completeStatutory,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedBy: 'Deena',
    issuedAt: '2027-06-10T14:10:00Z',
  });
  assert.equal(taxInv.duplicate, false);
  assert.equal(taxInv.invoice.documentType, 'tax_invoice');
  assert.equal(taxInv.invoice.documentTitle, 'TAX INVOICE / PAID RECEIPT');
  assert.equal(taxInv.invoice.pricingSnapshot.cgstPaise + taxInv.invoice.pricingSnapshot.sgstPaise, taxInv.invoice.pricingSnapshot.gstPaise);
  assert.equal(taxInv.invoice.pricingSnapshot.subtotalPaise + taxInv.invoice.pricingSnapshot.gstPaise, 639800);
  invoices.push(taxInv.invoice);

  // Duplicate tax invoice for same booking must be blocked
  const dupTaxInv = buildInvoiceRecord({
    booking,
    existingInvoices: invoices,
    statutory: completeStatutory,
    taxSettings: DEFAULT_TAX_SETTINGS,
    issuedBy: 'Deena',
  });
  assert.equal(dupTaxInv.duplicate, true);
  assert.equal(dupTaxInv.invoice.invoiceNumber, taxInv.invoice.invoiceNumber);

  // 10. Check-out status maps cleanly to Supabase CHECK constraint
  assert.equal(canTransitionBookingStatus(booking.status, 'Completed'), true);
  booking.status = 'Completed';
  assert.equal(toDbBookingStatus(booking.status), 'Checked-out');
  assert.equal(normalizeBookingStatus('Checked-out'), 'Completed');

  // 11. Audit trail captured key actions
  assert.ok(auditLogs.length >= 2);
  assert.equal(auditLogs[0].action, 'booking_created');
  assert.equal(auditLogs[1].action, 'payment_recorded');

  // 12. Cleanup test booking
  const idx = bookings.findIndex((b) => b.id === 'BK-TEST-001');
  assert.equal(idx, 0);
  bookings.splice(idx, 1);
  assert.equal(bookings.length, 0);
});
