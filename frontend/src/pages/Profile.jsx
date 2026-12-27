import { useState } from 'react';
import { FiCheckCircle } from 'react-icons/fi';
import { api } from '../api.js';
import { useApp } from '../app-context.jsx';

export default function Profile() {
  const { user, setUser, notify } = useApp();
  const [f, setF] = useState({ fullName: user.fullName, university: user.university || '', department: user.department || '', courseOfStudy: user.courseOfStudy || '', level: user.level || '' });
  const [pw, setPw] = useState({ current: '', password: '' }); const [err, setErr] = useState(''); const [pwErr, setPwErr] = useState('');
  const upd = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault(); setErr('');
    if (Object.values(f).some((v) => !v.trim())) return setErr('Every field is required.');
    try { setUser((await api.patch('/auth/profile', f)).user); notify('Profile updated'); } catch (e2) { setErr(e2.message); }
  }
  async function changePw(e) {
    e.preventDefault(); setPwErr('');
    if (pw.password.length < 8 || !/[A-Za-z]/.test(pw.password) || !/[0-9]/.test(pw.password)) return setPwErr('New password: 8+ characters with a letter and a number.');
    try { await api.post('/auth/change-password', pw); setPw({ current: '', password: '' }); notify('Password changed. Other devices were signed out.'); } catch (e2) { setPwErr(e2.message); }
  }
  return (
    <>
      <div className="pagehead"><h1>Profile</h1></div>
      <div className="grid g2">
        <form className="card" onSubmit={save} noValidate><h2 style={{ fontSize: '1.6rem' }}>Academic information</h2>
          {err && <div className="alert error" role="alert">{err}</div>}
          <p className="small muted">{user.email} {user.emailVerified ? <>· verified <FiCheckCircle aria-hidden /></> : '· not verified'}</p>
          {[['fullName', 'Full name'], ['university', 'School / University'], ['department', 'Department / Class'], ['courseOfStudy', 'Course / Subjects'], ['level', 'Academic level / year']].map(([k, l]) => <div className="field" key={k}><label htmlFor={k}>{l}</label><input id={k} className="input" value={f[k]} onChange={upd(k)} /></div>)}
          <button className="btn purple">Save changes</button></form>
        <form className="card" onSubmit={changePw} noValidate><h2 style={{ fontSize: '1.6rem' }}>Change password</h2>
          {pwErr && <div className="alert error" role="alert">{pwErr}</div>}
          <div className="field"><label htmlFor="cp">Current password</label><input id="cp" className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></div>
          <div className="field"><label htmlFor="np">New password</label><input id="np" className="input" type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></div>
          <button className="btn">Update password</button></form>
      </div>
    </>
  );
}
