import { useState } from 'react';
import { FiCheckCircle, FiXCircle, FiMinusCircle } from 'react-icons/fi';
import { api } from './api.js';
import { useApp } from './app-context.jsx';
import Mascot from './Mascot.jsx';

/** Runs a generated quiz. Every answer is graded by the server; the student can retry any question. */
export default function Quiz({ quiz, onClose }) {
  const { notify } = useApp();
  const [answers, setAnswers] = useState({}); const [results, setResults] = useState({}); const [busy, setBusy] = useState({});
  const qs = quiz.questions;
  const scored = Object.values(results);
  const done = scored.length === qs.length;
  const pct = scored.length ? Math.round((scored.reduce((a, r) => a + r.score, 0) / scored.length) * 100) : 0;

  async function submit(q, value) {
    const response = (value ?? answers[q.id] ?? '').trim();
    if (!response) return notify('Write or choose an answer first.');
    setBusy((b) => ({ ...b, [q.id]: true }));
    try { const r = await api.post(`/quizzes/${quiz.quizId}/answer`, { questionId: q.id, response }); setResults((x) => ({ ...x, [q.id]: r })); }
    catch (e) { notify(e.message); } finally { setBusy((b) => ({ ...b, [q.id]: false })); }
  }
  const retry = (q) => { setResults((x) => { const n = { ...x }; delete n[q.id]; return n; }); setAnswers((a) => ({ ...a, [q.id]: '' })); };
  const set = (q, v) => setAnswers((a) => ({ ...a, [q.id]: v }));

  return (
    <div className="card">
      <div className="row between"><h2 style={{ fontSize: '1.8rem', margin: 0 }}>Knowledge check</h2>{onClose && <button className="btn sm ghost" onClick={onClose}>Close</button>}</div>
      {done && (
        <div className="card lav row" style={{ margin: '1rem 0', flexWrap: 'nowrap' }}>
          <Mascot mood={pct >= 75 ? 'cheer' : pct >= 50 ? 'happy' : 'oops'} size={80} />
          <div><b style={{ fontSize: '1.4rem' }}>{pct}%</b> {pct >= 75 ? 'Brilliant work! You have this topic.' : pct >= 50 ? 'Good effort. Review the explanations and retry the ones you missed.' : "Don't worry, this is how learning works. Read the feedback, then retry. I'll re-explain anything you like."}</div>
        </div>)}
      {qs.map((q, i) => {
        const r = results[q.id];
        return (
          <div className="q" key={q.id}>
            <p><b>{i + 1}.</b> {q.prompt} <span className="chip">{{ mcq: 'Multiple choice', tf: 'True / False', gap: 'Fill the gap', short: 'Short answer', essay: 'Essay' }[q.type]}</span></p>
            {(q.type === 'mcq' || q.type === 'tf') && (q.type === 'tf' ? ['True', 'False'] : q.options).map((o) => (
              <button key={o} disabled={!!r || busy[q.id]} className={`opt ${answers[q.id] === o ? 'sel' : ''} ${r && o === r.correctAnswer ? 'right' : ''} ${r && answers[q.id] === o && !r.correct ? 'wrong' : ''}`}
                onClick={() => { set(q, o); submit(q, o); }}>{o}</button>))}
            {q.type === 'gap' && <input className="input" disabled={!!r} value={answers[q.id] || ''} onChange={(e) => set(q, e.target.value)} placeholder="Your answer" aria-label={`Answer ${i + 1}`} />}
            {(q.type === 'short' || q.type === 'essay') && <textarea className="input" disabled={!!r} rows={q.type === 'essay' ? 7 : 3} value={answers[q.id] || ''} onChange={(e) => set(q, e.target.value)} placeholder="Write your answer" aria-label={`Answer ${i + 1}`} />}
            {!r && (q.type === 'gap' || q.type === 'short' || q.type === 'essay') && <button className="btn sm purple" style={{ marginTop: '.5rem' }} disabled={busy[q.id]} onClick={() => submit(q)}>{busy[q.id] ? 'Marking…' : 'Check answer'}</button>}
            {busy[q.id] && (q.type === 'mcq' || q.type === 'tf') && <span className="spinner" />}
            {r && (
              <div className={`fb ${r.correct ? 'right' : 'wrong'}`}>
                <b>{r.correct ? <><FiCheckCircle aria-hidden /> Correct</> : r.score > 0 ? <><FiMinusCircle aria-hidden /> Partly right ({Math.round(r.score * 100)}%)</> : <><FiXCircle aria-hidden /> Not quite</>}</b>
                {!r.correct && <div><b>Answer:</b> {r.correctAnswer}</div>}
                <div style={{ marginTop: '.4rem' }}>{r.feedback}</div>
                {q.page && <div className="small muted">Source: slide/page {q.page}</div>}
                <button className="btn sm" style={{ marginTop: '.5rem' }} onClick={() => retry(q)}>Try again</button>
              </div>)}
          </div>);
      })}
    </div>
  );
}
