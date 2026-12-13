import { motion } from 'framer-motion';

/**
 * 3D Scroll-Reveal Wrapper
 * Gently tilts into view along the X-axis with depth and royal ease.
 */
export function Reveal3D({
  children,
  className = '',
  delay = 0,
  direction = 'up', // 'up' | 'down' | 'left' | 'right' | 'zoom'
  duration = 0.55,
  immediate = false,
}) {
  const initialOffsets = {
    up: { opacity: 0.05, y: 24, rotateX: 6, scale: 0.98 },
    down: { opacity: 0.05, y: -24, rotateX: -6, scale: 0.98 },
    left: { opacity: 0.05, x: -28, rotateY: -6, scale: 0.98 },
    right: { opacity: 0.05, x: 28, rotateY: 6, scale: 0.98 },
    zoom: { opacity: 0.05, scale: 0.94, rotateX: 4 },
  };

  const targetState = { opacity: 1, x: 0, y: 0, rotateX: 0, rotateY: 0, scale: 1 };

  return (
    <motion.div
      initial={initialOffsets[direction] || initialOffsets.up}
      animate={immediate ? targetState : undefined}
      whileInView={immediate ? undefined : targetState}
      viewport={immediate ? undefined : { once: true, amount: 0.01 }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ transformPerspective: 1100 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth Page Transition Entrance for route changes (non-blocking).
 */
export function PageTransition3D({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0.85, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
