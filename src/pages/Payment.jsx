import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CreditCard, Sparkles, ShieldCheck, Building, Waves,
  Home as HomeIcon, Phone, Mail, User, ArrowRight, ArrowLeft,
  Clock, HelpCircle, CheckCircle2, Building2,
  Copy, Check, QrCode as QrIcon, Smartphone, Banknote,
  ExternalLink, RefreshCw, AlertCircle, Printer
} from 'lucide-react';
import {
  YOUPI_CONFIG,
  formatCurrency,
  generateYoupiOrderId,
  validateUtrDetailed,
  checkDuplicateUtr,
  recordSubmittedUtr,
  launchUpiApp
} from '../lib/youpiConfig';
import { useRotatingUpiQr } from '../hooks/useRotatingUpiQr';
import YoupiCheckoutModal from '../components/YoupiCheckoutModal';
import { supabase } from '../lib/supabaseClient';
import { useResort } from '../context/ResortContext';
import Royal3DCanvas from '../components/motion/Royal3DCanvas';
import Tilt3DCard from '../components/motion/Tilt3DCard';
import { Reveal3D } from '../components/motion/Reveal3D';

// ── Room Tariffs (Tax Inclusive) ─────────────────────────────────
// Testing Mode: Rooms 01–08 priced at ₹1. Function Hall prices removed (contact resort).
const ROOM_TARIFFS = [
  { id: 1, name: 'ROOM 01 – ELITE',     type: 'Standard Room',       weekday: 1, weekend: 1 },
  { id: 2, name: 'ROOM 02 – SIGNATURE', type: 'Family Room',         weekday: 1, weekend: 1 },
  { id: 3, name: 'ROOM 03 – CROWN',     type: 'Master Family Suite', weekday: 1, weekend: 1 },
  { id: 4, name: 'ROOM 04 – LEGACY',    type: 'Balcony View Room',   weekday: 1, weekend: 1 },
  { id: 5, name: 'ROOM 05 – MAJESTIC',  type: 'Standard Room',       weekday: 1, weekend: 1 },
  { id: 6, name: 'ROOM 06 – GRANDE',    type: 'Standard Room',       weekday: 1, weekend: 1 },
  { id: 7, name: 'ROOM 07 – IMPERIAL',  type: 'Standard Room',       weekday: 1, weekend: 1 },
  { id: 8, name: 'ROOM 08 – SUPREME',   type: 'Standard Room',       weekday: 1, weekend: 1 },
  { id: 9, name: 'ROOM 09 – NAKSHATRA', type: 'Hall-Attached Suite', weekday: 0, weekend: 0, note: 'Included in Nakshatra Hall 2 package' },
];

const POOL_RATES = {
  ADULT: 150, // Age 6 & above: ₹150/hr
  KIDS: 100,  // Age 1 to 5: ₹100/hr
};

const PENDING_STORAGE_KEY = 'dk_pending_checkout';

