import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation, Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useApp } from '../app-context.jsx';
import Mascot from '../Mascot.jsx';
import Logo from '../Logo.jsx';

function Frame({ title, sub, mood = 'happy', children }) {
  return (
    <div className="authwrap">
      <div className="authart"><div><Mascot mood={mood} size={220} /><h2 style={{ marginTop: '1rem' }}>{sub}</h2></div></div>
      <div className="authform"><div className="box"><Link to="/" className="brand" style={{ padding: 0 }} aria-label="Learnova home"><Logo theme="light" size={44} /></Link><h1 style={{ fontSize: '2.4rem', margin: '1rem 0' }}>{title}</h1>{children}</div></div>
    </div>
  );
}

function Field({ label, name, form, set, errors, type = 'text', ...rest }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} className="input" type={type} value={form[name] || ''} onChange={(e) => set({ ...form, [name]: e.target.value })}
        aria-invalid={!!errors?.[name]} aria-describedby={errors?.[name] ? `${name}-e` : undefined} {...rest} />
      {errors?.[name] && <span id={`${name}-e`} className="err">{errors[name]}</span>}
    </div>
  );
}

const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e || '');

export function Login() {
  const { user, setUser } = useApp();
  const nav = useNavigate(); const loc = useLocation();
  const [form, set] = useState({ email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;
  async function submit(e) {
    e.preventDefault(); setErr('');
    if (!emailOk(form.email) || !form.password) return setErr('Enter your email and password.');
    setBusy(true);
    try { const r = await api.post('/auth/login', form); setUser(r.user); nav(loc.state?.from || '/app', { replace: true }); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <Frame title="Welcome back" sub="Your lecturer saved your seat.">
      <form onSubmit={submit} noValidate>
        {err && <div className="alert error" role="alert">{err}</div>}
        <Field label="Email" name="email" type="email" form={form} set={set} autoComplete="email" />
        <Field label="Password" name="password" type="password" form={form} set={set} autoComplete="current-password" />
        <button className="btn purple" disabled={busy} style={{ width: '100%' }}>{busy ? 'Signing in…' : 'Log in'}</button>
      </form>
      <p><Link to="/forgot-password">Forgot password?</Link></p>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </Frame>
  );
}

const LEVELS = ['JAMB candidate', 'WAEC candidate', 'NECO candidate', '100 level / Year 1', '200 level / Year 2', '300 level / Year 3', '400 level / Year 4', '500 level / Year 5+', 'Postgraduate'];

export function Register() {
  const { user, setUser, notify } = useApp();
  const nav = useNavigate();
  const [form, set] = useState({ fullName: '', email: '', password: '', university: '', department: '', courseOfStudy: '', level: '100 level / Year 1' });
  const [errors, setErrors] = useState({}); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;
  function check() {
    const e = {};
    if (form.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
    if (!emailOk(form.email)) e.email = 'Enter a valid email address.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) e.password = 'At least 8 characters with a letter and a number.';
    for (const k of ['university', 'department', 'courseOfStudy']) if (form[k].trim().length < 2) e[k] = 'Required.';
    return e;
  }
  async function submit(ev) {
    ev.preventDefault(); setErr('');
    const e = check(); setErrors(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { const r = await api.post('/auth/register', form); setUser(r.user); notify('Welcome to Learnova! Check your email to verify your address.'); nav('/app'); }
    catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  const p = { form, set, errors };
  return (
    <Frame title="Meet your lecturer" sub="Tell Lexi a bit about you so lessons fit your level." mood="cheer">
      <form onSubmit={submit} noValidate>
        {err && <div className="alert error" role="alert">{err}</div>}
        <Field label="Full name" name="fullName" autoComplete="name" {...p} />
        <Field label="Email" name="email" type="email" autoComplete="email" {...p} />
        <Field label="Password" name="password" type="password" autoComplete="new-password" {...p} />
        <Field label="School / University" name="university" {...p} />
        <div className="two"><Field label="Department / Class" name="department" {...p} /><Field label="Course / Subjects" name="courseOfStudy" {...p} /></div>
        <div className="field"><label htmlFor="level">Academic level</label>
          <select id="level" className="input" value={form.level} onChange={(e) => set({ ...form, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
        <button className="btn purple" disabled={busy} style={{ width: '100%' }}>{busy ? 'Creating account…' : 'Create my account'}</button>
      </form>
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </Frame>
  );
}

export function Forgot() {
  const [email, setEmail] = useState(''); const [done, setDone] = useState(false); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr('');
    if (!emailOk(email)) return setErr('Enter a valid email address.');
    setBusy(true);
    try { await api.post('/auth/forgot-password', { email }); setDone(true); } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <Frame title="Forgot password?" sub="It happens to the best students.">
      {done ? <div className="alert ok">If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.</div> : (
        <form onSubmit={submit} noValidate>{err && <div className="alert error" role="alert">{err}</div>}
          <div className="field"><label htmlFor="fe">Email</label><input id="fe" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <button className="btn purple" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>)}
      <p><Link to="/login">Back to log in</Link></p>
    </Frame>
  );
}

export function Reset() {
  const [sp] = useSearchParams(); const token = sp.get('token') || '';
  const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr('');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return setErr('Use at least 8 characters with a letter and a number.');
    setBusy(true);
    try { await api.post('/auth/reset-password', { token, password }); setDone(true); } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  }
  return (
    <Frame title="Choose a new password" sub="Fresh start!">
      {done ? <div className="alert ok">Password updated. <Link to="/login">Log in</Link></div> : (
        <form onSubmit={submit} noValidate>{err && <div className="alert error" role="alert">{err}</div>}
          <div className="field"><label htmlFor="np">New password</label><input id="np" className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <button className="btn purple" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button></form>)}
    </Frame>
  );
}

export function VerifyEmail() {
  const [sp] = useSearchParams(); const { user, setUser } = useApp();
  const [state, setState] = useState('working');
  useEffect(() => {
    api.post('/auth/verify-email', { token: sp.get('token') || '' })
      .then(() => { setState('ok'); if (user) setUser({ ...user, emailVerified: true }); }).catch(() => setState('bad'));
  }, []); // eslint-disable-line
  return (
    <Frame title="Email verification" sub="Almost there!" mood={state === 'bad' ? 'oops' : 'cheer'}>
      {state === 'working' && <p><span className="spinner" /> Verifying…</p>}
      {state === 'ok' && <div className="alert ok">Your email is verified. <Link to="/app">Go to your dashboard</Link></div>}
      {state === 'bad' && <div className="alert error">This link is invalid or has expired. Log in and request a new one from your dashboard.</div>}
    </Frame>
  );
}
