import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Music, Utensils, Calendar, ArrowRight, Sparkles, MapPin, ChevronLeft, ChevronRight, Star, CheckCircle, Waves, Phone, Mail, CheckCircle2, Box } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useResort } from '../context/ResortContext';
import Royal3DCanvas from '../components/motion/Royal3DCanvas';
import Tilt3DCard from '../components/motion/Tilt3DCard';
import { Reveal3D } from '../components/motion/Reveal3D';
import Room3DModal from '../components/three/Room3DModal';

const HALL_GALLERIES = {
  'moon-hall': ['/indoor1.webp', '/indoor2.webp', '/indoor3.webp', '/indoor4.webp', '/indoor5.webp'],
  'sun-hall': ['/outdoor1.webp', '/outdoor2.webp', '/outdoor3.webp', '/outdoor4.webp'],
};

const HallCard = ({ hall, idx, onExplore3D }) => {
  const gallery = HALL_GALLERIES[hall.id] || [hall.image];
  const [activeIdx, setActiveIdx] = useState(0);

  // Preload all venue photos into memory so transitions are instant
  React.useEffect(() => {
    gallery.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [gallery]);

  const prev = (e) => {
    e.preventDefault();
    setActiveIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const next = (e) => {
    e.preventDefault();
    setActiveIdx((prev) => (prev + 1) % gallery.length);
  };

  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${
        idx % 2 === 1 ? 'lg:flex-row-reverse' : ''
      }`}
    >
      {/* Left/Right Text Column */}
      <div className={`space-y-6 ${idx % 2 === 1 ? 'lg:order-2' : ''}`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-secondary font-semibold uppercase tracking-widest text-xs flex items-center gap-1.5 bg-secondary/10 px-3 py-1 rounded-full">
            <Sparkles size={14} /> {hall.type}
          </span>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            {gallery.length} Photos
          </span>
          <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-primary/10 text-primary uppercase">
            Contact Resort for Bookings
          </span>
        </div>

        <div>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">{hall.name}</h2>
          <p className="text-secondary text-xs uppercase tracking-[0.3em] font-bold mt-1">
            {hall.id === 'sun-hall' ? 'Grand Outdoor Celebrations (Up to 200 Guests)' : 'Climate-Controlled Luxury Banquets (Up to 100 Guests)'}
          </p>
        </div>

        {hall.hasSeparateRoom && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 flex items-start gap-3">
            <Sparkles size={18} className="text-secondary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                Nakshatra Attached Suite Included
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Includes private dressing/bridal suite (Room 09 – Nakshatra) at no additional charge when booking Nakshatra Hall 2.
              </p>
            </div>
          </div>
        )}

        <p className="text-gray-600 leading-relaxed text-sm md:text-base">
          {hall.description}
        </p>

        {/* Capacity & Direct Contact Resort Box (Hall Prices Removed) */}
        <div className="bg-cream p-6 border-l-4 border-secondary rounded-r-xl space-y-4">
          <div className="p-3.5 rounded-lg bg-white shadow-xs border border-secondary/30 space-y-2">
            <span className="text-secondary font-bold uppercase tracking-widest text-[11px] block">
              Custom Event Packages & Bookings
            </span>
            <p className="text-xs text-gray-600 leading-relaxed">
              For venue availability, custom event pricing, catering, and hall reservations, please contact the resort directly.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-primary">
              <a href="tel:+919489455977" className="inline-flex items-center gap-1.5 text-secondary hover:text-primary transition-colors">
                <Phone size={13} /> +91 94894 55977
              </a>
              <a href="mailto:dkstarresorts@gmail.com" className="inline-flex items-center gap-1.5 text-gray-600 hover:text-primary transition-colors">
                <Mail size={13} /> dkstarresorts@gmail.com
              </a>
            </div>
          </div>

          <div className="border-t border-gray-200/60 pt-3 flex justify-between items-center text-sm">
            <span className="text-gray-500 font-bold uppercase tracking-widest text-xs">
              Seating Capacity:
            </span>
            <span className="text-base font-bold text-primary">
              Up to {hall.capacity} Guests
            </span>
          </div>
        </div>

        {/* Amenities tags */}
        <div className="flex flex-wrap gap-2 pt-1">
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
            <Waves size={12} className="text-emerald-600" /> FREE Swimming Pool Access
          </span>
          {hall.amenities.map((amenity) => (
            <span
              key={amenity}
              className="bg-primary/5 text-primary text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5"
            >
              <CheckCircle size={12} className="text-secondary" /> {amenity}
            </span>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            to="/contact"
            className="btn-primary flex items-center gap-2 group"
          >
            Contact Resort to Book <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </Link>
          <button
            type="button"
            onClick={() => onExplore3D(hall, gallery)}
            className="btn-outline inline-flex items-center gap-2 cursor-pointer"
          >
            <Box size={16} /> Explore Hall in 3D
          </button>
          <a href="#enquiry-form" className="btn-outline">
            Request Event Quote
          </a>
        </div>
      </div>

      {/* Image Carousel Column */}
      <Reveal3D direction={idx % 2 === 1 ? 'right' : 'left'} className={`relative ${idx % 2 === 1 ? 'lg:order-1' : ''}`}>
        <Tilt3DCard intensity={6} className="rounded-2xl shadow-2xl overflow-hidden bg-primary">
          <div className="overflow-hidden relative h-[440px] md:h-[480px] rounded-2xl group">
            <AnimatePresence mode="wait">
              <motion.img
                key={gallery[activeIdx]}
                src={gallery[activeIdx]}
                initial={{ opacity: 0.35, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.35 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                alt={`${hall.name} - view ${activeIdx + 1}`}
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25 pointer-events-none" />

            {/* Navigation Arrows */}
            {gallery.length > 1 && (
              <>
                <button
                  onClick={prev}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-secondary hover:text-primary text-white p-2.5 rounded-full transition-all opacity-85 hover:opacity-100 cursor-pointer z-20"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={next}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-secondary hover:text-primary text-white p-2.5 rounded-full transition-all opacity-85 hover:opacity-100 cursor-pointer z-20"
                >
                  <ChevronRight size={20} />
                </button>

                {/* Dots */}
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                  {gallery.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      onClick={() => setActiveIdx(dotIdx)}
                      aria-label={`View image ${dotIdx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        activeIdx === dotIdx ? 'w-6 bg-secondary shadow-md shadow-secondary/50' : 'w-2 bg-white/60 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Hall Name Overlay */}
            <div className="absolute top-4 left-4 bg-primary/85 backdrop-blur-md text-white px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest border border-secondary/30 shadow-lg">
              {hall.name}
            </div>
          </div>
        </Tilt3DCard>

        {/* Floating Capacity Pill */}
        <div className="animate-float-slow absolute -bottom-5 -right-3 md:-bottom-6 md:-right-4 bg-secondary text-primary font-bold p-5 shadow-2xl shadow-secondary/30 rounded-xl flex flex-col justify-center items-center border border-white/40 z-30">
          <Users size={22} className="mb-1 text-primary" />
          <span className="text-[10px] uppercase tracking-widest font-bold">Capacity</span>
          <span className="text-base font-extrabold">{hall.capacity} Guests</span>
        </div>
      </Reveal3D>
    </div>
  );
};

const FunctionHall = () => {
  const { halls } = useResort();
  const [enquirySent, setEnquirySent] = useState(false);
  const [hall3D, setHall3D] = useState(null);

  return (
    <div className="pt-20">
      {/* Hero Header */}
      <section className="relative h-[68vh] min-h-[500px] flex items-center justify-center overflow-hidden bg-primary">
        <motion.img
          initial={{ scale: 1.08 }}
          animate={{ scale: 1.02 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          src="/outdoor1.webp"
          alt="Nakshatra Hall 1 & Nakshatra Hall 2 Venues"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/75 via-primary/50 to-primary/90"></div>
        <Royal3DCanvas variant="hero" className="opacity-70" />
        <div className="relative z-10 text-center text-white px-4 max-w-4xl mx-auto">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs md:text-sm mb-4 backdrop-blur-sm"
          >
            <Sparkles size={14} /> DK Star Resorts • Celebrations & Events
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl md:text-6xl lg:text-7xl font-heading font-bold mb-4 drop-shadow-2xl"
          >
            Nakshatra Hall 1 &amp; Nakshatra Hall 2
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="text-gray-200 text-sm md:text-lg max-w-2xl mx-auto"
          >
            From open-air celebrations under the night sky to climate-controlled grand indoor banquets — create timeless memories at DK Star Resorts.
          </motion.p>
        </div>
      </section>

      {/* Halls Listing */}
      <section className="section-container space-y-28 py-20">
        {halls.map((hall, idx) => (
          <HallCard key={hall.id} hall={hall} idx={idx} onExplore3D={(h, g) => setHall3D({ hall: h, gallery: g })} />
        ))}
      </section>

      {/* Enquiry Form */}
      <section id="enquiry-form" className="bg-cream py-20">
        <div className="max-w-4xl mx-auto px-4">
          <Reveal3D direction="up" className="bg-white p-8 md:p-12 shadow-2xl border-t-4 border-secondary rounded-2xl">
            <h2 className="text-3xl font-heading font-bold text-center mb-2 text-primary">Plan Your Event</h2>
            <p className="text-gray-500 text-center text-sm mb-10">Our event coordinator will tailor a custom quote for your celebration.</p>
            <AnimatePresence mode="wait">
              {enquirySent ? (
                <motion.div
                  key="sent"
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-center py-10 px-6 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg">
                    <CheckCircle2 size={32} />
                  </div>
                  <h3 className="text-2xl font-heading font-bold text-emerald-950">Event Enquiry Received!</h3>
                  <p className="text-sm text-emerald-800 max-w-md mx-auto">
                    Thank you for choosing Nakshatra Halls. Our event coordinator will reach out within 2 hours with a bespoke banquet quotation.
                  </p>
                  <button
                    type="button"
                    onClick={() => setEnquirySent(false)}
                    className="btn-outline text-xs py-2.5 px-6 rounded-lg"
                  >
                    Send Another Enquiry
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setEnquirySent(true);
                  }}
                >
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Full Name</label>
                <input
                  required
                  type="text"
                  className="w-full border-b border-gray-300 focus:border-secondary outline-none py-2 transition-colors text-sm"
                  placeholder="e.g. Anand Kumar"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Email Address</label>
                <input
                  required
                  type="email"
                  className="w-full border-b border-gray-300 focus:border-secondary outline-none py-2 transition-colors text-sm"
                  placeholder="anand@example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Event Venue</label>
                <select className="w-full border-b border-gray-300 focus:border-secondary outline-none py-2 bg-transparent transition-colors text-sm">
                  {halls.map((hall) => (
                    <option key={hall.id} value={hall.id}>
                      {hall.name} ({hall.type}) • Up to {hall.capacity} Guests
                      {hall.hasSeparateRoom ? ' [Includes Room 09 Nakshatra Suite]' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Estimated Guests</label>
                <input
                  required
                  type="number"
                  className="w-full border-b border-gray-300 focus:border-secondary outline-none py-2 transition-colors text-sm"
                  placeholder="e.g. 150"
                />
              </div>
              <div className="md:col-span-2 space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Event Details & Requirements</label>
                <textarea
                  className="w-full border-b border-gray-300 focus:border-secondary outline-none py-2 transition-colors h-24 text-sm resize-none"
                  placeholder="Tell us about your event date, catering needs, stage decoration..."
                ></textarea>
              </div>
              <div className="md:col-span-2">
                <button type="submit" className="w-full btn-primary py-4 text-sm font-bold tracking-widest uppercase">
                  Send Event Enquiry
                </button>
              </div>
                </motion.form>
              )}
            </AnimatePresence>
          </Reveal3D>
        </div>
      </section>

      <Room3DModal
        isOpen={Boolean(hall3D)}
        onClose={() => setHall3D(null)}
        title={hall3D?.hall?.name || 'Nakshatra Hall'}
        subtitle={hall3D ? `${hall3D.hall.type} • Up to ${hall3D.hall.capacity} Guests` : 'DK Star Resorts'}
        gallery={hall3D?.gallery || []}
        mode="hall"
        bookLink="/contact"
        bookLabel="Contact Resort to Book"
      />
    </div>
  );
};

export default FunctionHall;
