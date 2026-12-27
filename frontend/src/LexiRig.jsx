import { forwardRef, useId, useImperativeHandle, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { RIG } from './lexiRigData.js'; // base64 layers
import { J, walkPose } from './lexiWalk.js';

gsap.registerPlugin(useGSAP);

const SIDE = 2.87; // side-view artwork -> front-view units

/**
 * Lexi as a jointed character (GSAP). She stands facing you with her arms hanging down; to walk she turns side-on
 * and moves like a person: hips, knees, ankles, shoulders and elbows all bend (see lexiWalk.js).
 * On her own she breathes, blinks and looks towards the pointer.
 * Through the ref a parent can call: walk(on, face), pace(strides per second), hop(height), land(), startle(),
 * sleep(on), nod(), wiggle(). face is 1 for right, -1 for left.
 */
const LexiRig = forwardRef(function LexiRig({ className = '', follow = true }, ref) {
  const root = useRef(null);
  const api = useRef({});
  const id = useId().replace(/[^a-z0-9]/gi, '');

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const [figure] = q('.r-figure'), [facingBox] = q('.r-turn'), [upper] = q('.r-upper'), [head] = q('.r-head');
    const [front] = q('.r-front'), [side] = q('.r-side'), [facing] = q('.r-facing'), [lookAt] = q('.r-look');
    const arms = q('.r-arm');
    const irises = q('.r-iris'), lids = q('.r-lid'), lashes = q('.r-lash');

    // joints
    gsap.set(upper, { svgOrigin: '395 1175' });
    gsap.set([head, lookAt], { svgOrigin: '340 580' });
    gsap.set([figure, facingBox], { svgOrigin: '320 1175' });
    gsap.set(irises, { transformOrigin: '50% 50%' });
    gsap.set(lids, { yPercent: -102 });
    gsap.set(lashes, { opacity: 0 });
    gsap.set(arms[0], { svgOrigin: '306 634' });
    gsap.set(arms[1], { svgOrigin: '430 640' });
    gsap.set(side, { autoAlpha: 0 });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      api.current = {};
      return undefined;
    }

    let asleep = false;
    let walking = false;

    // breathing, and a slow sway of the head
    const breathe = gsap.to(upper, { scaleY: 1.018, scaleX: 0.994, duration: 1.5, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    const sway = gsap.fromTo(head, { rotate: -2.2 }, { rotate: 2.2, duration: 2.6, yoyo: true, repeat: -1, ease: 'sine.inOut' });

    const armSway = gsap.fromTo(arms, { rotate: (i) => (i ? 0.6 : -0.6) }, { rotate: (i) => (i ? -1.8 : 1.8), duration: 1.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });

    // blinking
    const close = (d = 0.08) => { gsap.to(lids, { yPercent: 0, duration: d, ease: 'power2.in', overwrite: true }); gsap.to(lashes, { opacity: 1, duration: 0.05, delay: d, overwrite: true }); };
    const open = (d = 0.13) => { gsap.to(lashes, { opacity: 0, duration: 0.04, overwrite: true }); gsap.to(lids, { yPercent: -102, duration: d, ease: 'power2.out', overwrite: true }); };
    let blinkCall;
    const blink = () => {
      if (!asleep) { close(); gsap.delayedCall(0.15, () => !asleep && open()); }
      blinkCall = gsap.delayedCall(gsap.utils.random(2, 5), blink);
    };
    blinkCall = gsap.delayedCall(1.6, blink);

    // gaze: irises move, and the head turns a little
    const irisX = gsap.quickTo(irises, 'x', { duration: 0.35, ease: 'power3' });
    const irisY = gsap.quickTo(irises, 'y', { duration: 0.35, ease: 'power3' });
    const turn = gsap.quickTo(lookAt, 'rotation', { duration: 0.6, ease: 'power3' });
    const onPointer = (e) => {
      if (asleep) return;
      const r = root.current.getBoundingClientRect();
      const dx = gsap.utils.clamp(-1, 1, ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 2.4);
      const dy = gsap.utils.clamp(-1, 1, ((e.clientY - (r.top + r.height * 0.25)) / window.innerHeight) * 2.4);
      irisX(dx * 17); irisY(dy * 13); turn(dx * 5);
    };
    if (follow) window.addEventListener('pointermove', onPointer, { passive: true });

    // walking: the stride position moves on every frame and each joint is set from it
    const part = Object.fromEntries(['torso', 'hips', 'sideHead', 'nThigh', 'nShin', 'nFoot', 'fThigh', 'fShin', 'fFoot', 'nArm', 'nFore', 'fArm', 'fFore'].map((n) => [n, q(`.r-${n}`)[0]]));
    const turnAt = (el, deg, [x, y]) => el.setAttribute('transform', `rotate(${deg.toFixed(2)} ${x} ${y})`);
    const gait = { p: 0.2, k: 0, rate: 1.6 };
    const pose = () => {
      const w = walkPose(gait.p, gait.k);
      part.hips.setAttribute('transform', `translate(0 ${w.rise.toFixed(2)})`);
      turnAt(part.torso, w.lean, J.hip);
      turnAt(part.sideHead, w.head, [494, 258]);
      for (const [n, l, a] of [['n', w.near, w.nearArm], ['f', w.far, w.farArm]]) {
        turnAt(part[`${n}Thigh`], l.thigh, J.hip); turnAt(part[`${n}Shin`], l.knee, J.knee); turnAt(part[`${n}Foot`], l.ankle, J.ankle);
        turnAt(part[`${n}Arm`], a.shoulder, J.shoulder); turnAt(part[`${n}Fore`], a.elbow, J.elbow);
      }
    };
    const step = (_, ms) => { gait.p = (gait.p + (ms / 1000) * gait.rate) % 1; pose(); };
    const setFace = (f) => facing.setAttribute('transform', `translate(320 1175) scale(${f * SIDE} ${SIDE}) translate(-484 -459)`);
    let face = 1;
    let change;

    // turning: she narrows as she rotates, and the other view takes over halfway
    const turnBody = (tl, to, at) => tl
      .to(facingBox, { scaleX: 0.55, duration: 0.09, ease: 'sine.in' }, at)
      .add(() => { const s = to === 'side'; if (s) setFace(face); gsap.set(side, { autoAlpha: s ? 1 : 0 }); gsap.set(front, { autoAlpha: s ? 0 : 1 }); })
      .to(facingBox, { scaleX: 1, duration: 0.13, ease: 'sine.out' });

    api.current = {
      walk(on, dir = 1) {
        if (on === walking) {
          if (on && dir !== face) { face = dir; change?.kill(); change = turnBody(gsap.timeline(), 'side', 0).to(gait, { k: 1, duration: 0.2 }, 0); }
          return;
        }
        walking = on;
        face = on ? dir : face;
        change?.kill();
        gsap.ticker.remove(step);
        if (on) {
          pose();
          gsap.ticker.add(step);
          change = turnBody(gsap.timeline(), 'side', 0).to(gait, { k: 1, duration: 0.3, ease: 'sine.out' }, 0.08);
        } else {
          gsap.ticker.add(step);
          change = turnBody(gsap.timeline().to(gait, { k: 0, duration: 0.26, ease: 'sine.inOut' }), 'front', 0.24).add(() => gsap.ticker.remove(step));
        }
      },
      pace(rate) { gsap.to(gait, { rate, duration: 0.3, overwrite: 'auto' }); },
      hop(height = 1) {
        gsap.timeline()
          .to(figure, { scaleY: 0.9, scaleX: 1.07, duration: 0.09, ease: 'power2.out' })
          .to(figure, { y: -150 * height, scaleY: 1.08, scaleX: 0.95, duration: 0.2, ease: 'power2.out' })
          .to(figure, { y: 0, duration: 0.19, ease: 'power2.in' })
          .to(figure, { scaleY: 0.88, scaleX: 1.1, duration: 0.07 })
          .to(figure, { scaleY: 1, scaleX: 1, duration: 0.45, ease: 'elastic.out(1, 0.45)' });
      },
      land() { gsap.fromTo(figure, { scaleY: 0.72, scaleX: 1.2 }, { scaleY: 1, scaleX: 1, duration: 0.8, ease: 'elastic.out(1, 0.4)' }); },
      startle() {
        open(0.05);
        gsap.fromTo(irises, { scale: 0.7 }, { scale: 1, duration: 0.7, delay: 0.25, ease: 'power2.out' });
        gsap.fromTo(head, { y: -34 }, { y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
        api.current.hop(0.7);
      },
      sleep(on) {
        if (on === asleep) return;
        asleep = on;
        if (on) {
          close(0.5); irisX(0); irisY(0); turn(11);
          [breathe, armSway].forEach((t) => t.timeScale(0.5)); sway.timeScale(0.4);
        } else { open(); turn(0); [breathe, sway, armSway].forEach((t) => t.timeScale(1)); }
      },
      nod() { gsap.timeline().to(head, { y: 16, duration: 0.14 }).to(head, { y: 0, duration: 0.16 }).to(head, { y: 14, duration: 0.14 }).to(head, { y: 0, duration: 0.3, ease: 'back.out(2)' }); },
      wiggle() { gsap.timeline().to(figure, { rotate: -7, duration: 0.1 }).to(figure, { rotate: 7, duration: 0.12, yoyo: true, repeat: 3 }).to(figure, { rotate: 0, duration: 0.35, ease: 'elastic.out(1, 0.4)' }); },
    };

    return () => { window.removeEventListener('pointermove', onPointer); gsap.ticker.remove(step); change?.kill(); blinkCall?.kill(); api.current = {}; };
  }, { scope: root, dependencies: [follow] });

  // calls are safe before mount and under reduced motion
  useImperativeHandle(ref, () => new Proxy({}, { get: (_, name) => (...args) => api.current[name]?.(...args) }), []);

  const layer = (k, cls) => <image className={cls} href={RIG[k].src} x={RIG[k].x} y={RIG[k].y} width={RIG[k].w} height={RIG[k].h} />;

  const sideLeg = (n, far = '') => <g className={`r-${n}Thigh`}>{layer(`thigh${far}`)}<g className={`r-${n}Shin`}><g className={`r-${n}Foot`}>{layer(`foot${far}`)}</g>{layer(`shin${far}`)}</g></g>;
  const sideArm = (n, far = '') => <g className={`r-${n}Arm`}>{layer(`armUp${far}`)}<g className={`r-${n}Fore`}>{layer(`armLo${far}`)}</g></g>;

  return (
    <svg ref={root} className={`lexi-rig ${className}`} viewBox="0 0 614 1183" aria-hidden="true">
      <defs>
        <clipPath id={`${id}l`}><ellipse cx="221" cy="306" rx="73" ry="69" /></clipPath>
        <clipPath id={`${id}r`}><ellipse cx="410" cy="267" rx="70" ry="66" /></clipPath>
        <linearGradient id={`${id}s`} x2="0" y2="1"><stop stopColor="#ff8c1a" /><stop offset="1" stopColor="#fb6d06" /></linearGradient>
      </defs>
      <g className="r-figure"><g className="r-turn">
        <g className="r-front">
        <g className="r-upper">
          {layer('body')}
          {layer('armL', 'r-arm')}
          {layer('armR', 'r-arm')}
          <g className="r-look"><g className="r-head">
            {layer('head')}
            <g clipPath={`url(#${id}l)`}>
              {layer('irisL', 'r-iris')}
              <rect className="r-lid" x="145" y="235" width="152" height="142" fill={`url(#${id}s)`} />
              <path className="r-lash" d="M160 318 Q221 356 284 312" fill="none" stroke="#7a2c04" strokeWidth="8" strokeLinecap="round" />
            </g>
            <g clipPath={`url(#${id}r)`}>
              {layer('irisR', 'r-iris')}
              <rect className="r-lid" x="338" y="199" width="146" height="136" fill={`url(#${id}s)`} />
              <path className="r-lash" d="M372 284 Q416 312 466 272" fill="none" stroke="#7a2c04" strokeWidth="8" strokeLinecap="round" />
            </g>
            {layer('frame')}
          </g></g>
        </g>
        </g>
        <g className="r-side" visibility="hidden"><g className="r-facing" transform={`translate(320 1175) scale(${SIDE}) translate(-484 -459)`}>
          <g className="r-hips">
            <g transform="translate(4 -1.5)">{sideLeg('f', 'Far')}</g>
            {sideLeg('n')}
            <g className="r-torso">
              <g transform="translate(5 0)" className="r-behind">{sideArm('f', 'Far')}</g>
              {layer('torso')}
              {sideArm('n')}
              <g className="r-sideHead">{layer('sideHead')}</g>
            </g>
          </g>
        </g></g>
      </g></g>
    </svg>
  );
});

export default LexiRig;
