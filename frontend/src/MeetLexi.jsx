import { AnimatePresence, motion } from 'framer-motion';
import Mascot from './Mascot.jsx';

export const STEPS = [
  { mood: 'happy', title: 'Say hello to Lexi', text: 'Your AI lecturer. Upload the notes you are studying and Lexi gets to work.' },
  { mood: 'think', title: 'Lexi thinks it through', text: 'Your material is broken into topics, definitions, formulas and examples.' },
  { mood: 'point', title: 'Lexi explains', text: 'Simple language, step by step, pointing to the slide or page it came from.' },
  { mood: 'cheer', title: 'Lexi cheers you on', text: 'Take a knowledge check, see why each answer is right, and try again.' },
];

/** Scroll-driven on large screens (pinned by GSAP); the step buttons work everywhere. */
export default function MeetLexi({ step, onStep }) {
  const s = STEPS[step];
  return (
    <section className="meet" data-lexi="hide" aria-label="Meet Lexi">
      <div className="wrap meet-grid">
        <div>
          <h2>Meet your lecturer.</h2>
          <ol className="meet-steps">
            {STEPS.map((x, i) => (
              <li key={x.title}>
                <button type="button" aria-current={i === step ? 'step' : undefined} className={i === step ? 'on' : ''} onClick={() => onStep(i)}>
                  <span>{i + 1}</span> {x.title}
                </button>
              </li>
            ))}
          </ol>
          <AnimatePresence mode="wait">
            <motion.p key={step} className="meet-text" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.22 }}>
              {s.text}
            </motion.p>
          </AnimatePresence>
          <div className="meet-progress" aria-hidden><i /></div>
        </div>
        <div className="meet-stage">
          <motion.div className="meet-ring" aria-hidden animate={{ rotate: step * 90 }} transition={{ type: 'spring', stiffness: 80, damping: 14 }} />
          <Mascot mood={s.mood} size={300} />
        </div>
      </div>
    </section>
  );
}
