import { useEffect, useState } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiUpload, FiArrowUpRight } from 'react-icons/fi';
import { api } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';

export const StatusChip = ({ s }) => {
  const map = { ready: ['ok', 'Ready'], failed: ['bad', 'Failed'], queued: ['warn', 'Queued'], extracting: ['warn', 'Reading…'], analyzing: ['warn', 'Analysing…'] };
  const [cls, label] = map[s] || ['', s];
  return <span className={`chip ${cls}`}>{label}</span>;
};

/** Counts up to a number; shows the value unchanged if there is nothing to count. */
function Count({ to, suffix = '' }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce || typeof to !== 'number') return undefined;
    const controls = animate(0, to, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) });
    return () => controls.stop();
  }, [to, reduce]);
  return <>{n}{suffix}</>;
}

const pop = (i) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 * i, type: 'spring', stiffness: 220, damping: 18 }, whileHover: { y: -4 } });

export default function Dashboard() {
  const { user, notify } = useApp();
  const { data, error, loading } = useLoad(() => api.get('/stats/dashboard'), []);
  const first = user.fullName.split(' ')[0];
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (loading) return <p><span className="spinner" /> Loading your dashboard…</p>;
  if (error) return <div className="alert error">{error}</div>;
  const { totals, quiz, resume, recentDocs, recommended } = data;
  const fresh = totals.documents === 0;

  return (
    <>
      {!user.emailVerified && (
        <div className="alert info row between">Please verify your email address. <button className="btn sm" onClick={() => api.post('/auth/resend-verification').then(() => notify('Verification link sent. Check your inbox.')).catch((e) => notify(e.message))}>Resend link</button></div>
      )}
      <div className="card purple row" style={{ gap: '1.5rem', flexWrap: 'nowrap', marginBottom: '1.5rem' }}>
        <Mascot mood={fresh ? 'happy' : 'cheer'} size={110} />
        <div>
          <h1 style={{ fontSize: 'clamp(1.8rem,4vw,3rem)', margin: 0 }}>{greet}, {first}!</h1>
          <p style={{ margin: '.4rem 0 1rem' }}>{fresh ? "I'm Lexi, your AI lecturer. Upload your first slides and I'll turn them into lessons." : 'Ready to learn something new today?'}</p>
          <Link to="/app/materials?upload=1" className="btn"><FiUpload aria-hidden /> Upload lecture material</Link>
        </div>
      </div>

      <div className="grid g4" style={{ marginBottom: '1.5rem' }}>
        <motion.div {...pop(0)} className="stat"><b><Count to={totals.documents} /></b><span>Materials uploaded</span></motion.div>
        <motion.div {...pop(1)} className="stat"><b><Count to={totals.completed} /><small style={{ fontSize: '1rem' }}>/{totals.topics}</small></b><span>Lessons completed</span></motion.div>
        <motion.div {...pop(2)} className="stat"><b>{totals.progressPct === null ? '–' : <Count to={totals.progressPct} suffix="%" />}</b><span>Learning progress</span></motion.div>
        <motion.div {...pop(3)} className="stat"><b>{quiz.avgPct === null ? '–' : <Count to={quiz.avgPct} suffix="%" />}</b><span>Quiz performance{quiz.answered ? ` (${quiz.answered} answered)` : ''}</span></motion.div>
      </div>

      <div className="grid g2">
        <section className="card yellow">
          <h2 style={{ fontSize: '1.8rem' }}>Pick up where you left off</h2>
          {resume ? (<><p><b>{resume.title}</b><br /><span className="small">{resume.documentTitle}</span></p><Link className="btn purple" to={`/app/topics/${resume.topicId}`}>Continue learning <FiArrowUpRight aria-hidden /></Link></>)
            : <p>{fresh ? 'Nothing yet. Your first lesson starts after you upload.' : 'Pick any topic from your materials to begin.'}</p>}
        </section>
        <section className="card">
          <h2 style={{ fontSize: '1.8rem' }}>Recommended to study</h2>
          {recommended.length ? <ul style={{ paddingLeft: '1.1rem' }}>{recommended.map((r) => <li key={r.topicId}><Link to={`/app/topics/${r.topicId}`}>{r.title}</Link><br /><span className="small muted">{r.reason}</span></li>)}</ul>
            : <p className="muted">Recommendations appear once you have materials and quiz results.</p>}
        </section>
        <section className="card">
          <div className="row between"><h2 style={{ fontSize: '1.8rem', margin: 0 }}>Recently uploaded</h2><Link className="btn sm ghost" to="/app/materials">View all <FiArrowUpRight aria-hidden /></Link></div>
          {recentDocs.length ? <table className="plain"><tbody>{recentDocs.map((d) => <tr key={d.id}><td><Link to={`/app/materials/${d.id}`}>{d.title}</Link></td><td><StatusChip s={d.status} /></td></tr>)}</tbody></table>
            : <p className="muted">No uploads yet.</p>}
        </section>
        <section className="card lav">
          <h2 style={{ fontSize: '1.8rem' }}>Recent activity</h2>
          {data.recent.length ? <ul style={{ paddingLeft: '1.1rem' }}>{data.recent.map((r) => <li key={r.topicId}><Link to={`/app/topics/${r.topicId}`}>{r.title}</Link> {r.completed ? <span className="chip ok">done</span> : null}<br /><span className="small muted">{new Date(r.at + 'Z').toLocaleString()}</span></li>)}</ul>
            : <p className="muted">Your learning activity will show up here.</p>}
        </section>
      </div>
    </>
  );
}
