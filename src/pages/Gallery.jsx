import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Sparkles, Maximize2, Box, LayoutGrid } from 'lucide-react';
import { useResort } from '../context/ResortContext';
import Royal3DCanvas from '../components/motion/Royal3DCanvas';
import Tilt3DCard from '../components/motion/Tilt3DCard';
import { Reveal3D } from '../components/motion/Reveal3D';
import Photo3DCarousel from '../components/motion/Photo3DCarousel';

const Gallery = () => {
  const { gallery } = useResort();
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'grid'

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
      {/* 3D Gallery Hero */}
      <section className="relative bg-primary text-white py-20 text-center overflow-hidden mb-14">
        <div className="absolute inset-0 opacity-20">
          <img src="/outdoor1.webp" alt="Resort Gallery Backdrop" className="w-full h-full object-cover" />
        </div>
        <Royal3DCanvas variant="hero" className="absolute inset-0 z-10 opacity-80" />
        <div className="relative z-20 max-w-4xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/20 border border-secondary/40 text-secondary font-bold uppercase tracking-[0.3em] text-xs mb-4 backdrop-blur-md"
          >
            <Sparkles size={14} /> Royal Visual Tour
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20, rotateX: 14 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.7 }}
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
            No memories uploaded to the visual journey yet.
          </div>
        ) : (
          <div className="space-y-10">
            {/* 3D Orbit vs Masonry Grid View Switch */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-secondary/25 shadow-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-secondary">Interactive Gallery Mode</p>
                <p className="text-sm font-heading font-bold text-primary">
                  {viewMode === '3d' ? '3D Spatial Photo Ring — Drag or Spin Any Photo' : '3D Tilt Masonry Grid — Click Any Photo to Inspect'}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    viewMode === '3d' ? 'bg-primary text-secondary shadow-md' : 'bg-cream text-gray-600 hover:text-primary'
                  }`}
                >
                  <Box size={14} /> 3D Spatial Ring
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    viewMode === 'grid' ? 'bg-primary text-secondary shadow-md' : 'bg-cream text-gray-600 hover:text-primary'
                  }`}
                >
                  <LayoutGrid size={14} /> 3D Tilt Grid
                </button>
              </div>
            </div>

            {viewMode === '3d' && (
              <Photo3DCarousel
                items={normalized}
                onSelectItem={(idx) => setLightboxIdx(idx)}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {normalized.map((item, index) => (
                <Reveal3D key={item.id} delay={(index % 3) * 0.08}>
                  <Tilt3DCard intensity={8} className="rounded-2xl">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setLightboxIdx(index)}
                      onKeyDown={(e) => e.key === 'Enter' && setLightboxIdx(index)}
                      className="group relative overflow-hidden h-80 shadow-lg rounded-2xl border border-secondary/20 cursor-pointer bg-white"
                    >
                      <img
                        src={item.src}
                        alt={item.label}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A1410]/80 via-[#1A1410]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-2">
                        <span className="p-3 rounded-full bg-secondary/90 text-primary shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-300">
                          <Maximize2 size={18} />
                        </span>
                        <span className="text-white font-bold uppercase tracking-widest text-xs drop-shadow">
                          View Fullscreen
                        </span>
                      </div>
                    </div>
                  </Tilt3DCard>
                </Reveal3D>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Interactive 3D Lightbox Modal */}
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
              initial={{ opacity: 0, scale: 0.9, rotateX: 8 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', damping: 24, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              style={{ transformPerspective: 1200 }}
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
