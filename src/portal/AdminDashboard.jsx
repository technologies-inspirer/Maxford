import { useEffect, useState } from 'react';
import { useDemo } from './DemoContext.jsx';
import { download, get } from '../api/client.js';
import { notify, notifyError } from './Toasts.jsx';

const paths = {
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  book: 'M12 5v16 M3 3c4-1 6 0 9 2 3-2 5-3 9-2v16c-4-1-6 0-9 2-3-2-5-3-9-2Z',
  access: 'M4 4h16v16H4Z M8 8h8 M8 12h8 M8 16h5',
  series: 'M4 5h16v4H4Z M4 13h7v7H4Z M15 13h5v7h-5Z',
  plus: 'M12 5v14 M5 12h14',
  subject: 'M5 3h14v18H5Z M8 7h8 M8 11h8 M8 15h5',
  assign: 'M8 4H4v16h16v-8 M9 11l4 4L21 5',
  pdf: 'M14 2H5v20h14V7Z M14 2v6h5 M8 13h8 M8 17h5',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5'
};

function DashboardIcon({ name }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

function SummaryCard({ icon, count, label, detail, href, warm }) {
  return <a href={href} className={`admin-summary-card${warm ? ' warm' : ''}`}>
    <span className="admin-summary-icon"><DashboardIcon name={icon} /></span>
    <span className="admin-summary-copy"><strong>{count}</strong><span>{label}</span><small>{detail}</small></span>
  </a>;
}

const shortcuts = [
  ['schools', 'School Register', 'users'],
  ['pdf-activities', 'PDF & Activities', 'pdf'],
  ['series', 'Add Series', 'plus'],
  ['assign-classes', 'Assign Classes', 'assign'],
  ['assign-subjects', 'Assign Subjects', 'subject']
];

export function AdminDashboard() {
  const { account } = useDemo();
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { get('/admin/stats').then(setStats, notifyError); }, []);
  const count = value => stats ? value : '…';

  async function exportUsers() {
    setBusy(true);
    try { await download('/admin/accounts.csv', 'maxford-global-schools.csv'); notify('Schools exported.'); }
    catch (error) { notifyError(error); }
    finally { setBusy(false); }
  }

  return <div className="admin-dashboard">
    <section className="admin-welcome-banner" aria-labelledby="admin-dashboard-title">
      <p>Welcome back, {String(account.name || '').split(' ')[0]}.</p>
      <h1 id="admin-dashboard-title">Maxford Global Admin Portal</h1>
      <span><DashboardIcon name="access" />Publisher workspace <i aria-hidden="true">•</i> {count(stats?.signedInSessions)} signed-in school {stats?.signedInSessions === 1 ? 'device' : 'devices'}</span>
    </section>
    <div className="admin-summary-grid" aria-label="Dashboard overview and shortcuts">
      <SummaryCard icon="users" count={count(stats?.accounts)} label="Total Schools" detail={stats ? `${stats.activeAccounts} active ${stats.activeAccounts === 1 ? 'account' : 'accounts'}` : 'Loading'} href="#/admin/schools" />
      <SummaryCard icon="book" count={count(stats?.books)} label="Total Books" detail={stats ? `${stats.publishedBooks} published` : 'Loading'} href="#/admin/books" warm />
      <SummaryCard icon="access" count={count(stats?.assignedAccess)} label="Assigned Accesses" detail="Books each active school can open, added up" href="#/admin/schools" />
      {shortcuts.map(([id, label, icon]) => <a key={id} href={`#/admin/${id}`} className="admin-summary-card admin-shortcut-card"><span className="admin-summary-icon"><DashboardIcon name={icon} /></span><span className="admin-summary-copy"><span>{label}</span><small className="admin-shortcut-status"><span aria-hidden="true">✓</span> Available</small></span></a>)}
    </div>
    <div className="admin-export-row"><button type="button" className="admin-summary-card admin-export-card" onClick={exportUsers} disabled={busy}><span className="admin-summary-icon"><DashboardIcon name="download" /></span><span className="admin-summary-copy"><span>Export Data</span><small>Schools (.csv)</small></span><span className="admin-export-arrow" aria-hidden="true">↓</span></button></div>
    <p className="admin-dashboard-note">Counts come from the database. Assigned accesses count each active school’s published books separately.</p>
  </div>;
}
