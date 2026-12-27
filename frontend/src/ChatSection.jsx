import { useRef, useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FiSend, FiRefreshCw } from 'react-icons/fi';
import { streamPost } from './api.js';
import Mascot from './Mascot.jsx';

const GREETING = "Hi, I'm Lexi, Learnova's AI lecturer! Ask me how Learnova works, or for a study tip. What would you like to know?";
const SUGGESTIONS = ['How does Learnova work?', 'What files can I upload?', 'How should I revise for exams?', "Will you make things up if my slides don't cover something?"];

export default function ChatSection() {
  const [messages, setMessages] = useState([]); // real conversation; the greeting is display-only
  const [live, setLive] = useState(null);       // streaming reply
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scroller = useRef(null);
  const abort = useRef(null);

  useEffect(() => { const el = scroller.current; if (el) el.scrollTop = el.scrollHeight; }, [messages, live]);
  useEffect(() => () => abort.current?.abort(), []);

  async function send(text) {
    const q = text.trim();
    if (!q || busy) return;
    const history = [...messages, { role: 'user', content: q }];
    setMessages(history); setInput(''); setBusy(true); setLive('');
    abort.current = new AbortController();
    try {
      const full = await streamPost('/assistant', { messages: history.filter((m) => !m.error).slice(-10) }, setLive, abort.current.signal);
      setMessages((m) => [...m, { role: 'assistant', content: full }]);
    } catch (e) {
      if (e.name !== 'AbortError') setMessages((m) => [...m, { role: 'assistant', content: e.message, error: true }]);
    } finally { setLive(null); setBusy(false); }
  }

  return (
    <div className="chat-wrap">
      <div className="chat-side" data-reveal="left">
        <Mascot mood={busy ? 'think' : 'happy'} size={150} />
        <h3>Not sure yet? Just ask.</h3>
        <p className="muted">Lexi can explain how Learnova works, or help with a study question. Try one of these:</p>
        <div className="chat-chips">
          {SUGGESTIONS.map((s) => <button key={s} type="button" className="chip-btn" disabled={busy} onClick={() => send(s)}>{s}</button>)}
        </div>
      </div>

      <div className="chat-card" data-reveal="right">
        <div className="chat-head">
          <span className="chat-dot" aria-hidden /> <b>Lexi</b> <span className="small">online · usually replies in seconds</span>
          {messages.length > 0 && <button type="button" className="chat-reset" onClick={() => { abort.current?.abort(); setMessages([]); setLive(null); setBusy(false); }} aria-label="Start a new chat" title="New chat"><FiRefreshCw aria-hidden /></button>}
        </div>
        <div className="chat-log" ref={scroller} role="log" aria-live="polite" aria-label="Conversation with Lexi">
          <div className="bub ai"><Markdown remarkPlugins={[remarkGfm]}>{GREETING}</Markdown></div>
          {messages.map((m, i) => (
            <div key={i} className={`bub ${m.role === 'user' ? 'me' : 'ai'} ${m.error ? 'bad' : ''}`}>
              {m.role === 'user' ? m.content : <Markdown remarkPlugins={[remarkGfm]}>{m.content}</Markdown>}
            </div>
          ))}
          {live !== null && (
            <div className="bub ai">{live ? <Markdown remarkPlugins={[remarkGfm]}>{live}</Markdown> : <span className="typing-dots" aria-label="Lexi is typing"><i /><i /><i /></span>}</div>
          )}
        </div>
        <form className="chat-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={1000} placeholder="Ask Lexi a question…" aria-label="Message Lexi" disabled={busy} />
          <button className="btn purple sm" disabled={busy || !input.trim()} aria-label="Send message"><FiSend aria-hidden /> Send</button>
        </form>
        <p className="chat-note small muted">Lexi can make mistakes and can't see your files here. Free chat is limited, so create an account for lessons from your own slides.</p>
      </div>
    </div>
  );
}
