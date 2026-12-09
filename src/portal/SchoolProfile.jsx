import { useEffect, useState } from 'react';
import { del, get, put, upload } from '../api/client.js';
import { COUNTRIES, citiesOf, provincesOf } from '../data/locations.js';
import { Field } from './Shared.jsx';
import { IMAGE_HELP, ImageUpload } from './ImageUpload.jsx';
import { notify, notifyError } from './Toasts.jsx';

const FIELDS = ['schoolName', 'description', 'address', 'country', 'province', 'city', 'phone', 'contactName', 'contactEmail', 'contactPhone'];
const detailsOf = school => Object.fromEntries(FIELDS.map(key => [key, school[key] || '']));

// A school's own profile (its sign-in email, status and access are the administrator's).
export function SchoolProfile() {
  const [school, setSchool] = useState(null), [details, setDetails] = useState(null);
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState(false);
  const load = () => get('/me').then(result => { setSchool(result.school); if (result.school) setDetails(detailsOf(result.school)); }, notifyError);
  useEffect(() => { load(); }, []);
  if (!school || !details) return <p className="portal-muted" role="status">Loading school…</p>;
  const set = patch => setDetails({ ...details, ...patch });
  const changed = FIELDS.some(key => details[key] !== (school[key] || ''));
  const input = (key, props = {}) => <input id={`school-${key}`} value={details[key]} onChange={event => set({ [key]: event.target.value })} {...props} />;

  async function save(event) {
    event.preventDefault();
    setBusy(true); setErrors({});
    try { await put('/me/school', details); notify('School details saved.'); await load(); }
    catch (error) { setErrors(error.fields || {}); notifyError(error); }
    finally { setBusy(false); }
  }

  return <section className="school-profile school-profile-template" aria-labelledby="school-profile-heading">
    <a className="school-back" href="#/user" aria-label="Back to dashboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg></a>
    <h1 id="school-profile-heading">School</h1>
    <form onSubmit={save} noValidate>
      <div className="school-edit-grid">
        <Field label="School name *" error={errors.schoolName}>{input('schoolName', { maxLength: 150, autoComplete: 'organization' })}</Field>
        <Field label="Phone *" error={errors.phone}>{input('phone', { type: 'tel', maxLength: 50 })}</Field>
        <Field label="Address *" error={errors.address}>{input('address', { maxLength: 1000, autoComplete: 'street-address' })}</Field>
        <Field label="Description" error={errors.description}>{input('description', { maxLength: 1000 })}</Field>
        <Field label="Country *" error={errors.country}><select id="school-country" value={details.country} onChange={event => set({ country: event.target.value, province: '', city: '' })}>{COUNTRIES.map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Province / Region *" error={errors.province}><select id="school-province" value={details.province} onChange={event => set({ province: event.target.value, city: '' })}><option value="">Select province or region</option>{provincesOf(details.country).map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="City *" error={errors.city}><select id="school-city" value={details.city} disabled={!details.province} onChange={event => set({ city: event.target.value })}><option value="">Select city</option>{citiesOf(details.country, details.province).map(item => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Principal / contact *" error={errors.contactName}>{input('contactName', { maxLength: 150 })}</Field>
        <Field label="Contact email" error={errors.contactEmail}>{input('contactEmail', { type: 'email', maxLength: 200 })}</Field>
        <Field label="Contact phone" error={errors.contactPhone}>{input('contactPhone', { type: 'tel', maxLength: 50 })}</Field>
      </div>
      <div className="school-update-row">
        <button type="button" className="portal-secondary" disabled={!changed || busy} onClick={() => { setDetails(detailsOf(school)); setErrors({}); }}>Cancel</button>
        <button className="portal-primary" type="submit" disabled={!changed || busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
    <section className="school-logo-section" aria-labelledby="school-logo-heading">
      <h2 id="school-logo-heading">Logo</h2>
      <ImageUpload className="school-logo-panel" previewClass="school-logo-preview" title="School logo" source={school.logo}
        upload={async (file, onProgress) => { await upload('/me/school/logo', file, { method: 'PUT', onProgress }); await load(); }}
        remove={async () => { await del('/me/school/logo'); await load(); }} />
      <p className="portal-muted small">{IMAGE_HELP}</p>
    </section>
  </section>;
}
