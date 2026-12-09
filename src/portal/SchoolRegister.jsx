import { ResponsiveTable } from './ResponsiveTable.jsx';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { del, get, post } from '../api/client.js';
import { Modal } from './Shared.jsx';
import { PasswordReset } from './SchoolEdit.jsx';
import { notify, notifyError } from './Toasts.jsx';

const STATUS = { active: 'Active', disabled: 'Disabled', expired: 'Expired' };
const when = value => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'No expiry';

function SchoolActions({ account, onAction }) {
  const [position, setPosition] = useState(null);
  const trigger = useRef(null), menu = useRef(null);
  useLayoutEffect(() => {
    if (!position || !menu.current) return;
    const rect = menu.current.getBoundingClientRect();
    const top = Math.max(12, Math.min(position.top, innerHeight - rect.height - 12));
    if (top !== position.top) setPosition({ ...position, top });
  }, [position]);
  useEffect(() => {
    if (!position) return;
    const close = event => { if (!trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) setPosition(null); };
    const key = event => { if (event.key === 'Escape') { setPosition(null); trigger.current?.focus(); } };
    const reset = event => { if (!(event.target instanceof Node) || !menu.current?.contains(event.target)) setPosition(null); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', key);
    window.addEventListener('resize', reset); window.addEventListener('scroll', reset, true);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', key); window.removeEventListener('resize', reset); window.removeEventListener('scroll', reset, true); };
  }, [position]);
  const actions = [
    ['Edit', 'edit'], ['Update Password', 'password'],
    ['Activate', 'activate', account.enabled], ['Deactivate', 'deactivate', !account.enabled],
    [`Sign out all devices (${account.activeSessions})`, 'signout', !account.activeSessions],
    [account.isHeadSchool ? 'Remove Head School' : 'Set as Head School', 'head']
  ];
  return <><button ref={trigger} type="button" className="portal-secondary school-actions-trigger" aria-label={`Actions for ${account.schoolName}`} aria-expanded={!!position} onClick={() => {
    const rect = trigger.current.getBoundingClientRect();
    setPosition(position ? null : { left: Math.max(8, Math.min(rect.left, innerWidth - 244)), top: Math.max(8, Math.min(rect.bottom + 4, innerHeight - 300)) });
  }}>⚙ Actions</button>{position && createPortal(<div ref={menu} className="portal school-action-menu" style={position} aria-label={`School actions for ${account.schoolName}`}>{actions.map(([label, type, disabled]) => <button key={type} disabled={!!disabled} type="button" onClick={() => { setPosition(null); onAction(type); }}>{label}</button>)}</div>, document.body)}</>;
}

function ImportSchools({ onClose, onSaved }) {
  const [rows, setRows] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function choose(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    setBusy(true); setRows([]); setError('');
    try { const { readSchoolWorkbook } = await import('./schoolImport.js'); const values = await readSchoolWorkbook(file); if (mounted.current) setRows(values); }
    catch (failure) { if (mounted.current) setError(failure.message); }
    finally { if (mounted.current) setBusy(false); }
  }
  async function save() {
    setBusy(true); setError('');
    try {
      const result = await post('/admin/accounts/import', { schools: rows.map(row => ({ schoolName: row.name, email: row.email, address: row.schoolProfile.address, city: row.schoolProfile.city, password: row.password })) });
      onSaved(`${result.imported} schools imported.`);
      onClose();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <Modal title="Import Schools from Excel" onClose={onClose}>
    <p className="portal-muted small">Use the template columns: School Name, Address, Username (email), City and Password. Up to 500 schools / 5 MB. The province comes from the city. Imported schools can open all content; add the phone and principal later through Edit.</p>
    {error && <p className="portal-feedback error" role="alert">{error}</p>}
    <div className="portal-actions"><button className="portal-secondary" disabled={busy} onClick={async () => { try { const { schoolImportTemplate, downloadSchoolTemplate } = await import('./schoolImport.js'); downloadSchoolTemplate(await schoolImportTemplate()); } catch (failure) { setError(failure.message); } }}>Download Template</button><label className="portal-field">Excel file<input aria-label="Import schools Excel file" type="file" accept=".xlsx" disabled={busy} onChange={choose} /></label></div>
    {busy && <p role="status">Working…</p>}
    {!!rows.length && <><p>{rows.length} schools ready to import.</p><ul className="school-import-preview">{rows.map((row, index) => <li key={index}><strong>{row.name}</strong><span>{row.email} · {row.schoolProfile.city || 'No city'}</span></li>)}</ul></>}
    <div className="portal-actions"><button className="portal-secondary" onClick={onClose}>Cancel</button><button className="portal-primary" disabled={busy || !rows.length} onClick={save}>Import Schools</button></div>
  </Modal>;
}

export function SchoolRegister() {
  const [search, setSearch] = useState(''), [city, setCity] = useState(''), [status, setStatus] = useState('');
  const [page, setPage] = useState(1), [size, setSize] = useState(20);
  const [data, setData] = useState(null), [selected, setSelected] = useState([]);
  const [dialog, setDialog] = useState(null);
  const query = useRef(0);

  const load = useCallback(async () => {
    const id = ++query.current;
    const params = new URLSearchParams({ page, size, ...(search.trim() ? { search: search.trim() } : {}), ...(city ? { city } : {}), ...(status ? { status } : {}) });
    try {
      const result = await get(`/admin/accounts?${params}`);
      if (id === query.current) setData(result);
    } catch (error) { notifyError(error); }
  }, [page, size, search, city, status]);
  useEffect(() => { const timer = setTimeout(load, search ? 250 : 0); return () => clearTimeout(timer); }, [load]);

  const items = data?.items || [];
  const pages = data ? Math.max(1, Math.ceil(data.total / size)) : 1;
  async function run(work, message) {
    try { await work(); notify(message); await load(); } catch (error) { notifyError(error); }
  }
  function action(type, school) {
    if (type === 'edit') { location.hash = `#/admin/schools/edit/${encodeURIComponent(school.id)}`; return; }
    if (type === 'activate' || type === 'deactivate') return run(() => post('/admin/accounts/status', { ids: [school.id], enabled: type === 'activate' }), `${school.schoolName} ${type === 'activate' ? 'activated' : 'deactivated'}.`);
    if (type === 'head') return run(() => post(`/admin/accounts/${school.id}/head-school`, {}), school.isHeadSchool ? 'Head school removed.' : `${school.schoolName} is now the head school.`);
    if (type === 'signout') return run(async () => { const result = await del(`/admin/accounts/${school.id}/sessions`); return result; }, `${school.schoolName}: all devices signed out.`);
    setDialog({ type, school });
  }

  return <div className="school-register-page">
    <a className="school-back" href="#/admin" aria-label="Back to dashboard">&#8592;</a>
    <div className="portal-page-heading"><div><h1>Schools</h1><p className="portal-muted">School accounts, their access and devices</p></div><div className="portal-actions"><button className="portal-secondary" onClick={() => setDialog({ type: 'import' })}>Import Excel</button><button className="portal-primary" onClick={() => { location.hash = '#/admin/schools/add'; }}>+ Add</button></div></div>
    <div className="school-register-filters">
      <label className="portal-field"><span className="sr-only">Search schools</span><input aria-label="Search schools" type="search" placeholder="Search school, email, city, address, contact or phone" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} /></label>
      <label className="portal-field"><span className="sr-only">Filter by city</span><select aria-label="Filter schools by city" value={city} onChange={event => { setCity(event.target.value); setPage(1); }}><option value="">All Cities</option>{(data?.cities || []).map(item => <option key={item}>{item}</option>)}</select></label>
      <label className="portal-field"><span className="sr-only">Filter by status</span><select aria-label="Filter schools by status" value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <button className="portal-secondary" onClick={() => { setSearch(''); setCity(''); setStatus(''); setPage(1); }}>Clear Filters</button>
    </div>
    {!!selected.length && <div className="school-bulk-actions"><span>{selected.length} selected</span>{[true, false].map(enabled => <button className="portal-secondary" key={String(enabled)} onClick={() => run(() => post('/admin/accounts/status', { ids: selected, enabled }), `Selected schools ${enabled ? 'activated' : 'deactivated'}.`).then(() => setSelected([]))}>{enabled ? 'Activate' : 'Deactivate'}</button>)}<button className="portal-secondary" onClick={() => setSelected([])}>Clear Selection</button></div>}
    <ResponsiveTable className="school-register-table" label="Schools register table"><table><caption className="sr-only">School accounts, location, devices, expiry and status</caption><thead><tr><th><input type="checkbox" aria-label="Select all schools on this page" checked={!!items.length && items.every(item => selected.includes(item.id))} onChange={event => setSelected(event.target.checked ? [...new Set([...selected, ...items.map(item => item.id)])] : selected.filter(id => !items.some(item => item.id === id)))} /></th>{['Actions', 'School Name', 'Login Email', 'City', 'Principal / Contact', 'Phone', 'Devices', 'Expiry', 'Status'].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>
      {items.map(item => <tr key={item.id}>
        <td><input type="checkbox" aria-label={`Select ${item.schoolName}`} checked={selected.includes(item.id)} onChange={event => setSelected(event.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))} /></td>
        <td><SchoolActions account={item} onAction={type => action(type, item)} /></td>
        <td>{item.schoolName}{item.isHeadSchool && <span className="school-head-label">Head School</span>}</td>
        <td>{item.email}</td>
        <td>{item.city || '—'}{item.province && <small className="table-email">{item.province}</small>}</td>
        <td>{item.contactName || '—'}</td>
        <td>{item.phone || '—'}</td>
        <td title="Signed-in browser sessions now, of the limit">{item.activeSessions} / {item.deviceLimit ?? '∞'}</td>
        <td>{when(item.expiresAt)}</td>
        <td><span className={`status-badge${item.status !== 'active' ? ' inactive' : ''}`}>{STATUS[item.status]}</span></td>
      </tr>)}
      {data && !items.length && <tr><td colSpan={10} className="assignment-no-results">No schools match your filters.</td></tr>}
      {!data && <tr><td colSpan={10} className="assignment-no-results" role="status">Loading schools…</td></tr>}
    </tbody></table></ResponsiveTable>
    <div className="assignment-pagination"><div><button className="portal-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {Math.min(page, pages)} of {pages}</span><button className="portal-secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div><label>Show<select aria-label="Schools per page" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1); }}>{[10, 20, 50, 100].map(value => <option key={value}>{value}</option>)}</select><span>{data?.total ?? 0} schools</span></label></div>
    {dialog?.type === 'import' && <ImportSchools onClose={() => setDialog(null)} onSaved={text => { notify(text); load(); }} />}
    {dialog?.type === 'password' && <Modal title={`Update Password — ${dialog.school.schoolName}`} onClose={() => setDialog(null)}><PasswordReset id={dialog.school.id} onDone={() => { setDialog(null); load(); }} /></Modal>}
  </div>;
}
