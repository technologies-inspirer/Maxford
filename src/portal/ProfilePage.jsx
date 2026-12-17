import { useState } from 'react';
import { post, put } from '../api/client.js';
import { useDemo } from './DemoContext.jsx';
import { Field, PasswordField } from './Shared.jsx';
import { notify, notifyError } from './Toasts.jsx';

export function ProfilePage() {
  const { account } = useDemo();
  const [savedName, setSavedName] = useState(account.name);
  const [name, setName] = useState(account.name);
  const [nameError, setNameError] = useState('');
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({}), [busy, setBusy] = useState('');

  async function saveName(event) {
    event.preventDefault();
    setBusy('name'); setNameError('');
    try { const result = await put('/me/name', { name }); setSavedName(result.name); setName(result.name); notify('Your name is saved.'); }
    catch (error) { setNameError(error.fields?.name || error.message); }
    finally { setBusy(''); }
  }
  async function changePassword(event) {
    event.preventDefault();
    if (next !== confirm) { setErrors({ confirm: 'The new passwords do not match.' }); return; }
    setBusy('password'); setErrors({});
    try {
      await post('/auth/password', { currentPassword: current, newPassword: next });
      setCurrent(''); setNext(''); setConfirm('');
      notify('Password changed. Your other devices were signed out.');
    } catch (error) { setErrors(error.fields || {}); notifyError(error); }
    finally { setBusy(''); }
  }
  const fieldError = key => errors[key] && <small className="field-error">{errors[key]}</small>;

  const minimum = account.role === 'admin' ? 8 : 4;
  return <><div className="portal-page-heading"><div><p className="portal-eyebrow">Your account</p><h1>My Profile</h1></div><span className="portal-pill">{account.role === 'admin' ? 'Administrator' : 'School account'}</span></div>
    <div className="profile-grid">
      <section className="portal-panel"><h2>Your details</h2>
        <form onSubmit={saveName} noValidate>
          <Field label="Full name" error={nameError}><input id="profile-name" value={name} maxLength={150} onChange={event => { setName(event.target.value); setNameError(''); }} /></Field>
          <Field label="Sign-in email" hint="Only an administrator can change the sign-in email."><input id="profile-email" type="email" value={account.email} readOnly /></Field>
          <div className="portal-actions"><button type="button" className="portal-secondary" disabled={name === savedName || !!busy} onClick={() => setName(savedName)}>Cancel</button><button className="portal-primary" disabled={name === savedName || !!busy}>{busy === 'name' ? 'Saving…' : 'Save'}</button></div>
        </form>
      </section>
      <section className="portal-panel"><h2>Change password</h2><p className="portal-muted">Changing it signs out your other devices.</p>
        <form onSubmit={changePassword} noValidate>
          <div className={errors.currentPassword ? 'has-error' : ''}><PasswordField id="profile-current-password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" minLength={1} />{fieldError('currentPassword')}</div>
          <div className={errors.newPassword ? 'has-error' : ''}><PasswordField id="profile-new-password" label={`New password (at least ${minimum} characters)`} value={next} onChange={setNext} minLength={minimum} />{fieldError('newPassword')}</div>
          <div className={errors.confirm ? 'has-error' : ''}><PasswordField id="profile-confirm-password" label="Confirm new password" value={confirm} onChange={setConfirm} minLength={minimum} />{fieldError('confirm')}</div>
          <button className="portal-primary" disabled={!!busy || !current || !next}>{busy === 'password' ? 'Saving…' : 'Change password'}</button>
        </form>
      </section>
    </div></>;
}
