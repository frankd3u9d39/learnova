import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const FROM = { up: { y: 48 }, left: { x: -60 }, right: { x: 60 }, pop: { scale: 0.85, rotate: -2 }, fade: {} };

/**
 * All GSAP animation for the landing page, scoped to `scope` and cleaned up on unmount.
 * Nothing here runs when the visitor asks for reduced motion.
 */
export function useLandingAnimations(scope, { enabled, onStep }) {
  useGSAP(() => {
    if (!enabled) return;
    const mm = gsap.matchMedia();

    // Fonts, images and the chat change the page height after triggers are measured: measure again.
    let timer;
    let lastHeight = 0;
    const observer = new ResizeObserver(([entry]) => {
      const h = Math.round(entry.contentRect.height);
      if (Math.abs(h - lastHeight) < 2) return;
      lastHeight = h;
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    observer.observe(scope.current);

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // hero entrance
      gsap.timeline({ defaults: { ease: 'back.out(1.6)' } })
        .from('.hero-panel', { y: 40, opacity: 0, duration: 0.6, ease: 'power3.out' })
        .from('.hero-panel .w', { yPercent: 70, opacity: 0, rotate: 6, stagger: 0.07, duration: 0.6 }, '-=0.25')
        .from('.hero-in', { y: 24, opacity: 0, stagger: 0.09, duration: 0.45, ease: 'power2.out' }, '-=0.35')
        .from('.hero-art .float', { scale: 0, opacity: 0, stagger: 0.12, duration: 0.5 }, '-=0.4');

      // idle bobbing of the labels
      gsap.utils.toArray('.hero-art .float').forEach((el, i) => gsap.to(el, { y: -12, duration: 1.8 + i * 0.3, yoyo: true, repeat: -1, ease: 'sine.inOut' }));

      // marquee that speeds up with the scroll velocity
      const marquee = gsap.to('.marquee div', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      ScrollTrigger.create({
        onUpdate: (self) => {
          const boost = gsap.utils.clamp(1, 6, Math.abs(self.getVelocity()) / 250);
          gsap.timeline({ overwrite: true }).to(marquee, { timeScale: boost, duration: 0.2 }).to(marquee, { timeScale: 1, duration: 0.8 });
        },
      });

      // reveal on scroll, staggered for elements that arrive together
      const items = gsap.utils.toArray('[data-reveal]');
      items.forEach((el) => gsap.set(el, { opacity: 0, ...FROM[el.dataset.reveal || 'up'] || FROM.up }));
      ScrollTrigger.batch(items, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, {
          opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, duration: 0.8, stagger: 0.1, ease: 'back.out(1.3)', overwrite: true,
          clearProps: 'opacity,transform,translate,rotate,scale',
        }),
      });

      // the giant wordmark in the footer rises letter by letter
      gsap.from('.footer-big span', { yPercent: 100, opacity: 0, stagger: 0.06, ease: 'back.out(2)', scrollTrigger: { trigger: '.footer-big', start: 'top 95%' } });
    });

    // hero parallax only where Lexi sits beside the text; on phones it would slide into the copy
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 901px)', () => {
      gsap.utils.toArray('.hero-art .float').forEach((el, i) => gsap.to(el, { yPercent: [-220, 180, -140][i] || 100, ease: 'none', scrollTrigger: { trigger: '.hero-panel', start: 'top top', end: 'bottom top', scrub: true } }));
      gsap.timeline({ scrollTrigger: { trigger: '.hero-panel', start: 'top top', end: 'bottom top', scrub: 0.6 } })
        .to('.hero-art', { y: 90, ease: 'none' }, 0)
        .to('.hero-art .blob', { rotate: 40, scale: 1.12, ease: 'none' }, 0)
        .to('.hero-panel', { backgroundPositionY: -120, ease: 'none' }, 0);
    });

    // "Meet Lexi": on large screens the section is pinned and scrolling changes the pose
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px) and (min-height: 600px)', () => {
      ScrollTrigger.create({
        trigger: '.meet',
        start: 'top top',
        end: '+=1600',
        pin: true,
        scrub: true,
        onUpdate: (self) => onStep(Math.min(3, Math.floor(self.progress * 4))),
      });
      gsap.fromTo('.meet-progress i', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.meet', start: 'top top', end: '+=1600', scrub: true } });
    });

    return () => { observer.disconnect(); clearTimeout(timer); };
  }, { scope, dependencies: [enabled] });
}
