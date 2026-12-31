import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight, Star, Wifi, MapPin, Sparkles, Waves,
  UtensilsCrossed, ChefHat, CheckCircle2, Phone, Mail, Calendar
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useResort } from '../context/ResortContext';
import { TAX_CONFIG, hasConfiguredRate } from '../lib/resortConfig';
import { Reveal } from '../components/motion/PageMotion';

const Home = () => {
  const { rooms } = useResort();
  const isWeekendToday = (new Date().getDay() === 0 || new Date().getDay() === 6);

  // 3D Parallax Scroll Drivers for Hero
  const heroRef = useRef(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], ['0%', '24%']);
  const heroBgScale = useTransform(heroScroll, [0, 1], [1.04, 1.18]);
  const heroContentY = useTransform(heroScroll, [0, 1], ['0%', '35%']);
  const heroOpacity = useTransform(heroScroll, [0, 0.75], [1, 0]);

  return (
    <div className="overflow-hidden bg-cream text-primary">
      {/* ── 1. Interactive 3D Parallax Hero Stage ────────────────────── */}
      <section
        ref={heroRef}
        className="relative h-screen min-h-[640px] flex items-center justify-center overflow-hidden bg-[#1A1410]"
      >
        {/* Parallax Estate Photography */}
        <motion.div
          style={{ y: heroBgY, scale: heroBgScale }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src="/hero-new.jpg"
            alt="DK STAR RESORTS - Royal Luxury Collection"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#1A1410]/75 via-[#1A1410]/45 to-[#1A1410]/90" />
        </motion.div>

        {/* Ambient Radial Golden Glow */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] rounded-full bg-[#C5A059]/12 blur-[120px] pointer-events-none z-10"
        />

        {/* Hero Typography & Actions */}
        <motion.div
          style={{ y: heroContentY, opacity: heroOpacity }}
          className="relative z-20 text-center text-white px-4 max-w-5xl mx-auto pt-16"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-[#1A1410]/65 border border-secondary/50 backdrop-blur-xl mb-7 shadow-[0_12px_35px_rgba(0,0,0,0.45)]"
          >
            <Sparkles size={14} className="text-secondary animate-pulse" />
            <span className="text-secondary font-bold uppercase tracking-[0.3em] text-[10px] sm:text-[11px] md:text-xs">
              DK STAR RESORTS • ROYAL LUXURY COLLECTION
            </span>
            <Sparkles size={14} className="text-secondary animate-pulse" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-heading font-bold mb-6 tracking-tight leading-[1.08] drop-shadow-[0_12px_30px_rgba(0,0,0,0.6)]"
          >
            Experience the{' '}
            <span className="text-gold-gradient">Royal Side</span>
            <br className="hidden sm:block" /> of Relaxation.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.28 }}
            className="text-[#E7C77E] font-heading italic text-lg sm:text-2xl md:text-3xl mb-10 tracking-wide font-normal drop-shadow"
          >
            A Stay Beyond Expectations
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6"
          >
            <Link
              to="/rooms"
              className="w-full sm:w-auto btn-primary flex items-center justify-center gap-2 px-9 py-4 text-xs font-bold uppercase tracking-widest shadow-[0_14px_34px_rgba(197,160,89,0.28)]"
            >
              Explore The Prestige Collection <ArrowRight size={16} />
            </Link>
            <Link
              to="/booking"
              className="w-full sm:w-auto btn-outline border-white/80 text-white hover:bg-white hover:text-primary px-9 py-4 text-xs font-bold uppercase tracking-widest backdrop-blur-md bg-white/5"
            >
              Reserve Your Stay
            </Link>
          </motion.div>
        </motion.div>

        {/* Animated Scroll Cue */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 opacity-80"
        >
          <span className="text-[10px] tracking-[0.28em] text-[#E7C77E] uppercase font-bold">
            Scroll to Discover
          </span>
          <div className="w-5 h-8 rounded-full border border-secondary/60 flex items-start justify-center p-1">
            <motion.span
              animate={{ y: [0, 12, 0], opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1 h-2 rounded-full bg-secondary"
            />
          </div>
        </motion.div>
      </section>

      {/* ── 2. Overview / Royal Heritage ────────────────────────────── */}
      <section className="section-container relative">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-20 items-center">
          <Reveal direction="left" className="space-y-6">
            <div className="inline-flex items-center gap-2 text-secondary font-bold uppercase tracking-[0.25em] text-xs">
              <Sparkles size={14} /> Royal Hospitality Redefined
            </div>
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary leading-tight">
              A Sanctuary of Distinction & Timeless Splendour
            </h2>
            <p className="text-gray-600 leading-relaxed text-base md:text-lg">
              Welcome to <strong>DK STAR RESORTS</strong>, where regal hospitality blends seamlessly with natural beauty. Each element of our estate has been meticulously crafted to offer guests a distinguished escape — from our curated <em>Prestige Room Collection</em> and majestic celebrations at <em>Nakshatra Hall 1 & 2</em>, to tranquil afternoons by the <em>Wonders Swimming Pool</em> and gourmet indulgences at <em>The Grand Pavilion</em>.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-4">
              {[
                { icon: Star, title: 'Five-Star Luxury', sub: 'Royal Accommodations' },
                { icon: UtensilsCrossed, title: 'The Grand Pavilion', sub: 'Multi-Cuisine Delicacies' },
                { icon: Wifi, title: 'High-Speed Wi-Fi', sub: 'Seamless Connectivity' },
                { icon: MapPin, title: 'Prime Location', sub: 'Vanjur, Vellore' },
              ].map((feat) => (
                <div key={feat.title} className="flex items-center gap-3 p-3.5 bg-white border border-secondary/20 shadow-sm rounded-xl h-full hover:shadow-md transition-shadow">
                  <div className="bg-secondary/12 p-2.5 rounded-lg text-secondary shrink-0">
                    <feat.icon size={18} />
                  </div>
                  <div>
                    <span className="font-heading font-bold text-sm block">{feat.title}</span>
                    <span className="text-[11px] text-gray-400">{feat.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal direction="right" className="relative">
            <div className="relative overflow-hidden rounded-2xl shadow-[0_24px_50px_-15px_rgba(74,55,40,0.3)] border-4 border-white">
              <img
                src="/hero-new.jpg"
                alt="DK Star Resorts exterior estate view"
                className="w-full h-[420px] md:h-[540px] object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
            </div>
            <div className="animate-float-slow absolute -bottom-6 -left-4 md:-bottom-8 md:-left-8 bg-primary text-white p-6 md:p-8 rounded-xl shadow-2xl border-l-4 border-secondary z-20">
              <p className="text-3xl md:text-4xl font-heading font-bold text-gold-gradient mb-1">15+</p>
              <p className="text-[11px] uppercase tracking-widest text-gray-300 font-bold">
                Years of Exceptional Hospitality
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 2.5 Resort Overview Highlights ──────────────────────────── */}
      <section className="section-container pt-4 pb-20">
        <Reveal className="text-center max-w-3xl mx-auto mb-10 space-y-3">
          <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs inline-flex items-center gap-2">
            <Sparkles size={14} /> Discover the Estate
          </span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">
            Explore DK Star Resorts
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            From our Prestige Suite wings and grand celebration halls to the Wonders Swimming Pool and The Grand Pavilion, explore every corner of our resort.
          </p>
        </Reveal>

        <Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                src: '/mercury1.webp',
                alt: 'Prestige Room interior at DK Star Resorts',
                title: 'Prestige Rooms',
                desc: '9 appointed suites & private chambers with free pool access.',
                to: '/rooms',
                cta: 'View Rooms',
              },
              {
                src: '/outdoor1.webp',
                alt: 'Nakshatra Hall 2 outdoor celebration lawn at DK Star Resorts',
                title: 'Nakshatra Halls',
                desc: 'Indoor banquet (100 guests) & outdoor lawn (200 guests).',
                to: '/function-hall',
                cta: 'View Halls',
              },
              {
                src: '/pool1.webp',
                alt: 'Wonders Swimming Pool day view at DK Star Resorts',
                title: 'Wonders Pool',
                desc: 'Complimentary for stay guests; hourly passes for day visitors.',
                to: '/pool',
                cta: 'Explore Pool',
              },
              {
                src: '/dining1.webp',
                alt: 'The Grand Pavilion poolside dining restaurant at DK Star Resorts',
                title: 'The Grand Pavilion',
                desc: 'Multi-cuisine poolside dining and catering kitchen.',
                to: '/dining',
                cta: 'View Dining',
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all border border-secondary/20 flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 overflow-hidden bg-gray-100">
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="font-heading font-bold text-xl text-primary group-hover:text-secondary transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary group-hover:text-primary transition-colors">
                    {item.cta} <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── 3. The Prestige Collection – Nine Room Cards ────────────── */}
      <section className="relative bg-primary text-white py-24 overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs">
              Royal Luxury Accommodations
            </span>
            <h2 className="text-4xl md:text-5xl font-heading font-bold">The Prestige Collection</h2>
            <p className="text-gray-300 text-sm md:text-base">
              Nine impeccably appointed private chambers and suites, crafted for guests who demand supreme comfort and quiet refinement.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {rooms.slice(0, 9).map((room, idx) => {
              const isNakshatra = room.id === 9 || room.isSunHallPackage || room.isNakshatraPackage;
              const weekdayRate = room.price_weekday ?? room.price;
              const weekendRate = room.price_weekend ?? room.price;
              const hasWeekdayRate = hasConfiguredRate(weekdayRate);
              const hasWeekendRate = hasConfiguredRate(weekendRate);
              const activeRate = isWeekendToday ? weekendRate : weekdayRate;
              const hasActiveRate = !isNakshatra && hasConfiguredRate(activeRate);

              return (
                <Reveal key={room.id} delay={(idx % 3) * 0.06}>
                  <div className="bg-white text-primary rounded-xl overflow-hidden shadow-xl border border-secondary/20 flex flex-col justify-between group h-full transition-shadow duration-300 hover:shadow-[0_24px_50px_-12px_rgba(0,0,0,0.45)]">
                      <div>
                        <div className="relative h-64 overflow-hidden bg-gray-100">
                          <img
                            src={room.image.replace('.png', '.webp')}
                            alt={`${room.name} at DK Star Resorts`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                          <div className="absolute top-4 left-4 bg-primary/90 text-secondary text-[11px] font-bold px-3 py-1 rounded-md uppercase tracking-wider backdrop-blur-sm shadow">
                            Room 0{room.id}
                          </div>
                          <div className="absolute top-4 right-4 bg-secondary text-primary font-bold text-xs px-3 py-1.5 rounded-md shadow-md">
                            {isNakshatra
                              ? 'Hall 2 Package'
                              : hasActiveRate
                              ? `₹${Number(activeRate).toLocaleString('en-IN')} / night`
                              : 'Rate on Request'}
                          </div>
                        </div>

                        <div className="p-6">
                          <div className="flex justify-between items-baseline mb-2">
                            <h3 className="text-2xl font-heading font-bold text-primary">{room.name}</h3>
                            <span className="text-secondary text-[11px] uppercase tracking-wider font-bold">{room.type}</span>
                          </div>
                          <p className="text-gray-600 text-xs md:text-sm leading-relaxed mb-4 line-clamp-2">
                            {room.description}
                          </p>

                          {!isNakshatra && (
                            <div className="bg-cream p-3 rounded-lg border border-secondary/25 text-xs">
                              {!isWeekendToday ? (
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <span className="font-bold text-primary block">Weekday Tariff (Mon–Fri)</span>
                                    <span className="text-[10px] text-gray-500">
                                      {hasWeekdayRate ? TAX_CONFIG.label : 'Contact reception for rate'}
                                    </span>
                                  </div>
                                  {hasWeekdayRate ? (
                                    <div className="text-right">
                                      <span className="font-bold text-primary text-base font-heading block">
                                        ₹{Number(weekdayRate).toLocaleString('en-IN')}
                                      </span>
                                      <span className="text-[10px] text-gray-500">per room / night</span>
                                    </div>
                                  ) : (
                                    <span className="font-bold text-amber-800 text-xs">Rate on request</span>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <span className="font-bold text-secondary block">Weekend Tariff (Sat–Sun)</span>
                                    <span className="text-[10px] text-gray-500">
                                      {hasWeekendRate ? TAX_CONFIG.label : 'Contact reception for rate'}
                                    </span>
                                  </div>
                                  {hasWeekendRate ? (
                                    <div className="text-right">
                                      <span className="font-bold text-secondary text-base font-heading block">
                                        ₹{Number(weekendRate).toLocaleString('en-IN')}
                                      </span>
                                      <span className="text-[10px] text-gray-500">per room / night</span>
                                    </div>
                                  ) : (
                                    <span className="font-bold text-amber-800 text-xs">Rate on request</span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {isNakshatra && (
                            <div className="text-xs bg-amber-50 border border-amber-300 text-amber-900 px-3 py-2.5 rounded-lg font-medium">
                              ⭐ Included with Nakshatra Hall 2 package (No separate charge).
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-6 pt-0 flex gap-3">
                        <Link
                          to="/rooms"
                          className="flex-1 py-2.5 text-center text-xs font-bold uppercase tracking-wider border border-primary text-primary rounded-lg hover:bg-primary hover:text-white transition-colors"
                        >
                          View Details
                        </Link>
                        <Link
                          to={isNakshatra ? '/function-hall' : `/booking?type=room&id=${room.id}`}
                          className="flex-1 btn-primary py-2.5 text-center text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5"
                        >
                          {isNakshatra ? 'View Hall' : 'Book Now'}
                        </Link>
                      </div>
                    </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={0.12} className="text-center mt-12">
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 bg-secondary text-primary font-bold px-8 py-3.5 rounded-lg text-xs uppercase tracking-widest hover:bg-white transition-all shadow-lg hover:-translate-y-0.5"
            >
              Explore All 9 Prestige Suites <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── 4. Celebration Halls – Nakshatra Hall 1 & Nakshatra Hall 2 ── */}
      <section className="section-container">
        <Reveal className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs">
            Grand Venues & Royal Celebrations
          </span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">
            Nakshatra Hall 1 & Nakshatra Hall 2
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            From climate-controlled luxury indoor banquets to expansive starlit open-air celebration lawns, our grand venues cater to celebrations up to 200 distinguished guests.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Nakshatra Hall 1 (Indoor Hall) */}
          <Reveal direction="left">
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl border border-gray-100 flex flex-col justify-between h-full">
                <div>
                  <div className="relative h-72 overflow-hidden">
                    <img
                      src="/indoor1.webp"
                      alt="Nakshatra Hall 1 - Indoor Banquet Hall"
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 bg-secondary text-primary font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-md shadow">
                      Hall 01 • Indoor Banquet Hall
                    </div>
                    <div className="absolute top-4 right-4 bg-primary/90 text-white font-bold text-xs px-3 py-1.5 rounded-md shadow">
                      Capacity: Up to 100 Guests
                    </div>
                  </div>

                  <div className="p-8 space-y-4">
                    <h3 className="text-3xl font-heading font-bold text-primary">Nakshatra Hall 1</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      A climate-controlled luxury indoor banquet hall featuring marble appointments, crystal chandeliers, acoustic audio, and projector screen for birthdays, engagements, and private banquets.
                    </p>

                    <div className="p-3 bg-primary/5 border border-primary/10 rounded-lg text-primary text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-secondary shrink-0" />
                      <span>Central Air-Conditioning, Royal Stage Setup & Banquet Seating.</span>
                    </div>

                    <div className="bg-cream p-4 rounded-xl border-l-4 border-secondary space-y-1.5">
                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-secondary uppercase tracking-widest font-bold block">
                            Venue Reservations & Custom Pricing
                          </span>
                          <span className="text-xs font-semibold text-primary block mt-0.5">
                            Please contact the resort directly for Nakshatra Hall 1 bookings
                          </span>
                        </div>
                        <a
                          href="tel:+919489455977"
                          className="shrink-0 inline-flex items-center gap-1.5 bg-primary text-white hover:bg-secondary px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors"
                        >
                          <Phone size={12} /> Call Desk
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 pt-0 flex gap-4">
                  <Link to="/contact" className="flex-1 btn-primary text-center py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                    Contact Resort to Book
                  </Link>
                  <Link to="/function-hall" className="btn-outline text-center py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                    View Gallery
                  </Link>
                </div>
              </div>
          </Reveal>

          {/* Nakshatra Hall 2 (Outdoor Hall) */}
          <Reveal direction="right">
              <div className="bg-white rounded-2xl overflow-hidden shadow-xl border border-gray-100 flex flex-col justify-between h-full">
                <div>
                  <div className="relative h-72 overflow-hidden">
                    <img
                      src="/outdoor1.webp"
                      alt="Nakshatra Hall 2 - Outdoor Celebration Lawn"
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-4 left-4 bg-secondary text-primary font-bold text-xs uppercase tracking-wider px-3 py-1.5 rounded-md shadow">
                      Hall 02 • Outdoor Celebration Lawn
                    </div>
                    <div className="absolute top-4 right-4 bg-primary/90 text-white font-bold text-xs px-3 py-1.5 rounded-md shadow">
                      Capacity: Up to 200 Guests
                    </div>
                  </div>

                  <div className="p-8 space-y-4">
                    <h3 className="text-3xl font-heading font-bold text-primary">Nakshatra Hall 2</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      An expansive outdoor celebration lawn framed by lush palms and radiant evening illuminations. Perfect for grand weddings, receptions, and birthday celebrations.
                    </p>

                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-amber-900 text-xs font-semibold flex items-center gap-2">
                      <Sparkles size={16} className="text-secondary shrink-0" />
                      <span>Includes Room 09 (Nakshatra Attached Dressing Suite) in the package.</span>
                    </div>

                    <div className="bg-cream p-4 rounded-xl border-l-4 border-secondary space-y-1.5">
                      <div className="flex justify-between items-center gap-2">
                        <div>
                          <span className="text-[10px] text-secondary uppercase tracking-widest font-bold block">
                            Venue Reservations & Custom Pricing
                          </span>
                          <span className="text-xs font-semibold text-primary block mt-0.5">
                            Please contact the resort directly for Nakshatra Hall 2 bookings
                          </span>
                        </div>
                        <a
                          href="tel:+919489455977"
                          className="shrink-0 inline-flex items-center gap-1.5 bg-primary text-white hover:bg-secondary px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors"
                        >
                          <Phone size={12} /> Call Desk
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-8 pt-0 flex gap-4">
                  <Link to="/contact" className="flex-1 btn-primary text-center py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                    Contact Resort to Book
                  </Link>
                  <Link to="/function-hall" className="btn-outline text-center py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                    View Gallery
                  </Link>
                </div>
              </div>
          </Reveal>
        </div>
      </section>

      {/* ── 5. Wonders Swimming Pool ────────────────────────────────── */}
      <section className="bg-cream py-20 border-t border-b border-gray-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <Reveal direction="left" className="space-y-6">
              <div className="inline-flex items-center gap-2 text-secondary font-bold uppercase tracking-[0.25em] text-xs">
                <Waves size={16} /> Leisure & Recreation
              </div>
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">
                Wonders Swimming Pool
              </h2>
              <p className="text-gray-600 leading-relaxed text-base md:text-lg">
                Immerse yourself in serenity at the <strong>Wonders Swimming Pool</strong>. Featuring crystal-clear temperature-controlled waters, a refreshing mushroom water fountain, and ambient underwater LED illumination, it provides the ultimate refreshing leisure experience.
              </p>

              <div className="p-4 bg-emerald-50 border border-emerald-300/80 rounded-xl flex items-start gap-3.5 text-emerald-950 shadow-xs">
                <Sparkles size={20} className="text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold uppercase tracking-wider block text-emerald-900 text-xs">
                    FREE Pool Access for Room & Hall Bookings
                  </span>
                  <p className="text-emerald-800 leading-relaxed">
                    All guests staying in our <strong>Rooms</strong> or hosting celebrations at <strong>Nakshatra Halls</strong> receive <strong>100% complimentary unlimited swimming pool access</strong> throughout their stay!
                  </p>
                  <div className="pt-2 border-t border-emerald-200/70 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-emerald-950 font-bold">
                    <span>Day Visitors: Age 6+: ₹150/hr</span>
                    <span>·</span>
                    <span>Age 1–5: ₹100/hr</span>
                    <span>·</span>
                    <span>Tax Inclusive</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-1">
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-full">
                  <div className="flex items-baseline justify-between mb-0.5">
                    <span className="font-heading font-bold text-lg text-primary">₹150 <span className="text-xs font-normal text-gray-500">/ hr</span></span>
                    <span className="text-[10px] bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded">Age 6+</span>
                  </div>
                  <span className="text-xs text-gray-500">Day Visitor Standard Rate</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-full">
                  <div className="flex items-baseline justify-between mb-0.5">
                    <span className="font-heading font-bold text-lg text-secondary">₹100 <span className="text-xs font-normal text-gray-500">/ hr</span></span>
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">Age 1–5</span>
                  </div>
                  <span className="text-xs text-gray-500">Kids Hourly Rate</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-full">
                  <span className="font-heading font-bold text-lg text-primary block">Mushroom Fountain</span>
                  <span className="text-xs text-gray-500">Interactive Splash Feature</span>
                </div>
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm h-full">
                  <span className="font-heading font-bold text-lg text-emerald-800 block">100% FREE</span>
                  <span className="text-xs text-gray-500">For Room & Hall Residents</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/pool" className="btn-primary inline-flex items-center gap-2 px-7 py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                  Explore Pool Sessions & Passes <ArrowRight size={16} />
                </Link>
                <Link to="/booking" className="btn-outline inline-flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
                  Book Stay (Free Pool)
                </Link>
              </div>
            </Reveal>

            <Reveal direction="right" className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <img src="/pool1.webp" alt="Wonders Swimming Pool Day View" loading="lazy" className="w-full h-56 object-cover rounded-xl shadow-lg" />
                <img src="/pool3.webp" alt="Wonders Pool Fountain and Deck" loading="lazy" className="w-full h-44 object-cover rounded-xl shadow-lg" />
              </div>
              <div className="space-y-4 pt-6">
                <img src="/pool2.webp" alt="Wonders Pool Deck Ambience" loading="lazy" className="w-full h-44 object-cover rounded-xl shadow-lg" />
                <img src="/pool4.webp" alt="Wonders Pool Illuminated Night Glow" loading="lazy" className="w-full h-56 object-cover rounded-xl shadow-lg" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── 6. The Grand Pavilion & The Gourmet Kitchen ─────────────── */}
      <section className="section-container">
        <Reveal className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs">
            Culinary Splendour
          </span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold text-primary">
            The Grand Pavilion & The Gourmet Kitchen
          </h2>
          <p className="text-gray-600 text-sm md:text-base">
            Honouring royal gastronomic traditions with fresh locally-sourced ingredients, exquisite culinary craft, and majestic poolside views.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <Reveal direction="left">
            <div className="relative overflow-hidden rounded-2xl shadow-2xl">
              <img src="/dining1.webp" alt="The Grand Pavilion Restaurant" loading="lazy" className="w-full h-[400px] object-cover transition-transform duration-700 hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end p-8">
                <div className="text-white">
                  <span className="text-secondary text-xs uppercase tracking-widest font-bold block mb-1">Signature Restaurant</span>
                  <h3 className="text-3xl font-heading font-bold">The Grand Pavilion</h3>
                  <p className="text-gray-200 text-xs mt-1">Multi-cuisine poolside restaurant serving breakfast, lunch, and dinner.</p>
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal direction="right" className="space-y-6">
            <span className="text-secondary font-bold uppercase tracking-widest text-xs flex items-center gap-2">
              <UtensilsCrossed size={16} /> Restaurant Ambiance
            </span>
            <h3 className="text-3xl font-heading font-bold text-primary">Dine in Opulent Elegance</h3>
            <p className="text-gray-600 leading-relaxed text-sm md:text-base">
              <strong>The Grand Pavilion</strong> offers a lavish open-air and covered dining pavilion overlooking the Wonders Swimming Pool. Featuring polished marble flooring, handcrafted rattan chandeliers, lush vertical gardens, and an expansive buffet setup, it transforms every meal into a royal banquet.
            </p>
            <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-secondary" /> 80+ Seating Capacity
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-secondary" /> Poolside Seating
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-secondary" /> Multi-Cuisine Menu
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-secondary" /> Buffet & À La Carte
              </div>
            </div>
            <Link to="/dining" className="btn-primary inline-flex items-center gap-2 px-7 py-3 text-xs font-bold uppercase tracking-wider rounded-lg">
              Explore The Grand Pavilion <ArrowRight size={14} />
            </Link>
          </Reveal>
        </div>

        {/* The Gourmet Kitchen */}
        <Reveal>
          <div className="relative bg-primary text-white rounded-2xl p-8 md:p-12 shadow-2xl overflow-hidden border border-secondary/30">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
              <div className="space-y-5">
                <span className="text-secondary font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                  <ChefHat size={18} /> Dedicated Catering Infrastructure
                </span>
                <h3 className="text-3xl md:text-4xl font-heading font-bold">The Gourmet Kitchen</h3>
                <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                  A state-of-the-art culinary facility powering both daily dining and grand celebrations. Our master culinary team specializes in authentic South Indian feasts, North Indian tandoori specialties, and continental banquets for up to 200 event guests.
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs text-gray-300 pt-2">
                  <div className="flex items-center gap-2"><CheckCircle2 size={14} className="text-secondary" /> Hygienic Stainless Steel Setup</div>
                  <div className="flex items-center gap-2"><CheckCircle2 size={14} className="text-secondary" /> Large Banquet Catering Ready</div>
                  <div className="flex items-center gap-2"><CheckCircle2 size={14} className="text-secondary" /> Customized Event Menus</div>
                  <div className="flex items-center gap-2"><CheckCircle2 size={14} className="text-secondary" /> Fresh Farm Ingredients</div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-xl shadow-lg border border-secondary/30">
                <img src="/dining2.webp" alt="The Gourmet Kitchen & Banquet Dining" loading="lazy" className="w-full h-72 object-cover" />
                <div className="absolute inset-0 bg-black/25" />
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── 7. Resort Gallery Showcase ────────────────────────────── */}
      <section className="bg-cream py-20 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs">
              Visual Tour
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary">
              Resort Gallery
            </h2>
            <p className="text-gray-500 text-sm">
              Browse photos across our Prestige rooms, celebration halls, swimming pool, and dining pavilions.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { src: '/mercury1.webp', alt: 'Room 01 Elite chamber at DK Star Resorts', label: 'Room 01 • Elite Chamber', sub: 'Prestige Rooms' },
              { src: '/venus1.webp', alt: 'Room 02 Signature family room at DK Star Resorts', label: 'Room 02 • Signature Suite', sub: 'Prestige Rooms' },
              { src: '/jupiter1.webp', alt: 'Room 03 Crown master family suite at DK Star Resorts', label: 'Room 03 • Crown Suite', sub: 'Prestige Rooms' },
              { src: '/outdoor1.webp', alt: 'Nakshatra Hall 2 outdoor lawn at DK Star Resorts', label: 'Nakshatra Hall 2 • Open-Air Lawn', sub: '200 Guests' },
              { src: '/indoor1.webp', alt: 'Nakshatra Hall 1 indoor banquet hall at DK Star Resorts', label: 'Nakshatra Hall 1 • AC Banquet', sub: '100 Guests' },
              { src: '/pool4.webp', alt: 'Wonders Pool illuminated at night at DK Star Resorts', label: 'Wonders Pool • Night LED Glow', sub: 'Free for Stay Guests' },
              { src: '/dining1.webp', alt: 'The Grand Pavilion dining restaurant at DK Star Resorts', label: 'The Grand Pavilion Dining', sub: 'Multi-Cuisine' },
              { src: '/nakshatra1.webp', alt: 'Room 09 Nakshatra suite attached to Hall 2', label: 'Room 09 • Nakshatra Bridal Suite', sub: 'Hall 2 Package' },
            ].map((photo) => (
              <Link
                key={photo.src}
                to="/gallery"
                className="group relative overflow-hidden rounded-2xl bg-white shadow-md hover:shadow-xl transition-shadow border border-secondary/20 h-60"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-secondary">
                    {photo.sub}
                  </span>
                  <span className="text-sm font-heading font-bold text-white leading-snug">
                    {photo.label}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link to="/gallery" className="btn-outline inline-flex items-center gap-2 text-xs uppercase tracking-widest px-8 py-3">
              Open Full Gallery <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── 8. Booking & Enquiry CTA ──────────────────────────────── */}
      <section className="bg-primary text-white py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img src="/outdoor1.webp" alt="DK Star Resorts outdoor lawn background" className="w-full h-full object-cover" />
        </div>
        <Reveal className="relative z-20 max-w-4xl mx-auto px-4 text-center space-y-6">
          <span className="text-secondary font-bold uppercase tracking-[0.3em] text-xs block">
            Plan Your Getaway
          </span>
          <h2 className="text-4xl md:text-5xl font-heading font-bold leading-tight">
            Ready for a Stay Beyond Expectations?
          </h2>
          <p className="text-gray-300 text-sm md:text-base max-w-xl mx-auto">
            Whether booking an intimate weekend in our Prestige Collection or planning a grand celebration at Nakshatra Hall, our royal concierge is here to assist you.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link to="/booking" className="btn-primary flex items-center justify-center gap-2 px-9 py-4 text-xs font-bold uppercase tracking-widest shadow-xl">
              <Calendar size={16} /> Book Your Reservation
            </Link>
            <Link to="/contact" className="btn-outline border-white text-white hover:bg-white hover:text-primary flex items-center justify-center gap-2 px-9 py-4 text-xs font-bold uppercase tracking-widest">
              <Mail size={16} /> Contact Concierge
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ── 9. Location & Contact Information ─────────────────────── */}
      <section className="section-container bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Reveal delay={0.05}>
            <div className="p-8 bg-cream rounded-2xl border border-secondary/20 space-y-3 h-full">
              <MapPin className="text-secondary" size={24} />
              <h4 className="font-heading font-bold text-lg text-primary">Estate Location</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                No 202/2, PONNIYAMMAN Kovil Street, KOLLAIMEDU VP MAHAL Backside, Vanjur, Vellore – 632006, Tamil Nadu
              </p>
              <a
                href="https://maps.app.goo.gl/Lu84a8a5iCgT2rEd9?g_st=ac"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-secondary text-xs font-bold uppercase tracking-wider hover:underline pt-2"
              >
                Open in Google Maps →
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="p-8 bg-cream rounded-2xl border border-secondary/20 space-y-3 h-full">
              <Phone className="text-secondary" size={24} />
              <h4 className="font-heading font-bold text-lg text-primary">Telephone Reservations</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                Our front desk concierge is available daily for suite reservations, banquet inquiries, and pool bookings.
              </p>
              <a
                href="tel:+919489455977"
                className="inline-block font-heading font-bold text-primary text-lg hover:text-secondary transition-colors pt-2"
              >
                +91 94894 55977
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="p-8 bg-cream rounded-2xl border border-secondary/20 space-y-3 h-full">
              <Mail className="text-secondary" size={24} />
              <h4 className="font-heading font-bold text-lg text-primary">Electronic Inquiries</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                For event inquiries, custom wedding quotes, or corporate bookings, send your requirements directly.
              </p>
              <a
                href="mailto:dkstarresorts@gmail.com"
                className="inline-block font-heading font-bold text-primary text-base hover:text-secondary transition-colors pt-2"
              >
                dkstarresorts@gmail.com
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;
