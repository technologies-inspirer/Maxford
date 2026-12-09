import { useEffect, useState } from 'react';
import { del, get, put, upload } from '../api/client.js';
import { Field } from './Shared.jsx';
import { IMAGE_HELP, ImageUpload } from './ImageUpload.jsx';
import { notify, notifyError } from './Toasts.jsx';

const FIELDS = ['name', 'description', 'email', 'address', 'country', 'state', 'city'];
const detailsOf = organization => Object.fromEntries(FIELDS.map(key => [key, organization[key] || '']));

export function OrganizationProfile() {
  const [organization, setOrganization] = useState(null);
  const [details, setDetails] = useState(null);
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState(false);
  const apply = value => { setOrganization(value); setDetails(detailsOf(value)); };
  useEffect(() => { get('/admin/organization').then(apply, notifyError); }, []);
  if (!organization) return <p className="portal-muted" role="status">Loading profile…</p>;
  const changed = FIELDS.some(key => details[key] !== (organization[key] || ''));
  const field = (key, label, options = {}) => <Field label={label} error={errors[key]}><input id={`organization-${key}`} value={details[key]} onChange={event => setDetails({ ...details, [key]: event.target.value })} {...options} /></Field>;
  const image = (kind, title) => <section className="organization-image-section" aria-labelledby={`organization-${kind}-title`}>
    <h2 id={`organization-${kind}-title`}>{title}</h2>
    <ImageUpload className="organization-image-panel" previewClass={`organization-image-preview ${kind}`} title={title} source={organization[kind]}
      upload={async (file, onProgress) => setOrganization(await upload(`/admin/organization/${kind}`, file, { method: 'PUT', onProgress }))}
      remove={async () => setOrganization(await del(`/admin/organization/${kind}`))} />
  </section>;

  async function save(event) {
    event.preventDefault();
    setBusy(true); setErrors({});
    try { apply(await put('/admin/organization', details)); notify('Organization profile saved.'); }
    catch (error) { setErrors(error.fields || {}); notifyError(error); }
    finally { setBusy(false); }
  }

  return <div className="organization-profile-page">
    <a className="school-back" href="#/admin" aria-label="Back to dashboard">&#8592;</a>
    <div className="organization-profile-heading"><h1>Profile</h1><span>Manage Profile</span></div>
    {image('logo', 'Logo')}
    {image('letterHead', 'Letter Head')}
    <form className="organization-details-panel" onSubmit={save} noValidate>
      <div className="organization-details-grid">
        {field('name', 'Name *', { maxLength: 150, autoComplete: 'organization' })}
        {field('description', 'Description', { maxLength: 1000 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
        {field('address', 'Address', { maxLength: 1000, autoComplete: 'street-address' })}
      </div>
      <div className="organization-location-grid">
        {field('country', 'Country', { maxLength: 100, autoComplete: 'country-name' })}
        {field('state', 'Province / State', { maxLength: 100, autoComplete: 'address-level1' })}
        {field('city', 'City', { maxLength: 100, autoComplete: 'address-level2' })}
      </div>
      <div className="school-edit-actions">
        <button type="button" className="portal-secondary" disabled={!changed || busy} onClick={() => { setDetails(detailsOf(organization)); setErrors({}); notify('Changes cancelled.', { type: 'info' }); }}>Cancel</button>
        <button className="portal-primary" disabled={!changed || busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
    <p className="organization-profile-note">{IMAGE_HELP}</p>
  </div>;
}
