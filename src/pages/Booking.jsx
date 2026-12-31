import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  User,
  Phone,
  Mail,
  Home,
  AlertTriangle,
  ArrowLeft,
  Waves,
  Sparkles,
  Clock,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { hasConfiguredRate, EMAIL_SERVICE_CONFIGURED } from '../lib/resortConfig';
import {
  calculateStayPricing,
  validateBookingRequest,
  formatPaiseINR,
  normalizeBookingStatus,
  getTodayISO,
  TAX_TREATMENTS,
} from '../lib/bookingEngine';
import { Reveal } from '../components/motion/PageMotion';
import InvoiceDocument from '../components/InvoiceDocument';

const Booking = () => {
  const [searchParams] = useSearchParams();
  const {
    rooms,
    halls,
    bookings,
    invoices,
    statutorySettings,
    taxSettings,
    addBooking,
  } = useResort();

  const prefillType = searchParams.get('type') || 'room';
  const prefillId = searchParams.get('id') || '';
  const bookingIdParam = searchParams.get('bookingId');

  // Room 09 (Nakshatra) is complimentary only with Nakshatra Hall 2 — never sold separately
  const bookableRooms = rooms.filter(
    (r) => r.id !== 9 && !r.isNakshatraPackage && !r.isSunHallPackage
  );

  const [itemType, setItemType] = useState(prefillType);
  const [itemId, setItemId] = useState(prefillId);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (prefillType) setItemType(prefillType);
    if (prefillId) {
      const numericId = Number(prefillId);
      if (prefillType === 'room' && numericId === 9) {
        if (bookableRooms.length > 0) setItemId(bookableRooms[0].id);
      } else {
        setItemId(prefillType === 'room' ? numericId : prefillId);
      }
    } else if (prefillType === 'room' && bookableRooms.length > 0) {
      setItemId(bookableRooms[0].id);
    } else if (prefillType === 'hall' && halls.length > 0) {
      setItemId(halls[0].id);
    }
  }, [prefillType, prefillId, rooms.length, halls.length]);

  useEffect(() => {
    if (bookingIdParam && bookings.length > 0) {
      const found = bookings.find((b) => b.id === bookingIdParam);
      if (found) setConfirmedBooking(found);
    }
  }, [bookingIdParam, bookings]);

  const handleTypeChange = (type) => {
    setItemType(type);
    setErrorMessage('');
    setFieldErrors({});
    if (type === 'room' && bookableRooms.length > 0) {
      setItemId(bookableRooms[0].id);
    } else if (type === 'hall' && halls.length > 0) {
      setItemId(halls[0].id);
    }
  };

  const selectedItem =
    itemType === 'room'
      ? bookableRooms.find((r) => r.id === Number(itemId))
      : halls.find((h) => h.id === itemId);

  const maxGuests = selectedItem?.capacity ? Number(selectedItem.capacity) : 4;

  // Keep guest count within selected room's capacity
  useEffect(() => {
    if (itemType === 'room' && guestsCount > maxGuests) {
      setGuestsCount(maxGuests);
    }
  }, [itemId, itemType, maxGuests, guestsCount]);

  const pricing = calculateStayPricing(selectedItem, checkIn, checkOut, taxSettings);
  const isIntraStateGst =
    pricing.treatment === TAX_TREATMENTS.INTRA_STATE_GST_5 && !pricing.requiresAccountantReview;

  const isWeekendToday = new Date().getDay() === 0 || new Date().getDay() === 6;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const validation = validateBookingRequest({
      room: selectedItem,
      checkIn,
      checkOut,
      guests: guestsCount,
      guestName,
      guestEmail,
      guestPhone,
      bookings,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setErrorMessage(validation.firstError);
      return;
    }

    const bookingDetails = {
      itemId: Number(selectedItem.id),
      itemName: selectedItem.name,
      itemType: 'room',
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      guestPhone: guestPhone.trim(),
      checkIn,
      checkOut,
      guests: Number(guestsCount),
      amount: pricing.hasMissingRate ? null : pricing.total,
      pricingSnapshot: pricing,
      amountPaidPaise: 0,
      status: 'Pending', // Never auto-confirmed before staff verifies availability
    };

    setIsSubmitting(true);
    try {
      const saved = await addBooking(bookingDetails, { name: guestName.trim(), role: 'client' });
      setConfirmedBooking(saved);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('[Booking] submit error:', err);
      setErrorMessage(err?.message || 'Could not submit booking request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Booking Result / Invoice View ────────────────────────────
  if (confirmedBooking) {
    const status = normalizeBookingStatus(confirmedBooking.status);
    const isConfirmed = status === 'Confirmed' || status === 'Checked-in' || status === 'Completed';
    const linkedInvoice = invoices.find((inv) => inv.bookingId === confirmedBooking.id) || null;

    return (
      <div className="pt-28 pb-24 min-h-screen bg-cream px-4 print:p-0 print:bg-white">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Status Header Banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-6 rounded-2xl border shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 print:hidden ${
              isConfirmed
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                isConfirmed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              {isConfirmed ? <CheckCircle2 size={26} /> : <Clock size={26} />}
            </div>
            <div className="space-y-1 flex-1">
              <h1 className="font-heading font-bold text-xl sm:text-2xl">
                {isConfirmed
                  ? `Booking ${status} — ${confirmedBooking.id}`
                  : `Booking Request Received — Pending Confirmation`}
              </h1>
              <p className="text-xs sm:text-sm leading-relaxed">
                {isConfirmed
                  ? 'Your reservation availability has been confirmed by our team. Payment is due at the resort reception/front desk.'
                  : 'This booking is NOT yet confirmed. Our admin or reception team will verify room availability and update your booking status. Payment is due at the resort reception/front desk.'}
              </p>
              {!EMAIL_SERVICE_CONFIGURED && (
                <p className="text-[11px] flex items-center gap-1.5 opacity-85 pt-0.5">
                  <Info size={13} className="shrink-0" />
                  Email delivery is not configured — please download or print the document below for your records.
                </p>
              )}
            </div>
          </motion.div>

          {/* Shared Downloadable / Printable Invoice or Proforma */}
          <InvoiceDocument
            booking={confirmedBooking}
            invoice={linkedInvoice}
            statutorySettings={statutorySettings}
            taxSettings={taxSettings}
          />

          <div className="flex flex-wrap gap-3 justify-center pt-2 print:hidden">
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="btn-outline py-2.5 px-6 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} /> New Booking Request
            </button>
            <Link
              to="/my-bookings"
              className="btn-primary py-2.5 px-6 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
            >
              Go to My Bookings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 bg-cream min-h-screen">
      <section className="relative overflow-hidden bg-primary py-20 text-white text-center">
        <div className="relative z-10 max-w-3xl mx-auto px-4">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-4"
          >
            <Sparkles size={13} /> DK Star Resorts Reservations
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-6xl font-heading font-bold mb-4"
          >
            Book Your Stay
          </motion.h1>
          <p className="text-secondary font-bold uppercase tracking-[0.25em] text-xs sm:text-sm">
            Request online · Confirm with our team · Pay at reception
          </p>
        </div>
      </section>

      <section className="section-container">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Booking Form */}
          <Reveal immediate direction="left" className="lg:col-span-2 bg-white p-8 md:p-12 shadow-xl border border-gray-100 rounded-2xl">
            <h2 className="text-2xl font-heading font-bold mb-8 text-primary border-b-2 border-secondary inline-block pb-2">
              Reservation Request
            </h2>

            {errorMessage && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm flex gap-3 items-center rounded-r-lg">
                <AlertTriangle size={20} className="shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="space-y-8" onSubmit={handleSubmit} noValidate>
              {/* Type Selection */}
              <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-6">
                <button
                  type="button"
                  onClick={() => handleTypeChange('room')}
                  className={`py-3 text-center border font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer ${
                    itemType === 'room'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-transparent text-gray-500 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Book a Room
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('hall')}
                  className={`py-3 text-center border font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer ${
                    itemType === 'hall'
                      ? 'bg-primary text-white border-primary'
                      : 'bg-transparent text-gray-500 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Book a Function Hall
                </button>
              </div>

              <AnimatePresence mode="wait">
                {itemType === 'hall' ? (
                  <motion.div
                    key="hall-tab"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="bg-cream p-8 rounded-2xl border-2 border-secondary/30 text-center space-y-5"
                  >
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/15 text-secondary text-xs font-bold uppercase tracking-widest">
                      <Sparkles size={14} /> Function Hall Reservations
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-heading font-bold text-primary">
                      Contact Resort to Book a Function Hall
                    </h3>
                    <p className="text-sm text-gray-600 max-w-lg mx-auto leading-relaxed">
                      Nakshatra Hall 1 (Indoor, up to 100 guests) and Nakshatra Hall 2 (Outdoor Lawn, up to 200 guests — includes complimentary Room 09 Nakshatra) are booked directly through our events desk.
                    </p>
                    <div className="bg-white p-5 rounded-xl border border-gray-200 max-w-md mx-auto space-y-3 text-sm font-semibold text-primary">
                      <a
                        href="tel:+919489455977"
                        className="flex items-center justify-center gap-2 text-secondary hover:text-primary transition-colors"
                      >
                        <Phone size={16} /> Call Resort Desk: +91 94894 55977
                      </a>
                      <a
                        href="mailto:dkstarresorts@gmail.com"
                        className="flex items-center justify-center gap-2 text-gray-600 hover:text-primary transition-colors text-xs"
                      >
                        <Mail size={15} /> dkstarresorts@gmail.com
                      </a>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 pt-2">
                      <a
                        href="tel:+919489455977"
                        className="btn-primary py-3 px-6 text-xs uppercase font-bold tracking-wider rounded-lg inline-flex items-center gap-2"
                      >
                        <Phone size={14} /> Call Now
                      </a>
                      <Link
                        to="/function-hall#enquiry-form"
                        className="btn-outline py-3 px-6 text-xs uppercase font-bold tracking-wider rounded-lg"
                      >
                        Send Event Enquiry
                      </Link>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="room-tab"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-8"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Room Selection */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                          <Home size={14} className="text-secondary" /> Select Room
                        </label>
                        <select
                          value={itemId}
                          onChange={(e) => setItemId(Number(e.target.value))}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold text-sm"
                        >
                          {bookableRooms.map((r) => {
                            const rate = isWeekendToday ? (r.price_weekend ?? r.price) : (r.price_weekday ?? r.price);
                            const label = hasConfiguredRate(rate)
                              ? `• ₹${Number(rate).toLocaleString('en-IN')} per room / night`
                              : '• Rate to be confirmed';
                            return (
                              <option key={r.id} value={r.id}>
                                Room {String(r.id).padStart(2, '0')} – {r.name} ({r.type}) {label}
                              </option>
                            );
                          })}
                        </select>
                        <p className="text-[11px] text-gray-500 pt-1">
                          Room 09 – Nakshatra is complimentary only with Nakshatra Hall 2 bookings and is not booked separately.
                        </p>
                      </div>

                      {/* Guest Count (bounded by selected room capacity) */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                          <User size={14} className="text-secondary" /> Number of Guests (max {maxGuests})
                        </label>
                        <select
                          value={guestsCount}
                          onChange={(e) => setGuestsCount(Number(e.target.value))}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold text-sm"
                        >
                          {Array.from({ length: maxGuests }, (_, idx) => idx + 1).map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? 'Guest' : 'Guests'}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.guests && (
                          <p className="text-xs text-red-600">{fieldErrors.guests}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                          <Calendar size={14} className="text-secondary" /> Check-In Date
                        </label>
                        <input
                          required
                          type="date"
                          min={getTodayISO()}
                          value={checkIn}
                          onChange={(e) => setCheckIn(e.target.value)}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                        />
                        {fieldErrors.checkIn && (
                          <p className="text-xs text-red-600">{fieldErrors.checkIn}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                          <Calendar size={14} className="text-secondary" /> Check-Out Date
                        </label>
                        <input
                          required
                          type="date"
                          min={checkIn || getTodayISO()}
                          value={checkOut}
                          onChange={(e) => setCheckOut(e.target.value)}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                        />
                        {fieldErrors.checkOut && (
                          <p className="text-xs text-red-600">{fieldErrors.checkOut}</p>
                        )}
                      </div>
                    </div>

                    {/* Guest Info */}
                    <div className="space-y-6 pt-6">
                      <h3 className="text-xl font-heading font-bold text-primary border-b border-gray-100 pb-2">
                        Guest Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Full Name *</label>
                          <input
                            required
                            type="text"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                            placeholder="Enter your full name"
                          />
                          {fieldErrors.guestName && (
                            <p className="text-xs text-red-600">{fieldErrors.guestName}</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Phone Number *</label>
                          <input
                            required
                            type="tel"
                            value={guestPhone}
                            onChange={(e) => setGuestPhone(e.target.value)}
                            className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                            placeholder="+91 98765 43210"
                          />
                          {fieldErrors.guestPhone && (
                            <p className="text-xs text-red-600">{fieldErrors.guestPhone}</p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email Address *</label>
                        <input
                          required
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                          placeholder="email@example.com"
                        />
                        {fieldErrors.guestEmail && (
                          <p className="text-xs text-red-600">{fieldErrors.guestEmail}</p>
                        )}
                      </div>
                    </div>

                    {/* Clear Price Breakdown (Room Subtotal + CGST 2.5% + SGST 2.5% + Total) */}
                    {pricing.nights > 0 && selectedItem && (
                      <div className="bg-cream p-6 border-l-4 border-secondary space-y-3 rounded-r-xl">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-primary">
                            Price Breakdown ({pricing.nights} {pricing.nights === 1 ? 'Night' : 'Nights'})
                          </h4>
                          <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                            {pricing.inclusive ? 'Tax Inclusive' : 'Tax Exclusive'} · per room / night
                          </span>
                        </div>

                        <div className="space-y-2 text-xs pt-2 border-t border-secondary/20">
                          <div className="flex justify-between text-primary">
                            <span>Room Subtotal (Taxable Value)</span>
                            <span className="font-semibold">₹ {formatPaiseINR(pricing.subtotalPaise)}</span>
                          </div>

                          {isIntraStateGst && pricing.gstPaise > 0 && (
                            <>
                              <div className="flex justify-between text-gray-600">
                                <span>CGST ({pricing.cgstPercent}%)</span>
                                <span>₹ {formatPaiseINR(pricing.cgstPaise)}</span>
                              </div>
                              <div className="flex justify-between text-gray-600">
                                <span>SGST ({pricing.sgstPercent}%)</span>
                                <span>₹ {formatPaiseINR(pricing.sgstPaise)}</span>
                              </div>
                              <div className="flex justify-between text-gray-500">
                                <span>Total GST ({pricing.ratePercent}%)</span>
                                <span className="font-semibold">₹ {formatPaiseINR(pricing.gstPaise)}</span>
                              </div>
                            </>
                          )}

                          {pricing.requiresAccountantReview && (
                            <div className="p-2.5 bg-red-50 border border-red-200 rounded text-red-800 text-[11px]">
                              <strong>Note:</strong> {pricing.reviewReason}
                            </div>
                          )}

                          <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold">
                            <span className="text-primary font-heading">Total Amount</span>
                            <span className="text-secondary font-heading text-lg">
                              ₹ {formatPaiseINR(pricing.totalPaise)}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-secondary/15 flex items-center gap-2 text-[11px] text-emerald-800 font-semibold bg-emerald-50/70 p-2 rounded">
                            <Waves size={14} className="text-emerald-600 shrink-0" />
                            <span>Includes complimentary Wonders Swimming Pool access throughout your stay.</span>
                          </div>

                          <p className="text-[11px] text-gray-500 pt-1">
                            No other mandatory charges apply online. Payment is due at the resort reception/front desk once availability is confirmed.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="pt-4 space-y-3">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full btn-primary py-5 text-base shadow-lg shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isSubmitting ? 'Submitting Request…' : 'Submit Booking Request'}
                      </button>
                      <p className="text-center text-xs text-gray-500">
                        Your booking stays <strong>Pending</strong> until our team confirms room availability. No online payment is collected on this site.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </Reveal>

          {/* Info Sidebar */}
          <Reveal immediate direction="right" className="space-y-8">
            {selectedItem && (
              <div className="bg-white border border-gray-100 shadow-xl p-6 space-y-4 rounded-2xl">
                <div className="overflow-hidden rounded-xl relative">
                  <img
                    src={selectedItem.image}
                    alt={`${selectedItem.name} room at DK Star Resorts`}
                    className="w-full h-48 object-cover"
                  />
                </div>
                <div>
                  <span className="text-secondary text-[10px] uppercase font-bold tracking-widest">
                    {selectedItem.type}
                  </span>
                  <h4 className="text-xl font-heading font-bold text-primary">{selectedItem.name}</h4>
                  <p className="text-xs text-gray-500 mt-1">
                    Max capacity: <strong>{selectedItem.capacity} guests</strong>
                  </p>
                  <p className="text-xs text-gray-500 leading-relaxed mt-2">{selectedItem.description}</p>
                </div>
              </div>
            )}

            <div className="bg-primary text-white p-8 rounded-2xl shadow-xl border border-secondary/20">
              <h3 className="text-lg font-heading font-bold mb-5 text-secondary tracking-widest uppercase">
                How Booking Works
              </h3>
              <ul className="space-y-3 text-xs text-gray-200 leading-relaxed">
                <li>1. Choose your room, dates, and guest count.</li>
                <li>2. Submit your request — status starts as <strong>Pending</strong>.</li>
                <li>3. Our team verifies availability and marks it <strong>Confirmed</strong>.</li>
                <li>4. Download your proforma or GST invoice. Payment is settled at reception.</li>
              </ul>
            </div>

            <div className="bg-white p-8 border border-secondary/25 rounded-2xl shadow-sm space-y-3">
              <h3 className="text-lg font-heading font-bold text-primary tracking-widest uppercase">
                Need Help?
              </h3>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="text-secondary" size={18} />
                <a href="tel:+919489455977" className="font-semibold hover:text-secondary transition-colors">
                  +91 94894 55977
                </a>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail className="text-secondary" size={18} />
                <a href="mailto:dkstarresorts@gmail.com" className="font-semibold hover:text-secondary transition-colors">
                  dkstarresorts@gmail.com
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Booking;
