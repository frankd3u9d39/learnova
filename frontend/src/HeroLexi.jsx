import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import LexiRig from './LexiRig.jsx';

/** The big Lexi in the hero: she strolls from side to side of her stage, stopping to face you between walks. */
export default function HeroLexi() {
  const box = useRef(null);
  const rig = useRef(null);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const el = box.current;
    const stage = el.closest('.hero-art') || el.parentElement;
    let side = 1;
    let visible = true;
    let next;
    const stroll = () => {
      if (!visible) { next = gsap.delayedCall(1, stroll); return; }
      const figure = el.offsetHeight * 0.52; // how wide she is drawn
      const reach = Math.max(0, (stage.offsetWidth - figure) / 2 - 6);
      side = -side;
      const x = side * reach * (side > 0 ? 0.75 : 0.9); // the sticky note is on the right
      const speed = el.offsetHeight * 0.36;
      rig.current?.pace(1.05);
      rig.current?.walk(true, side);
      gsap.to(el, { x, duration: Math.abs(x - gsap.getProperty(el, 'x')) / speed, ease: 'none', delay: 0.12, onComplete: () => { rig.current?.walk(false); next = gsap.delayedCall(2.6, stroll); } });
    };
    next = gsap.delayedCall(2.2, stroll);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(stage);
    return () => { io.disconnect(); next?.kill(); };
  }, { scope: box });

  return <div className="mascot-rig" ref={box}><LexiRig ref={rig} /></div>;
}
