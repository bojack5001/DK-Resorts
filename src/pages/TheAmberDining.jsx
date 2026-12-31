import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Coffee, Star, Clock, ChevronRight, Flame, Leaf, ChefHat, Sparkles, CheckCircle2 } from 'lucide-react';
import { Reveal } from '../components/motion/PageMotion';

const MENU_HIGHLIGHTS = [
  { icon: Flame, name: 'Royal Tandoori Specials', desc: 'Authentic clay oven delicacies — succulent kebabs, rotis and tikkas prepared fresh with royal spices.' },
  { icon: Leaf, name: 'Harvest Fresh Salads', desc: 'Farm-fresh organic greens, crisp garden vegetables, and delicate house dressings.' },
  { icon: Coffee, name: 'Artisan Breakfast Spread', desc: 'An elaborate morning feast featuring traditional South Indian tiffins, North Indian favorites, and continental classics.' },
  { icon: UtensilsCrossed, name: 'Multi-Cuisine Feasts', desc: 'Handcrafted delicacies from Indian, regional, and continental culinary traditions.' },
  { icon: Star, name: "Master Chef's Creations", desc: 'Daily rotating signature courses crafted from fresh local produce and authentic recipes.' },
  { icon: Clock, name: 'Poolside Dining Pavilion', desc: 'Dine al fresco beside the Wonders Swimming Pool in a serene open-air, covered setting.' },
];

const TIMINGS = [
  { meal: 'Breakfast Buffet', time: '7:00 AM – 10:30 AM' },
  { meal: 'Royal Lunch', time: '12:30 PM – 3:00 PM' },
  { meal: 'High Tea & Snacks', time: '4:30 PM – 6:30 PM' },
  { meal: 'Gourmet Dinner', time: '7:30 PM – 10:30 PM' },
];

