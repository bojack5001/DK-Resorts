import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, User, Phone, Mail, Home, MapPin, Printer, CheckCircle, AlertTriangle, ArrowLeft, Waves, Sparkles, Box } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { YOUPI_CONFIG, generateYoupiOrderId } from '../lib/youpiConfig';
import Royal3DCanvas from '../components/motion/Royal3DCanvas';
import Tilt3DCard from '../components/motion/Tilt3DCard';
import { Reveal3D } from '../components/motion/Reveal3D';
import Room3DModal from '../components/three/Room3DModal';

const Booking = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { rooms, halls, bookings, addBooking } = useResort();

  // Search parameters for pre-filling
  const prefillType = searchParams.get('type') || 'room'; // 'room' or 'hall'
  const prefillId = searchParams.get('id') || '';

  // Form states
  const [itemType, setItemType] = useState(prefillType);
  const [itemId, setItemId] = useState(prefillId);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Booking result screen
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [room3DOpen, setRoom3DOpen] = useState(false);

  // Formatting Helpers for redesigned Receipt
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  const getRoomTypeOrName = (booking) => {
    if (booking.itemType === 'room') {
      const r = rooms.find(item => item.id === Number(booking.itemId));
      return r ? r.name : 'Premium Room';
    } else {
      const h = halls.find(item => item.id === booking.itemId);
      return h ? h.name : 'Function Hall';
    }
  };

  const getNights = (checkInStr, checkOutStr) => {
    const inDate = new Date(checkInStr);
    const outDate = new Date(checkOutStr);
    let diff = Math.ceil((outDate - inDate) / (1000 * 3600 * 24));
    return diff <= 0 ? 1 : diff;
  };

  const formatCurrency = (val) => {
    return Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const numberToWords = (num) => {
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convert = (n) => {
      if (n < 20) return a[n];
      const digit = n % 10;
      if (n < 100) return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
      if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + convert(n % 100) : '');
      if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
      if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
      return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
    };

    const integerPart = Math.floor(num);
    const decimalPart = Math.round((num - integerPart) * 100);

    let result = convert(integerPart) + ' Rupees';
    if (decimalPart > 0) {
      result += ' and ' + convert(decimalPart) + ' Paise';
    }
    return result + ' Only';
  };

  // Synchronize initial selections from search parameters when rooms/halls are loaded
  useEffect(() => {
    if (prefillType) setItemType(prefillType);
    if (prefillId) {
      setItemId(prefillType === 'room' ? Number(prefillId) : prefillId);
    } else if (prefillType === 'room' && rooms.length > 0) {
      setItemId(rooms[0].id);
    } else if (prefillType === 'hall' && halls.length > 0) {
      setItemId(halls[0].id);
    }
  }, [prefillType, prefillId, rooms, halls]);

  // Support direct booking lookup by URL parameters (for My Bookings page "View Ticket" option)
  const bookingIdParam = searchParams.get('bookingId');
  useEffect(() => {
    if (bookingIdParam && bookings.length > 0) {
      const found = bookings.find(b => b.id === bookingIdParam);
      if (found) {
        setConfirmedBooking(found);
      }
    }
  }, [bookingIdParam, bookings]);

  // Adjust item selector when type changes
  const handleTypeChange = (type) => {
    setItemType(type);
    if (type === 'room' && rooms.length > 0) {
      setItemId(rooms[0].id);
    } else if (type === 'hall' && halls.length > 0) {
      setItemId(halls[0].id);
    }
  };

  // Find currently selected item
  const selectedItem = itemType === 'room'
    ? rooms.find(r => r.id === Number(itemId))
    : halls.find(h => h.id === itemId);

  // Dynamic day-of-week detector (Mon-Fri vs Sat-Sun)
  const isWeekendToday = (new Date().getDay() === 0 || new Date().getDay() === 6);

  // Calculate pricing breakdown with dynamic weekday/weekend rates
  const calculateStayBreakdown = () => {
    if (!checkIn || !checkOut || !selectedItem) return { days: 0, total: 0, nightsBreakdown: [] };
    const date1 = new Date(checkIn);
    const date2 = new Date(checkOut);
    const diffTime = date2 - date1;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return { days: 0, total: 0, nightsBreakdown: [] };

    let totalAmount = 0;
    const nightsBreakdown = [];
    const cur = new Date(date1);
    for (let i = 0; i < diffDays; i++) {
      const day = cur.getDay(); // 0 = Sun, 6 = Sat
      const isWeekend = (day === 0 || day === 6);
      const rate = isWeekend
        ? (selectedItem.price_weekend ?? selectedItem.price ?? 0)
        : (selectedItem.price_weekday ?? selectedItem.price ?? 0);
      totalAmount += rate;
      nightsBreakdown.push({
        date: cur.toISOString().split('T')[0],
        isWeekend,
        rate
      });
      cur.setDate(cur.getDate() + 1);
    }

    return { days: diffDays, total: totalAmount, nightsBreakdown };
  };

  const stayBreakdown = calculateStayBreakdown();
  const days = stayBreakdown.days;
  const total = stayBreakdown.total;
  // All tariffs are inclusive of applicable taxes
  const subtotal = Math.round((total / 1.18) * 100) / 100;
  const gst = Math.round((total - subtotal) * 100) / 100;

  // Check date availability
  const checkAvailability = (id, type, start, end) => {
    if (!start || !end) return true;
    const reqStart = new Date(start);
    const reqEnd = new Date(end);

    // Filter bookings for the same room/hall that are not cancelled
    const conflicts = bookings.filter(b => {
      if (b.status === 'Cancelled') return false;
      const bId = type === 'room' ? Number(b.itemId) : b.itemId;
      const matchId = type === 'room' ? Number(id) : id;
      if (bId !== matchId || b.itemType !== type) return false;

      const resStart = new Date(b.checkIn);
      const resEnd = new Date(b.checkOut);

      // Overlap condition: reqStart < resEnd && reqEnd > resStart
      return reqStart < resEnd && reqEnd > resStart;
    });

    return conflicts.length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!itemId) {
      setErrorMessage('Please select a room or function hall.');
      return;
    }
    if (!checkIn || !checkOut) {
      setErrorMessage('Please select check-in and check-out dates.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (checkIn < today) {
      setErrorMessage('Check-in date cannot be in the past.');
      return;
    }
    if (checkOut <= checkIn) {
      setErrorMessage('Check-out date must be after check-in date.');
      return;
    }

    // Availability validation
    const available = checkAvailability(itemId, itemType, checkIn, checkOut);
    if (!available) {
      setErrorMessage(`This ${itemType === 'room' ? 'room' : 'venue'} is already reserved for the selected dates. Please choose different dates.`);
      return;
    }

    // Prepare reservation details (confirmed only after payment succeeds)
    const bookingDetails = {
      itemId,
      itemName: selectedItem.name,
      itemType,
      guestName,
      guestEmail,
      guestPhone,
      checkIn,
      checkOut,
      guests: Number(guestsCount),
      amount: total,
      status: 'Confirmed'
    };

    // If total > 0, redirect straight to /payment page before confirming booking
    if (total > 0) {
      const orderId = generateYoupiOrderId('DKS');
      const unitLabel = itemType === 'room' ? (days === 1 ? 'Night' : 'Nights') : (days === 1 ? 'Day' : 'Days');
      const pendingCheckout = {
        source: 'booking',
        orderId,
        amount: total,
        title: `${selectedItem.name} (${formatDate(checkIn)} – ${formatDate(checkOut)})`,
        serviceDescription: `${selectedItem.name} · ${days} ${unitLabel} (${formatDate(checkIn)} – ${formatDate(checkOut)})`,
        customer: {
          name: guestName,
          phone: guestPhone,
          email: guestEmail,
        },
        bookingDetails,
        createdAt: new Date().toISOString(),
      };
      sessionStorage.setItem('dk_pending_checkout', JSON.stringify(pendingCheckout));
      navigate('/payment', { state: { pendingCheckout } });
      return;
    }

    // Complimentary reservation (total = 0, e.g. Room 09 with Hall package)
    setIsSubmitting(true);
    try {
      const newBooking = await addBooking(bookingDetails);
      setConfirmedBooking(newBooking);
    } catch (err) {
      console.error('[Booking] submit error:', err);
      setErrorMessage('Something went wrong while saving your booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (confirmedBooking) {
    const total = confirmedBooking.amount;
    const subtotal = Math.round(total / 1.18 * 100) / 100;
    const gstTotal = Math.round((total - subtotal) * 100) / 100;
    const cgst = Math.round((gstTotal / 2) * 100) / 100;
    const sgst = Math.round((gstTotal - cgst) * 100) / 100;
    const nights = getNights(confirmedBooking.checkIn, confirmedBooking.checkOut);

    return (
      <div className="pt-32 pb-24 min-h-screen bg-gray-50 flex items-center justify-center px-4 print:p-0 print:bg-white">
        {/* Inject print landscape styles */}
        <style>{`
          @media print {
            body {
              background: white !important;
              color: black !important;
            }
            .print-hide {
              display: none !important;
            }
            #receipt-print-container {
              position: fixed;
              left: 0;
              top: 0;
              width: 297mm;
              height: 210mm;
              padding: 10mm 15mm;
              margin: 0;
              border: none !important;
              box-shadow: none !important;
              background: white !important;
              z-index: 9999999;
              overflow: hidden;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
            }
            @page {
              size: A4 landscape;
              margin: 0;
            }
          }
        `}</style>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          id="receipt-print-container"
          className="max-w-6xl w-[1000px] bg-white shadow-2xl p-8 rounded-xl border border-gray-150 relative font-body text-primary print:p-0 print:shadow-none print:border-none print:m-0 print:rounded-none"
        >
          {/* Hanging Vertical Ribbon Graphic - Top Right (as in reference image) */}
          <div className="absolute top-0 right-10 w-8 h-12 bg-[#4A3728] flex items-center justify-center rounded-b-md shadow-md print:bg-[#4A3728]">
            <span className="text-secondary font-bold text-lg">★</span>
          </div>

          {/* Palm leaves decorations in corners */}
          <div className="absolute bottom-0 left-0 w-36 h-36 pointer-events-none opacity-15 print:opacity-30">
            <svg viewBox="0 0 120 120" className="w-full h-full fill-green-800">
              <path d="M0,120 Q30,90 90,60 C70,75 50,85 0,120 Z" />
              <path d="M0,120 Q40,70 110,40 C85,60 60,75 0,120 Z" />
              <path d="M0,120 Q50,50 120,20 C95,45 70,65 0,120 Z" />
              <path d="M0,120 Q60,35 110,0 C90,30 65,55 0,120 Z" />
              <path d="M0,120 Q70,20 90,0 C75,20 55,45 0,120 Z" />
            </svg>
          </div>

          <div className="absolute bottom-0 right-0 w-36 h-36 pointer-events-none opacity-15 print:opacity-35 transform scale-x-[-1]">
            <svg viewBox="0 0 120 120" className="w-full h-full fill-green-800">
              <path d="M0,120 Q30,90 90,60 C70,75 50,85 0,120 Z" />
              <path d="M0,120 Q40,70 110,40 C85,60 60,75 0,120 Z" />
              <path d="M0,120 Q50,50 120,20 C95,45 70,65 0,120 Z" />
              <path d="M0,120 Q60,35 110,0 C90,30 65,55 0,120 Z" />
              <path d="M0,120 Q70,20 90,0 C75,20 55,45 0,120 Z" />
            </svg>
          </div>

          {/* TWO COLUMN CONTENT LAYOUT */}
          <div className="grid grid-cols-[1.1fr_1.3fr] gap-8 pb-4">

            {/* LEFT COLUMN: GUEST & STAY INFORMATION */}
            <div className="space-y-4 border-r border-gray-100 pr-8">

              {/* Logo block */}
              <div className="flex flex-col items-start text-left">
                <img src="/logo-v2.png" alt="DK Logo" className="h-16 w-auto object-contain brightness-95" />
                <p className="text-[7px] uppercase tracking-[0.2em] font-extrabold text-secondary mt-1 whitespace-nowrap">LUXURY IN THE HEART OF NATURE</p>
              </div>

              {/* Guest Info Section */}
              <div className="space-y-2">
                <div className="bg-[#4A3728] text-white text-[9px] font-bold py-1 px-2.5 uppercase tracking-widest rounded flex items-center gap-1.5">
                  <User size={10} /> Guest Information
                </div>
                <div className="text-[10px] space-y-1 text-gray-700 leading-normal pl-1 text-left">
                  <div className="grid grid-cols-[80px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Guest Name</span>
                    <span>:</span>
                    <span className="font-bold text-primary">{confirmedBooking.guestName}</span>
                  </div>
                  <div className="grid grid-cols-[80px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Phone</span>
                    <span>:</span>
                    <span className="text-primary font-mono">{confirmedBooking.guestPhone}</span>
                  </div>
                  <div className="grid grid-cols-[80px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Email</span>
                    <span>:</span>
                    <span className="text-primary">{confirmedBooking.guestEmail}</span>
                  </div>
                  <div className="grid grid-cols-[80px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Address</span>
                    <span>:</span>
                    <span className="text-primary leading-tight">
                      45, Lake View Road, Saidapet, Chennai – 600015, Tamil Nadu, India.
                    </span>
                  </div>
                </div>
              </div>

              {/* Stay Info Section */}
              <div className="space-y-2">
                <div className="bg-[#4A3728] text-white text-[9px] font-bold py-1 px-2.5 uppercase tracking-widest rounded flex items-center gap-1.5">
                  <Calendar size={10} /> Stay Information
                </div>
                <div className="text-[10px] space-y-1 text-gray-700 leading-normal pl-1 text-left">
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Check-In Date</span>
                    <span>:</span>
                    <span className="text-primary font-bold">{formatDate(confirmedBooking.checkIn)}</span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Check-Out Date</span>
                    <span>:</span>
                    <span className="text-primary font-bold">{formatDate(confirmedBooking.checkOut)}</span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">No. of Nights</span>
                    <span>:</span>
                    <span className="text-primary font-bold">{nights} {nights > 1 ? 'Nights' : 'Night'}</span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Room Type</span>
                    <span>:</span>
                    <span className="text-primary font-bold truncate" title={getRoomTypeOrName(confirmedBooking)}>
                      {getRoomTypeOrName(confirmedBooking)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">Room No.</span>
                    <span>:</span>
                    <span className="text-primary font-bold">{confirmedBooking.itemId}</span>
                  </div>
                  <div className="grid grid-cols-[90px_10px_1fr]">
                    <span className="font-bold text-gray-500 uppercase text-[8px]">No. of Guests</span>
                    <span>:</span>
                    <span className="text-primary">{confirmedBooking.guests} {confirmedBooking.guests > 1 ? 'Adults' : 'Adult'}</span>
                  </div>
                </div>
              </div>

              {/* Booking Message & Signature */}
              <div className="pt-2 flex justify-between items-end gap-2 text-left">
                <div className="border border-secondary/15 bg-cream/40 p-2.5 rounded text-[8px] text-gray-500 font-bold leading-normal max-w-[210px] relative">
                  <span className="text-secondary text-lg absolute -top-1.5 -left-1 opacity-20">“</span>
                  Thank you for booking with us. We look forward to welcoming you to a refreshing and memorable stay.
                </div>

                <div className="text-right whitespace-nowrap">
                  <svg className="w-24 h-8 text-primary opacity-90 mx-auto" viewBox="0 0 150 50">
                    <path
                      d="M10,38 C25,28 35,8 45,28 C55,48 65,18 78,28 C90,38 105,18 120,28 C135,38 145,28 148,32"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M35,28 C55,18 85,14 110,24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="h-px bg-secondary/35 w-28 mt-0.5 ml-auto"></div>
                  <p className="text-[8px] font-bold text-primary mt-0.5">Authorized Signature</p>
                  <p className="text-[7px] text-gray-400 font-bold uppercase tracking-wider">DK Star Resorts</p>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: BOOKING RECEIPT DETAILS */}
            <div className="space-y-4 relative text-left">

              {/* Header Title */}
              <div>
                <h2 className="text-2xl font-heading font-bold text-primary tracking-widest uppercase">Booking Receipt</h2>
                <div className="flex items-center gap-1 my-1 w-20">
                  <div className="h-[1.5px] bg-secondary grow"></div>
                  <div className="w-1 h-1 rotate-45 bg-secondary"></div>
                  <div className="h-[1.5px] bg-secondary grow"></div>
                </div>
              </div>

              {/* Receipt Metadata block */}
              <div className="text-[9.5px] leading-relaxed space-y-1 bg-cream/70 border border-secondary/15 p-2.5 rounded-lg w-[260px]">
                <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                  <span className="text-gray-500 font-semibold uppercase text-[8px]">Receipt No.</span>
                  <span>:</span>
                  <span className="text-primary font-mono">{`DKS/REC/2026/${confirmedBooking.id.replace('BK-', '')}`}</span>
                </div>
                <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                  <span className="text-gray-500 font-semibold uppercase text-[8px]">Booking ID</span>
                  <span>:</span>
                  <span className="text-primary font-mono">{`DKS/BOOK/2026/${confirmedBooking.id.replace('BK-', '')}`}</span>
                </div>
                <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                  <span className="text-gray-500 font-semibold uppercase text-[8px]">Date</span>
                  <span>:</span>
                  <span className="text-primary">{formatDate(new Date())}</span>
                </div>
                <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                  <span className="text-gray-500 font-semibold uppercase text-[8px]">Payment Mode</span>
                  <span>:</span>
                  <span className="text-primary">{confirmedBooking.payment_method || 'UPI'}</span>
                </div>
                {confirmedBooking.payment_utr && (
                  <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                    <span className="text-gray-500 font-semibold uppercase text-[8px]">UTR / Ref</span>
                    <span>:</span>
                    <span className="text-primary font-mono">{confirmedBooking.payment_utr}</span>
                  </div>
                )}
                <div className="grid grid-cols-[110px_8px_1fr] font-bold">
                  <span className="text-gray-500 font-semibold uppercase text-[8px]">Payment Status</span>
                  <span>:</span>
                  <span className={`uppercase font-extrabold text-[8px] ${
                    confirmedBooking.status === 'Pending'
                      ? 'text-amber-700'
                      : confirmedBooking.status === 'Cancelled'
                      ? 'text-red-700'
                      : 'text-green-700'
                  }`}>
                    {confirmedBooking.status === 'Pending'
                      ? 'PENDING BANK VERIFICATION'
                      : confirmedBooking.status === 'Cancelled'
                      ? 'CANCELLED'
                      : 'VERIFIED & CONFIRMED'}
                  </span>
                </div>
              </div>

              {/* Booking Details Table */}
              <div className="space-y-1.5">
                <div className="bg-[#4A3728] text-white text-[9px] font-bold py-1 px-2.5 uppercase tracking-widest rounded flex items-center gap-1.5">
                  <Home size={10} /> Booking Details
                </div>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-[10px]">
                    <thead className="bg-[#4A3728] text-white text-[8px] uppercase tracking-wider font-bold">
                      <tr>
                        <th className="px-3 py-1.5 text-left">Description</th>
                        <th className="px-3 py-1.5 text-center w-[60px]">Qty</th>
                        <th className="px-3 py-1.5 text-right w-[90px]">Rate</th>
                        <th className="px-3 py-1.5 text-right w-[95px]">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-150 font-medium text-gray-700 bg-white">
                      {/* Room Charge */}
                      <tr>
                        <td className="px-3 py-2 text-left font-bold text-primary">
                          Room Charge ({formatDate(confirmedBooking.checkIn)} – {formatDate(confirmedBooking.checkOut)})
                        </td>
                        <td className="px-3 py-2 text-center text-gray-500">{nights} {nights > 1 ? 'Nights' : 'Night'}</td>
                        <td className="px-3 py-2 text-right text-gray-600">{formatCurrency(subtotal / nights)}</td>
                        <td className="px-3 py-2 text-right font-bold text-primary">{formatCurrency(subtotal)}</td>
                      </tr>
                      {/* Breakfast */}
                      <tr>
                        <td className="px-3 py-2 text-left text-gray-600 italic">Complimentary Breakfast</td>
                        <td className="px-3 py-2 text-center text-gray-500">{nights * confirmedBooking.guests}</td>
                        <td className="px-3 py-2 text-right text-gray-600">0.00</td>
                        <td className="px-3 py-2 text-right font-bold text-primary">0.00</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CGST, SGST, Subtotal, Amount in Words */}
              <div className="grid grid-cols-[1fr_180px] gap-4 items-start pt-1.5">
                <div className="bg-cream/50 border border-secondary/10 p-2 rounded text-[8px] text-gray-500 font-bold leading-normal">
                  <span className="text-primary font-extrabold uppercase tracking-wide block mb-0.5">Amount in Words:</span>
                  {numberToWords(total)}
                </div>

                <div className="text-[9.5px] space-y-1.5 leading-tight">
                  <div className="flex justify-between font-bold text-gray-500">
                    <span>SUBTOTAL</span>
                    <span className="text-primary">₹ {formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-500">
                    <span>CGST (9%)</span>
                    <span className="text-primary">₹ {formatCurrency(cgst)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-500">
                    <span>SGST (9%)</span>
                    <span className="text-primary">₹ {formatCurrency(sgst)}</span>
                  </div>
                  <div className="bg-[#4A3728] text-white p-2 rounded flex justify-between font-extrabold text-[10px] tracking-wider">
                    <span>TOTAL</span>
                    <span className="text-secondary">₹ {formatCurrency(total)}</span>
                  </div>
                </div>
              </div>

              {/* UPI PAYMENTS QR & NOTES BOX */}
              <div className="grid grid-cols-[1.1fr_1fr] gap-4 pt-1 items-stretch">
                {/* UPI QR code box */}
                <div className="border border-secondary/15 rounded-lg p-2 bg-cream/70 flex items-center gap-3">
                  <svg className="w-10 h-10 text-primary shrink-0" viewBox="0 0 100 100">
                    <rect x="0" y="0" width="30" height="30" fill="currentColor" />
                    <rect x="4" y="4" width="22" height="22" fill="white" />
                    <rect x="8" y="8" width="14" height="14" fill="currentColor" />

                    <rect x="70" y="0" width="30" height="30" fill="currentColor" />
                    <rect x="74" y="4" width="22" height="22" fill="white" />
                    <rect x="78" y="8" width="14" height="14" fill="currentColor" />

                    <rect x="0" y="70" width="30" height="30" fill="currentColor" />
                    <rect x="4" y="74" width="22" height="22" fill="white" />
                    <rect x="8" y="78" width="14" height="14" fill="currentColor" />

                    <rect x="40" y="10" width="10" height="20" fill="currentColor" />
                    <rect x="55" y="5" width="10" height="10" fill="currentColor" />
                    <rect x="45" y="40" width="15" height="15" fill="currentColor" />
                    <rect x="15" y="45" width="10" height="10" fill="currentColor" />
                    <rect x="75" y="45" width="20" height="10" fill="currentColor" />
                    <rect x="40" y="70" width="15" height="10" fill="currentColor" />
                    <rect x="80" y="80" width="10" height="15" fill="currentColor" />
                    <rect x="60" y="75" width="10" height="20" fill="currentColor" />
                  </svg>
                  <div className="text-[8px] space-y-0.5 font-bold text-gray-500">
                    <p className="text-primary font-extrabold text-[9px] tracking-wider uppercase">Scan to Pay</p>
                    <p><span className="text-secondary">UPI ID:</span> {YOUPI_CONFIG.merchant.upiId}</p>
                    <p><span className="text-secondary">GSTIN:</span> {YOUPI_CONFIG.merchant.gstin}</p>
                  </div>
                </div>

                {/* Right note box */}
                <div className="border border-secondary/15 rounded-lg p-2.5 bg-cream/70 text-[8px] leading-relaxed text-gray-500 font-bold flex flex-col justify-center">
                  <p className="text-primary uppercase tracking-wider font-extrabold mb-1">Note:</p>
                  <p>• Please keep this receipt for your records.</p>
                  <p>• Complimentary Wonders Swimming Pool access included with your reservation.</p>
                  <p>• For any queries, please contact the front desk.</p>
                </div>
              </div>

            </div>
          </div>

          {/* CONTACT & ENQUIRIES FOOTER */}
          <div className="border-t border-secondary/15 pt-3 mt-2">
            <div className="grid grid-cols-3 gap-6 text-[8px] font-bold text-gray-500 text-left">
              <div className="flex items-start gap-1.5">
                <User size={12} className="text-secondary shrink-0" />
                <div>
                  <p className="text-primary uppercase tracking-wide font-extrabold mb-0.5">Guest Information</p>
                  <p>{confirmedBooking.guestName}</p>
                  <p className="font-mono text-gray-400">{confirmedBooking.guestPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <Phone size={12} className="text-secondary shrink-0" />
                <div>
                  <p className="text-primary uppercase tracking-wide font-extrabold mb-0.5">Resort Contact</p>
                  <p className="font-mono">+91 94894 55977</p>
                  <p className="lowercase font-mono text-gray-400">dkstarresorts@gmail.com</p>
                </div>
              </div>
              <div className="flex items-start gap-1.5">
                <Home size={12} className="text-secondary shrink-0" />
                <div>
                  <p className="text-primary uppercase tracking-wide font-extrabold mb-0.5">www.dkstarresorts.com</p>
                  <p className="leading-relaxed text-gray-400">No 202/2, PONNIYAMMAN Kovil Street, KOLLAIMEDU VP MAHAL Backside, Vanjur, Vellore - 632006, Tamil Nadu, India.</p>
                </div>
              </div>
            </div>
          </div>

          {/* print-hide CTA buttons */}
          <div className="mt-6 flex gap-4 print-hide">
            <button
              onClick={() => setConfirmedBooking(null)}
              className="w-1/3 btn-outline py-2 text-xs flex justify-center items-center gap-1.5 border-gray-300 text-gray-600 hover:bg-gray-50 font-bold uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft size={13} /> New Booking
            </button>
            <button
              onClick={handlePrint}
              className="w-1/3 btn-outline py-2 text-xs flex justify-center items-center gap-1.5 border-secondary text-secondary hover:bg-secondary/10 font-bold uppercase tracking-wider cursor-pointer"
            >
              <Printer size={13} /> Print Receipt
            </button>
            <Link
              to="/my-bookings"
              className="w-1/3 btn-primary py-2 text-xs font-bold uppercase tracking-wider text-center flex justify-center items-center cursor-pointer"
            >
              Go to My Bookings
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="pt-20">
      <section className="relative overflow-hidden bg-primary py-24 text-white text-center">
        <Royal3DCanvas variant="subtle" className="opacity-65" />
        <div className="relative z-10 max-w-3xl mx-auto px-4">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-4 backdrop-blur-sm"
          >
            <Sparkles size={13} /> DK Star Resorts Reservations
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl md:text-6xl font-heading font-bold mb-4 drop-shadow-xl"
          >
            Book Your Stay
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-secondary font-bold uppercase tracking-[0.3em] text-sm"
          >
            Experience Timeless Luxury
          </motion.p>
        </div>
      </section>

      <section className="section-container">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Booking Form */}
          <Reveal3D immediate direction="left" className="lg:col-span-2 bg-white p-8 md:p-12 shadow-2xl border border-gray-100 rounded-2xl">
            <h2 className="text-2xl font-heading font-bold mb-8 text-primary border-b-2 border-secondary inline-block pb-2">Reservation Details</h2>

            {errorMessage && (
              <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm flex gap-3 items-center">
                <AlertTriangle size={20} className="shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form className="space-y-8" onSubmit={handleSubmit}>
              {/* Type Selection */}
              <div className="grid grid-cols-2 gap-4 border-b border-gray-100 pb-6">
                <button
                  type="button"
                  onClick={() => handleTypeChange('room')}
                  className={`py-3 text-center border font-bold uppercase tracking-wider text-xs transition-colors ${itemType === 'room' ? 'bg-primary text-white border-primary' : 'bg-transparent text-gray-500 border-gray-200 hover:bg-gray-50'}`}
                >
                  Book a Room
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('hall')}
                  className={`py-3 text-center border font-bold uppercase tracking-wider text-xs transition-colors ${itemType === 'hall' ? 'bg-primary text-white border-primary' : 'bg-transparent text-gray-500 border-gray-200 hover:bg-gray-50'}`}
                >
                  Book a Function Hall
                </button>
              </div>

              <AnimatePresence mode="wait">
              {itemType === 'hall' ? (
                <motion.div
                  key="hall-tab"
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3 }}
                  className="bg-cream p-8 rounded-2xl border-2 border-secondary/30 text-center space-y-5"
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary/15 text-secondary text-xs font-bold uppercase tracking-widest">
                    <Sparkles size={14} /> Function Hall Reservations
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-heading font-bold text-primary">
                    Contact Resort to Book a Function Hall
                  </h3>
                  <p className="text-sm text-gray-600 max-w-lg mx-auto leading-relaxed">
                    Nakshatra Hall 1 (Indoor, up to 100 guests) and Nakshatra Hall 2 (Outdoor Lawn, up to 200 guests) are booked directly through our events desk for custom packages, catering, and stage arrangements.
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
                  transition={{ duration: 0.3 }}
                  className="space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Specific Selection */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                        <Home size={14} className="text-secondary" /> Select Room
                      </label>
                      <select
                        value={itemId}
                        onChange={(e) => setItemId(Number(e.target.value))}
                        className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                      >
                        {rooms.map(r => (
                          <option key={r.id} value={r.id}>
                            Room {String(r.id).padStart(2, '0')} – {r.name} ({r.type}) {r.id === 9 ? '• Included in Nakshatra Hall 2 Package' : (isWeekendToday ? `• Weekend Tariff (Sat–Sun): ₹${(r.price_weekend || r.price).toLocaleString('en-IN')}` : `• Weekday Tariff (Mon–Fri): ₹${(r.price_weekday || r.price).toLocaleString('en-IN')}`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                        <User size={14} className="text-secondary" /> Number of Guests
                      </label>
                      <select
                        value={guestsCount}
                        onChange={(e) => setGuestsCount(Number(e.target.value))}
                        className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10].map(n => (
                          <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>
                        ))}
                      </select>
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
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500 flex items-center gap-2">
                        <Calendar size={14} className="text-secondary" /> Check-Out Date
                      </label>
                      <input
                        required
                        type="date"
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary font-semibold"
                      />
                    </div>
                  </div>

                  {/* Guest Info */}
                  <div className="space-y-6 pt-6">
                    <h3 className="text-xl font-heading font-bold text-primary border-b border-gray-100 pb-2">Guest Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Full Name</label>
                        <input
                          required
                          type="text"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                          placeholder="Enter your name"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Phone Number</label>
                        <input
                          required
                          type="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                          placeholder="+91 00000 00000"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email Address</label>
                      <input
                        required
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className="w-full border-b border-gray-300 focus:border-secondary outline-none py-3 bg-transparent transition-colors text-primary"
                        placeholder="email@example.com"
                      />
                    </div>
                  </div>

                  {/* Real-time Pricing Summary with Automatic Weekday/Weekend Breakdown */}
                  {days > 0 && selectedItem && (() => {
                    const weekdayNights = stayBreakdown.nightsBreakdown.filter(n => !n.isWeekend);
                    const weekendNights = stayBreakdown.nightsBreakdown.filter(n => n.isWeekend);
                    const isComplimentary = total === 0;

                    return (
                      <div className="bg-cream p-6 border-l-4 border-secondary space-y-3 rounded-r-xl">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold uppercase tracking-widest text-primary">
                            Stay Cost Summary ({days} {days === 1 ? 'Night' : 'Nights'})
                          </h4>
                          <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                            All Taxes Included
                          </span>
                        </div>

                        <div className="space-y-2 text-sm pt-1 border-t border-secondary/20">
                          {weekdayNights.length > 0 && (
                            <div className="flex justify-between items-center text-xs text-primary">
                              <span>
                                {weekdayNights.length} Weekday {weekdayNights.length === 1 ? 'Night' : 'Nights'} (Mon–Fri @ ₹{(selectedItem.price_weekday ?? selectedItem.price).toLocaleString('en-IN')})
                              </span>
                              <span className="font-semibold">
                                ₹{(weekdayNights.length * (selectedItem.price_weekday ?? selectedItem.price)).toLocaleString('en-IN')}
                              </span>
                            </div>
                          )}

                          {weekendNights.length > 0 && (
                            <div className="flex justify-between items-center text-xs text-secondary font-medium">
                              <span>
                                {weekendNights.length} Weekend {weekendNights.length === 1 ? 'Night' : 'Nights'} (Sat–Sun @ ₹{(selectedItem.price_weekend ?? selectedItem.price).toLocaleString('en-IN')})
                              </span>
                              <span className="font-bold">
                                ₹{(weekendNights.length * (selectedItem.price_weekend ?? selectedItem.price)).toLocaleString('en-IN')}
                              </span>
                            </div>
                          )}

                          {total > 0 && (
                            <div className="flex justify-between text-[11px] text-gray-500 pt-1">
                              <span>Includes GST (18%)</span>
                              <span>₹{gst.toLocaleString('en-IN')}</span>
                            </div>
                          )}

                          <div className="flex justify-between border-t border-gray-200/80 pt-2 text-base font-bold">
                            <span className="text-primary font-heading">Total Amount</span>
                            <span className="text-secondary font-heading text-lg">
                              {isComplimentary ? 'Complimentary / Included with Hall' : `₹${total.toLocaleString('en-IN')}`}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-secondary/15 flex items-center gap-2 text-[11px] text-emerald-800 font-semibold bg-emerald-50/70 p-2 rounded">
                            <Waves size={14} className="text-emerald-600 shrink-0" />
                            <span>Includes 100% FREE access to Wonders Swimming Pool throughout your stay!</span>
                          </div>

                          <p className="text-[11px] text-gray-400 italic pt-1">
                            * Automatic calculation: Mon–Fri weekday tariff + Sat–Sun weekend tariff. Inclusive of all applicable taxes.
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full btn-primary py-5 text-base shadow-lg shadow-primary/20 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isSubmitting ? 'Processing…' : total > 0 ? 'Proceed to Payment & Confirm Booking' : 'Book Reservation Now'}
                    </button>
                    <p className="text-center text-[10px] text-gray-400 mt-4 uppercase tracking-[0.2em]">
                      {total > 0 ? 'Redirects to secure YouPI payment page — booking confirms after payment' : 'Complimentary reservation'}
                    </p>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </form>
          </Reveal3D>

          {/* Info Sidebar */}
          <Reveal3D immediate direction="right" className="space-y-8">
            {selectedItem && (
              <Tilt3DCard intensity={6} className="rounded-2xl">
                <div className="bg-white border border-gray-100 shadow-xl p-6 space-y-4 rounded-2xl">
                  <div className="overflow-hidden rounded-xl relative">
                    <img src={selectedItem.image} alt={selectedItem.name} className="w-full h-48 object-cover hover:scale-105 transition-transform duration-700" />
                    <button
                      type="button"
                      onClick={() => setRoom3DOpen(true)}
                      className="absolute bottom-3 right-3 bg-primary/90 hover:bg-secondary text-secondary hover:text-primary px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-lg transition-colors cursor-pointer"
                    >
                      <Box size={13} /> View in 3D
                    </button>
                  </div>
                  <div>
                    <span className="text-secondary text-[10px] uppercase font-bold tracking-widest">{selectedItem.type}</span>
                    <h4 className="text-xl font-heading font-bold text-primary">{selectedItem.name}</h4>
                    {selectedItem.hasSeparateRoom && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold">
                        <span>⭐ Includes Nakshatra Attached Dressing Suite</span>
                      </div>
                    )}
                    <p className="text-xs text-gray-500 leading-relaxed mt-2">{selectedItem.description}</p>
                  </div>
                </div>
              </Tilt3DCard>
            )}

            <div className="bg-primary text-white p-8 rounded-2xl shadow-xl border border-secondary/20">
              <h3 className="text-xl font-heading font-bold mb-6 text-secondary tracking-widest uppercase">Why Book with Us?</h3>
              <ul className="space-y-4 text-sm text-gray-300">
                <li className="flex gap-3">
                  <span className="text-secondary font-bold">✓</span>
                  Best Price Guaranteed
                </li>
                <li className="flex gap-3">
                  <span className="text-secondary font-bold">✓</span>
                  No Hidden Charges
                </li>
                <li className="flex gap-3">
                  <span className="text-secondary font-bold">✓</span>
                  Complimentary Breakfast
                </li>
                <li className="flex gap-3">
                  <span className="text-secondary font-bold">✓</span>
                  Free Infinity Pool Access
                </li>
              </ul>
            </div>

            <div className="bg-cream p-8 border border-secondary/25 rounded-2xl shadow-sm">
              <h3 className="text-xl font-heading font-bold mb-6 text-primary tracking-widest uppercase">Need Help?</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Phone className="text-secondary" size={18} />
                  <span className="text-sm font-semibold">+91 94894 55977</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="text-secondary" size={18} />
                  <a href="mailto:dkstarresorts@gmail.com" className="text-sm font-semibold hover:text-secondary transition-colors">dkstarresorts@gmail.com</a>
                </div>
              </div>
            </div>
          </Reveal3D>
        </div>
      </section>

      <Room3DModal
        isOpen={room3DOpen && Boolean(selectedItem)}
        onClose={() => setRoom3DOpen(false)}
        title={selectedItem?.name || 'Suite Preview'}
        subtitle={selectedItem ? `${selectedItem.type} • DK Star Resorts` : 'DK Star Resorts'}
        gallery={selectedItem?.image ? [selectedItem.image] : ['/mercury1.webp']}
        mode={itemType === 'hall' ? 'hall' : 'room'}
        bookLink="/booking"
        bookLabel="Continue Reservation"
      />
    </div>
  );
};

export default Booking;
