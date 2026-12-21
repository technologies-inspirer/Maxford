import { useCallback, useEffect, useMemo, useState } from 'react';
import { del, get, post, put, timezoneOffsetOf, toLocalInput } from '../api/client.js';
import { COUNTRIES, DEFAULT_COUNTRY, citiesOf, provincesOf } from '../data/locations.js';
import { Field, PasswordField } from './Shared.jsx';
import { notify, notifyError } from './Toasts.jsx';

export const SCHOOL_MODULES = ['Books', 'Resources', 'Paper Maker'];

const emptyProfile = {
  schoolName: '', description: '', address: '', country: DEFAULT_COUNTRY, province: '', city: '', phone: '',
  contactName: '', contactEmail: '', contactPhone: '', email: '', enabled: true, expiresAt: '', deviceLimit: 'unlimited', modules: ['Books']
};
const profileOf = account => ({
  schoolName: account.schoolName || '', description: account.description || '', address: account.address || '',
  country: account.country || DEFAULT_COUNTRY, province: account.province || '', city: account.city || '', phone: account.phone || '',
  contactName: account.contactName || '', contactEmail: account.contactEmail || '', contactPhone: account.contactPhone || '',
  email: account.email, enabled: account.enabled, expiresAt: toLocalInput(account.expiresAt),
  deviceLimit: account.deviceLimit == null ? 'unlimited' : String(account.deviceLimit), modules: account.modules || ['Books']
});
const requestOf = values => ({
  ...values,
  deviceLimit: values.deviceLimit === 'unlimited' ? null : Number(values.deviceLimit),
  expiresAt: values.expiresAt || null,
  timezoneOffset: timezoneOffsetOf(values.expiresAt)
});
const keyOf = item => `${item.seriesId}/${item.classId}/${item.subjectId}`;
const contentOf = account => ({ allContent: !!account.allContent, keys: (account.content || []).map(keyOf),
  demo: (account.content || []).filter(item => item.demo).map(keyOf), demoPages: String(account.demoPages || 12) });
const sameKeys = (a, b) => a.length === b.length && a.every(key => b.includes(key));

