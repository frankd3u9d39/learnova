import { useRef, useState, useEffect } from 'react';
import { FiMove, FiRotateCcw } from 'react-icons/fi';
import StickyNote from './StickyNote.jsx';

const KEY = 'learnova-board-v1';
const KEYZ = 'learnova-board-z-v1';
const load = (k = KEY) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

/**
 * A cork board whose sticky notes can be picked up and dropped anywhere on it
 * (mouse, touch or keyboard arrows). Positions are remembered in this browser.
 * notes: [[color, rotation, text, pin], ...]
 */
export default function NoteBoard({ notes }) {
  const board = useRef(null);
  const drag = useRef(null);
    const [pos, setPos] = useState(load);
  const [z, setZ] = useState(() => load(KEYZ));
  const topZ = useRef(Math.max(10, ...Object.values(load(KEYZ))));
  const [active, setActive] = useState(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(pos)); localStorage.setItem(KEYZ, JSON.stringify(z)); } catch { /* private mode */ } }, [pos, z]);

  // After a resize the saved offsets may no longer fit: put the notes back rather than leave one off the board.
  useEffect(() => {
    const check = () => {
      const b = board.current?.getBoundingClientRect();
      if (!b) return;
      const out = [...board.current.querySelectorAll('.note')].some((n) => {
        const r = n.getBoundingClientRect();
        return r.left < b.left - 4 || r.right > b.right + 4 || r.top < b.top - 4 || r.bottom > b.bottom + 4;
      });
      if (out) setPos({});
    };
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // keep the note inside the board's inner area
  function clampDelta(startRect, dx, dy) {
    const b = board.current.getBoundingClientRect();
    const pad = 12;
    const nx = Math.min(Math.max(startRect.left + dx, b.left + pad), b.right - startRect.width - pad);
    const ny = Math.min(Math.max(startRect.top + dy, b.top + pad), b.bottom - startRect.height - pad);
    return [nx - startRect.left, ny - startRect.top];
  }
  const raise = (i) => setZ((s) => ({ ...s, [i]: ++topZ.current }));

  function down(e, i) {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { i, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos[i]?.x || 0, oy: pos[i]?.y || 0, rect: e.currentTarget.getBoundingClientRect() };
    setActive(i); raise(i);
  }
  function move(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const [dx, dy] = clampDelta(d.rect, e.clientX - d.sx, e.clientY - d.sy);
    setPos((p) => ({ ...p, [d.i]: { x: d.ox + dx, y: d.oy + dy } }));
  }
  function up(e) {
    if (drag.current?.id === e.pointerId) { drag.current = null; setActive(null); }
  }
  function key(e, i) {
    const step = e.shiftKey ? 40 : 12;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    raise(i);
    const [dx, dy] = clampDelta(e.currentTarget.getBoundingClientRect(), d[0], d[1]);
    setPos((p) => ({ ...p, [i]: { x: (p[i]?.x || 0) + dx, y: (p[i]?.y || 0) + dy } }));
  }

  const moved = Object.keys(pos).length > 0;
  return (
    <>
      <div className="board-bar">
        <span className="small muted"><FiMove aria-hidden /> Drag the notes anywhere on the board. Arrow keys work too.</span>
        {moved && <button type="button" className="btn sm ghost" onClick={() => { setPos({}); setZ({}); topZ.current = 10; }}><FiRotateCcw aria-hidden /> Tidy up</button>}
      </div>
      <div className="board" ref={board} data-reveal="up">
        {notes.map(([c, r, t, pin], i) => (
          <StickyNote
            key={t} color={c} rot={r} pin={pin}
            className={`draggable ${active === i ? 'dragging' : ''}`}
            tabIndex={0} role="group" aria-label={`Sticky note: ${t}. Drag to move, or use the arrow keys.`}
            style={{ translate: active === i ? undefined : `0 ${i % 2 ? 14 : 0}px`, left: pos[i]?.x || 0, top: pos[i]?.y || 0, zIndex: z[i] || 1 }}
            onPointerDown={(e) => down(e, i)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => key(e, i)}
          >{t}</StickyNote>
        ))}
      </div>
    </>
  );
}
