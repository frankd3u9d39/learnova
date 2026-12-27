import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import HeroLexi from './HeroLexi.jsx';
import { POSES } from './mascotData.js';

/**
 * Lexi, Learnova's AI lecturer. The artwork is embedded as base64 in mascotData.js.
 * mood: happy | cheer | think | oops | wow | wink | point, or hero for the walking Lexi.
 * Changing the mood cross-fades to the new pose. The idle motion depends on the mood.
 */
const IDLE = {
  cheer: { y: [0, -12, 0], rotate: [0, -2, 0], transition: { duration: 1.3, repeat: Infinity, ease: 'easeInOut' } },
  think: { rotate: [0, -3, 0, 2, 0], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
  oops: { y: [0, 3, 0], transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' } },
  default: { y: [0, -6, 0], transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } },
};

export default function Mascot({ mood = 'happy', size = 120, className = '', label }) {
  const reduce = useReducedMotion();
  const pose = POSES[mood] || POSES.happy;
  const height = Math.round(size * 1.25);
  const width = Math.round(size * 1.05); // fixed box, so changing pose never shifts the layout

  return (
    <motion.div
      className={`mascot ${mood} ${className}`}
      style={{ width, height }}
      role="img"
      aria-label={label || `Lexi looks ${mood}`}
      initial={reduce ? false : { opacity: 0, scale: 0.7, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 16 }}
      whileHover={reduce ? undefined : { scale: 1.06, rotate: 3 }}
    >
      {mood === 'hero' ? <HeroLexi /> : <motion.div className="mascot-idle" animate={reduce ? undefined : IDLE[mood] || IDLE.default}>
        <AnimatePresence initial={false}>
          <motion.img
            key={mood}
            src={pose.src}
            width={pose.w}
            height={pose.h}
            alt=""
            draggable="false"
            initial={reduce ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.28 }}
          />
        </AnimatePresence>
      </motion.div>}
    </motion.div>
  );
}
