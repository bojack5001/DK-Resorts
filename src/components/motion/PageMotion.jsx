import { motion } from 'framer-motion';

/**
 * Simple 2D Scroll-Reveal Wrapper
 * Smoothly fades and slides content into view without any 3D perspective or rotation.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  direction = 'up', // 'up' | 'down' | 'left' | 'right' | 'none'
  duration = 0.5,
  immediate = false,
}) {
  const initialOffsets = {
    up: { opacity: 0, y: 20 },
    down: { opacity: 0, y: -20 },
    left: { opacity: 0, x: -24 },
    right: { opacity: 0, x: 24 },
    none: { opacity: 0 },
  };

  const targetState = { opacity: 1, x: 0, y: 0 };

  return (
    <motion.div
      initial={initialOffsets[direction] || initialOffsets.up}
      animate={immediate ? targetState : undefined}
      whileInView={immediate ? undefined : targetState}
      viewport={immediate ? undefined : { once: true, amount: 0.05 }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth 2D Page Transition for route changes.
 */
export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0.88, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
