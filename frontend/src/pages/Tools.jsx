import { useState } from 'react';
import { FiX } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';

export function Notes() {
  const { notify } = useApp();
  const notes = useLoad(() => api.get('/notes'), []); const marks = useLoad(() => api.get('/bookmarks'), []);
  const [edit, setEdit] = useState(null);
  const save = async () => { try { await api.patch(`/notes/${edit.id}`, { body: edit.body }); setEdit(null); notes.reload(); notify('Note updated'); } catch (e) { notify(e.message); } };
  return (
    <>
      <div className="pagehead"><h1>Notes & Bookmarks</h1></div>
      <div className="grid g2">
        <section className="card"><h2 style={{ fontSize: '1.7rem' }}>Bookmarked topics</h2>
          {marks.loading ? <span className="spinner" /> : marks.data?.bookmarks.length ? <ul style={{ paddingLeft: '1.1rem' }}>{marks.data.bookmarks.map((b) => <li key={b.topicId}><Link to={`/app/topics/${b.topicId}`}>{b.label}</Link><br /><span className="small muted">{b.documentTitle}</span></li>)}</ul>
            : <div className="empty"><Mascot mood="think" size={90} /><p className="muted">No bookmarks yet. Tap Bookmark inside any lesson.</p></div>}</section>
        <section className="card"><h2 style={{ fontSize: '1.7rem' }}>My notes</h2>
          {notes.loading ? <span className="spinner" /> : notes.data?.notes.length ? notes.data.notes.map((n) => (
            <div key={n.id} style={{ borderLeft: '5px solid var(--yellow)', paddingLeft: '.8rem', marginBottom: '1rem' }}>
              {edit?.id === n.id ? <><textarea className="input" rows={3} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} aria-label="Edit note" /><div className="row" style={{ marginTop: '.4rem' }}><button className="btn sm" onClick={save}>Save</button><button className="btn sm ghost" onClick={() => setEdit(null)}>Cancel</button></div></>
                : <><p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{n.body}</p><p className="small muted" style={{ margin: '.2rem 0' }}>{n.topicId ? <Link to={`/app/topics/${n.topicId}`}>{n.topicTitle}</Link> : 'General'} · {n.documentTitle}</p>
                  <button className="btn sm ghost" onClick={() => setEdit({ id: n.id, body: n.body })}>Edit</button> <button className="btn sm danger" onClick={() => api.del(`/notes/${n.id}`).then(() => { notes.reload(); notify('Note deleted'); })}>Delete</button></>}
            </div>)) : <div className="empty"><p className="muted">Notes you write inside lessons appear here.</p></div>}</section>
      </div>
    </>
  );
}

export function Planner() {
  const { notify } = useApp();
  const plan = useLoad(() => api.get('/plan'), []);
  const [title, setTitle] = useState(''); const [due, setDue] = useState('');
  async function add(e) {
    e.preventDefault(); if (!title.trim()) return;
    try { await api.post('/plan', { title: title.trim(), dueDate: due || null }); setTitle(''); setDue(''); plan.reload(); } catch (er) { notify(er.message); }
  }
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <div className="pagehead"><h1>Study Planner</h1></div>
      <form className="card row" onSubmit={add} style={{ marginBottom: '1.2rem' }}>
        <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="e.g. Revise Topic 3: Computer Hardware" aria-label="Plan item" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        <input className="input" style={{ width: 170 }} type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
        <button className="btn purple">Add</button>
      </form>
      {plan.loading ? <span className="spinner" /> : !plan.data?.items.length ? <div className="card empty"><Mascot mood="happy" size={110} /><p className="muted">Nothing planned yet. Add what you want to study and when.</p></div> : (
        <div className="grid">{plan.data.items.map((i) => (
          <div key={i.id} className="card row between" style={{ opacity: i.done ? 0.6 : 1 }}>
            <label className="row"><input type="checkbox" checked={i.done} onChange={() => api.patch(`/plan/${i.id}`, { done: !i.done }).then(plan.reload)} style={{ width: 22, height: 22 }} /><span style={{ textDecoration: i.done ? 'line-through' : 'none', fontWeight: 600 }}>{i.title}</span></label>
            <div className="row">{i.dueDate && <span className={`chip ${!i.done && i.dueDate < today ? 'bad' : ''}`}>{!i.done && i.dueDate < today ? 'Overdue · ' : 'Due '}{i.dueDate}</span>}<button className="btn sm danger" onClick={() => api.del(`/plan/${i.id}`).then(plan.reload)} aria-label={`Delete ${i.title}`}><FiX aria-hidden /></button></div>
          </div>))}</div>)}
    </>
  );
}
