import { useRef, useState } from 'react';
import { notify, notifyError } from './Toasts.jsx';

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const IMAGE_HELP = 'JPEG, PNG or WebP, up to 25 MB and 12000 pixels on a side. Convert HEIC (iPhone) or TIFF pictures to JPEG first.';

function Icon({ remove = false }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={remove ? 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7' : 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5'} /></svg>;
}

// A picture with Upload and Remove buttons. upload(file, onProgress) and remove() talk to the API; the picture
// shown is the saved one (source).
export function ImageUpload({ title, source, upload, remove, className = '', alt = '', previewClass = '' }) {
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  async function choose(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) { notify(`Choose a JPEG, PNG or WebP picture for the ${title.toLowerCase()}.`, { type: 'error' }); return; }
    if (file.size > 25 * 1024 * 1024) { notify('Choose a picture smaller than 25 MB.', { type: 'error' }); return; }
    setProgress(0);
    try { await upload(file, setProgress); notify(`${title} saved.`); }
    catch (error) { notifyError(error); }
    finally { setProgress(null); }
  }
  async function clear() {
    if (!confirm(`Remove the ${title.toLowerCase()}?`)) return;
    try { await remove(); notify(`${title} removed.`); } catch (error) { notifyError(error); }
  }
  const busy = progress !== null;
  return <div className={`image-upload ${className}`} aria-busy={busy}>
    {source ? <img className={`image-upload-preview ${previewClass}`} src={source} alt={alt || title} /> : <span className="image-upload-empty">No {title.toLowerCase()} yet</span>}
    <div className="school-logo-actions">
      <input ref={input} type="file" className="sr-only" aria-label={`Choose ${title.toLowerCase()}`} accept={IMAGE_TYPES.join(',')} onChange={choose} tabIndex={-1} />
      <button type="button" className="school-logo-upload" aria-label={`Upload ${title.toLowerCase()}`} title={`Upload ${title.toLowerCase()}`} disabled={busy} onClick={() => input.current.click()}><Icon /></button>
      {remove && <button type="button" className="school-logo-remove" aria-label={`Remove ${title.toLowerCase()}`} title={`Remove ${title.toLowerCase()}`} disabled={busy || !source} onClick={clear}><Icon remove /></button>}
    </div>
    {busy && <span className="upload-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(progress * 100)}><span style={{ width: `${Math.round(progress * 100)}%` }} /></span>}
  </div>;
}
