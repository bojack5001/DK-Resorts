import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Maximize2 } from 'lucide-react';

export default function Photo3DCarousel({
  items = [],
  onSelectItem,
  autoPlay = true,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(!autoPlay);
  const [radius, setRadius] = useState(420);
  const pointerStart = useRef(null);

  const count = items.length;

  useEffect(() => {
    const updateRadius = () => {
      if (window.innerWidth < 640) setRadius(210);
      else if (window.innerWidth < 1024) setRadius(320);
      else setRadius(430);
    };
    updateRadius();
    window.addEventListener('resize', updateRadius);
    return () => window.removeEventListener('resize', updateRadius);
  }, []);

  useEffect(() => {
    if (isPaused || count <= 1) return;
    const id = setInterval(() => {
      setActiveIdx((i) => i + 1);
    }, 3200);
    return () => clearInterval(id);
  }, [isPaused, count]);

  if (count === 0) return null;

  const angleStep = 360 / Math.max(count, 1);
  const currentMod = ((activeIdx % count) + count) % count;
  const activeItem = items[currentMod];

  const handlePointerDown = (e) => {
    pointerStart.current = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (pointerStart.current === null) return;
    const dx = e.clientX - pointerStart.current;
    pointerStart.current = null;
    if (Math.abs(dx) > 40) {
      setActiveIdx((i) => i + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <div
      className="relative py-8 select-none overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {/* 3D Cylinder Stage */}
      <div
        className="relative h-[300px] sm:h-[360px] flex items-center justify-center mx-auto"
        style={{ perspective: '1400px' }}
      >
        <div
          className="relative w-[220px] sm:w-[300px] h-[240px] sm:h-[290px] transition-transform duration-700 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `translateZ(-${radius}px) rotateY(${-activeIdx * angleStep}deg)`,
          }}
        >
          {items.map((item, idx) => {
            const panelAngle = idx * angleStep;
            const isFront = idx === currentMod;
            return (
              <div
                key={`${item.src}-${idx}`}
                onClick={() => {
                  if (isFront && onSelectItem) {
                    onSelectItem(idx, item);
                  } else {
                    const diff = idx - currentMod;
                    setActiveIdx((a) => a + diff);
                  }
                }}
                style={{
                  transform: `rotateY(${panelAngle}deg) translateZ(${radius}px)`,
                  backfaceVisibility: 'hidden',
                }}
                className={`absolute inset-0 rounded-2xl overflow-hidden cursor-pointer transition-all duration-500 border-2 ${
                  isFront
                    ? 'border-secondary shadow-[0_25px_60px_-10px_rgba(197,160,89,0.55)] scale-105'
                    : 'border-white/25 opacity-80 hover:opacity-100 shadow-xl'
                }`}
              >
                <img
                  src={item.src}
                  alt={item.label}
                  loading="lazy"
                  draggable={false}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/15" />
                <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-widest text-secondary font-bold block">
                      {item.sub || 'DK Star Resorts'}
                    </span>
                    <p className="text-xs sm:text-sm font-heading font-bold truncate">{item.label}</p>
                  </div>
                  {isFront && onSelectItem && (
                    <span className="bg-secondary text-primary p-1.5 rounded-lg shrink-0 shadow">
                      <Maximize2 size={13} />
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Carousel Controls Bar */}
      <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => setActiveIdx((i) => i - 1)}
          aria-label="Previous 3D slide"
          className="p-2.5 rounded-full bg-white border border-secondary/30 text-primary hover:bg-secondary hover:text-primary transition-all shadow-sm cursor-pointer"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="bg-white/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-secondary/30 text-xs font-bold text-primary shadow-sm min-w-[180px] text-center">
          <span className="text-secondary mr-1.5">{currentMod + 1}/{count}</span>
          <span>{activeItem?.label}</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveIdx((i) => i + 1)}
          aria-label="Next 3D slide"
          className="p-2.5 rounded-full bg-white border border-secondary/30 text-primary hover:bg-secondary hover:text-primary transition-all shadow-sm cursor-pointer"
        >
          <ChevronRight size={18} />
        </button>

        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? 'Play 3D orbit' : 'Pause 3D orbit'}
          className="p-2.5 rounded-full bg-primary text-secondary hover:bg-secondary hover:text-primary transition-all shadow-sm cursor-pointer"
        >
          {isPaused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
    </div>
  );
}
