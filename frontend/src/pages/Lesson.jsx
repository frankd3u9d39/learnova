import { useState, useEffect, useRef, useCallback } from 'react';
import { FaStar, FaRegStar } from 'react-icons/fa';
import { FiEdit3, FiRefreshCw, FiCheck, FiArrowRight, FiArrowUpRight, FiArrowLeft } from 'react-icons/fi';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api, streamPost } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';
import Quiz from '../Quiz.jsx';

const CONTROLS = [
  ['explain_more', 'Explain More'], ['simplify', 'Simplify This'], ['another_example', 'Give Another Example'], ['beginner', "Explain Like I'm a Beginner"],
  ['real_life', 'Give Me a Real-Life Example'], ['importance', 'What Is the Importance?'], ['compare', 'Compare These Concepts'], ['test', 'Test My Understanding'], ['continue', 'Continue Teaching'],
];

const Md = ({ children, live }) => <div className={`prose ${live ? 'typing' : ''}`}><Markdown remarkPlugins={[remarkGfm]}>{children}</Markdown></div>;

function SourcePages({ topic }) {
  const [page, setPage] = useState(null); const [text, setText] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (page == null) return; setText(''); setErr(''); api.get(`/documents/${topic.documentId}/pages/${page}`).then((p) => setText(p.text)).catch((e) => setErr(e.message)); }, [page, topic.documentId]);
  if (!topic.pages.length) return null;
  return (
    <div className="card flat"><h3 style={{ fontSize: '1.05rem' }}>Source slides / pages</h3>
      <div className="row" style={{ gap: '.35rem' }}>{topic.pages.map((p) => <button key={p} className={`chip ${page === p ? 'warn' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setPage(page === p ? null : p)}>{p}</button>)}</div>
      {page != null && <div style={{ marginTop: '.6rem' }}><b className="small">Page {page}</b>{err ? <p className="err">{err}</p> : <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', maxHeight: 220, overflow: 'auto', margin: '.3rem 0 0' }}>{text || 'Loading…'}</pre>}</div>}
    </div>
  );
}

export default function Lesson() {
  const { id } = useParams();
  const { notify } = useApp();
  const { data, loading, error, reload } = useLoad(() => api.get(`/topics/${id}`), [id]);
  const [messages, setMessages] = useState([]); const [lesson, setLesson] = useState('');
  const [live, setLive] = useState(null); const [busy, setBusy] = useState(false); const [input, setInput] = useState('');
  const [quiz, setQuiz] = useState(null); const [extra, setExtra] = useState(null); const [note, setNote] = useState('');
  const [completed, setCompleted] = useState(false); const [bookmarked, setBookmarked] = useState(false);
  const bottom = useRef(); const abort = useRef();

  useEffect(() => {
    if (!data) return;
    setMessages(data.messages); setLesson(data.lesson?.content || ''); setCompleted(data.completed); setBookmarked(data.bookmarked); setQuiz(null); setExtra(null);
  }, [data]);

  // Track real study time (only while the tab is visible)
  useEffect(() => {
    let secs = 0;
    const tick = setInterval(() => { if (document.visibilityState === 'visible') secs += 5; }, 5000);
    const flush = () => { if (secs >= 10) { api.post(`/topics/${id}/time`, { seconds: Math.min(secs, 3600) }).catch(() => {}); } secs = 0; };
    const f = setInterval(flush, 60000);
    return () => { clearInterval(tick); clearInterval(f); flush(); };
  }, [id]);

  useEffect(() => () => abort.current?.abort(), []);
  const scroll = () => bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });

  const startLesson = useCallback(async (regenerate = false) => {
    setBusy(true); setLive({ kind: 'lesson', text: '' });
    abort.current = new AbortController();
    try { const full = await streamPost(`/topics/${id}/lesson${regenerate ? '?regenerate=1' : ''}`, {}, (t) => setLive({ kind: 'lesson', text: t }), abort.current.signal); setLesson(full); }
    catch (e) { if (e.name !== 'AbortError') notify(e.message); } finally { setLive(null); setBusy(false); }
  }, [id, notify]);

  async function ask(action, message) {
    if (busy) return;
    const label = action === 'ask' ? message : CONTROLS.find((c) => c[0] === action)?.[1] || action;
    setMessages((m) => [...m, { role: 'user', content: label }]); setBusy(true); setLive({ kind: 'chat', text: '' }); setTimeout(scroll, 50);
    abort.current = new AbortController();
    try {
      const full = await streamPost(`/topics/${id}/chat`, { action, message }, (t) => { setLive({ kind: 'chat', text: t }); }, abort.current.signal);
      setMessages((m) => [...m, { role: 'assistant', content: full }]);
    } catch (e) { if (e.name !== 'AbortError') { notify(e.message); setMessages((m) => m.slice(0, -1)); } } finally { setLive(null); setBusy(false); setTimeout(scroll, 50); }
  }

  async function tool(kind) {
    setBusy(true);
    try {
      if (kind === 'quiz') setQuiz(await api.post(`/topics/${id}/quiz`, {}));
      else if (kind === 'cards') { const r = await api.post(`/topics/${id}/flashcards`); setExtra({ title: 'Flashcards', cards: r.cards }); }
      else { const r = await api.post(`/topics/${id}/summary`, { kind }); setExtra({ title: kind === 'summary' ? 'Lesson summary' : 'Revision notes', md: r.content }); }
    } catch (e) { notify(e.message); } finally { setBusy(false); }
  }

  if (loading) return <p><span className="spinner" /> Opening the lecture hall…</p>;
  if (error) return <div className="alert error">{error} <Link to="/app/materials">Back</Link></div>;
  const { topic, prev, next } = data;
  const mood = busy ? 'think' : quiz ? 'happy' : completed ? 'cheer' : 'happy';
  const speech = busy ? 'Let me think about how to explain this…' : !lesson ? `Today's topic: ${topic.title}. Shall we begin?` : completed ? 'Topic complete. Well done!' : 'Ask me anything, or pick a control below.';

  return (
    <>
      <p className="small"><Link className="btn sm ghost" to={`/app/materials/${topic.documentId}`}><FiArrowLeft aria-hidden /> {data.document.title}</Link></p>
      <div className="lecture">
        <div>
          <div className="row between"><h1 style={{ fontSize: 'clamp(1.8rem,4vw,3rem)' }}>{topic.title}</h1>
            <div className="row"><button className="btn sm ghost" onClick={() => api.post(`/topics/${id}/bookmark`).then((r) => { setBookmarked(r.bookmarked); notify(r.bookmarked ? 'Bookmarked' : 'Bookmark removed'); })}>{bookmarked ? <><FaStar aria-hidden /> Bookmarked</> : <><FaRegStar aria-hidden /> Bookmark</>}</button></div></div>

          {!lesson && !live && (
            <div className="card yellow"><h2 style={{ fontSize: '1.7rem' }}>Ready when you are.</h2>
              {topic.objectives.length > 0 && <><p><b>By the end you should be able to:</b></p><ul>{topic.objectives.map((o) => <li key={o}>{o}</li>)}</ul></>}
              <button className="btn purple lg" disabled={busy} onClick={() => startLesson()}>Start the lesson <FiArrowUpRight aria-hidden /></button></div>)}
          {live?.kind === 'lesson' && <Md live>{live.text || '…'}</Md>}
          {lesson && live?.kind !== 'lesson' && <Md>{lesson}</Md>}

          {messages.map((m, i) => m.role === 'user'
            ? <motion.div key={i} className="msg user" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}>{m.content}</motion.div>
            : <motion.div key={i} className="msg ai" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><Md>{m.content}</Md></motion.div>)}
          {live?.kind === 'chat' && <div className="msg ai"><Md live>{live.text || '…'}</Md></div>}

          {quiz && <div style={{ marginTop: '1.5rem' }}><Quiz quiz={quiz} onClose={() => setQuiz(null)} /></div>}
          {extra && <div className="card lav" style={{ marginTop: '1.5rem' }}><div className="row between"><h2 style={{ fontSize: '1.6rem', margin: 0 }}>{extra.title}</h2><button className="btn sm ghost" onClick={() => setExtra(null)}>Close</button></div>
            {extra.md && <Md>{extra.md}</Md>}
            {extra.cards && (extra.cards.length ? <div className="grid g2" style={{ marginTop: '1rem' }}>{extra.cards.map((c) => <div className="card flat" key={c.id}><b>{c.front}</b><p style={{ margin: '.4rem 0 0' }}>{c.back}</p></div>)}</div> : <p>No cards were generated. Try again.</p>)}</div>}

          {lesson && (
            <div className="card flat" style={{ marginTop: '1.5rem' }}>
              <div className="row" style={{ gap: '.5rem' }}>
                <button className="btn purple" disabled={busy} onClick={() => tool('quiz')}><FiEdit3 aria-hidden /> Take the knowledge check</button>
                <button className="btn ghost" disabled={busy} onClick={() => tool('summary')}>Summary</button>
                <button className="btn ghost" disabled={busy} onClick={() => tool('revision')}>Revision notes</button>
                <button className="btn ghost" disabled={busy} onClick={() => tool('cards')}>Make flashcards</button>
                <button className="btn ghost" disabled={busy} onClick={() => { if (confirm('Regenerate this lesson? The current version will be replaced.')) startLesson(true); }}><FiRefreshCw aria-hidden /> Regenerate</button>
              </div>
              <div className="row between" style={{ marginTop: '1rem' }}>
                {prev ? <Link className="btn sm ghost" to={`/app/topics/${prev.id}`}><FiArrowLeft aria-hidden /> {prev.title}</Link> : <span />}
                <button className="btn sm" disabled={completed} onClick={() => api.post(`/topics/${id}/complete`).then(() => { setCompleted(true); notify('Topic marked complete'); })}>{completed ? <><FiCheck aria-hidden /> Completed</> : 'Mark complete'}</button>
                {next ? <Link className="btn sm purple" to={`/app/topics/${next.id}`}>{next.title} <FiArrowRight aria-hidden /></Link> : <span />}
              </div>
            </div>)}

          {lesson && (
            <form className="chatbar" onSubmit={(e) => { e.preventDefault(); const m = input.trim(); if (!m) return; setInput(''); ask('ask', m); }}>
              <input className="input" style={{ flex: 1 }} placeholder="Ask the lecturer anything about this topic…" aria-label="Ask the lecturer" value={input} onChange={(e) => setInput(e.target.value)} maxLength={2000} />
              <button className="btn purple sm" disabled={busy || !input.trim()}>Ask</button>
            </form>)}
          <div ref={bottom} />
        </div>

        <aside className="stage">
          <div className="card lav prof"><Mascot mood={mood} size={90} /><div><p className="prof-name"><b>Lexi</b> <span className="small muted">your lecturer</span></p><div className="bubble" style={{ minHeight: 0, background: '#fff', color: 'var(--ink)', padding: '.6rem .8rem', fontSize: '.92rem' }}>{speech}</div></div></div>
          {lesson && <div className="card flat"><h3 style={{ fontSize: '1.05rem' }}>Teaching controls</h3>
            <div className="controls">{CONTROLS.map(([k, l]) => <button key={k} className="btn" disabled={busy} onClick={() => ask(k)}>{l}</button>)}</div>
            <p className="small muted" style={{ margin: '.6rem 0 0' }}>…or type your own question in “Ask the Lecturer”.</p></div>}
          <SourcePages topic={topic} />
          {(topic.definitions.length > 0 || topic.formulas.length > 0) && (
            <div className="card flat"><h3 style={{ fontSize: '1.05rem' }}>From your slides</h3>
              {topic.definitions.slice(0, 5).map((d, i) => <p key={i} className="small" style={{ margin: '0 0 .4rem' }}><b>{d.term}:</b> {d.meaning}</p>)}
              {topic.formulas.slice(0, 4).map((f, i) => <p key={i} className="small" style={{ margin: '0 0 .4rem' }}><code>{f.formula}</code> {f.meaning}</p>)}</div>)}
          <div className="card flat"><h3 style={{ fontSize: '1.05rem' }}>My notes</h3>
            {data.notes.map((n) => <p key={n.id} className="small" style={{ borderLeft: '4px solid var(--yellow)', paddingLeft: '.5rem' }}>{n.body}</p>)}
            <form onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; api.post(`/topics/${id}/notes`, { body: note.trim() }).then(() => { setNote(''); reload(); notify('Note saved'); }).catch((er) => notify(er.message)); }}>
              <textarea className="input" rows={2} placeholder="Jot something down…" aria-label="New note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} /><button className="btn sm" style={{ marginTop: '.4rem' }}>Save note</button></form></div>
        </aside>
      </div>
    </>
  );
}
