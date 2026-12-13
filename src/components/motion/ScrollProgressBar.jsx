import { motion, useScroll, useSpring } from 'framer-motion';

/**
 * Liquid royal-gold scroll progress indicator fixed at the top of the viewport.
 */
export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#8C6D2E] via-[#F2D58C] to-[#C5A059] origin-left z-[60] pointer-events-none shadow-[0_0_10px_rgba(197,160,89,0.65)]"
    />
  );
}
