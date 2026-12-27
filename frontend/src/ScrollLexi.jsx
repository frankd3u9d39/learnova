import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';
import gsap from 'gsap';
import { useLocation } from 'react-router-dom';
import LexiRig from './LexiRig.jsx';

const SLEEP_AFTER = 9000;

/** What she says on pages without marked sections. She stays on the right there, clear of the sidebar and the chat box. */
const PAGE_LINES = [
  [/^\/app$/, 'welcome back!'], [/^\/app\/materials$/, 'your notes live here'], [/^\/app\/materials\//, 'pick a topic'],
  [/^\/app\/topics\//, 'take your time'], [/^\/app\/notes/, 'good notes!'], [/^\/app\/planner/, 'little and often'],
  [/^\/app\/progress/, 'look how far you’ve come'], [/^\/register/, 'nice to meet you'],
];

/**
 * Lexi as a scroll companion.
 * - On the landing page she pops in after the hero. Sections are marked data-lexi="left|right|hide" and data-say="...":
 *   the side is where she comes to rest, the text is what she says there.
 * - While you scroll she walks along the bottom of the screen, turning round at the edges. When you stop, she walks on to
 *   her resting side and turns to face you. She never steps on the spot: the steps keep time with the distance she covers.
 * - A fast scroll startles her. When nothing happens for a while she falls asleep, and scrolling wakes her.
 * GSAP moves her around and drives the joints; Framer Motion handles scroll speed and the speech bubble.
 */
export default function ScrollLexi() {
  const reduce = useReducedMotion();
  const { pathname } = useLocation();
  const runner = useRef(null);
  const pop = useRef(null);
  const rig = useRef(null);
  const st = useRef({ side: 'right', shown: false, key: '', asleep: false, mode: 'still', dir: -1, x: 0, speed: 0, min: 0, max: 0, lastMove: Date.now(), lastY: 0, lastStartle: 0, stop: 0 });
  const [say, setSay] = useState(null);
  const [side, setSide] = useState('right');
  const bubble = useRef(0);

  const { scrollY } = useScroll();

  const speak = useCallback((text, ms = 2800) => {
    clearTimeout(bubble.current);
    const s = st.current;
    setSide(s.x > (s.min + s.max) / 2 ? 'right' : 'left');
    setSay(text);
    bubble.current = setTimeout(() => setSay(null), ms);
  }, []);

  // where she stands, in px from the left edge; steps around the chalk button if it is on the same side
  const spot = useCallback((s) => {
    const el = runner.current;
    const vw = document.documentElement.clientWidth;
    const chalk = document.querySelector('.chalk-bar')?.getBoundingClientRect();
    const compact = chalk && chalk.width < vw * 0.4;
    const gap = 8;
    if (s === 'left') return compact && chalk.left < vw / 2 ? chalk.right + gap : gap;
    return (compact && chalk.left > vw / 2 ? chalk.left : vw) - el.offsetWidth - gap;
  }, []);

  const show = useCallback((on) => {
    const s = st.current;
    if (s.shown === on) return;
    s.shown = on;
    gsap.to(pop.current, { scale: on ? 1 : 0, opacity: on ? 1 : 0, duration: on ? 0.8 : 0.35, ease: on ? 'elastic.out(1, 0.5)' : 'power3.in', overwrite: true });
    if (on) gsap.delayedCall(0.2, () => rig.current?.land()); else setSay(null);
  }, []);

  // how far she may walk: the whole width on the landing page, the right half inside the app (clear of the menu)
  const measure = useCallback(() => {
    const s = st.current;
    s.max = spot('right');
    s.min = document.querySelector('[data-lexi]') || window.innerWidth <= 600 ? spot('left') : Math.min(s.max, window.innerWidth * 0.5);
  }, [spot]);

  const stand = useCallback((atSide) => {
    const s = st.current;
    s.mode = 'still'; s.speed = 0;
    if (atSide) { s.side = atSide; measure(); s.x = atSide === 'left' ? s.min : s.max; gsap.set(runner.current, { x: s.x }); }
    runner.current.dataset.walking = '0';
    rig.current?.walk(false);
  }, [measure]);

  const go = useCallback((mode, dir) => {
    const s = st.current;
    if (s.mode === 'still') measure();
    s.mode = mode; s.dir = dir;
    runner.current.dataset.walking = '1';
    rig.current?.walk(true, dir);
  }, [measure]);

  // every frame: cover ground, and keep the steps in time with it
  useEffect(() => {
    if (reduce) return undefined;
    const tick = (_, ms) => {
      const s = st.current;
      if (s.mode === 'still' || !runner.current) return;
      const dt = Math.min(ms, 50) / 1000;
      const size = runner.current.offsetHeight / 170;
      const want = (s.mode === 'scroll' ? gsap.utils.clamp(130, 230, 130 + Math.abs(scrollY.getVelocity()) / 15) : 175) * size;
      s.speed += (want - s.speed) * Math.min(1, dt * 5);
      s.x += s.dir * s.speed * dt;
      rig.current?.pace(gsap.utils.clamp(0.9, 2.5, s.speed / (68 * size)));
      if (s.x <= s.min || s.x >= s.max) {
        const edge = s.x <= s.min ? 'left' : 'right';
        s.x = edge === 'left' ? s.min : s.max;
        if (s.mode === 'scroll' && s.max - s.min > 60) go('scroll', edge === 'left' ? 1 : -1); else stand(edge);
        setSide(edge);
      }
      gsap.set(runner.current, { x: s.x });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [reduce, go, stand, scrollY]);

  // which section is in the middle of the screen
  const locate = useCallback(() => {
    const s = st.current;
    const marks = [...document.querySelectorAll('[data-lexi]')];
    if (!marks.length) return;
    const mid = window.innerHeight / 2;
    const at = marks.find((m) => { const r = m.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (!at || at.dataset.key === s.key) return;
    s.key = at.dataset.key || (at.dataset.key = String(marks.indexOf(at) + 1));
    if (at.dataset.lexi === 'hide') { show(false); return; }
    s.side = at.dataset.lexi;
    if (!s.shown) { stand(s.side); show(true); } // coming back: appear at the resting side
    if (at.dataset.say) speak(at.dataset.say);
  }, [show, speak, stand]);

  // new page: start again from the right-hand corner
  useEffect(() => {
    if (reduce) return undefined;
    const s = st.current;
    s.key = ''; s.lastY = window.scrollY; s.lastMove = Date.now(); s.side = 'right';
    clearTimeout(s.stop);
    stand('right');
    let alive = true;
    const place = () => { if (!alive || !runner.current) return; if (s.mode === 'still') stand(s.side); else measure(); };
    const start = setTimeout(() => {
      if (!alive) return;
      place();
      if (document.querySelector('[data-lexi]')) { locate(); return; }
      show(true);
      const line = PAGE_LINES.find(([re]) => re.test(pathname));
      if (line) speak(line[1]);
    }, 450);
    window.addEventListener('resize', place);
    return () => { alive = false; clearTimeout(start); window.removeEventListener('resize', place); };
  }, [pathname, reduce, locate, show, speak, stand, measure]);

  const wake = useCallback(() => {
    const s = st.current;
    s.lastMove = Date.now();
    if (!s.asleep) return false;
    s.asleep = false;
    setSay(null);
    rig.current?.sleep(false);
    return true;
  }, []);

  const velocity = useSpring(useVelocity(scrollY), { stiffness: 220, damping: 30 });
  const tilt = useTransform(velocity, [-3000, 0, 3000], [4, 0, -4], { clamp: true });

  useMotionValueEvent(scrollY, 'change', (y) => {
    const s = st.current;
    const delta = y - s.lastY;
    s.lastY = y;
    if (reduce || Math.abs(delta) < 1) return;
    if (wake()) rig.current?.startle();
    locate();
    if (s.shown) {
      if (s.mode !== 'scroll') { // set off away from the nearer edge, or carry on the way she was going
        measure();
        go('scroll', s.mode === 'home' ? s.dir : s.x > (s.min + s.max) / 2 ? -1 : 1);
      }
      clearTimeout(s.stop);
      s.stop = setTimeout(() => { if (st.current.mode === 'scroll') go('home', st.current.side === 'left' ? -1 : 1); }, 800);
    }
    const now = Date.now();
    if (Math.abs(scrollY.getVelocity()) > 3500 && now - s.lastStartle > 1600) { s.lastStartle = now; rig.current?.startle(); }
  });

  useEffect(() => {
    if (reduce) return undefined;
    window.addEventListener('pointermove', wake, { passive: true });
    const t = setInterval(() => {
      const s = st.current;
      if (!s.asleep && s.shown && s.mode === 'still' && Date.now() - s.lastMove > SLEEP_AFTER) {
        s.asleep = true;
        rig.current?.sleep(true);
        speak('zzz… scroll to wake me', 4000);
      }
    }, 1000);
    return () => { window.removeEventListener('pointermove', wake); clearInterval(t); clearTimeout(bubble.current); clearTimeout(st.current.stop); };
  }, [reduce, speak, wake]);

  if (reduce) return null;

  const poke = () => {
    wake();
    rig.current?.wiggle();
    rig.current?.hop(1);
    speak(['hey, that tickles!', 'back to studying!', 'ask me anything'][Math.floor(Math.random() * 3)]);
  };

  return (
    <div className="scroll-lexi" ref={runner}>
      <div className="scroll-lexi-pop" ref={pop}>
        <AnimatePresence>
          {say && (
            <motion.span key={say} role="presentation" className={`lexi-say ${side}`} initial={{ opacity: 0, y: 8, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 380, damping: 20 }}>
              {say}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.div className="scroll-lexi-tilt" style={{ rotate: tilt }}>
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={poke}><LexiRig ref={rig} /></button>
        </motion.div>
      </div>
    </div>
  );
}
