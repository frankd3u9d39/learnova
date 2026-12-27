import { useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { FaGraduationCap } from 'react-icons/fa';
import { FiCheck, FiArrowUpRight, FiLock, FiFileText, FiAlertCircle, FiArrowUp } from 'react-icons/fi';
import { Link, Navigate } from 'react-router-dom';
import Mascot from '../Mascot.jsx';
import Logo from "../Logo.jsx";
import ThemeToggle from "../ThemeToggle.jsx";
import { useLandingAnimations } from '../useLandingAnimations.js';
import MeetLexi from '../MeetLexi.jsx';
import StickyNote from '../StickyNote.jsx';
import NoteBoard from '../NoteBoard.jsx';
import ChatSection from '../ChatSection.jsx';
import { useApp } from '../app-context.jsx';

const DEMO = {
  'Simplify This': { mood: 'happy', text: '**Slide says:** "RAM is volatile primary memory."\n\nThink of RAM as your desk: big enough for what you are working on right now, but cleared when you leave. "Volatile" just means *it forgets when the power goes off.*' },
  'Give Another Example': { mood: 'cheer', text: 'Another way to see it: a whiteboard in a meeting room. Fast to write on and wipe, perfect for the discussion in progress, but nobody archives it. The hard drive is the filing cabinet.' },
  'Test My Understanding': { mood: 'think', text: 'Quick check\n\n1. Why does RAM lose its contents when the power is off?\n2. Which would you use to keep your thesis safely: RAM or an SSD?' },
};

const FAQ = [
  ['Who is Learnova for?', 'JAMB, WAEC and NECO candidates, university and tertiary students, and anyone else who wants a topic explained again.'],
  ['Is this just another PDF summariser?', 'No. Learnova reads your slides, builds a course outline, then teaches each topic like a lecturer: with definitions, analogies, worked examples and checks for understanding.'],
  ['Will it make things up?', 'Your lecturer cites the slide or page it is using, and labels anything from general knowledge as "Additional context". If your slides do not cover something, it says so.'],
  ['Which files can I upload?', 'PDF, PPTX, DOCX, DOC, TXT and PNG/JPG images (read with OCR). Scanned PDFs: upload the pages as images.'],
  ['Who can see my materials?', 'Only you. Files are stored privately and every request is checked against your account.'],
  ['Does it cost anything?', 'No. Learnova is free for students. AI usage is limited per day so everyone gets a turn.'],
];

const TIPS = [
  ['yellow', -4, 'Testing yourself beats re-reading.', true],
  ['pink', 3, 'Explain it out loud, like you are the lecturer.', false],
  ['blue', -2, 'Little and often. Space your revision over days.', true],
  ['green', 5, 'Ask \u201cwhy?\u201d three times. That is understanding.', false],
  ['orange', -5, 'Mark what confuses you, then ask Lexi.', true],
  ['yellow', 2, 'Sleep before the exam. Memory needs it.', false],
];

const TESTIMONIALS = [
  ['“I finally understood eigenvalues. The ‘real-life example’ button is my favourite.”', 'Demo student, 300 level Engineering'],
  ['“The quizzes explain *why* I was wrong. That alone is worth it.”', 'Demo student, 200L Biochemistry'],
  ['“I upload slides the night before and wake up with a study plan.”', 'Demo student, WAEC candidate'],
];

export default function Landing() {
  const { user } = useApp();
  const [tab, setTab] = useState('Simplify This');
  const [step, setStep] = useState(0);
  const root = useRef(null);
  useLandingAnimations(root, { enabled: !user, onStep: setStep });
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  if (user) return <Navigate to="/app" replace />;
  const d = DEMO[tab];
  return (
    <div ref={root}>
      <motion.div className="scroll-progress" style={{ scaleX: progress }} aria-hidden />
      <div className="wrap">
        <header className="nav-top">
          <Link to="/" className="brand" aria-label="Learnova home"><Logo theme="light" size={52} /></Link>
          <nav>
            <a className="l" href="#how">How it works</a><a className="l" href="#features">Features</a><a className="l" href="#chat">Ask Lexi</a><a className="l" href="#faq">FAQ</a>
            <Link className="l" to="/login">Log in</Link><ThemeToggle /><Link className="btn sm purple" to="/register">Start Learning</Link>
          </nav>
        </header>
        <div className="hero-wrap" data-lexi="hide"><div className="hero-panel"><section className="hero">
          <div>
            <p className="chip hero-in"><FaGraduationCap aria-hidden /> Free for JAMB · WAEC · NECO · University</p>
            <h1 aria-label="Your Notes. Your AI Lecturer. Your Understanding."><i className="w">Your</i> <i className="w">Notes.</i> <span><i className="w">Your</i> <i className="w">AI</i> <i className="w">Lecturer.</i></span> <em><i className="w">Your</i> <i className="w">Understanding.</i></em></h1>
            <p className="lead hero-in">Upload what you are studying and Lexi, your AI lecturer, explains it in simple language, at your own pace, as many times as you need.</p>
            <div className="row hero-in">
              <Link className="btn lg purple" to="/register">Start Learning <FiArrowUpRight aria-hidden /></Link>
              <a className="btn lg ghost" href="#how">See How It Works</a>
            </div>
            <div className="hero-badges hero-in" aria-label="Supported files">{['PDF','PowerPoint','Word','Images (OCR)','Plain text'].map((t) => <span key={t}><FiCheck aria-hidden /> {t}</span>)}</div>
            <p className="small hero-note hero-in" style={{ marginTop: '1rem' }}>Understand it, don't just memorise it.</p>
          </div>
          <div className="hero-art" aria-hidden>
            <div className="blob" /><Mascot mood="hero" size={310} />
            <span className="float a">Slide 12 <FiCheck aria-hidden /></span><span className="float b">Definition!</span><span className="float c">E = mc²</span>
            <StickyNote className="note-hero" color="yellow" rot={6} pin>Exam on Friday!<br />Start today.</StickyNote>
          </div>
        </section>
      </div></div>
      </div>
      <div className="marquee" aria-hidden><div>{Array(8).fill('UPLOAD • UNDERSTAND • PRACTISE • REMEMBER • ').join('')}</div></div>

      <section className="section" id="how" data-lexi="right" data-say="four easy steps"><div className="wrap rel">
        <StickyNote className="note-abs" color="pink" rot={5} data-reveal="fade"><b>To do:</b><ul className="note-list"><li className="done">Upload slides</li><li className="done">Meet Lexi</li><li>Ace the exam</li></ul></StickyNote>
        <h2 data-reveal>From slides to “ohhh, I get it” in four steps.</h2>
        <div className="grid g4 steps" style={{ marginTop: '2.5rem' }}>
          {[['Upload', 'Drop in a PDF, PowerPoint, Word file or photo of your notes.'], ['Outline', 'Lexi finds topics, definitions, formulas and examples, and builds your course outline.'], ['Learn', 'Pick a topic. Your lecturer teaches it in depth, with slide citations.'], ['Test', 'Quizzes explain every answer. Flashcards and revision notes follow.']].map(([t, p]) => (
            <div className="card" key={t} data-reveal="up"><h3>{t}</h3><p className="muted">{p}</p></div>))}
        </div>
      </div></section>

      <MeetLexi step={step} onStep={setStep} />

      <section className="section" id="features" data-lexi="left" data-say="here is what I can do"><div className="wrap rel">
        <StickyNote className="note-abs" color="blue" rot={-5} pin data-reveal="fade">Ask Lexi anything!<br />No question is too silly.</StickyNote>
        <h2 data-reveal>A lecturer who never runs out of patience.</h2>
        <div className="feat" style={{ marginTop: '2rem' }}>
          <div className="card wide yellow" data-reveal="left"><h3>Teaches, not summarises</h3><p>Ten-part lessons: meaning, deep explanation, worked examples, real-world uses, key points and a summary.</p></div>
          <div className="card wide lav" data-reveal="right"><h3>Grounded in your slides</h3><p>Citations to slide and page numbers. Outside knowledge is always labelled “Additional context”.</p></div>
          <div className="card" data-reveal="up"><h3>10 teaching controls</h3><p>Explain more, simplify, another example, real-life example, compare, test me…</p></div>
          <div className="card" data-reveal="up"><h3>Quizzes that explain</h3><p>MCQ, true/false, gap-fill, short answer and essays, with reasons, not just ticks.</p></div>
          <div className="card" data-reveal="up"><h3>Study tools</h3><p>Flashcards, formula sheets, revision notes, practice exams, planner and notes.</p></div>
        </div>
      </div></section>

      <section className="section" data-lexi="right" data-say="try the buttons"><div className="wrap">
        <h2 data-reveal>See the lecturer in action.</h2>
        <p className="small muted">Illustrative sample: the real thing teaches from <em>your</em> slides.</p>
        <div className="demo">
          <div className="slide" data-reveal="left"><small>Slide 7 · Computer Memory</small><h3 style={{ marginTop: '.4rem' }}>RAM</h3><ul><li>Volatile primary memory</li><li>Fast read / write</li><li>Holds running programs</li></ul></div>
          <div data-reveal="right">
            <div className="pill-tabs" role="tablist">{Object.keys(DEMO).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{k}</button>)}</div>
            <div className="row" style={{ alignItems: 'start', flexWrap: 'nowrap' }}>
              <Mascot mood={d.mood} size={84} /><div className="bubble" style={{ whiteSpace: 'pre-line' }}>{d.text.replace(/\*\*|\*/g, '')}</div>
            </div>
          </div>
        </div>
      </div></section>

      <section className="section" id="tips" data-lexi="left" data-say="drag the notes around!"><div className="wrap">
        <h2 data-reveal>Pinned to every student's wall.</h2>
        <p className="small muted">Six study habits that work, and that Learnova is built around.</p>
        <NoteBoard notes={TIPS} />
      </div></section>

      <section className="section" data-lexi="right" data-say="study smarter"><div className="wrap">
        <h2 data-reveal>Why students switch.</h2>
        <div className="grid g3" style={{ marginTop: '1.5rem' }}>
          <div className="card flat lav" data-reveal="up"><h3>Save hours</h3><p>No more decoding dense slides alone at 2 a.m.</p></div>
          <div className="card flat lav" data-reveal="up"><h3>Learn deeper</h3><p>Understand the “why” so exam questions stop surprising you.</p></div>
          <div className="card flat lav" data-reveal="up"><h3>See real progress</h3><p>Every statistic comes from your actual study activity.</p></div>
        </div>
        <h3 style={{ marginTop: '2.5rem' }}>What students say <span className="demo-tag">DEMO CONTENT</span></h3>
        <div className="grid g3">{TESTIMONIALS.map(([q, w]) => <div className="card flat" key={q} data-reveal="up"><p>{q.replace(/\*/g, '')}</p><p className="small muted">{w} <span className="demo-tag">demo</span></p></div>)}</div>
      </div></section>

      <section className="section" id="chat" data-lexi="left" data-say="ask me anything"><div className="wrap">
        <h2 data-reveal>Ask Lexi anything.</h2>
        <p className="small muted">A live chat with the same AI behind Learnova. No sign-up needed.</p>
        <ChatSection />
      </div></section>

      <section className="section" id="faq" data-lexi="right" data-say="good questions!"><div className="wrap" style={{ maxWidth: 820 }}>
        <h2 data-reveal>Questions, answered.</h2>
        {FAQ.map(([q, a]) => <details className="faq" key={q} data-reveal="up"><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>

      <section className="section" data-lexi="left" data-say="ready when you are"><div className="wrap"><div className="cta" data-reveal="pop">
        <StickyNote className="note-cta" color="yellow" rot={-7} pin>Class starts now!</StickyNote>
        <Mascot mood="cheer" size={110} />
        <h2 data-reveal>Ready to meet your lecturer?</h2>
        <p>Create your free account and upload your first set of notes.</p>
        <Link className="btn lg" to="/register">Start Learning <FiArrowUpRight aria-hidden /></Link>
      </div></div></section>

      <footer className="footer">
        <div className="footer-edge" aria-hidden />
        <div className="wrap footer-grid">
          <div className="f-brand">
            <Link to="/" className="brand" style={{ padding: 0 }} aria-label="Learnova home"><Logo theme="dark" size={50} /></Link>
            <p>Your personal AI lecturer. Upload your notes, learn every topic in depth, then test yourself. Free for students.</p>
            <StickyNote className="note-foot" color="yellow" rot={-4} pin>See you in class!</StickyNote>
          </div>
          <nav className="f-col" aria-label="Product"><h4>Product</h4><a href="#how">How it works</a><a href="#features">Features</a><a href="#chat">Ask Lexi</a><a href="#tips">Study tips</a><a href="#faq">FAQ</a></nav>
          <nav className="f-col" aria-label="Account"><h4>Account</h4><Link to="/register">Create an account</Link><Link to="/login">Log in</Link><Link to="/forgot-password">Reset password</Link></nav>
          <div className="f-col"><h4>Good to know</h4>
            <p><FiFileText aria-hidden /> PDF, PowerPoint, Word, text and images</p>
            <p><FiLock aria-hidden /> Your files are private to your account</p>
            <p><FiAlertCircle aria-hidden /> AI can make mistakes. Verify important facts.</p></div>
        </div>
        <div className="wrap footer-big" aria-hidden>{'learnova'.split('').map((c, i) => <span key={i}>{c}</span>)}</div>
        <div className="wrap footer-bottom">
          <span>© {new Date().getFullYear()} Learnova. A free community service project for students.</span>
          <button type="button" className="btn sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}><FiArrowUp aria-hidden /> Back to top</button>
        </div>
      </footer>
    </div>
  );
}
