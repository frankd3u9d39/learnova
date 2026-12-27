import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiHome, FiBook, FiBookmark, FiCalendar, FiTrendingUp, FiUser, FiMenu } from 'react-icons/fi';
import { Routes, Route, Navigate, NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './app-context.jsx';
import Mascot from './Mascot.jsx';
import Logo from "./Logo.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import ChalkLayer from "./ChalkLayer.jsx";
import ScrollLexi from "./ScrollLexi.jsx";
import Landing from './pages/Landing.jsx';
import { Login, Register, Forgot, Reset, VerifyEmail } from './pages/AuthPages.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Materials from './pages/Materials.jsx';
import DocumentPage from './pages/DocumentPage.jsx';
import Lesson from './pages/Lesson.jsx';
import { Notes, Planner } from './pages/Tools.jsx';
import Progress from './pages/Progress.jsx';
import Profile from './pages/Profile.jsx';

function Shell() {
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  if (user === undefined) return <div className="empty"><Mascot mood="think" size={120} /><p>Waking up your lecturer…</p></div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  const links = [['/app', 'Home', FiHome, true], ['/app/materials', 'My Materials', FiBook], ['/app/notes', 'Notes & Bookmarks', FiBookmark], ['/app/planner', 'Study Planner', FiCalendar], ['/app/progress', 'My Progress', FiTrendingUp], ['/app/profile', 'Profile', FiUser]];
  return (
    <div className="shell">
      <div className="topbar">
        <Link to="/app" className="brand" aria-label="Learnova home"><Logo theme="dark" size={34} /></Link>
        <div className="row" style={{ gap: '.5rem' }}><ThemeToggle /><button className="btn sm" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu"><FiMenu aria-hidden /> Menu</button></div>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? 'open' : ''}`} aria-label="Main navigation">
        <Link to="/app" className="brand" aria-label="Learnova home" onClick={() => setOpen(false)}><Logo theme="dark" size={42} /></Link>
        {links.map(([to, label, Icon, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav ${isActive ? 'active' : ''}`} onClick={() => setOpen(false)}><Icon aria-hidden size={19} />{label}</NavLink>
        ))}
        <div className="spacer" />
        <div className="small" style={{ padding: '0 .8rem', color: '#a9a3c2' }}>{user.fullName}</div>
        <button className="btn sm ghost" onClick={logout}>Log out</button>
      </aside>
      <main className="main" id="main">
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}><Outlet /></motion.div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/reset-password" element={<Reset />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/app" element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="materials" element={<Materials />} />
          <Route path="materials/:id" element={<DocumentPage />} />
          <Route path="topics/:id" element={<Lesson />} />
          <Route path="notes" element={<Notes />} />
          <Route path="planner" element={<Planner />} />
          <Route path="progress" element={<Progress />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<div className="empty"><Mascot mood="oops" size={120} /><h2>Page not found</h2><Link className="btn" to="/">Back home</Link></div>} />
      </Routes>
      <ScrollLexi />
      <ChalkLayer />
    </AppProvider>
  );
}
