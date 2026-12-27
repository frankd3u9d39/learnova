import { useState } from 'react';
import { FiAward } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';

export default function Progress() {
  const { notify } = useApp();
  const { data, loading, error } = useLoad(() => api.get('/stats/progress'), []);
  const [advice, setAdvice] = useState(''); const [busy, setBusy] = useState(false);
  if (loading) return <p><span className="spinner" /> Crunching your real numbers…</p>;
  if (error) return <div className="alert error">{error}</div>;
  const max = Math.max(1, ...data.week.map((d) => d.minutes));
  const nothing = !data.studied && !data.totalMinutes && !data.quizTrend.length;
  async function getAdvice() { setBusy(true); try { setAdvice((await api.post('/stats/revision-advice')).advice); } catch (e) { notify(e.message); } finally { setBusy(false); } }
  return (
    <>
      <div className="pagehead"><h1>My Progress</h1></div>
      {nothing && <div className="card empty" style={{ marginBottom: '1.2rem' }}><Mascot mood="happy" size={110} /><p className="muted">Nothing to chart yet. Study a topic or take a quiz and your progress will appear here, calculated only from what you actually do.</p></div>}
      <div className="grid g4" style={{ marginBottom: '1.2rem' }}>
        <div className="stat"><b>{data.studied}</b><span>Topics studied</span></div>
        <div className="stat"><b>{data.completed}</b><span>Lessons completed</span></div>
        <div className="stat"><b>{data.totalMinutes}<small style={{ fontSize: '1rem' }}> min</small></b><span>Learning time</span></div>
        <div className="stat"><b>{data.mastered.length}</b><span>Topics mastered (≥80%)</span></div>
      </div>
      <div className="grid g2">
        <section className="card"><h2 style={{ fontSize: '1.6rem' }}>This week (minutes)</h2>
          <div className="bars" role="img" aria-label="Minutes studied per day this week">{data.week.map((d) => <div key={d.day}><span>{d.minutes || ''}</span><i style={{ height: `${(d.minutes / max) * 100}%` }} /><span>{new Date(d.day + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}</span></div>)}</div></section>
        <section className="card"><h2 style={{ fontSize: '1.6rem' }}>Quiz scores (last 30 days)</h2>
          {data.quizTrend.length ? <table className="plain"><tbody>{data.quizTrend.map((q) => <tr key={q.day}><td>{q.day}</td><td style={{ width: '60%' }}><div className="bar"><i style={{ width: `${q.pct}%`, background: q.pct >= 70 ? 'var(--green)' : q.pct >= 50 ? 'var(--yellow)' : 'var(--coral)' }} /></div></td><td><b>{q.pct}%</b></td></tr>)}</tbody></table> : <p className="muted">Take a knowledge check to see scores here.</p>}</section>
        <section className="card"><h2 style={{ fontSize: '1.6rem' }}>Mastered <FiAward aria-hidden /></h2>
          {data.mastered.length ? <ul>{data.mastered.map((m) => <li key={m.topicId}><Link to={`/app/topics/${m.topicId}`}>{m.title}</Link> <span className="chip ok">{Math.round(m.avg * 100)}%</span></li>)}</ul> : <p className="muted">Score 80%+ on at least 3 questions in a topic to master it.</p>}</section>
        <section className="card"><h2 style={{ fontSize: '1.6rem' }}>Needs improvement</h2>
          {data.weak.length ? <><ul>{data.weak.map((m) => <li key={m.topicId}><Link to={`/app/topics/${m.topicId}`}>{m.title}</Link> <span className="chip bad">{Math.round(m.avg * 100)}%</span></li>)}</ul>
            {advice ? <div className="alert info" style={{ whiteSpace: 'pre-wrap' }}>{advice}</div> : <button className="btn sm purple" disabled={busy} onClick={getAdvice}>{busy ? 'Thinking…' : 'Get revision advice'}</button>}</>
            : <p className="muted">No weak topics. Topics under 60% will appear here.</p>}</section>
      </div>
    </>
  );
}
