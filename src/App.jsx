import { useEffect, useRef, useState } from 'react';
import { BookPreview } from './components/BookPreview.jsx';
import { BookReader } from './components/BookReader.jsx';
import { SeriesPage } from './components/SeriesPage.jsx';
import { books } from './data/books.js';
import { series } from './data/series.js';
import { learningBookMetadata, libraryLink } from './data/learningCatalog.js';
import { DemoProvider, useDemo } from './portal/DemoContext.jsx';
import { LoginPage } from './portal/LoginPage.jsx';
import { AdminPortal } from './portal/AdminPortal.jsx';
import { UserPortal } from './portal/UserPortal.jsx';
import { SignOut } from './portal/Shared.jsx';
import { SiteHeader } from './components/SiteHeader.jsx';
import { GlobalLoader, LoadingScreen } from './loading/LoadingScreen.jsx';
import { Toasts } from './portal/Toasts.jsx';
import './portal/portal.css';
import './portal/mobile.css';
import './portal/backend-ui.css';

export function App() {
  return <DemoProvider><AppRoutes /><Toasts /><GlobalLoader /></DemoProvider>;
}

function AppRoutes() {
  const { account, assignedBooks, catalog, version, blocked } = useDemo();
  const [route, setRoute] = useState(readRoute);
  const [introNext, setIntroNext] = useState(false);
  const cameFromReader = useRef(false);
  const lastLibraryRoute = useRef('#/user/library');

  useEffect(() => {
    const updateRoute = () => setRoute(readRoute());
    window.addEventListener('hashchange', updateRoute);
    return () => window.removeEventListener('hashchange', updateRoute);
  }, []);
  // the catalog arrives after sign-in: read the route again so a book link opens once its book is known
  useEffect(() => { setRoute(readRoute()); }, [version]);

  useEffect(() => {
    if (route.type === 'user' && route.page === 'library') lastLibraryRoute.current = location.hash;
    if (!account) {
      document.title = 'Sign in — Maxford Global';
      return;
    }
    if (route.type === 'reader') {
      document.title = `${route.book.title} — Maxford Global`;
      cameFromReader.current = true;
    } else if (route.type === 'series') {
      document.title = `${route.item.name} — Maxford Global`;
    } else if (route.type === 'preview') {
      document.title = `${route.book.title} — Maxford Global`;
    } else {
      document.title = `${route.type === 'login' ? 'Sign in' : route.type === 'admin' ? 'Admin portal' : route.type === 'user' ? 'My Books' : 'Interactive Books'} — Maxford Global`;
    }
  }, [route, account?.id]);

  if (account === undefined) return <LoadingScreen label="Opening your library..." />;
  if (!account || route.type === 'login') {
    return <LoginPage blocked={blocked} />;
  }
  if (!catalog) return <LoadingScreen label="Opening your library..." />;
  if (route.type === 'admin' || route.type === 'user') {
    if (account.role !== (route.type === 'admin' ? 'admin' : 'user')) {
      return <div className="portal"><main className="user-main"><section className="portal-panel"><h1>Choose your workspace</h1><p>This page belongs to a different account type.</p><a className="portal-primary" href={`#/${account.role === 'admin' ? 'admin' : 'user'}`}>Open my workspace</a> <SignOut /></section></main></div>;
    }
    return route.type === 'admin'
      ? <AdminPortal page={route.page} segments={route.segments} onBookOpen={() => setIntroNext(true)} />
      : <UserPortal page={route.page} libraryRoute={route.segments} onBookOpen={() => setIntroNext(true)} />;
  }
  if (parts().book && !route.book) {
    return <div className="portal"><SiteHeader /><main className="user-main"><section className="portal-panel"><h1>This book isn’t in your library yet</h1><p>Ask your administrator to add it to your library.</p><a className="portal-primary" href={account.role === 'admin' ? '#/admin' : '#/user'}>Back to My Books</a></section></main></div>;
  }

  if (route.type === 'reader') {
    return (
      <BookReader
        key={route.book.id}
        intro={introNext}
        libraryHref={account.role === 'user' ? bookLibraryHref(route.book.id) || lastLibraryRoute.current : sessionStorage.getItem('mg.admin-return') || '#/admin/books'}
        onIntroConsumed={() => setIntroNext(false)}
      />
    );
  }
  if (route.type === 'series') {
    return <SeriesPage item={route.item} availableBooks={account?.role === 'user' ? assignedBooks : books} onBookOpen={() => setIntroNext(true)} />;
  }
  if (route.type === 'preview') {
    return (
      <BookPreview
        key={route.book.id}
        book={route.book}
        justClosed={cameFromReader.current}
        onBookOpen={() => setIntroNext(true)}
        onClosedAnimationComplete={() => { cameFromReader.current = false; }}
      />
    );
  }
  return account.role === 'user'
    ? <UserPortal onBookOpen={() => setIntroNext(true)} />
    : <AdminPortal onBookOpen={() => setIntroNext(true)} />;
}

// "Back to Library" from a book: its own class, series and subject in Explore Books
function bookLibraryHref(bookId) {
  const place = learningBookMetadata[bookId];
  return place && libraryLink(place.classId, place.seriesId, place.subjectId);
}

// the book named in the address, even when it is not in this account's library
function parts() {
  const value = location.hash.replace(/^#\/?/, '').split('/');
  return { book: value[0] === 'book' && value[1] };
}

function readRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(part => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  if (['login', 'admin', 'user'].includes(parts[0])) return { type: parts[0], page: parts[1] || (parts[0] === 'admin' ? 'overview' : 'books'), segments: parts.slice(2) };
  const book = parts[0] === 'book' ? books.find(item => item.id === parts[1]) : null;
  if (book && parts[2] === 'read') return { type: 'reader', book };

  const item = parts[0] === 'series' ? series.find(value => value.id === parts[1]) : null;
  if (item) return { type: 'series', item };
  if (book) return { type: 'preview', book };
  return { type: 'home' };
}