const loadPendingCheckout = (locationState) => {
  if (locationState?.pendingCheckout) return locationState.pendingCheckout;
  try {
    const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const Payment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { addBooking } = useResort();

  // Pending booking passed from Booking.jsx or Pool.jsx
  const [pendingCheckout, setPendingCheckout] = useState(() =>
    loadPendingCheckout(location.state)
  );

  useEffect(() => {
    if (location.state?.pendingCheckout) {
      setPendingCheckout(location.state.pendingCheckout);
      try {
        sessionStorage.setItem(
          PENDING_STORAGE_KEY,
          JSON.stringify(location.state.pendingCheckout)
        );
      } catch {
        // ignore storage quota issues
      }
    }
  }, [location.state]);

  // Direct Portal States (when visiting /payment directly)
  const [category, setCategory] = useState('rooms'); // 'rooms' | 'pool' | 'custom'
  const [selectedRoomId, setSelectedRoomId] = useState(1);
  const [roomDayType, setRoomDayType] = useState('weekday');
  const [roomNights, setRoomNights] = useState(1);
  const [poolHours, setPoolHours] = useState(1);
  const [poolAdults, setPoolAdults] = useState(1);
  const [poolKids, setPoolKids] = useState(0);
  const [customAmount, setCustomAmount] = useState('');
  const [customDescription, setCustomDescription] = useState('Advance Room / Event Reservation Deposit');

  // Common Guest Form State (direct portal)
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [error, setError] = useState('');

  // Inline Checkout States (when pendingCheckout is active)
  const [checkoutTab, setCheckoutTab] = useState('UPI'); // 'UPI' | 'BANK' | 'CASH' | 'CARD'
  const [utrNumber, setUtrNumber] = useState('');
  const [bankRefInput, setBankRefInput] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [upiAppNotice, setUpiAppNotice] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  // Gateway Modal State (for direct Pay Online submissions)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState('');
  const [finalReceipt, setFinalReceipt] = useState(null);

  // Copy States
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [copiedIfsc, setCopiedIfsc] = useState(false);

  const handleCopy = (text, type) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      if (type === 'upi') {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2200);
      } else if (type === 'acc') {
        setCopiedAcc(true);
        setTimeout(() => setCopiedAcc(false), 2200);
      } else if (type === 'ifsc') {
        setCopiedIfsc(true);
        setTimeout(() => setCopiedIfsc(false), 2200);
      }
    }
  };

  // ── Compute Total Amount for Direct Portal ──────────────────────
  const selectedRoom = ROOM_TARIFFS.find(r => r.id === Number(selectedRoomId));

  let computedAmount = 0;
  let serviceDescription = '';

  if (category === 'rooms') {
    const rate = roomDayType === 'weekend' ? selectedRoom.weekend : selectedRoom.weekday;
    computedAmount = rate * roomNights;
    serviceDescription = `${selectedRoom.name} (${roomNights} ${roomNights > 1 ? 'Nights' : 'Night'}, ${roomDayType === 'weekend' ? 'Weekend' : 'Weekday'})`;
  } else if (category === 'pool') {
    const hourly = (poolAdults * POOL_RATES.ADULT) + (poolKids * POOL_RATES.KIDS);
    computedAmount = hourly * poolHours;
    serviceDescription = `Wonders Pool: ${poolHours} hr(s) · ${poolAdults} (Age 6+) & ${poolKids} (Age 1-5)`;
  } else if (category === 'custom') {
    computedAmount = Number(customAmount) || 0;
    serviceDescription = customDescription || 'Custom Deposit / Balance Payment';
  }

  // Active QR target (pendingCheckout takes priority if present)
  const activeQrAmount = pendingCheckout ? pendingCheckout.amount : computedAmount;
  const activeQrOrderId = pendingCheckout
    ? pendingCheckout.orderId
    : (bookingRef.trim() || 'DKS-PAY');
  const activeQrNote = pendingCheckout
    ? pendingCheckout.title
    : serviceDescription;

  // Live 5-minute (300s) auto-rotating QR code for the same Canara Bank account
  const {
    cycle,
    formattedTimer,
    sessionToken,
    qrSvgString,
    appLinks,
  } = useRotatingUpiQr({
    amount: activeQrAmount,
    orderId: activeQrOrderId,
    note: activeQrNote,
    active: !finalReceipt && !isModalOpen,
  });

  // ── Log Payment to Supabase (best-effort) ───────────────────────
  const logPaymentToDb = async ({ orderId, guestNameVal, guestPhoneVal, guestEmailVal, amountVal, utrVal, methodVal, statusVal, descriptionVal }) => {
    try {
      if (supabase) {
        await supabase.from('payments').insert({
          order_id: orderId,
          guest_name: guestNameVal,
          guest_phone: guestPhoneVal,
          guest_email: guestEmailVal,
          amount: amountVal,
          utr_number: utrVal,
          payment_method: methodVal,
          status: statusVal,
          service_description: descriptionVal,
          created_at: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('[Supabase] payment logging notice:', err);
    }
  };

  // ── Record Pending Booking AFTER Payment Reference Submission ───
  // Booking stays Pending until Resort Admin verifies Canara Bank credit against UTR.
  const finalizePendingBooking = async (verifiedPayload) => {
    if (!pendingCheckout) return;
    setIsConfirming(true);
    setCheckoutError('');

    const isDeskPay = verifiedPayload.status === 'CONFIRMED_AT_DESK';
    const bookingStatus = 'Pending';
    const paymentStatusLabel = isDeskPay ? 'Pay at Desk (Pending Check-in)' : 'Pending Bank Verification';

    try {
      let createdBookingId = null;

      if (pendingCheckout.source === 'booking' && pendingCheckout.bookingDetails) {
        const finalBookingDetails = {
          ...pendingCheckout.bookingDetails,
          orderId: verifiedPayload.orderId,
          payment_method: verifiedPayload.paymentMethod === 'UPI' ? 'YouPI UPI' : verifiedPayload.paymentMethod,
          payment_utr: verifiedPayload.utr,
          payment_status: paymentStatusLabel,
          status: bookingStatus,
        };
        const newBooking = await addBooking(finalBookingDetails);
        createdBookingId = newBooking?.id || null;
      } else if (pendingCheckout.source === 'pool' && pendingCheckout.poolBookingDetails) {
        const poolDetails = pendingCheckout.poolBookingDetails;
        const dbRow = {
          id: poolDetails.id,
          booking_date: poolDetails.booking_date,
          slot: poolDetails.slot,
          duration_hrs: poolDetails.duration_hrs,
          adults_count: poolDetails.adults_count,
          kids_count: poolDetails.kids_count,
          guests: poolDetails.guests,
          guest_name: poolDetails.guest_name,
          guest_email: poolDetails.guest_email,
          guest_phone: poolDetails.guest_phone,
          amount: poolDetails.amount,
          rate_summary: poolDetails.rate_summary,
          status: bookingStatus,
          payment_method: verifiedPayload.paymentMethod === 'UPI' ? 'YouPI UPI' : verifiedPayload.paymentMethod,
          payment_utr: verifiedPayload.utr,
          created_at: poolDetails.created_at || new Date().toISOString(),
        };

        if (supabase) {
          const { error: sbError } = await supabase.from('pool_bookings').insert(dbRow);
          if (sbError) {
            console.warn('[Supabase] pool_bookings insert notice:', sbError.message);
          }
        }

        const cached = JSON.parse(localStorage.getItem('dk_pool_bookings') || '[]');
        cached.push(dbRow);
        localStorage.setItem('dk_pool_bookings', JSON.stringify(cached));
        createdBookingId = poolDetails.id;
      }

      await logPaymentToDb({
        orderId: verifiedPayload.orderId,
        guestNameVal: pendingCheckout.customer?.name || '',
        guestPhoneVal: pendingCheckout.customer?.phone || '',
        guestEmailVal: pendingCheckout.customer?.email || '',
        amountVal: verifiedPayload.amount,
        utrVal: verifiedPayload.utr,
        methodVal: verifiedPayload.paymentMethod,
        statusVal: verifiedPayload.status,
        descriptionVal: pendingCheckout.serviceDescription || pendingCheckout.title,
      });

      sessionStorage.removeItem(PENDING_STORAGE_KEY);

      setFinalReceipt({
        ...verifiedPayload,
        bookingConfirmed: true,
        isPendingVerification: !isDeskPay,
        isDeskPay,
        bookingId: createdBookingId,
        bookingSource: pendingCheckout.source,
        guestName: pendingCheckout.customer?.name || '',
        guestPhone: pendingCheckout.customer?.phone || '',
        guestEmail: pendingCheckout.customer?.email || '',
        serviceDescription: pendingCheckout.serviceDescription || pendingCheckout.title,
        poolDetails: pendingCheckout.poolBookingDetails || null,
        bookingDetails: pendingCheckout.bookingDetails || null,
      });
      setPendingCheckout(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('[Payment] finalizePendingBooking error:', err);
      setCheckoutError('Payment reference recorded, but saving your booking encountered an error. Please contact the front desk with your UTR.');
    } finally {
      setIsConfirming(false);
    }
  };

  // ── UPI App Redirect Handler ────────────────────────────────────
  const handleUpiAppRedirect = (appKey, appLabel) => {
    const res = launchUpiApp(appKey, appLabel, appLinks);
    setUpiAppNotice(res.notice);
  };

  // ── Inline UPI UTR Submission (Pending Checkout) ────────────────
  const handleInlineUtrConfirm = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    const cleaned = utrNumber.trim();
    const validation = validateUtrDetailed(cleaned);
    if (!validation.valid) {
      setCheckoutError(validation.error);
      return;
    }

    setIsConfirming(true);
    try {
      const isDuplicate = await checkDuplicateUtr(cleaned, supabase);
      if (isDuplicate) {
        setCheckoutError('This UTR number has already been submitted for another booking. Please enter a new transaction UTR.');
        setIsConfirming(false);
        return;
      }

      recordSubmittedUtr(cleaned);

      await finalizePendingBooking({
        status: 'MANUAL_REVIEW',
        gateway: 'YOUPI_PG',
        paymentMethod: 'UPI',
        orderId: pendingCheckout.orderId,
        amount: pendingCheckout.amount,
        utr: cleaned,
        qrSession: sessionToken,
        timestamp: new Date().toISOString(),
        customer: pendingCheckout.customer,
        merchantId: YOUPI_CONFIG.merchant.id,
      });
    } catch (err) {
      console.error('[Payment] UTR validation error:', err);
      setCheckoutError('Could not validate UTR. Please try again.');
      setIsConfirming(false);
    }
  };

  // ── Inline Bank Transfer Submission (Pending Checkout) ──────────
  const handleInlineBankConfirm = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    const cleaned = bankRefInput.trim();
    if (cleaned.length < 8 || /^(\w)\1+$/.test(cleaned) || cleaned === '12345678') {
      setCheckoutError('Please enter the genuine Bank IMPS/NEFT/RTGS Reference Number from your bank receipt (min 8 characters).');
      return;
    }

    setIsConfirming(true);
    try {
      const isDuplicate = await checkDuplicateUtr(cleaned, supabase);
      if (isDuplicate) {
        setCheckoutError('This Bank Reference ID has already been used for another booking.');
        setIsConfirming(false);
        return;
      }

      recordSubmittedUtr(cleaned);

      await finalizePendingBooking({
        status: 'MANUAL_REVIEW',
        gateway: 'YOUPI_PG',
        paymentMethod: 'BANK_TRANSFER',
        orderId: pendingCheckout.orderId,
        amount: pendingCheckout.amount,
        utr: cleaned,
        timestamp: new Date().toISOString(),
        customer: pendingCheckout.customer,
        merchantId: YOUPI_CONFIG.merchant.id,
      });
    } catch (err) {
      console.error('[Payment] Bank ref error:', err);
      setCheckoutError('Could not submit bank reference. Please try again.');
      setIsConfirming(false);
    }
  };

  // ── Inline Desk Payment Confirmation (Pending Checkout) ─────────
  const handleInlineDeskConfirm = (method) => {
    finalizePendingBooking({
      status: 'CONFIRMED_AT_DESK',
      gateway: 'YOUPI_PG',
      paymentMethod: method,
      orderId: pendingCheckout.orderId,
      amount: pendingCheckout.amount,
      utr: `${method}-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toISOString(),
      customer: pendingCheckout.customer,
      merchantId: YOUPI_CONFIG.merchant.id,
    });
  };

  const handleCancelCheckout = () => {
    const src = pendingCheckout?.source;
    sessionStorage.removeItem(PENDING_STORAGE_KEY);
    setPendingCheckout(null);
    navigate(src === 'pool' ? '/pool' : '/booking');
  };

  // ── Direct Portal Gateway Launch ────────────────────────────────
  const handleOpenGateway = (e) => {
    e.preventDefault();
    setError('');

    if (computedAmount <= 0) {
      setError('Please select a valid service or enter a valid payment amount.');
      return;
    }
    if (!guestName.trim()) {
      setError('Please provide your full name.');
      return;
    }
    if (!guestPhone.trim()) {
      setError('Please provide your contact phone number.');
      return;
    }

    const orderId = bookingRef.trim() || generateYoupiOrderId('DKS');
    setActiveOrderId(orderId);
    setIsModalOpen(true);
  };

  const handleDirectPaymentSuccess = async (verifiedPayload) => {
    const receiptData = {
      ...verifiedPayload,
      bookingConfirmed: false,
      guestName,
      guestPhone,
      guestEmail,
      serviceDescription,
      category,
    };

    setFinalReceipt(receiptData);

    await logPaymentToDb({
      orderId: verifiedPayload.orderId,
      guestNameVal: guestName,
      guestPhoneVal: guestPhone,
      guestEmailVal: guestEmail,
      amountVal: verifiedPayload.amount,
      utrVal: verifiedPayload.utr,
      methodVal: verifiedPayload.paymentMethod,
      statusVal: verifiedPayload.status,
      descriptionVal: serviceDescription,
    });
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] pt-20 pb-20">

      {/* ── Hero Banner ────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-primary text-white py-14 mb-10 border-b border-secondary/30">
        <Royal3DCanvas variant="subtle" className="opacity-65" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-secondary text-xs uppercase font-bold tracking-widest backdrop-blur-sm"
            >
              <Sparkles size={13} /> YouPI Payment Gateway
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="text-3xl sm:text-5xl font-heading font-bold text-white drop-shadow-lg"
            >
              {finalReceipt
                ? (finalReceipt.isPendingVerification
                  ? 'Payment Submitted — Awaiting Verification'
                  : finalReceipt.bookingConfirmed
                  ? 'Reservation Logged — Pay at Desk'
                  : 'Payment Reference Recorded')
                : pendingCheckout
                ? 'Complete Payment to Confirm Booking'
                : 'Pay Online with YouPI'}
            </motion.h1>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
              {finalReceipt?.isPendingVerification
                ? 'Your 12-digit UTR has been recorded. Resort front desk will verify the credit in our Canara Bank account to confirm your stay.'
                : pendingCheckout
                ? 'Pay using your preferred UPI app or scan the QR below, then submit the genuine 12-digit UTR from your app receipt.'
                : <>Zero-fee, instant UPI and direct bank settlement for your stay at <strong className="text-secondary">DK STAR RESORTS</strong>.</>}
            </p>

            {/* 3-Step Booking Checkout Progress Bar */}
            {(pendingCheckout || finalReceipt?.bookingConfirmed) && (
              <div className="pt-3 flex items-center justify-center gap-2 sm:gap-4 text-[11px] font-bold uppercase tracking-wider">
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 backdrop-blur-xs">
                  1. Details ✓
                </span>
                <span className="text-gray-400">→</span>
                <span className={`px-3 py-1 rounded-full border ${
                  finalReceipt
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                    : 'bg-secondary text-primary border-secondary shadow-sm'
                }`}>
                  2. Payment {finalReceipt ? 'Submitted ✓' : ''}
                </span>
                <span className="text-gray-400">→</span>
                <span className={`px-3 py-1 rounded-full border ${
                  finalReceipt
                    ? 'bg-amber-500 text-white border-amber-400 shadow-sm'
                    : 'bg-white/10 text-gray-300 border-white/20'
                }`}>
                  3. {finalReceipt ? 'Pending Desk Verification' : 'Verification & Confirm'}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ═══════════════════════════════════════════════════════════
            VIEW 1: PAYMENT + BOOKING SUBMISSION RECEIPT
        ═══════════════════════════════════════════════════════════ */}
        {finalReceipt ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-xl mx-auto bg-white p-8 rounded-2xl shadow-xl border border-secondary/30 text-center space-y-6"
          >
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-md ${
              finalReceipt.isPendingVerification || finalReceipt.isDeskPay
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {finalReceipt.isPendingVerification || finalReceipt.isDeskPay ? <Clock size={36} /> : <CheckCircle2 size={36} />}
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                {finalReceipt.isDeskPay
                  ? 'Reservation Held · Pay at Reception'
                  : 'Pending Bank Verification'}
              </span>
              <h2 className="text-2xl font-heading font-bold text-primary mt-2">
                {finalReceipt.isDeskPay
                  ? 'Reservation Logged (Pay at Desk)'
                  : 'UTR Submitted for Verification'}
              </h2>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                {finalReceipt.isDeskPay
                  ? 'Your reservation is currently Pending. Please pay directly at the resort reception desk upon check-in.'
                  : 'Your booking is currently Pending. Our resort admin checks your 12-digit UTR against our Canara Bank statement before confirming.'}
              </p>
            </div>

            <div className="bg-cream/60 p-5 rounded-xl border border-secondary/20 text-xs space-y-2.5 text-left">
              {finalReceipt.bookingId && (
                <div className="flex justify-between border-b border-gray-200/60 pb-2">
                  <span className="text-gray-500 font-bold uppercase text-[10px]">
                    {finalReceipt.bookingSource === 'pool' ? 'Pool Ticket ID' : 'Booking ID'}
                  </span>
                  <span className="font-mono font-extrabold text-primary text-sm">{finalReceipt.bookingId}</span>
                </div>
              )}
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Booking Status</span>
                <span className="font-bold text-amber-700">Pending (Awaiting Bank Check)</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Order Ref</span>
                <span className="font-mono font-bold text-primary">#{finalReceipt.orderId}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2 gap-4">
                <span className="text-gray-500 font-bold uppercase text-[10px] shrink-0">Service</span>
                <span className="font-semibold text-primary text-right">{finalReceipt.serviceDescription}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Guest Name</span>
                <span className="font-semibold text-primary">{finalReceipt.guestName}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Payment Method</span>
                <span className="font-semibold text-primary">{finalReceipt.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-b border-gray-200/60 pb-2">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Submitted UTR / Ref</span>
                <span className="font-mono font-bold text-secondary text-sm">{finalReceipt.utr}</span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <span className="text-gray-500 font-bold uppercase text-[10px]">Amount</span>
                <span className="font-heading font-extrabold text-xl text-primary">₹{formatCurrency(finalReceipt.amount)}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-center pt-2">
              {finalReceipt.bookingSource === 'booking' && finalReceipt.bookingId && (
                <Link
                  to={`/booking?bookingId=${finalReceipt.bookingId}`}
                  className="btn-primary py-2.5 px-5 text-xs uppercase font-bold tracking-wider rounded-lg inline-flex items-center gap-1.5"
                >
                  <Printer size={13} /> View & Print Stay Ticket
                </Link>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-outline py-2.5 px-5 text-xs uppercase font-bold tracking-wider rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <Printer size={13} /> Print Payment Receipt
              </button>
              {finalReceipt.bookingSource === 'booking' ? (
                <Link
                  to="/my-bookings"
                  className="py-2.5 px-5 text-xs uppercase font-bold tracking-wider rounded-lg bg-cream text-primary border border-secondary/30 hover:bg-secondary/15 transition-colors"
                >
                  My Bookings
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setFinalReceipt(null)}
                  className="btn-primary py-2.5 px-5 text-xs uppercase font-bold tracking-wider rounded-lg cursor-pointer"
                >
                  New Payment
                </button>
              )}
            </div>
          </motion.div>

        ) : pendingCheckout ? (

        /* ═══════════════════════════════════════════════════════════
           VIEW 2: PENDING BOOKING CHECKOUT FLOW (FROM /booking OR /pool)
        ═══════════════════════════════════════════════════════════ */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Left Column: Embedded YouPI Payment Checkout (7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-2xl shadow-xl border border-[#C5A059]/40 overflow-hidden">

              {/* Checkout Dark Header */}
              <div className="bg-[#1A1410] text-white px-6 py-4 flex items-center justify-between flex-wrap gap-3 border-b border-[#C5A059]/30">
                <div>
                  <span className="text-[10px] text-[#C5A059] uppercase font-bold tracking-widest block">
                    Order Ref #{pendingCheckout.orderId}
                  </span>
                  <h2 className="font-heading font-bold text-base sm:text-lg text-[#F7F3EB]">
                    {pendingCheckout.title}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-[#A69B91] uppercase font-bold tracking-wider block">
                    Total Payable
                  </span>
                  <span className="text-2xl font-heading font-black text-[#E7C77E]">
                    ₹{formatCurrency(pendingCheckout.amount)}
                  </span>
                </div>
              </div>

              {/* Payment Modality Tabs */}
              <div className="px-6 pt-4 border-b border-gray-200 bg-cream/40">
                <div className="flex space-x-2 overflow-x-auto pb-3 scrollbar-none">
                  {[
                    { id: 'UPI', label: 'UPI QR & Apps', icon: Smartphone },
                    { id: 'BANK', label: 'Bank Transfer', icon: Building2 },
                    { id: 'CASH', label: 'Cash at Desk', icon: Banknote },
                    { id: 'CARD', label: 'Card at POS', icon: CreditCard },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = checkoutTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => { setCheckoutTab(tab.id); setCheckoutError(''); }}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1A1410] text-[#E7C77E] shadow-sm'
                            : 'text-gray-600 hover:text-primary hover:bg-white'
                        }`}
                      >
                        <Icon size={14} className="text-[#C5A059]" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB: UPI QR & APPS */}
              {checkoutTab === 'UPI' && (
                <div className="p-6 space-y-6">
                  {/* Live 5-Min Auto-Rotation Status Bar */}
                  <div className="flex items-center justify-between text-xs bg-amber-50/90 border border-amber-200 px-3.5 py-2.5 rounded-xl text-amber-900 flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span className="font-semibold text-[11px]">
                        Dynamic QR #{cycle} · Auto-updates every 5 mins (Same Canara Bank A/C)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-xs bg-white px-2.5 py-1 rounded-lg border border-amber-300 shadow-xs">
                      <Clock size={12} className="text-secondary" />
                      <span>New QR in {formattedTimer}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    {/* Live Rotating SVG QR */}
                    <div className="md:col-span-5 flex flex-col items-center text-center">
                      <Tilt3DCard intensity={4} className="rounded-2xl max-w-[220px] w-full">
                        <div className="bg-white p-3 rounded-2xl border-2 border-[#C5A059]/45 shadow-xl w-full aspect-square flex items-center justify-center overflow-hidden">
                          <div
                            key={sessionToken}
                            className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                            dangerouslySetInnerHTML={{ __html: qrSvgString }}
                          />
                        </div>
                      </Tilt3DCard>
                      <div className="mt-2.5 space-y-0.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          Scan to Pay ₹{formatCurrency(pendingCheckout.amount)}
                        </p>
                        <p className="text-[10px] text-gray-500 font-mono">
                          Session: {sessionToken}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          GPay · PhonePe · Paytm · CRED · BHIM
                        </p>
                      </div>
                    </div>

                    {/* UPI ID, 1-Tap Apps & UTR Confirmation */}
                    <div className="md:col-span-7 space-y-4">
                      <div className="p-3 bg-cream/60 rounded-xl border border-secondary/25 flex items-center justify-between gap-2">
                        <div className="overflow-hidden">
                          <span className="text-[9.5px] uppercase font-bold text-gray-500 block tracking-wider">
                            Verified Canara Bank UPI ID (VPA)
                          </span>
                          <span className="font-mono font-bold text-xs sm:text-sm text-primary truncate block">
                            {YOUPI_CONFIG.merchant.upiId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(YOUPI_CONFIG.merchant.upiId, 'upi')}
                          className="px-3 py-1.5 rounded-lg bg-white hover:bg-secondary/20 text-primary border border-secondary/30 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedUpi ? (
                            <>
                              <Check size={12} className="text-emerald-600" />
                              <span className="text-emerald-700">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} className="text-secondary" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">
                          1-Tap Redirect to Your UPI App (Mobile):
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {[
                            { key: 'gpay', label: 'Google Pay', dot: 'bg-blue-500' },
                            { key: 'phonepe', label: 'PhonePe', dot: 'bg-[#5f259f]' },
                            { key: 'paytm', label: 'Paytm', dot: 'bg-[#00baf2]' },
                            { key: 'cred', label: 'CRED', dot: 'bg-black' },
                            { key: 'bhim', label: 'BHIM UPI', dot: 'bg-[#00897b]' },
                          ].map((app) => (
                            <button
                              key={app.key}
                              type="button"
                              onClick={() => handleUpiAppRedirect(app.key, app.label)}
                              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white border border-gray-200 hover:border-secondary shadow-xs text-xs font-bold text-gray-800 transition-all cursor-pointer active:scale-95"
                            >
                              <span className={`w-2 h-2 rounded-full ${app.dot}`} />
                              <span>{app.label}</span>
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleUpiAppRedirect('universal', 'UPI App')}
                            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-primary hover:bg-secondary text-white shadow-xs text-xs font-bold transition-all cursor-pointer active:scale-95"
                          >
                            <ExternalLink size={11} />
                            <span>Any UPI App</span>
                          </button>
                        </div>
                        {upiAppNotice && (
                          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                            {upiAppNotice}
                          </p>
                        )}
                      </div>

                      <form onSubmit={handleInlineUtrConfirm} className="pt-3 border-t border-gray-200 space-y-2.5">
                        <label className="text-[10.5px] font-bold uppercase tracking-wider text-primary block">
                          Enter 12-Digit UTR / Transaction Ref After Paying *
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            maxLength={12}
                            value={utrNumber}
                            onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                            placeholder="e.g. 428912345678"
                            className="flex-1 border-2 border-gray-200 focus:border-secondary rounded-xl px-3.5 py-2.5 text-xs font-mono font-semibold outline-none bg-white transition-colors"
                          />
                          <button
                            type="submit"
                            disabled={isConfirming}
                            className="btn-primary py-2.5 px-5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {isConfirming ? (
                              <>
                                <RefreshCw size={12} className="animate-spin" />
                                <span>Submitting...</span>
                              </>
                            ) : (
                              <>
                                <span>Submit UTR for Verification</span>
                                <ArrowRight size={12} />
                              </>
                            )}
                          </button>
                        </div>
                        {checkoutError && (
                          <p className="text-[11px] text-red-600 flex items-center gap-1">
                            <AlertCircle size={12} /> {checkoutError}
                          </p>
                        )}
                        <p className="text-[10px] text-gray-500 leading-relaxed">
                          Found in Google Pay / PhonePe / Paytm receipt as <strong>"UPI Ref ID"</strong> or <strong>"UTR"</strong>. Your booking becomes <strong>Confirmed</strong> once our desk verifies the credit in our Canara Bank account.
                        </p>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: BANK TRANSFER */}
              {checkoutTab === 'BANK' && (
                <div className="p-6 space-y-4">
                  <div className="bg-cream/60 p-4 rounded-xl border border-secondary/30 space-y-2.5 text-xs">
                    <div className="flex justify-between border-b border-gray-200/70 pb-2">
                      <span className="text-gray-500 font-bold uppercase text-[10px]">Beneficiary Name</span>
                      <span className="font-bold text-primary">{YOUPI_CONFIG.merchant.bankDetails.accountHolder}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-200/70 pb-2">
                      <span className="text-gray-500 font-bold uppercase text-[10px]">Bank Name</span>
                      <span className="font-semibold text-primary">{YOUPI_CONFIG.merchant.bankDetails.bankName}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-gray-200/70 pb-2">
                      <div>
                        <span className="text-gray-500 font-bold uppercase text-[10px] block">Account Number</span>
                        <span className="font-mono font-bold text-secondary text-sm">{YOUPI_CONFIG.merchant.bankDetails.accountNumber}</span>
                      </div>
                      <button type="button" onClick={() => handleCopy(YOUPI_CONFIG.merchant.bankDetails.accountNumber, 'acc')} className="px-2.5 py-1 rounded-md bg-white border border-secondary/30 text-[11px] font-bold text-primary cursor-pointer flex items-center gap-1">
                        {copiedAcc ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} className="text-secondary" />}
                        <span>{copiedAcc ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="flex justify-between items-center border-b border-gray-200/70 pb-2">
                      <div>
                        <span className="text-gray-500 font-bold uppercase text-[10px] block">IFSC Code</span>
                        <span className="font-mono font-bold text-primary">{YOUPI_CONFIG.merchant.bankDetails.ifscCode}</span>
                      </div>
                      <button type="button" onClick={() => handleCopy(YOUPI_CONFIG.merchant.bankDetails.ifscCode, 'ifsc')} className="px-2.5 py-1 rounded-md bg-white border border-secondary/30 text-[11px] font-bold text-primary cursor-pointer flex items-center gap-1">
                        {copiedIfsc ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} className="text-secondary" />}
                        <span>{copiedIfsc ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 font-bold uppercase text-[10px]">Branch</span>
                      <span className="text-gray-700 font-medium">{YOUPI_CONFIG.merchant.bankDetails.branch}</span>
                    </div>
                  </div>

                  <form onSubmit={handleInlineBankConfirm} className="space-y-2.5 pt-2">
                    <label className="text-[10.5px] font-bold uppercase tracking-wider text-primary block">
                      Enter Bank IMPS / NEFT / RTGS Transaction Ref *
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={bankRefInput}
                        onChange={(e) => setBankRefInput(e.target.value)}
                        placeholder="e.g. CNRB202612059981"
                        className="flex-1 border-2 border-gray-200 focus:border-secondary rounded-xl px-3.5 py-2.5 text-xs font-mono font-semibold outline-none bg-white"
                      />
                      <button
                        type="submit"
                        disabled={isConfirming}
                        className="btn-primary py-2.5 px-5 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
                      >
                        {isConfirming ? 'Confirming...' : 'Confirm Transfer & Book'}
                      </button>
                    </div>
                    {checkoutError && (
                      <p className="text-[11px] text-red-600 flex items-center gap-1">
                        <AlertCircle size={12} /> {checkoutError}
                      </p>
                    )}
                  </form>
                </div>
              )}

              {/* TAB: CASH AT DESK */}
              {checkoutTab === 'CASH' && (
                <div className="p-6 sm:p-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 mx-auto flex items-center justify-center">
                    <Banknote size={28} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-primary">Pay Cash at Reception Desk</h3>
                    <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
                      Confirm your reservation now and pay <strong>₹{formatCurrency(pendingCheckout.amount)}</strong> directly in cash at check-in.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isConfirming}
                    onClick={() => handleInlineDeskConfirm('CASH_COUNTER')}
                    className="btn-primary py-3 px-6 rounded-xl text-xs uppercase font-bold tracking-wider shadow-md cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <span>{isConfirming ? 'Confirming...' : 'Confirm Cash Payment & Booking'}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              )}

              {/* TAB: CARD AT POS */}
              {checkoutTab === 'CARD' && (
                <div className="p-6 sm:p-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-blue-50 text-blue-700 border border-blue-200 mx-auto flex items-center justify-center">
                    <CreditCard size={28} />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg text-primary">Pay by Card at Front Desk POS</h3>
                    <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
                      Visa, MasterCard & RuPay accepted at the resort front desk. Confirm now and pay <strong>₹{formatCurrency(pendingCheckout.amount)}</strong> on arrival.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isConfirming}
                    onClick={() => handleInlineDeskConfirm('CARD_COUNTER')}
                    className="btn-primary py-3 px-6 rounded-xl text-xs uppercase font-bold tracking-wider shadow-md cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <span>{isConfirming ? 'Confirming...' : 'Confirm Card Payment & Booking'}</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Pending Booking Summary & Support (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="font-heading font-bold text-lg text-primary">Booking Summary</h3>
                  <button
                    type="button"
                    onClick={handleCancelCheckout}
                    className="text-xs font-bold text-secondary hover:text-primary inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft size={12} /> Change Details
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between border-b border-gray-100 pb-2 gap-3">
                    <span className="text-gray-400 font-bold uppercase text-[10px]">Selection</span>
                    <span className="font-semibold text-primary text-right">{pendingCheckout.serviceDescription}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400 font-bold uppercase text-[10px]">Guest Name</span>
                    <span className="font-semibold text-primary">{pendingCheckout.customer?.name}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400 font-bold uppercase text-[10px]">Phone</span>
                    <span className="font-semibold text-primary">{pendingCheckout.customer?.phone || '—'}</span>
                  </div>
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400 font-bold uppercase text-[10px]">Email</span>
                    <span className="text-gray-600">{pendingCheckout.customer?.email || '—'}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="text-gray-500 font-bold uppercase text-[10px]">Amount Due (Tax Incl.)</span>
                    <span className="font-heading font-black text-xl text-secondary">₹{formatCurrency(pendingCheckout.amount)}</span>
                  </div>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900">
                  <strong>Status: Awaiting Payment</strong> — Complete payment on the left to lock your dates and receive your confirmed ticket.
                </div>
              </div>

              {/* Support Card */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 text-xs">
                <div className="flex items-center gap-2 text-primary font-heading font-bold text-sm">
                  <HelpCircle size={16} className="text-secondary" /> Need Payment Support?
                </div>
                <p className="text-gray-500 leading-relaxed">
                  Call our 24/7 front desk for assistance with UPI limits or booking changes:
                </p>
                <div className="space-y-1.5 font-semibold text-primary pt-1">
                  <a href="tel:+919489455977" className="flex items-center gap-2 text-secondary hover:text-primary transition-colors">
                    <Phone size={13} /> +91 94894 55977
                  </a>
                  <a href="mailto:dkstarresorts@gmail.com" className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors">
                    <Mail size={13} /> dkstarresorts@gmail.com
                  </a>
                </div>
              </div>
            </div>

          </div>

        ) : (

        /* ═══════════════════════════════════════════════════════════
           VIEW 3: DIRECT ONLINE PAYMENT PORTAL (/payment via Navbar)
        ═══════════════════════════════════════════════════════════ */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

            {/* Left Column: Category Selector & Form (7 cols) */}
            <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-gray-200 space-y-6">

              {/* Service Category Buttons */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Select Booking Service
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'rooms',  label: 'Prestige Rooms', icon: HomeIcon },
                    { id: 'pool',   label: 'Wonders Pool',   icon: Waves },
                    { id: 'custom', label: 'Custom Deposit', icon: CreditCard },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all cursor-pointer text-center ${
                          active
                            ? 'border-secondary bg-cream text-primary font-bold shadow-sm'
                            : 'border-gray-200 hover:border-gray-300 text-gray-600 bg-white'
                        }`}
                      >
                        <Icon size={18} className={active ? 'text-secondary' : 'text-gray-400'} />
                        <span className="text-[11px] font-semibold mt-1">{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
                  <Building size={13} className="text-secondary shrink-0" />
                  <span>
                    Want to book <strong>Nakshatra Function Halls</strong>? Please{' '}
                    <Link to="/contact" className="underline font-bold text-primary">contact the resort</Link> or call{' '}
                    <a href="tel:+919489455977" className="underline font-bold text-primary">+91 94894 55977</a>.
                  </span>
                </p>
              </div>

              {/* Dynamic Service Inputs */}
              {category === 'rooms' && (
                <div className="space-y-4 p-4 bg-cream/50 rounded-xl border border-secondary/20">
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Select Room</label>
                    <select
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(Number(e.target.value))}
                      className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-semibold text-primary outline-none focus:border-secondary"
                    >
                      {ROOM_TARIFFS.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.name} — {r.type} (₹{formatCurrency(r.weekday)} / ₹{formatCurrency(r.weekend)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Day Tariff</label>
                      <select
                        value={roomDayType}
                        onChange={(e) => setRoomDayType(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-semibold text-primary outline-none focus:border-secondary"
                      >
                        <option value="weekday">Weekday (Mon–Fri): ₹{formatCurrency(selectedRoom.weekday)}</option>
                        <option value="weekend">Weekend (Sat–Sun): ₹{formatCurrency(selectedRoom.weekend)}</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Number of Nights</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={roomNights}
                        onChange={(e) => setRoomNights(Math.max(1, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-semibold text-primary outline-none focus:border-secondary"
                      />
                    </div>
                  </div>
                </div>
              )}

              {category === 'pool' && (
                <div className="space-y-4 p-4 bg-cream/50 rounded-xl border border-secondary/20">
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Duration (Hours)</label>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(h => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setPoolHours(h)}
                          className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                            poolHours === h ? 'bg-primary text-white border-primary' : 'bg-white text-gray-700 border-gray-200'
                          }`}
                        >
                          {h} {h === 1 ? 'Hr' : 'Hrs'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Age 6+ (₹150/hr)</label>
                      <input
                        type="number"
                        min="0"
                        max="25"
                        value={poolAdults}
                        onChange={(e) => setPoolAdults(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-semibold text-primary outline-none focus:border-secondary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Age 1–5 (₹100/hr)</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        value={poolKids}
                        onChange={(e) => setPoolKids(Math.max(0, Number(e.target.value)))}
                        className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-semibold text-primary outline-none focus:border-secondary"
                      />
                    </div>
                  </div>
                </div>
              )}

              {category === 'custom' && (
                <div className="space-y-3 p-4 bg-cream/50 rounded-xl border border-secondary/20">
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Amount to Pay (₹)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 5000"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-sm font-bold text-primary outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 block mb-1">Payment Purpose</label>
                    <input
                      type="text"
                      placeholder="e.g. Advance deposit for Room 03 booking"
                      value={customDescription}
                      onChange={(e) => setCustomDescription(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-lg p-2.5 text-xs font-medium text-primary outline-none focus:border-secondary"
                    />
                  </div>
                </div>
              )}

              {/* Guest Details Form */}
              <form onSubmit={handleOpenGateway} className="space-y-4 pt-3 border-t border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1 mb-1">
                      <User size={12} /> Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Your full name"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs text-primary outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1 mb-1">
                      <Phone size={12} /> Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 94894 55977"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs text-primary outline-none focus:border-secondary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1 mb-1">
                      <Mail size={12} /> Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="name@gmail.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs text-primary outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-gray-500 block mb-1">
                      Existing Booking Ref # (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. DKS-123456"
                      value={bookingRef}
                      onChange={(e) => setBookingRef(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg p-2.5 text-xs text-primary font-mono outline-none focus:border-secondary"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
                    {error}
                  </p>
                )}

                {/* Submit to Launch YouPI */}
                <button
                  type="submit"
                  disabled={computedAmount <= 0}
                  className="w-full btn-primary py-4 rounded-xl text-xs uppercase tracking-wider font-bold shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  <span>Launch YouPI Gateway & Pay ₹{formatCurrency(computedAmount)}</span>
                </button>
              </form>

            </div>

            {/* Right Column: Live 5-Min Rotating QR & Canara Bank Wire Card (5 cols) */}
            <Reveal3D immediate direction="right" className="lg:col-span-5 space-y-6">

              {/* Dynamic 5-Minute Rotating UPI QR Code Card */}
              <Tilt3DCard intensity={4} scaleOnHover={1.01} className="rounded-2xl">
                <div className="bg-white p-6 sm:p-7 rounded-2xl shadow-xl border border-secondary/30 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-secondary text-xs uppercase font-bold tracking-widest">
                      <QrIcon size={16} />
                      <span>Live UPI QR (5-Min Cycle)</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-amber-50 text-amber-900 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Clock size={11} className="text-secondary" />
                      {formattedTimer}
                    </span>
                  </div>

                  {/* Live Rotating SVG QR */}
                  <div className="bg-[#FAF8F5] p-4 rounded-xl border border-gray-200 flex flex-col items-center justify-center">
                    <div className="bg-white p-2.5 rounded-xl border-2 border-[#C5A059]/35 shadow-sm max-w-[220px] w-full aspect-square flex items-center justify-center">
                      <div
                        key={sessionToken}
                        className="w-full h-full [&>svg]:w-full [&>svg]:h-full"
                        dangerouslySetInnerHTML={{ __html: qrSvgString }}
                      />
                    </div>
                    <span className="text-[11px] text-primary mt-2.5 font-bold uppercase tracking-wider">
                      {computedAmount > 0 ? `Scan to Pay ₹${formatCurrency(computedAmount)}` : 'Scan to Pay — DK Star Resorts'}
                    </span>
                    <span className="text-[10px] text-gray-500 font-medium">
                      QR #{cycle} · Auto-rotates every 5 mins · Ref: <span className="font-mono">{sessionToken}</span>
                    </span>
                  </div>

                  {/* Copy UPI Address Card */}
                  <div className="p-3 bg-cream/70 rounded-xl border border-secondary/25 flex items-center justify-between gap-2">
                    <div className="overflow-hidden">
                      <span className="text-[9.5px] uppercase font-bold text-gray-500 block tracking-wider">
                        Same Canara Bank UPI ID (VPA)
                      </span>
                      <span className="font-mono font-bold text-xs sm:text-sm text-primary truncate block">
                        {YOUPI_CONFIG.merchant.upiId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(YOUPI_CONFIG.merchant.upiId, 'upi')}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-secondary/20 text-primary border border-secondary/30 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 shadow-xs"
                    >
                      {copiedUpi ? (
                        <>
                          <Check size={12} className="text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} className="text-secondary" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-[11px] text-gray-500 flex items-center gap-2">
                    <ShieldCheck size={14} className="text-secondary shrink-0" />
                    <span>0% gateway fee · Direct settlement to Canara Bank account.</span>
                  </div>
                </div>
              </Tilt3DCard>

              {/* Bank Account Transfer Card */}
              <Tilt3DCard intensity={4} scaleOnHover={1.01} className="rounded-2xl">
                <div className="bg-[#1A1410] text-white p-6 sm:p-7 rounded-2xl shadow-xl border border-[#C5A059]/40 space-y-4">
                <div className="flex items-center gap-2.5 text-[#C5A059] text-xs uppercase font-bold tracking-widest">
                  <Building2 size={16} />
                  <span>Direct Bank Account Transfer</span>
                </div>
                <h3 className="text-lg font-heading font-bold text-white">
                  Canara Bank Wire Details
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Direct resort settlement account for IMPS / NEFT / RTGS wire transfers:
                </p>

                <div className="space-y-2.5 text-xs bg-white/5 p-4 rounded-xl border border-white/10">
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-gray-400">Account Name:</span>
                    <span className="font-bold text-white">{YOUPI_CONFIG.merchant.bankDetails.accountHolder}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-gray-400">Bank Name:</span>
                    <span className="font-semibold text-white">{YOUPI_CONFIG.merchant.bankDetails.bankName}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/10 pb-2">
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">Account Number:</span>
                      <span className="font-mono font-bold text-[#E7C77E] text-sm">{YOUPI_CONFIG.merchant.bankDetails.accountNumber}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(YOUPI_CONFIG.merchant.bankDetails.accountNumber, 'acc')}
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[#E7C77E] text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      {copiedAcc ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      <span>{copiedAcc ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/10 pb-2">
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase font-bold">IFSC Code:</span>
                      <span className="font-mono font-bold text-white">{YOUPI_CONFIG.merchant.bankDetails.ifscCode}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(YOUPI_CONFIG.merchant.bankDetails.ifscCode, 'ifsc')}
                      className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[#E7C77E] text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                    >
                      {copiedIfsc ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                      <span>{copiedIfsc ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-gray-400">Account Type:</span>
                    <span className="text-gray-300 font-medium">{YOUPI_CONFIG.merchant.bankDetails.accountType}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-gray-400">MICR Code:</span>
                    <span className="font-mono text-gray-300">{YOUPI_CONFIG.merchant.bankDetails.micrCode}</span>
                  </div>
                  <div className="flex justify-between border-b border-white/10 pb-2">
                    <span className="text-gray-400">Branch:</span>
                    <span className="text-gray-300 font-medium">{YOUPI_CONFIG.merchant.bankDetails.branch}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Address:</span>
                    <span className="text-gray-300 text-right max-w-xs">{YOUPI_CONFIG.merchant.bankDetails.branchAddress}</span>
                  </div>
                </div>

                <div className="text-[11px] text-gray-400 flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#C5A059] shrink-0" />
                  <span>100% Direct settlement to verified Canara Bank current account.</span>
                </div>
                </div>
              </Tilt3DCard>

              {/* Help & Support Assistance */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm space-y-3 text-xs">
                <div className="flex items-center gap-2 text-primary font-heading font-bold text-sm">
                  <HelpCircle size={16} className="text-secondary" /> Need Payment Support?
                </div>
                <p className="text-gray-500 leading-relaxed">
                  Call our 24/7 front desk for assistance with UPI limits, corporate GST invoices, or date rescheduling:
                </p>
                <div className="space-y-1.5 font-semibold text-primary pt-1">
                  <a href="tel:+919489455977" className="flex items-center gap-2 text-secondary hover:text-primary transition-colors">
                    <Phone size={13} /> +91 94894 55977
                  </a>
                  <a href="mailto:dkstarresorts@gmail.com" className="flex items-center gap-2 text-gray-600 hover:text-primary transition-colors">
                    <Mail size={13} /> dkstarresorts@gmail.com
                  </a>
                </div>
              </div>

            </Reveal3D>

          </div>
        )}

      </div>

      {/* ── YouPI Checkout Modal (used for direct Pay Online flow) ── */}
      <YoupiCheckoutModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        amount={computedAmount}
        orderId={activeOrderId}
        title={serviceDescription}
        customer={{
          name: guestName,
          phone: guestPhone,
          email: guestEmail,
        }}
        onSuccess={handleDirectPaymentSuccess}
      />

    </div>
  );
};

export default Payment;
