import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FaChalkboard } from 'react-icons/fa';
import { FiCornerUpLeft, FiTrash2, FiX } from 'react-icons/fi';

const KEY = 'learnova-chalk-v1';
const MAX_POINTS = 25000;
const COLORS = [['White', '#ffffff'], ['Yellow', '#ffe66d'], ['Pink', '#ffb3c1'], ['Blue', '#a5d8ff']];

// The mouse pointer becomes a stick of white chalk while chalk mode is on (hot-spot = the tip).
const CHALK_SVG = "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><g transform='rotate(45 16 16)'><rect x='12' y='2' width='9' height='25' rx='2.5' fill='white' stroke='#1d1a27' stroke-width='2'/><rect x='12' y='22' width='9' height='5' rx='1.5' fill='#e4dfd4' stroke='#1d1a27' stroke-width='2'/></g></svg>";
const CURSOR = `url("data:image/svg+xml,${encodeURIComponent(CHALK_SVG)}") 8 25, crosshair`;

const bboxOf = (pts) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0 - 8, y0 - 8, x1 + 8, y1 + 8];
};
const loadStrokes = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(s) ? s.filter((t) => t && Array.isArray(t.p) && t.p.length).map((t, i) => ({ id: t.id || i + 1, c: t.c, p: t.p, box: bboxOf(t.p) })) : [];
  } catch { return []; }
};

// deterministic "random" so a redraw looks identical to the original stroke
function rand(seed) { let t = (seed + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

/** Draws one piece of a stroke. Coordinates are canvas (viewport) coordinates. */
function drawSegment(ctx, a, b, color, seed) {
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(20, 16, 30, .45)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1; // keeps white chalk readable on light pages too
  ctx.globalAlpha = 0.78; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; // chalky grain around the line
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
  for (let i = 0; i < steps; i++) {
    const t = i / steps; const x = a[0] + (b[0] - a[0]) * t; const y = a[1] + (b[1] - a[1]) * t;
    for (let k = 0; k < 3; k++) {
      const r1 = rand(seed * 31 + i * 7 + k), r2 = rand(seed * 17 + i * 13 + k * 5);
      ctx.globalAlpha = 0.25 + r1 * 0.4;
      ctx.fillRect(x + (r1 - 0.5) * 7, y + (r2 - 0.5) * 7, 1.3, 1.3);
    }
  }
  ctx.restore();
}

export default function ChalkLayer() {
  const canvas = useRef(null);
  const strokes = useRef(loadStrokes());
  const current = useRef(null);
  const scroll = useRef([0, 0]);
  const [on, setOn] = useState(false);
  const [color, setColor] = useState(COLORS[0][1]);
  const [count, setCount] = useState(strokes.current.length);

  // The canvas is only as big as the screen (page-sized canvases blank out browsers and phones),
  // and the visible part of the writing is redrawn whenever the page scrolls.
  const redraw = useCallback(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d');
    const [sx, sy] = [window.scrollX, window.scrollY];
    scroll.current = [sx, sy];
    ctx.clearRect(0, 0, c.width, c.height);
    const vw = window.innerWidth, vh = window.innerHeight;
    for (const s of strokes.current) {
      const [x0, y0, x1, y1] = s.box;
      if (x1 < sx || x0 > sx + vw || y1 < sy || y0 > sy + vh) continue;
      const pts = s.p.map(([x, y]) => [x - sx, y - sy]);
      if (pts.length === 1) drawSegment(ctx, pts[0], pts[0], s.c, s.id * 1009);
      for (let i = 1; i < pts.length; i++) drawSegment(ctx, pts[i - 1], pts[i], s.c, s.id * 1009 + i);
    }
  }, []);

  useEffect(() => {
    const c = canvas.current;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.style.width = `${w}px`; c.style.height = `${h}px`;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(fit); };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; redraw(); }); };
    fit();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('resize', schedule); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [redraw]);

  const save = () => {
    let total = strokes.current.reduce((n, s) => n + s.p.length, 0); // keep storage bounded
    while (total > MAX_POINTS && strokes.current.length > 1) total -= strokes.current.shift().p.length;
    try { localStorage.setItem(KEY, JSON.stringify(strokes.current.map(({ id, c, p }) => ({ id, c, p })))); } catch { /* storage full or private mode */ }
    setCount(strokes.current.length);
  };

  useEffect(() => {
    if (!on) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOn(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [on]);

  const pagePt = (e) => [Math.round(e.pageX * 10) / 10, Math.round(e.pageY * 10) / 10];
  const nextId = () => strokes.current.reduce((m, s) => Math.max(m, s.id), 0) + 1;

  function down(e) {
    if (!on || (e.button !== undefined && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pagePt(e);
    const s = { id: nextId(), c: color, p: [p], box: [p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8], pid: e.pointerId };
    current.current = s; strokes.current.push(s);
    drawSegment(canvas.current.getContext('2d'), [p[0] - window.scrollX, p[1] - window.scrollY], [p[0] - window.scrollX, p[1] - window.scrollY], color, s.id * 1009);
  }
  function move(e) {
    const s = current.current;
    if (!s || s.pid !== e.pointerId) return;
    const p = pagePt(e); const last = s.p[s.p.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5) return;
    s.p.push(p); s.box = bboxOf(s.p);
    const [sx, sy] = [window.scrollX, window.scrollY];
    drawSegment(canvas.current.getContext('2d'), [last[0] - sx, last[1] - sy], [p[0] - sx, p[1] - sy], s.c, s.id * 1009 + s.p.length - 1);
  }
  function up(e) {
    if (current.current?.pid === e.pointerId) { current.current = null; save(); }
  }
  const undo = () => { strokes.current.pop(); redraw(); save(); };
  const clear = () => { strokes.current = []; redraw(); save(); };

  return (
    <>
      {createPortal(
        <canvas ref={canvas} className={`chalk-canvas ${on ? 'on' : ''}`} style={on ? { cursor: CURSOR } : undefined} aria-hidden="true"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />,
        document.body,
      )}
      <div className={`chalk-bar ${on ? 'open' : ''}`} role="toolbar" aria-label="Chalk tools">
        <button type="button" className="chalk-toggle" aria-pressed={on} onClick={() => setOn(!on)} title={on ? 'Stop writing (Esc)' : 'Write on the page with chalk'}>
          <FaChalkboard aria-hidden /> <span>{on ? 'Chalk is on' : 'Chalk'}</span>
        </button>
        {on && (
          <>
            <div className="chalk-colors" role="radiogroup" aria-label="Chalk colour">
              {COLORS.map(([name, hex]) => (
                <button key={hex} type="button" role="radio" aria-checked={color === hex} aria-label={`${name} chalk`} className={`chalk-dot ${color === hex ? 'sel' : ''}`} style={{ background: hex }} onClick={() => setColor(hex)} />
              ))}
            </div>
            <button type="button" className="chalk-btn" onClick={undo} disabled={!count} aria-label="Undo last stroke" title="Undo"><FiCornerUpLeft aria-hidden /></button>
            <button type="button" className="chalk-btn" onClick={clear} disabled={!count} aria-label="Wipe the board clean" title="Wipe clean"><FiTrash2 aria-hidden /></button>
            <button type="button" className="chalk-btn" onClick={() => setOn(false)} aria-label="Stop writing" title="Done (Esc)"><FiX aria-hidden /></button>
          </>
        )}
      </div>
    </>
  );
}
