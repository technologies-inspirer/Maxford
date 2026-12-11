import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { books } from '../data/books.js';
import { series } from '../data/series.js';
import { get, onSessionLost, post, put, setCsrfToken } from '../api/client.js';
import { applyCatalog, structureSubjects } from '../api/catalog.js';
import { notify } from './Toasts.jsx';

// The signed-in account and its library, from the backend (backend/src). The name stays from the prototype so
// every screen keeps reading it through useDemo().
const AppContext = createContext(null);

export function DemoProvider({ children }) {
  const [user, setUser] = useState(undefined);          // undefined: still asking the server
  const [blocked, setBlocked] = useState('');
  const [catalog, setCatalog] = useState(null);
  const [version, setVersion] = useState(0);
  const [bookDraft, setBookDraft] = useState(null);
  const [savedBookDraft, setSavedBookDraft] = useState(null);
  const progressTimer = useRef(null);

  const loadCatalog = useCallback(async () => {
    const data = await get('/catalog');
    applyCatalog(data);
    setCatalog(data);
    setVersion(value => value + 1);
    return data;
  }, []);

  const startSession = useCallback(async session => {
    setCsrfToken(session.csrfToken);
    setUser(session.user);
    setBlocked('');
    try { await loadCatalog(); } catch (error) { notify(error.message, { type: 'error' }); }
  }, [loadCatalog]);

  useEffect(() => {
    get('/auth/session').then(session => {
      if (session.user) return startSession(session);
      setBlocked(session.blocked || '');
      setUser(null);
    }).catch(() => setUser(null));
    return onSessionLost(error => {
      setUser(null);
      setCatalog(null);
      setBlocked(['ACCOUNT_DISABLED', 'ACCOUNT_EXPIRED'].includes(error.code) ? error.code : '');
      notify(error.code === 'ACCOUNT_EXPIRED' ? 'This account’s access has expired.' : error.code === 'ACCOUNT_DISABLED' ? 'This account was disabled.' : 'You were signed out. Please sign in again.', { type: 'info' });
    });
  }, [startSession]);

  const signIn = useCallback(async (email, password) => {
    const session = await post('/auth/login', { email, password });
    await startSession(session);
    return session.user.role;
  }, [startSession]);

  const signOut = useCallback(async () => {
    try { await post('/auth/logout', {}); } catch { /* already signed out */ }
    setCsrfToken('');
    setUser(null);
    setCatalog(null);
  }, []);

  // The reading position, saved a moment after the page stops changing.
  const rememberPosition = useCallback((bookId, page) => {
    clearTimeout(progressTimer.current);
    progressTimer.current = setTimeout(() => {
      put('/progress', { bookId, page }).then(() => setCatalog(current => current && {
        ...current, progress: [{ bookId, page, updatedAt: new Date().toISOString() }, ...current.progress.filter(item => item.bookId !== bookId)]
      })).catch(() => {});
    }, 800);
  }, []);

  const value = useMemo(() => {
    const progress = {};
    if (user && catalog?.progress?.[0]) progress[user.id] = catalog.progress[0];
    return {
      user, account: user || null, blocked, catalog, version, loadCatalog, signIn, signOut,
      store: { signOut, rememberPosition },
      series: [...series],
      assignedBooks: catalog ? [...books] : [],
      customSubjects: catalog ? structureSubjects(catalog) : [],
      subjectAssignments: [],
      libraryCards: catalog?.libraryCards || {},
      progress,
      bookDraft, setBookDraft, savedBookDraft, setSavedBookDraft
    };
  }, [user, blocked, catalog, version, bookDraft, savedBookDraft]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useDemo = () => useContext(AppContext);
export const useApp = useDemo;
