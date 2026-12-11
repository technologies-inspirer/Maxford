import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useMobileLayout, usePortalDrawer } from './usePortalDrawer.js';
import { DemoNotice, Logo, Resources, SignOut } from './Shared.jsx';
import { SchoolRegister } from './SchoolRegister.jsx';
import { SchoolCreate, SchoolEdit } from './SchoolEdit.jsx';
import { OrganizationProfile } from './OrganizationProfile.jsx';
import { AdminDashboard } from './AdminDashboard.jsx';
import { AddSeries } from './AddSeries.jsx';
import { AssignClasses, AssignSubjects, SeriesBooks } from './AssignSubjects.jsx';
import { LibraryCards } from './LibraryCards.jsx';
import { LoadingScreen } from '../loading/LoadingScreen.jsx';
const BookManager = lazy(() => import('../authoring/BookManager.jsx'));

const links = [
  ['overview', 'Dashboard', '◫'],
  ['schools', 'School Register', '♙'],
  ['series', 'Add Series', '▤'],
  ['assign-classes', 'Assign Classes', '▦'],
  ['assign-subjects', 'Assign Subjects', '▧'],
  ['books', 'Series & Books', '▤'],
  ['pdf-activities', 'PDF & Activities', '✎'],
  ['library-cards', 'Library Cards', '▣'],
  ['profile', 'My Profile', '○']
];
// older addresses still open their page
const ALIASES = { dashboard: 'overview', users: 'schools', 'classes-subjects': 'books', 'subjects-books': 'assign-subjects', 'assign-subject-to-classes': 'assign-subjects' };

export function AdminPortal({ page = 'overview', segments = [], onBookOpen }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const mobile = useMobileLayout();
  const sidebarRef = useRef(null), closeRef = useRef(null), toggleRef = useRef(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  usePortalDrawer({ open: menuOpen, mobile, sidebarRef, closeRef, toggleRef, onClose: closeMenu });
  useEffect(closeMenu, [page, segments.join('/'), closeMenu]);
  const currentPage = ALIASES[page] || page;
  const selected = links.some(([id]) => id === currentPage) ? currentPage : 'overview';
  const isPlaceholder = false;
  // "Back to Library" from a book opened here returns to this page
  useEffect(() => { if (['books', 'pdf-activities'].includes(selected)) sessionStorage.setItem('mg.admin-return', location.hash); }, [selected, segments.join('/')]);

  return (
    <div className="portal admin-shell">
      <a className="portal-skip" href="#admin-main" onClick={event => {
        event.preventDefault();
        document.getElementById('admin-main').focus();
      }}>Skip to content</a>
      {mobile && menuOpen && <button className="portal-drawer-backdrop" aria-label="Close admin menu" tabIndex={-1} onClick={closeMenu} />}
      <aside id="admin-sidebar" ref={sidebarRef} className={`admin-sidebar admin-navigation-drawer${menuOpen ? ' is-open' : ''}`} inert={mobile && !menuOpen} role={mobile ? 'dialog' : undefined} aria-modal={mobile && menuOpen ? true : undefined} aria-label="Admin menu" onClick={event => { if (event.target.closest('a')) closeMenu(); }}>
        <div className="admin-brand">
          <Logo href="#/admin" />
          <button ref={closeRef} type="button" className="portal-drawer-close" aria-label="Close admin menu" onClick={closeMenu}>×</button>
          <span className="portal-eyebrow">Publisher workspace</span>
        </div>
        <nav id="admin-navigation" aria-label="Admin navigation" className={menuOpen ? 'open' : ''}>
          {links.map(([id, label, icon]) => (
            <a href={`#/admin/${id}`} key={id} className={selected === id ? 'active' : ''} aria-current={selected === id ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
              <span aria-hidden="true">{icon}</span>{label}
            </a>
          ))}
          <SignOut />
        </nav>
        <div className="sidebar-foot">
          <span className="portal-pill">Publisher workspace</span>
          <p>Small steps.<br />Wonderful discoveries.</p>
          <a href="#/admin/books">Book collection &#8599;</a>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-mobile-header" inert={mobile && menuOpen}>
          <button ref={toggleRef} type="button" className="portal-menu-toggle" aria-label="Open admin menu" aria-expanded={menuOpen} aria-controls="admin-sidebar" onClick={() => setMenuOpen(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg></button>
          <Logo href="#/admin" />
          <a href="#/admin/profile" className="portal-mobile-account" aria-label="My profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 22v-3a8 8 0 0 1 16 0v3" /></svg></a>
        </header>
        <div className="admin-workspace-content" inert={mobile && menuOpen}>
        <div className="portal-topline">
          {isPlaceholder ? <span>Maxford Global</span> : (
            <>
              <span>Maxford Global <span aria-hidden="true">/</span> {links.find(([id]) => id === selected)[1]}</span>
            </>
          )}
        </div>
        <main className="admin-main" id="admin-main" tabIndex="-1" key={selected}>
          {selected === 'overview' && <AdminDashboard />}
          {selected === 'schools' && (segments[0] === 'add' ? <SchoolCreate /> : segments[0] === 'edit' ? <SchoolEdit id={segments[1]} /> : <SchoolRegister />)}
          {selected === 'series' && <AddSeries />}
          {selected === 'assign-classes' && <AssignClasses />}
          {selected === 'assign-subjects' && <AssignSubjects />}
          {selected === 'pdf-activities' && <Suspense fallback={<LoadingScreen label="Opening PDF & Activities..." />}><BookManager segments={segments} onBookOpen={onBookOpen} /></Suspense>}
          {selected === 'books' && <SeriesBooks onBookOpen={onBookOpen} />}
          {selected === 'library-cards' && <LibraryCards />}
          {selected === 'resources' && <Resources />}
          {selected === 'profile' && <OrganizationProfile />}
        </main>
        {!isPlaceholder && <DemoNotice />}
        </div>
      </div>
    </div>
  );
}