const TheAmberDining = () => {
  const [activeImg, setActiveImg] = useState(0);
  const images = ['/dining1.webp', '/dining2.webp'];

  return (
    <div className="overflow-hidden bg-cream pt-20">
      {/* ── Hero ── */}
      <section className="relative h-[70vh] min-h-[500px] flex items-center justify-center overflow-hidden bg-primary">
        <div className="absolute inset-0">
          <AnimatePresence mode="wait">
            <motion.img
              key={images[activeImg]}
              src={images[activeImg]}
              initial={{ opacity: 0.35, scale: 1.07 }}
              animate={{ opacity: 1, scale: 1.01 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              alt="The Grand Pavilion at DK Star Resorts"
              className="w-full h-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/80" />
        </div>
        <div className="relative z-10 text-center text-white px-4 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-3 backdrop-blur-sm"
          >
            <Sparkles size={14} /> Royal Luxury Dining Experience
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 25, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.12 }}
            className="text-5xl md:text-7xl font-heading font-bold mb-4 drop-shadow-2xl"
          >
            The Grand Pavilion
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.28 }}
            className="text-lg md:text-xl text-gray-200 mb-6 font-heading italic"
          >
            A Royal Feast for the Senses • Overlooking the Wonders Swimming Pool
          </motion.p>
          {/* Image switcher dots */}
          <div className="flex justify-center gap-3 mt-4">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                aria-label={`View photo ${i + 1}`}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${activeImg === i ? 'w-8 bg-secondary shadow-md shadow-secondary/50' : 'w-2.5 bg-white/50 hover:bg-white'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Photo Gallery Strip ── */}
      <section className="py-12 bg-white border-b border-secondary/20">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-8">
            <span className="text-secondary font-bold uppercase tracking-[0.25em] text-xs">Visual Tour</span>
            <h2 className="text-2xl md:text-3xl font-heading font-bold text-primary">Dining &amp; Banquet Views</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { src: '/dining1.webp', alt: 'The Grand Pavilion dining interior at DK Star Resorts', label: 'The Grand Pavilion Interior', sub: '80+ Covers' },
              { src: '/dining2.webp', alt: 'The Gourmet Kitchen catering setup at DK Star Resorts', label: 'The Gourmet Kitchen Setup', sub: 'Banquet Catering' },
              { src: '/pool3.webp', alt: 'Poolside pavilion ambience near Wonders Pool', label: 'Poolside Pavilion Ambience', sub: 'Open-Air Setting' },
              { src: '/indoor1.webp', alt: 'Nakshatra banquet feast hall at DK Star Resorts', label: 'Nakshatra Banquet Feast Hall', sub: 'Events Dining' },
            ].map((item) => (
              <div key={item.src} className="group relative overflow-hidden rounded-2xl shadow-md border border-secondary/20 h-56">
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">{item.sub}</span>
                  <span className="text-sm font-heading font-bold text-white leading-snug">{item.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About Section ── */}
      <section className="section-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <Reveal immediate direction="left" className="space-y-6">
            <span className="text-secondary font-semibold uppercase tracking-widest text-xs flex items-center gap-2">
              <UtensilsCrossed size={14} /> Signature Restaurant
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary leading-tight">
              Culinary Elegance in a Regal Setting
            </h2>
            <p className="text-gray-600 leading-relaxed text-base md:text-lg">
              <strong>The Grand Pavilion</strong> is DK Star Resorts' signature multi-cuisine dining destination — an exquisite open-air and covered pavilion designed with imported marble flooring, handcrafted rattan lighting, and lush botanical backdrops.
            </p>
            <p className="text-gray-600 leading-relaxed text-sm md:text-base">
              Guests can enjoy gourmet breakfasts, grand banquet luncheons, and intimate starlit dinners right alongside the Wonders Swimming Pool. Every plate is crafted with utmost care, using locally sourced vegetables and authentic spices.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              {[
                { label: 'Seating Capacity', value: '80+ Covers' },
                { label: 'Cuisine Style', value: 'Multi-Cuisine' },
                { label: 'Setting', value: 'Open-Air & Covered' },
                { label: 'Service Style', value: 'Buffet & À la Carte' },
              ].map(item => (
                <div key={item.label} className="bg-white border border-secondary/20 p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                  <p className="text-[10px] uppercase tracking-widest text-secondary font-bold mb-1">{item.label}</p>
                  <p className="font-heading font-semibold text-primary">{item.value}</p>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal immediate direction="right" className="relative">
            <div className="rounded-2xl shadow-2xl overflow-hidden">
              <img
                src="/dining1.webp"
                alt="The Grand Pavilion Interior"
                className="w-full h-[480px] object-cover rounded-2xl"
              />
            </div>
            <div className="animate-float-slow absolute -bottom-6 -right-6 bg-primary text-white p-7 rounded-xl shadow-2xl hidden md:block border-l-4 border-secondary z-20">
              <p className="text-3xl font-heading font-bold mb-1 text-secondary">4.9</p>
              <div className="flex text-secondary gap-1 mb-1">
                {[...Array(5)].map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
              </div>
              <p className="text-[10px] uppercase tracking-widest text-gray-300 font-bold">Guest Dining Rating</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── The Gourmet Kitchen ── */}
      <section className="relative overflow-hidden bg-primary text-white py-20">
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <Reveal direction="left" className="space-y-6">
              <span className="text-secondary font-semibold uppercase tracking-widest text-xs flex items-center gap-2">
                <ChefHat size={18} /> Dedicated Catering Infrastructure
              </span>
              <h2 className="text-3xl md:text-5xl font-heading font-bold">
                The Gourmet Kitchen
              </h2>
              <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                Operating alongside The Grand Pavilion, <strong>The Gourmet Kitchen</strong> is our fully-equipped, modern food preparation facility. Designed to cater both daily resident guests and grand celebrations at Nakshatra Hall 1 &amp; 2, our master culinary brigade ensures exceptional quality, uncompromising hygiene, and rich authentic flavours.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-300 pt-2">
                <div className="flex items-center gap-2 bg-white/5 p-3 rounded-lg border border-white/10 hover:border-secondary/40 transition-colors">
                  <CheckCircle2 size={16} className="text-secondary shrink-0" />
                  <span>State-of-the-Art Commercial Kitchen</span>
                </div>
                <div className="flex items-center gap-2 bg-white/5 p-3 rounded-lg border border-white/10 hover:border-secondary/40 transition-colors">
                  <CheckCircle2 size={16} className="text-secondary shrink-0" />
                  <span>Grand Banquet &amp; Wedding Catering</span>
                </div>
                <div className="flex items-center gap-2 bg-white/5 p-3 rounded-lg border border-white/10 hover:border-secondary/40 transition-colors">
                  <CheckCircle2 size={16} className="text-secondary shrink-0" />
                  <span>Custom Event Menu Formulation</span>
                </div>
                <div className="flex items-center gap-2 bg-white/5 p-3 rounded-lg border border-white/10 hover:border-secondary/40 transition-colors">
                  <CheckCircle2 size={16} className="text-secondary shrink-0" />
                  <span>Strict Food Safety &amp; Fresh Sourcing</span>
                </div>
              </div>
            </Reveal>

            <Reveal direction="right">
              <div className="rounded-2xl shadow-2xl border border-secondary/30 overflow-hidden">
                <img
                  src="/dining2.webp"
                  alt="The Gourmet Kitchen & Banquet Arrangement"
                  className="w-full h-[360px] object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Dining Timings ── */}
      <section className="bg-cream py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Reveal direction="up">
            <span className="text-secondary font-semibold uppercase tracking-widest text-xs">Restaurant Hours</span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold mt-2 mb-10 text-primary">Dining Timings</h2>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TIMINGS.map((t, idx) => (
              <Reveal key={t.meal} delay={idx * 0.08} direction="up">
                <div className="bg-white border border-secondary/20 p-6 rounded-xl shadow-sm hover:border-secondary hover:shadow-lg transition-all duration-300 h-full">
                  <Clock size={22} className="text-secondary mx-auto mb-3" />
                  <p className="font-heading font-bold text-base text-primary mb-1">{t.meal}</p>
                  <p className="text-gray-500 text-xs">{t.time}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Menu Highlights ── */}
      <section className="section-container bg-white border-t border-gray-100">
        <Reveal direction="up" className="text-center mb-14 space-y-3">
          <span className="text-secondary font-semibold uppercase tracking-widest text-xs">Culinary Highlights</span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">Signature Offerings</h2>
          <p className="text-gray-500 max-w-xl mx-auto text-sm">Prepared with passion by our master chefs for an unforgettable dining experience.</p>
        </Reveal>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MENU_HIGHLIGHTS.map((item, idx) => (
            <Reveal key={item.name} delay={idx * 0.06} direction="up">
              <div className="bg-cream border border-secondary/10 p-8 rounded-xl hover:border-secondary/40 hover:shadow-xl transition-all duration-300 group h-full">
                <div className="bg-secondary/10 w-12 h-12 rounded-lg flex items-center justify-center mb-5 group-hover:bg-secondary/20 group-hover:scale-110 transition-all">
                  <item.icon size={22} className="text-secondary" />
                </div>
                <h3 className="font-heading font-bold text-primary text-lg mb-2">{item.name}</h3>
                <p className="text-gray-600 text-xs leading-relaxed">{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="section-container text-center bg-cream">
        <Reveal direction="none">
          <span className="text-secondary font-semibold uppercase tracking-widest text-xs">Plan Your Dining</span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary mt-2 mb-4">
            Reserve Your Table or Event Catering
          </h2>
          <p className="text-gray-500 max-w-md mx-auto mb-8 text-sm">
            The Grand Pavilion welcomes all resort residents and celebration guests. For private events or table reservations, contact us directly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact" className="btn-primary flex items-center gap-2 justify-center px-8 py-3.5 text-xs font-bold uppercase tracking-wider rounded-lg">
              Make an Enquiry <ChevronRight size={16} />
            </Link>
            <Link to="/booking" className="btn-outline flex items-center gap-2 justify-center px-8 py-3.5 text-xs font-bold uppercase tracking-wider rounded-lg">
              Book a Stay <ChevronRight size={16} />
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
};

export default TheAmberDining;

