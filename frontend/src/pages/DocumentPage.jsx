import { useState } from 'react';
import { FiCheck, FiArrowUpRight, FiArrowLeft } from 'react-icons/fi';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';
import Quiz from '../Quiz.jsx';

function Flashcards({ docId }) {
  const { data, loading, error } = useLoad(() => api.get(`/documents/${docId}/flashcards`), [docId]);
  const [flip, setFlip] = useState({});
  if (loading) return <p><span className="spinner" /> Loading…</p>;
  if (error) return <div className="alert error">{error}</div>;
  if (!data.cards.length) return <div className="card empty"><Mascot mood="think" size={110} /><p>No flashcards yet. Open a topic and press <b>Make flashcards</b> to generate them.</p></div>;
  return <div className="grid g3">{data.cards.map((c) => (
    <div key={c.id}><div className={`flash ${flip[c.id] ? 'flip' : ''}`} onClick={() => setFlip({ ...flip, [c.id]: !flip[c.id] })} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setFlip({ ...flip, [c.id]: !flip[c.id] })} aria-label="Flip flashcard">
      <div><div className="face">{c.front}</div><div className="face back">{c.back}</div></div></div><p className="small muted">{c.topicTitle}</p></div>))}</div>;
}

function Sheet({ docId }) {
  const { data, loading, error } = useLoad(() => api.get(`/documents/${docId}/sheet`), [docId]);
  if (loading) return <p><span className="spinner" /> Loading…</p>;
  if (error) return <div className="alert error">{error}</div>;
  return (
    <div className="grid">
      <section className="card"><h2 style={{ fontSize: '1.7rem' }}>Important definitions</h2>
        {data.definitions.length ? <table className="plain"><tbody>{data.definitions.map((d, i) => <tr key={i}><td><b>{d.term}</b></td><td>{d.meaning}{d.page ? <span className="small muted"> (p. {d.page})</span> : null}<br /><Link className="small" to={`/app/topics/${d.topicId}`}>{d.topic}</Link></td></tr>)}</tbody></table> : <p className="muted">No definitions were found in this document.</p>}</section>
      <section className="card"><h2 style={{ fontSize: '1.7rem' }}>Formula sheet</h2>
        {data.formulas.length ? <table className="plain"><tbody>{data.formulas.map((f, i) => <tr key={i}><td><code>{f.formula}</code></td><td>{f.meaning}{f.page ? <span className="small muted"> (p. {f.page})</span> : null}<br /><Link className="small" to={`/app/topics/${f.topicId}`}>{f.topic}</Link></td></tr>)}</tbody></table> : <p className="muted">No formulas were found in this document.</p>}</section>
      <section className="card"><h2 style={{ fontSize: '1.7rem' }}>Key concepts</h2>
        {data.concepts.map((c) => <p key={c.topicId}><Link to={`/app/topics/${c.topicId}`}><b>{c.topic}</b></Link><br /><span className="muted">{c.subtopics.join(' · ')}</span></p>)}</section>
    </div>
  );
}

function Exam({ docId }) {
  const { notify } = useApp();
  const [quiz, setQuiz] = useState(null); const [busy, setBusy] = useState(false); const [count, setCount] = useState(10);
  async function make() { setBusy(true); try { setQuiz(await api.post(`/documents/${docId}/exam`, { count })); } catch (e) { notify(e.message); } finally { setBusy(false); } }
  if (quiz) return <Quiz quiz={quiz} onClose={() => setQuiz(null)} />;
  return (
    <div className="card"><h2 style={{ fontSize: '1.7rem' }}>Practice examination</h2><p className="muted">A mixed paper (multiple choice, true/false, gap-fill, short answer and essay) drawn from the whole document.</p>
      <div className="row"><label htmlFor="n">Questions</label><select id="n" className="input" style={{ width: 90 }} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}</select>
        <button className="btn purple" disabled={busy} onClick={make}>{busy ? 'Writing your paper…' : 'Generate exam'}</button></div></div>
  );
}

export default function DocumentPage() {
  const { id } = useParams();
  const { data, loading, error } = useLoad(() => api.get(`/documents/${id}`), [id]);
  const [tab, setTab] = useState('outline');
  if (loading) return <p><span className="spinner" /> Loading…</p>;
  if (error) return <div className="alert error">{error} <Link to="/app/materials">Back</Link></div>;
  const { document: d, topics } = data;
  const done = topics.filter((t) => t.completed).length;
  return (
    <>
      <p><Link className="btn sm ghost" to="/app/materials"><FiArrowLeft aria-hidden /> My Materials</Link></p>
      <div className="pagehead"><div><h1>{d.title}</h1><p className="muted" style={{ margin: 0 }}>{d.outlineTitle ? `${d.outlineTitle} · ` : ''}{topics.length} topics · {done} completed</p></div>
        <a className="btn ghost" href={`/api/documents/${d.id}/file`}>Download original</a></div>
      <div className="bar" style={{ marginBottom: '1.2rem' }} aria-label="Completion"><i style={{ width: `${topics.length ? (done / topics.length) * 100 : 0}%` }} /></div>
      <div className="tabs" role="tablist">{[['outline', 'Course outline'], ['sheet', 'Definitions & formulas'], ['cards', 'Flashcards'], ['exam', 'Practice exam']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'outline' && <div className="grid">{topics.map((t) => (
        <div key={t.id} className={`card topic ${t.completed ? 'done' : ''}`}>
          <div className="num">{t.completed ? <FiCheck aria-label="Completed" /> : t.position}</div>
          <div><h3 style={{ margin: 0 }}>{t.title}</h3>
            {t.subtopics.length > 0 && <ul>{t.subtopics.map((s) => <li key={s}>{s}</li>)}</ul>}
            <div className="row small muted" style={{ marginTop: '.5rem' }}>{t.pages.length > 0 && <span>Slides/pages {t.pages[0]}–{t.pages[t.pages.length - 1]}</span>}{t.definitions.length > 0 && <span>{t.definitions.length} definitions</span>}{t.formulas.length > 0 && <span>{t.formulas.length} formulas</span>}{t.needsExtra.length > 0 && <span className="chip warn">Needs extra explanation</span>}</div></div>
          <Link className="btn purple sm" to={`/app/topics/${t.id}`}>{t.completed ? 'Revisit' : 'Learn'} <FiArrowUpRight aria-hidden /></Link>
        </div>))}</div>}
      {tab === 'sheet' && <Sheet docId={d.id} />}
      {tab === 'cards' && <Flashcards docId={d.id} />}
      {tab === 'exam' && <Exam docId={d.id} />}
    </>
  );
}
