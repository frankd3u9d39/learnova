import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FiUpload, FiAlertTriangle } from 'react-icons/fi';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useApp, useLoad } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';
import { StatusChip } from './Dashboard.jsx';

function UploadModal({ courses, onClose, onDone }) {
  const { notify } = useApp();
  const [file, setFile] = useState(null); const [title, setTitle] = useState(''); const [courseId, setCourseId] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [over, setOver] = useState(false);
  const input = useRef();
  const pick = (f) => { if (f) { setFile(f); setTitle((t) => t || f.name.replace(/\.[^.]+$/, '')); setErr(''); } };
  async function go(e) {
    e.preventDefault();
    if (!file) return setErr('Choose a file first.');
    if (file.size > 25 * 1024 * 1024) return setErr('That file is over 25 MB.');
    const fd = new FormData(); fd.append('title', title); if (courseId) fd.append('courseId', courseId); fd.append('file', file);
    setBusy(true); setErr('');
    try { await api.upload('/documents', fd); notify('Uploaded! Lexi is reading it now.'); onDone(); onClose(); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <div className="modal-back" onClick={onClose}>
      <motion.form initial={{ opacity: 0, scale: 0.85, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }} className="card modal" onClick={(e) => e.stopPropagation()} onSubmit={go} role="dialog" aria-modal="true" aria-label="Upload lecture material">
        <h2 style={{ fontSize: '1.8rem' }}>Upload lecture material</h2>
        {err && <div className="alert error" role="alert">{err}</div>}
        <div className={`drop ${over ? 'over' : ''}`} onClick={() => input.current.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && input.current.click()}>
          {file ? <b>{file.name}</b> : <><b>Drop a file here</b><br /><span className="small">or click to browse · PDF, PPTX, DOCX, DOC, TXT, PNG, JPG · max 25 MB</span></>}
          <input ref={input} className="sr" type="file" accept=".pdf,.pptx,.docx,.doc,.txt,.png,.jpg,.jpeg" onChange={(e) => pick(e.target.files[0])} />
        </div>
        <div className="field" style={{ marginTop: '1rem' }}><label htmlFor="t">Title</label><input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} /></div>
        <div className="field"><label htmlFor="c">Course (optional)</label>
          <select id="c" className="input" value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">No course</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="row"><button className="btn purple" disabled={busy}>{busy ? 'Uploading…' : 'Upload & analyse'}</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div>
      </motion.form>
    </div>
  );
}

export default function Materials() {
  const { notify } = useApp();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState(''); const [courseId, setCourseId] = useState('');
  const docs = useLoad(() => api.get(`/documents?q=${encodeURIComponent(q)}${courseId ? `&courseId=${courseId}` : ''}`), [q, courseId]);
  const courses = useLoad(() => api.get('/courses'), []);
  const [renaming, setRenaming] = useState(null); const [newCourse, setNewCourse] = useState('');
  const open = sp.get('upload') === '1';

  // poll while anything is processing
  const busy = docs.data?.documents.some((d) => ['queued', 'extracting', 'analyzing'].includes(d.status));
  useEffect(() => { if (!busy) return; const t = setInterval(docs.reload, 3000); return () => clearInterval(t); }, [busy, docs.reload]);

  const act = (p, msg) => p.then(() => { msg && notify(msg); docs.reload(); courses.reload(); }).catch((e) => notify(e.message));

  return (
    <>
      <div className="pagehead"><h1>My Materials</h1><button className="btn purple" onClick={() => setSp({ upload: '1' })}><FiUpload aria-hidden /> Upload</button></div>
      <div className="row" style={{ marginBottom: '1rem' }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="Search materials…" aria-label="Search materials" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ maxWidth: 240 }} aria-label="Filter by course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">All courses</option>{courses.data?.courses.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.documentCount})</option>)}</select>
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (newCourse.trim()) act(api.post('/courses', { name: newCourse.trim() }), 'Course created'); setNewCourse(''); }}>
          <input className="input" style={{ width: 180 }} placeholder="New course name" aria-label="New course name" value={newCourse} onChange={(e) => setNewCourse(e.target.value)} /><button className="btn sm">+ Course</button></form>
      </div>
      {docs.loading && !docs.data && <p><span className="spinner" /> Loading…</p>}
      {docs.error && <div className="alert error">{docs.error}</div>}
      {docs.data && !docs.data.documents.length && (
        <div className="card empty"><Mascot mood="happy" size={130} /><h2 style={{ fontSize: '1.8rem' }}>{q || courseId ? 'Nothing matches that.' : 'No materials yet'}</h2><p className="muted">Upload slides, a PDF or notes and Lexi will build your course outline.</p>
          {!q && !courseId && <button className="btn purple" onClick={() => setSp({ upload: '1' })}>Upload your first file</button>}</div>)}
      <div className="grid">
        {docs.data?.documents.map((d) => (
          <div className="card doc" key={d.id}>
            <div className="ftype">{d.fileType}</div>
            <div>
              {renaming?.id === d.id ? (
                <form className="row" onSubmit={(e) => { e.preventDefault(); act(api.patch(`/documents/${d.id}`, { title: renaming.title }), 'Renamed'); setRenaming(null); }}>
                  <input className="input" style={{ maxWidth: 300 }} autoFocus value={renaming.title} onChange={(e) => setRenaming({ ...renaming, title: e.target.value })} aria-label="New title" /><button className="btn sm">Save</button><button type="button" className="btn sm ghost" onClick={() => setRenaming(null)}>Cancel</button></form>
              ) : <h3 style={{ margin: 0 }}>{d.status === 'ready' ? <Link to={`/app/materials/${d.id}`}>{d.title}</Link> : d.title}</h3>}
              <div className="row small muted" style={{ gap: '.5rem' }}><StatusChip s={d.status} />{d.courseName && <span className="chip">{d.courseName}</span>}<span>{new Date(d.createdAt + 'Z').toLocaleDateString()}</span><span>{(d.sizeBytes / 1024 / 1024).toFixed(1)} MB</span>{d.status === 'ready' && <span>{d.topicCount} topics</span>}</div>
              {d.statusDetail && <p className="small" style={{ margin: '.3rem 0 0' }}>{d.status === 'failed' ? <FiAlertTriangle aria-hidden /> : null} {d.statusDetail}</p>}
            </div>
            <div className="acts row">
              {d.status === 'ready' && <Link className="btn sm purple" to={`/app/materials/${d.id}`}>Open</Link>}
              {['failed', 'ready'].includes(d.status) && <button className="btn sm ghost" onClick={() => act(api.post(`/documents/${d.id}/reprocess`), 'Re-analysing…')}>Re-analyse</button>}
              <button className="btn sm ghost" onClick={() => setRenaming({ id: d.id, title: d.title })}>Rename</button>
              <select className="input" style={{ width: 'auto', padding: '.25rem .5rem' }} aria-label={`Course for ${d.title}`} value={d.courseId || ''} onChange={(e) => act(api.patch(`/documents/${d.id}`, { courseId: e.target.value ? Number(e.target.value) : null }), 'Moved')}>
                <option value="">No course</option>{courses.data?.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <button className="btn sm danger" onClick={() => { if (confirm(`Delete “${d.title}”? Its lessons, quizzes and flashcards will be deleted too.`)) act(api.del(`/documents/${d.id}`), 'Deleted'); }}>Delete</button>
            </div>
          </div>))}
      </div>
      {open && <UploadModal courses={courses.data?.courses || []} onClose={() => setSp({})} onDone={docs.reload} />}
    </>
  );
}
