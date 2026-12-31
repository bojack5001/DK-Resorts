import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Building2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Waves,
  CheckCircle2,
  Clock,
  Info,
  ArrowRight,
  Home as HomeIcon,
} from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { RESORT_INFO, TAX_CONFIG, hasConfiguredRate, formatINR } from '../lib/resortConfig';
import { Reveal } from '../components/motion/PageMotion';

const POOL_RATES = {
  ADULT: 150, // Age 6 & above: ₹150/hr
  KIDS: 100,  // Age 1 to 5: ₹100/hr
};

const Payment = () => {
  const { rooms, loading } = useResort();
  const isWeekendToday = new Date().getDay() === 0 || new Date().getDay() === 6;

  return (
    <div className="min-h-screen bg-[#FDFBF7] pt-20 pb-20">
      {/* ── Hero Banner ────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-primary text-white py-14 mb-10 border-b border-secondary/30">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary/20 border border-secondary/40 text-secondary text-xs uppercase font-bold tracking-widest backdrop-blur-sm"
            >
              <Sparkles size={13} /> Payment Information
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65 }}
              className="text-3xl sm:text-5xl font-heading font-bold text-white drop-shadow-lg"
            >
              Pay at Reception
            </motion.h1>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
              We do not collect online payments or card details on this website.{' '}
              <strong className="text-secondary">{RESORT_INFO.paymentPolicy}</strong>
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* ── Main Pay-at-Reception Notice ─────────────────────── */}
        <Reveal immediate>
          <div className="bg-white rounded-2xl shadow-xl border-2 border-secondary/40 p-8 md:p-10">
            <div className="flex flex-col md:flex-row items-start gap-6">
              <div className="w-14 h-14 rounded-2xl bg-primary text-secondary flex items-center justify-center shrink-0 shadow-md">
                <Building2 size={28} />
              </div>
              <div className="space-y-3 flex-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-secondary">
                  <Info size={13} /> Resort Front Desk Settlement
                </span>
                <h2 className="text-2xl sm:text-3xl font-heading font-bold text-primary">
                  {RESORT_INFO.paymentPolicy}
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed max-w-3xl">
                  Submit your room reservation or pool request online to hold your inquiry with our team.
                  All payments are completed in person at the resort reception/front desk upon arrival or check-in.
                  No card numbers, bank transfers, or online transactions are processed on this site.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                  <div className="flex items-start gap-2.5 bg-cream p-3.5 rounded-xl border border-secondary/20">
                    <CheckCircle2 size={16} className="text-secondary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-primary block">1. Request Your Stay</span>
                      <span className="text-gray-500">Choose your room & dates online</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 bg-cream p-3.5 rounded-xl border border-secondary/20">
                    <Clock size={16} className="text-secondary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-primary block">2. Desk Confirmation</span>
                      <span className="text-gray-500">Our team reviews your request</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 bg-cream p-3.5 rounded-xl border border-secondary/20">
                    <Building2 size={16} className="text-secondary shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-bold text-primary block">3. Pay at Reception</span>
                      <span className="text-gray-500">Settle directly at the front desk</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-3">
                  <Link
                    to="/booking"
                    className="btn-primary py-3 px-6 text-xs font-bold uppercase tracking-wider rounded-lg inline-flex items-center gap-2"
                  >
                    <Calendar size={15} /> Submit Booking Request <ArrowRight size={14} />
                  </Link>
                  <Link
                    to="/rooms"
                    className="btn-outline py-3 px-6 text-xs font-bold uppercase tracking-wider rounded-lg inline-flex items-center gap-2"
                  >
                    <HomeIcon size={15} /> View Rooms & Rates
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── Current Room Tariff Reference (Single Source of Truth) ── */}
        <Reveal>
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="bg-primary text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-lg">Room Tariff Summary</h3>
                <p className="text-xs text-gray-300">
                  Live rates from resort configuration · All prices shown per room / night ({TAX_CONFIG.label})
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-secondary/20 text-secondary border border-secondary/40 px-3 py-1 rounded-full">
                {isWeekendToday ? 'Weekend (Sat–Sun)' : 'Weekday (Mon–Fri)'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-cream text-[11px] font-bold uppercase tracking-wider text-gray-600 border-b border-secondary/20">
                  <tr>
                    <th className="px-6 py-3.5">Room</th>
                    <th className="px-6 py-3.5">Category</th>
                    <th className="px-6 py-3.5 text-right">Rate</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-gray-400 text-xs">
                        Loading room rates…
                      </td>
                    </tr>
                  ) : (
                    rooms.map((room) => {
                      const isNakshatra = room.id === 9 || room.isSunHallPackage || room.isNakshatraPackage;
                      const activeRate = isWeekendToday
                        ? (room.price_weekend ?? room.price)
                        : (room.price_weekday ?? room.price);
                      const hasPrice = !isNakshatra && hasConfiguredRate(activeRate);

                      return (
                        <tr key={room.id} className="hover:bg-cream/40 transition-colors">
                          <td className="px-6 py-4 font-bold text-primary whitespace-nowrap">
                            Room {String(room.id).padStart(2, '0')} – {room.name}
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-600">
                            {room.type}
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            {isNakshatra ? (
                              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded">
                                Included with Nakshatra Hall 2
                              </span>
                            ) : hasPrice ? (
                              <div>
                                <span className="font-heading font-bold text-primary text-base">
                                  ₹{formatINR(activeRate)}
                                </span>
                                <span className="text-[11px] text-gray-500 ml-1">per room / night</span>
                                <span className="block text-[10px] text-gray-400">{TAX_CONFIG.label}</span>
                              </div>
                            ) : (
                              <div>
                                <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded">
                                  Rate to be confirmed
                                </span>
                                <span className="block text-[10px] text-gray-400 mt-0.5">
                                  Contact reception for current tariff
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <Link
                              to={isNakshatra ? '/function-hall' : `/booking?type=room&id=${room.id}`}
                              className="text-xs font-bold uppercase tracking-wider text-secondary hover:text-primary transition-colors"
                            >
                              {isNakshatra ? 'View Hall →' : 'Request →'}
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>

        {/* ── Pool, Halls & Resort Contact ─────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Reveal>
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-7 space-y-4 h-full">
              <div className="flex items-center gap-2 text-secondary text-xs font-bold uppercase tracking-widest">
                <Waves size={16} /> Wonders Swimming Pool
              </div>
              <h3 className="text-xl font-heading font-bold text-primary">Day Visitor Pool Rates</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                Pool access is complimentary for registered room and hall guests. Day visitors pay at the reception/front desk.
              </p>
              <div className="space-y-2 text-sm pt-2 border-t border-gray-100">
                <div className="flex justify-between">
                  <span className="text-gray-600">Age 6 &amp; above</span>
                  <span className="font-bold text-primary">₹{POOL_RATES.ADULT} / hr ({TAX_CONFIG.label})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Age 1 to 5 years</span>
                  <span className="font-bold text-primary">₹{POOL_RATES.KIDS} / hr ({TAX_CONFIG.label})</span>
                </div>
              </div>
              <Link
                to="/pool"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary hover:text-primary pt-1"
              >
                Request Pool Slot <ArrowRight size={13} />
              </Link>
            </div>
          </Reveal>

          <Reveal>
            <div className="bg-primary text-white rounded-2xl shadow-lg border border-secondary/30 p-7 space-y-4 h-full">
              <div className="flex items-center gap-2 text-secondary text-xs font-bold uppercase tracking-widest">
                <Sparkles size={16} /> Front Desk &amp; Hall Enquiries
              </div>
              <h3 className="text-xl font-heading font-bold">Contact Resort Reception</h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                For function hall packages, rates marked as to be confirmed, or booking assistance, reach our front desk directly.
              </p>
              <div className="space-y-3 text-xs pt-2 border-t border-white/10">
                <a
                  href={`tel:${RESORT_INFO.supportPhone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2.5 text-white hover:text-secondary transition-colors font-semibold"
                >
                  <Phone size={15} className="text-secondary shrink-0" />
                  <span>{RESORT_INFO.supportPhone}</span>
                </a>
                <a
                  href={`mailto:${RESORT_INFO.supportEmail}`}
                  className="flex items-center gap-2.5 text-white hover:text-secondary transition-colors font-semibold"
                >
                  <Mail size={15} className="text-secondary shrink-0" />
                  <span>{RESORT_INFO.supportEmail}</span>
                </a>
                <div className="flex items-start gap-2.5 text-gray-300">
                  <MapPin size={15} className="text-secondary shrink-0 mt-0.5" />
                  <span>{RESORT_INFO.address}</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

export default Payment;