// The school's profile, principal/contact and account settings (email, status, expiry, devices, modules).
function ProfileForm({ values, onChange, errors, creating, password, setPassword }) {
  const set = patch => onChange({ ...values, ...patch });
  const input = (name, props = {}) => <input id={`school-${name}`} name={name} value={values[name]} onChange={event => set({ [name]: event.target.value })} {...props} />;
  const provinces = provincesOf(values.country), cities = citiesOf(values.country, values.province);
  const limited = values.deviceLimit !== 'unlimited';
  return <>
    <section className="school-edit-section" aria-labelledby="school-profile-title">
      <h2 id="school-profile-title">School</h2>
      <div className="school-edit-grid">
        <Field label="School Name *" error={errors.schoolName}>{input('schoolName', { maxLength: 150, required: true })}</Field>
        <Field label="Phone *" error={errors.phone}>{input('phone', { type: 'tel', maxLength: 50, required: true, placeholder: '+92 300 1234567' })}</Field>
        <Field label="Address *" error={errors.address} className="span-2">{input('address', { maxLength: 1000, required: true })}</Field>
        <Field label="Country *" error={errors.country}><select id="school-country" value={values.country} onChange={event => set({ country: event.target.value, province: '', city: '' })}>{COUNTRIES.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Province / Region *" error={errors.province}><select id="school-province" value={values.province} onChange={event => set({ province: event.target.value, city: '' })}><option value="">Select province or region</option>{provinces.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="City *" error={errors.city}><select id="school-city" value={values.city} disabled={!values.province} onChange={event => set({ city: event.target.value })}><option value="">{values.province ? 'Select city' : 'Select the province first'}</option>{cities.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Description" error={errors.description} className="span-2">{input('description', { maxLength: 1000 })}</Field>
      </div>
    </section>
    <section className="school-edit-section" aria-labelledby="school-contact-title">
      <h2 id="school-contact-title">Principal / Contact</h2>
      <div className="school-edit-grid">
        <Field label="Name *" error={errors.contactName}>{input('contactName', { maxLength: 150, required: true })}</Field>
        <Field label="Email" error={errors.contactEmail}>{input('contactEmail', { type: 'email', maxLength: 200 })}</Field>
        <Field label="Phone" error={errors.contactPhone}>{input('contactPhone', { type: 'tel', maxLength: 50 })}</Field>
      </div>
    </section>
    <section className="school-edit-section" aria-labelledby="school-account-title">
      <h2 id="school-account-title">Sign-in and access</h2>
      <div className="school-edit-grid">
        <Field label="Login Email *" error={errors.email} hint="The school signs in with this email.">{input('email', { type: 'email', maxLength: 200, required: true, autoComplete: 'off' })}</Field>
        {creating && <div className={errors.password ? 'has-error' : ''}><PasswordField id="school-password" label="Password *" value={password} onChange={setPassword} minLength={4} />{errors.password && <small className="field-error">{errors.password}</small>}</div>}
        <Field label="Expiry date and time (optional)" error={errors.expiresAt} hint="Leave empty for no expiry. Uses this device’s local time.">{input('expiresAt', { type: 'datetime-local' })}</Field>
        <fieldset className={`school-device-limit${errors.deviceLimit ? ' has-error' : ''}`}><legend>Device limit</legend>
          <label className="check-inline"><input type="radio" name="device-limit" checked={!limited} onChange={() => set({ deviceLimit: 'unlimited' })} />Unlimited</label>
          <label className="check-inline"><input type="radio" name="device-limit" checked={limited} onChange={() => set({ deviceLimit: limited ? values.deviceLimit : '1' })} />Limit to
            <input id="school-deviceLimit" type="number" min="1" max="1000" step="1" disabled={!limited} value={limited ? values.deviceLimit : ''} aria-label="Number of devices" aria-invalid={errors.deviceLimit ? true : undefined} onChange={event => set({ deviceLimit: event.target.value })} />devices</label>
          {errors.deviceLimit && <small className="field-error">{errors.deviceLimit}</small>}
          <small className="field-hint">Counts browsers signed in at the same time (sessions), not physical devices: a new browser, or private window, counts as one more.</small>
        </fieldset>
        <label className="check-inline school-enabled"><input type="checkbox" checked={values.enabled} onChange={event => set({ enabled: event.target.checked })} />Account enabled</label>
      </div>
      <fieldset className="school-edit-modules"><legend>School Modules</legend><div>{SCHOOL_MODULES.map(module => <label className={values.modules.includes(module) ? 'selected' : ''} key={module}><input type="checkbox" checked={values.modules.includes(module)} onChange={event => set({ modules: event.target.checked ? [...values.modules, module] : values.modules.filter(item => item !== module) })} />{module}<span aria-hidden="true">{values.modules.includes(module) ? '✓' : '+'}</span></label>)}</div></fieldset>
    </section>
  </>;
}

// Allowed content: every class with the subjects (and their series) the school may open. Saved on its own.
function ContentForm({ structure, value, onChange }) {
  const [seriesFilter, setSeriesFilter] = useState('');
  const seriesName = new Map(structure.series.map(item => [item.id, item.name]));
  const subjectName = new Map(structure.subjects.map(item => [item.id, item.name]));
  const rows = structure.classes.map(cls => ({
    ...cls,
    options: structure.seriesClassSubjects.filter(row => row.classId === cls.id && (!seriesFilter || row.seriesId === seriesFilter))
      .map(row => ({ ...row, key: `${row.seriesId}/${row.classId}/${row.subjectId}` }))
  })).filter(row => row.options.length);
  const allKeys = rows.flatMap(row => row.options.map(option => option.key));
  const toggle = (keys, on) => onChange({ ...value, keys: on ? [...new Set([...value.keys, ...keys])] : value.keys.filter(key => !keys.includes(key)) });
  return <div className="school-content">
    <label className="check-inline school-all-content"><input type="checkbox" checked={value.allContent} onChange={event => onChange({ ...value, allContent: event.target.checked })} /><span><b>All content</b> — every published book, including series and classes added later</span></label>
    <fieldset disabled={value.allContent} className="school-content-table">
      <label className="portal-field school-demo-pages">Demo pages<input type="number" min="1" max="500" step="1" value={value.demoPages} onChange={event => onChange({ ...value, demoPages: event.target.value })} /><small className="field-hint">A subject marked Demo opens only this many pages from the start of each book.</small></label>
      <div className="school-content-tools">
        <label className="portal-field">Filter by series<select value={seriesFilter} onChange={event => setSeriesFilter(event.target.value)}><option value="">All series</option>{structure.series.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <button type="button" className="portal-secondary" onClick={() => toggle(allKeys, true)}>Select all shown</button>
        <button type="button" className="portal-secondary" onClick={() => toggle(allKeys, false)}>Clear shown</button>
      </div>
      {rows.length ? <table><thead><tr><th scope="col">Class</th><th scope="col">Subjects (series)</th></tr></thead><tbody>{rows.map(row => {
        const keys = row.options.map(option => option.key);
        const all = keys.every(key => value.keys.includes(key)), some = !all && keys.some(key => value.keys.includes(key));
        return <tr key={row.id}><th scope="row"><label><input type="checkbox" checked={all} ref={node => { if (node) node.indeterminate = some; }} onChange={event => toggle(keys, event.target.checked)} />{row.name}</label></th>
          <td><div className="school-edit-subjects">{row.options.map(option => {
            const on = value.keys.includes(option.key);
            const demo = value.demo.includes(option.key);
            return <span className="school-subject-choice" key={option.key}><label className={on ? 'selected' : ''}><input type="checkbox" checked={on} onChange={event => toggle([option.key], event.target.checked)} /><span><bdi>{subjectName.get(option.subjectId)}</bdi> <span className="series-badge">{seriesName.get(option.seriesId)}</span></span></label>
              {on && <label className={demo ? 'selected' : ''}><input type="checkbox" checked={demo} aria-label={`${row.name} ${subjectName.get(option.subjectId)} demo only`} onChange={event => onChange({ ...value, demo: event.target.checked ? [...value.demo, option.key] : value.demo.filter(key => key !== option.key) })} /><span>Demo</span></label>}</span>;
          })}</div></td></tr>;
      })}</tbody></table> : <p className="portal-muted">No subjects are assigned to classes yet. Use Assign Classes and Assign Subjects first.</p>}
    </fieldset>
  </div>;
}
const itemsOf = ({ keys, demo }) => keys.map(key => { const [seriesId, classId, subjectId] = key.split('/'); return { seriesId, classId, subjectId, demo: demo.includes(key) }; });
const contentRequest = content => ({ allContent: content.allContent, demoPages: Number(content.demoPages) });

export function PasswordReset({ id, onDone }) {
  const [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await put(`/admin/accounts/${id}/password`, { password }); setPassword(''); notify('Password updated. The school’s devices were signed out.'); onDone?.(); }
    catch (failure) { setError(failure.fields?.password || failure.message); }
    finally { setBusy(false); }
  }
  return <form onSubmit={save} className="school-password-form" noValidate>
    <div className={error ? 'has-error' : ''}><PasswordField id={`reset-password-${id}`} label="New password" value={password} onChange={value => { setPassword(value); setError(''); }} minLength={4} />{error && <small className="field-error">{error}</small>}</div>
    <p className="portal-muted small">At least 4 characters. Every device signed in with this account is signed out.</p>
    <div className="portal-actions"><button type="button" className="portal-secondary" onClick={() => { setPassword(''); setError(''); onDone?.(); }}>Cancel</button><button className="portal-primary" disabled={busy || !password}>{busy ? 'Saving…' : 'Save Password'}</button></div>
  </form>;
}

function Sessions({ id, limit }) {
  const [data, setData] = useState(null), [busy, setBusy] = useState(false);
  const load = useCallback(() => get(`/admin/accounts/${id}/sessions`).then(setData, notifyError), [id]);
  useEffect(() => { load(); }, [load]);
  async function signOutAll() {
    if (!confirm('Sign this school out on every device? They can sign in again with the password.')) return;
    setBusy(true);
    try { const result = await del(`/admin/accounts/${id}/sessions`); notify(`${result.signedOut} ${result.signedOut === 1 ? 'device' : 'devices'} signed out.`); await load(); }
    catch (error) { notifyError(error); }
    finally { setBusy(false); }
  }
  return <section className="school-edit-section school-sessions" aria-labelledby="school-sessions-title">
    <h2 id="school-sessions-title">Signed-in devices</h2>
    <p><b>{data ? data.active : '…'}</b> signed in now · limit {limit == null ? 'Unlimited' : limit}</p>
    {data?.sessions?.length ? <ul className="school-session-list">{data.sessions.map(item => <li key={item.id}><span>{item.userAgent ? item.userAgent.replace(/\s*\(.*?\)\s*/g, ' ').slice(0, 80) : 'Browser'}</span><small>Signed in {new Date(item.createdAt).toLocaleString()} · last seen {new Date(item.lastSeenAt).toLocaleString()}</small></li>)}</ul> : null}
    <p className="portal-muted small">Each browser that is signed in counts as one device (one session). The count is not of physical hardware: clearing cookies or using another browser on the same computer counts again. Lowering the limit does not sign anyone out; use Sign out all devices.</p>
    <div className="portal-actions"><button type="button" className="portal-secondary" onClick={load}>Refresh</button><button type="button" className="portal-primary danger" disabled={busy || !data?.active} onClick={signOutAll}>Sign out all devices</button></div>
  </section>;
}

function useAccountData(id) {
  const [account, setAccount] = useState(null), [structure, setStructure] = useState(null), [missing, setMissing] = useState(false);
  const load = useCallback(async () => {
    try {
      const [loaded, shape] = await Promise.all([id ? get(`/admin/accounts/${encodeURIComponent(id)}`) : null, get('/admin/structure')]);
      setAccount(loaded); setStructure(shape);
      return loaded;
    } catch (error) { if (error.status === 404) setMissing(true); else notifyError(error); return null; }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  return { account, structure, missing, load };
}

export function SchoolEdit({ id }) {
  const { account, structure, missing, load } = useAccountData(id);
  const savedProfile = useMemo(() => account && profileOf(account), [account]);
  const savedContent = useMemo(() => account && contentOf(account), [account]);
  const [profile, setProfile] = useState(null), [content, setContent] = useState(null);
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState('');
  useEffect(() => { if (savedProfile) setProfile(savedProfile); }, [savedProfile]);
  useEffect(() => { if (savedContent) setContent(savedContent); }, [savedContent]);
  const [showPassword, setShowPassword] = useState(false);

  if (missing) return <div className="school-edit-page"><a className="school-back" href="#/admin/schools" aria-label="Back to School Register">&#8592;</a><section className="portal-empty"><h1>School not found</h1><p>It may have been removed. Return to School Register.</p><a href="#/admin/schools" className="portal-primary">School Register</a></section></div>;
  if (!account || !structure || !profile || !content) return <p className="portal-muted" role="status">Loading school…</p>;
  const profileChanged = JSON.stringify(profile) !== JSON.stringify(savedProfile);
  const contentChanged = content.allContent !== savedContent.allContent || content.demoPages !== savedContent.demoPages || !sameKeys(content.keys, savedContent.keys)
    || !sameKeys(content.demo.filter(key => content.keys.includes(key)), savedContent.demo);

  async function saveProfile(event) {
    event.preventDefault();
    setBusy('profile'); setErrors({});
    try { await put(`/admin/accounts/${account.id}/profile`, requestOf(profile)); notify('School profile saved.'); await load(); }
    catch (error) { setErrors(error.fields || {}); notifyError(error); }
    finally { setBusy(''); }
  }
  async function saveContent() {
    setBusy('content');
    try { await put(`/admin/accounts/${account.id}/content`, { ...contentRequest(content), items: itemsOf(content) }); notify('Allowed content saved.'); await load(); }
    catch (error) { notifyError(error); }
    finally { setBusy(''); }
  }

  return <div className="school-edit-page">
    <a className="school-back" href="#/admin/schools" aria-label="Back to School Register">&#8592;</a>
    <div className="portal-page-heading"><div><h1>{account.schoolName}</h1><p className="portal-muted">{account.email} · <span className={`status-badge${account.status !== 'active' ? ' inactive' : ''}`}>{account.status}</span></p></div><button type="button" className="portal-secondary" onClick={() => setShowPassword(!showPassword)}>Reset password</button></div>
    {showPassword && <section className="school-edit-section"><h2>Reset password</h2><PasswordReset id={account.id} onDone={() => { setShowPassword(false); load(); }} /></section>}
    <form className="school-edit-details" onSubmit={saveProfile} noValidate>
      <ProfileForm values={profile} onChange={setProfile} errors={errors} />
      <div className="school-edit-actions sticky-actions">
        <button type="button" className="portal-secondary" disabled={!profileChanged || !!busy} onClick={() => { setProfile(savedProfile); setErrors({}); notify('Profile changes cancelled.', { type: 'info' }); }}>Cancel</button>
        <button className="portal-primary" disabled={!profileChanged || !!busy}>{busy === 'profile' ? 'Saving…' : 'Save Profile'}</button>
      </div>
    </form>
    <Sessions id={account.id} limit={account.deviceLimit} />
    <section className="school-edit-section school-edit-classes" aria-labelledby="school-content-title">
      <h2 id="school-content-title">Allowed content</h2>
      <ContentForm structure={structure} value={content} onChange={setContent} />
      <div className="school-edit-actions">
        <button type="button" className="portal-secondary" disabled={!contentChanged || !!busy} onClick={() => { setContent(savedContent); notify('Content changes cancelled.', { type: 'info' }); }}>Cancel</button>
        <button type="button" className="portal-primary" disabled={!contentChanged || !!busy} onClick={saveContent}>{busy === 'content' ? 'Saving…' : 'Save Content'}</button>
      </div>
    </section>
  </div>;
}

export function SchoolCreate() {
  const { structure } = useAccountData(null);
  const [profile, setProfile] = useState(emptyProfile), [password, setPassword] = useState('');
  const [content, setContent] = useState({ allContent: true, keys: [], demo: [], demoPages: '12' });
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    setBusy(true); setErrors({});
    try {
      const created = await post('/admin/accounts', { ...requestOf(profile), password, ...contentRequest(content), content: itemsOf(content) });
      notify(`${profile.schoolName} saved.`);
      location.hash = `#/admin/schools/edit/${created.id}`;
    } catch (error) {
      setErrors(error.fields || {});
      notifyError(error);
      document.querySelector('.school-create-page [aria-invalid="true"]')?.focus();
    } finally { setBusy(false); }
  }
  return <div className="school-edit-page school-create-page">
    <a className="school-back" href="#/admin/schools" aria-label="Back to School Register">&#8592;</a>
    <div className="portal-page-heading"><div><h1>Add School</h1><p className="portal-muted">Fields with * are required</p></div></div>
    <form className="school-edit-details" onSubmit={save} noValidate>
      <ProfileForm values={profile} onChange={setProfile} errors={errors} creating password={password} setPassword={value => { setPassword(value); setErrors(current => ({ ...current, password: '' })); }} />
      <section className="school-edit-section school-edit-classes"><h2>Allowed content</h2>{structure ? <ContentForm structure={structure} value={content} onChange={setContent} /> : <p role="status">Loading…</p>}</section>
      <div className="school-edit-actions sticky-actions"><a href="#/admin/schools" className="portal-secondary">Cancel</a><button className="portal-primary" disabled={busy}>{busy ? 'Saving…' : 'Save School'}</button></div>
    </form>
  </div>;
}
