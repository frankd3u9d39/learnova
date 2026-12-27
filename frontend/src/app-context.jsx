import { AnimatePresence, motion } from 'framer-motion';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  const [toast, setToast] = useState('');
  const timer = useRef();

  useEffect(() => { api.get('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  const notify = useCallback((msg) => { setToast(msg); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3500); }, []);
  const logout = useCallback(async () => { await api.post('/auth/logout').catch(() => {}); setUser(null); }, []);

  return (
    <Ctx.Provider value={{ user, setUser, notify, logout }}>
      {children}
      <AnimatePresence>{toast && <motion.div className="toast" role="status" initial={{ opacity: 0, x: 80 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 80 }}>{toast}</motion.div>}</AnimatePresence>
    </Ctx.Provider>
  );
}

/** Small data-loading hook with loading + error state. */
export function useLoad(fn, deps) {
  const [state, set] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(() => {
    set((s) => ({ ...s, loading: true, error: '' }));
    return fn().then((data) => set({ data, error: '', loading: false })).catch((e) => set({ data: null, error: e.message, loading: false }));
  }, deps); // eslint-disable-line
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload, setData: (updater) => set((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })) };
}
