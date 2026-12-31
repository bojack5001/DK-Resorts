import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Sparkles, Maximize2 } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import { Reveal } from '../components/motion/PageMotion';

const Gallery = () => {
  const { gallery } = useResort();
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const normalized = gallery.map((item, idx) => ({
    id: item.id || idx,
    src: item.url.replace('.png', '.webp'),
    label: item.caption || `DK Star Resorts View #${idx + 1}`,
  }));

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % normalized.length);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + normalized.length) % normalized.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, normalized.length]);

  return (
    <div className="pt-20 pb-20 bg-cream min-h-screen">
      {/* Gallery Hero */}
      <section className="relative bg-primary text-white py-20 text-center overflow-hidden mb-14">
        <div className="absolute inset-0 opacity-20">
          <img src="/outdoor1.webp" alt="DK Star Resorts outdoor celebration lawn backdrop" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-20 max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-4 backdrop-blur-md"
          >
            <Sparkles size={14} /> Royal Visual Tour
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-6xl font-heading font-bold mb-3"
          >
            Visual Journey
          </motion.h1>
          <p className="text-gold-gradient font-bold uppercase tracking-[0.3em] text-xs sm:text-sm">
            A Glimpse into DK STAR RESORTS
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {normalized.length === 0 ? (
          <div className="text-center py-20 text-gray-500 font-medium bg-white rounded-2xl border border-secondary/20 shadow-sm">
            No photos uploaded to the gallery yet.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-white px-5 py-4 rounded-2xl border border-secondary/25 shadow-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-secondary">Photo Gallery</p>
                <p className="text-sm font-heading font-bold text-primary">
                  Click any photo to view fullscreen
                </p>
              </div>
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                {normalized.length} Photos
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {normalized.map((item, index) => (
                <Reveal key={item.id} delay={(index % 3) * 0.06}>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(index)}
                    aria-label={`Open ${item.label} fullscreen`}
                    className="group relative w-full overflow-hidden h-72 sm:h-80 shadow-md hover:shadow-xl transition-shadow rounded-2xl border border-secondary/20 cursor-pointer bg-white block text-left"
                  >
                    <img
                      src={item.src}
                      alt={item.label}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1A1410]/80 via-[#1A1410]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-2">
                      <span className="p-3 rounded-full bg-secondary/90 text-primary shadow-xl">
                        <Maximize2 size={18} />
                      </span>
                      <span className="text-white font-bold uppercase tracking-widest text-xs drop-shadow">
                        View Fullscreen
                      </span>
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxIdx !== null && normalized[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close Lightbox"
              className="absolute top-6 right-6 p-2.5 rounded-full bg-white/10 hover:bg-secondary text-white hover:text-primary transition-colors cursor-pointer z-20"
            >
              <X size={22} />
            </button>

            {normalized.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((i) => (i - 1 + normalized.length) % normalized.length);
                  }}
                  aria-label="Previous Image"
                  className="absolute left-4 sm:left-8 p-3 rounded-full bg-white/10 hover:bg-secondary text-white hover:text-primary transition-colors cursor-pointer z-20"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((i) => (i + 1) % normalized.length);
                  }}
                  aria-label="Next Image"
                  className="absolute right-4 sm:right-8 p-3 rounded-full bg-white/10 hover:bg-secondary text-white hover:text-primary transition-colors cursor-pointer z-20"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            <motion.div
              key={normalized[lightboxIdx].src}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-5xl w-full max-h-[85vh] flex flex-col items-center"
            >
              <img
                src={normalized[lightboxIdx].src}
                alt={normalized[lightboxIdx].label}
                className="max-h-[76vh] w-auto object-contain rounded-2xl shadow-2xl border border-secondary/35"
              />
              <div className="mt-4 flex items-center gap-3 text-xs text-gray-300 uppercase tracking-widest font-bold">
                <span className="text-secondary">
                  {lightboxIdx + 1} / {normalized.length}
                </span>
                <span>·</span>
                <span>{normalized[lightboxIdx].label}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Gallery;
