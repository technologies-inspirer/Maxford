import { cloneElement, useEffect, useRef, useState } from 'react';
import { useDemo } from './DemoContext.jsx';
import { ResourceOptions } from './ResourceOptions.jsx';

export function DemoNotice() {
  return <div className="demo-notice"><span className="demo-dot" />Maxford Global <span>Changes are saved to the database when you press Save.</span></div>;
}

// A form field with its own error under it (from the server's field errors); the input is marked invalid.
export function Field({ label, error, hint, children, className = '' }) {
  const id = children?.props?.id;
  return <label className={`portal-field${error ? ' has-error' : ''}${className ? ` ${className}` : ''}`}>{label}
    {children && cloneElement(children, { 'aria-invalid': error ? true : undefined, 'aria-describedby': error && id ? `${id}-error` : children.props['aria-describedby'] })}
    {hint && !error && <small className="field-hint">{hint}</small>}
    {error && <small className="field-error" id={id ? `${id}-error` : undefined}>{error}</small>}
  </label>;
}

// A list of checkboxes, one under the other, with Select All (its box shows "some" when only part is chosen).
export function CheckList({ legend, items, value, onChange, name, disabled = false, empty = 'Nothing to choose yet.' }) {
  const all = items.length > 0 && items.every(item => value.includes(item.id));
  const some = !all && items.some(item => value.includes(item.id));
  const allRef = useRef(null);
  useEffect(() => { if (allRef.current) allRef.current.indeterminate = some; }, [some]);
  return <fieldset className="check-list" disabled={disabled}>
    {legend && <legend>{legend}</legend>}
    {items.length ? <>
      <label className="check-list-all"><input ref={allRef} type="checkbox" checked={all} onChange={event => onChange(event.target.checked ? [...new Set([...value, ...items.map(item => item.id)])] : value.filter(id => !items.some(item => item.id === id && !item.locked)))} />Select All</label>
      {items.map(item => <label key={item.id} className={value.includes(item.id) ? 'selected' : ''}><input type="checkbox" name={name} value={item.id} checked={value.includes(item.id)} disabled={item.locked && value.includes(item.id)} onChange={event => onChange(event.target.checked ? [...value, item.id] : value.filter(id => id !== item.id))} /><bdi>{item.name}</bdi>{item.note && <small>{item.note}</small>}</label>)}
    </> : <p className="portal-muted small">{empty}</p>}
  </fieldset>;
}

export const Chips = ({ items, empty = 'None yet' }) => <div className="chip-row">{items.length ? items.map(item => <span className="chip" key={item.id || item}><bdi>{item.name || item}</bdi></span>) : <span className="portal-muted small">{empty}</span>}</div>;
// colour: the full-colour logo, for light pages (the sign-in page); otherwise the white one, which dark sidebars use
export function Logo({ href = '#/', colour = false }) {
  return <a className={`portal-logo${colour ? ' portal-logo-colour' : ''}`} href={href} aria-label="Maxford Global home"><img src={colour ? 'assets/maxford-logo-wide.png' : 'assets/logo-white.png'} alt="Maxford Global Learning" /></a>;
}
export function SignOut() {
  const { signOut } = useDemo();
  return <button type="button" className="portal-signout" onClick={async () => { await signOut(); location.hash = '#/login'; }}>Sign Out</button>;
}
export function Feedback({ message }) {
  return message ? <p className={`portal-feedback ${message.error ? 'error' : 'success'}`} role={message.error ? 'alert' : 'status'}>{message.text}</p> : null;
}
export function PasswordField({ id, label = 'Password', value, onChange, autoComplete = 'new-password', minLength = 8 }) {
  const [show, setShow] = useState(false);
  return <label className="portal-field" htmlFor={id}>{label}<span className="password-wrap"><input id={id} name={id} type={show ? 'text' : 'password'} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} required minLength={minLength} /><button type="button" aria-label={`${show ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span></label>;
}
export function EmptyState({ title, children }) {
  return <div className="portal-empty"><span aria-hidden="true">◇</span><h2>{title}</h2><p>{children}</p></div>;
}
export function Resources() {
  return <section className="portal-panel"><p className="portal-eyebrow">Learning materials</p><h1>Resources</h1><ResourceOptions showHeading={false} /></section>;
}
export function Modal({ title, children, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, []);
  return <dialog className="portal portal-dialog" ref={ref} aria-labelledby="portal-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === ref.current) onClose(); }}><div className="portal-dialog-head"><h2 id="portal-dialog-title">{title}</h2><button type="button" className="portal-secondary" aria-label="Close dialog" onClick={onClose}>✕</button></div>{children}</dialog>;
}
