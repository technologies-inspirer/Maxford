import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { del, get, post, put, upload } from '../api/client.js';
import { useDemo } from '../portal/DemoContext.jsx';
import { Field, Modal } from '../portal/Shared.jsx';
import { ImageUpload } from '../portal/ImageUpload.jsx';
import { classesOf, subjectsOf, useStructure } from '../portal/useStructure.js';
import { notify, notifyError } from '../portal/Toasts.jsx';
import { ACTIVITY_KINDS, BUTTON_ICONS, MAX_VIDEOS, normalizeOverlays, youtubeId } from '../data/overlays.js';
import { IMAGE_ACCEPT, findQrCodes, imagePage, openPdf } from './pageImages.js';
import './bookManager.css';

const enc = encodeURIComponent;
const BASE = '#/admin/pdf-activities';
const searchHref = ({ seriesId, classId, subjectId }) => `${BASE}/search/${[seriesId, classId, subjectId].map(value => enc(value || '-')).join('/')}`;
const editHref = id => `${BASE}/edit/${enc(id)}`;
const uploadKey = id => `mg.upload.${id}`;

export default function BookManager({ segments = [], onBookOpen }) {
  if (segments[0] === 'edit' && segments[1]) return <BookEditor key={segments[1]} id={segments[1]} onBookOpen={onBookOpen} />;
  const filters = segments[0] === 'search' ? { seriesId: segments[1] === '-' ? '' : segments[1] || '', classId: segments[2] === '-' ? '' : segments[2] || '', subjectId: segments[3] === '-' ? '' : segments[3] || '' } : null;
  return <BookList filters={filters} onBookOpen={onBookOpen} />;
}

/* ---------- adding pages: a PDF (page by page) or pictures, at a position ---------- */

// Adds pages to an uploaded book, one request per page, from `position` on. Returns how many were added. The
// pages added so far stay if it stops; for a PDF the place is remembered so the same file can continue.
async function addPages(bookId, { pdf, images, position, from = 1 }, { onProgress, signal }) {
  let added = 0;
  const send = async (page, at) => {
    const created = await upload(`/admin/books/${enc(bookId)}/pages?position=${at}`, page.image, { signal, onProgress: part => onProgress?.({ part }) });
    await upload(`/admin/books/${enc(bookId)}/pages/${created.id}/thumbnail`, page.thumbnail, { method: 'PUT', signal }).catch(() => {});
    if (page.text) await put(`/admin/books/${enc(bookId)}/pages/${created.id}`, { overlays: [], text: page.text }).catch(() => {});
  };
  if (pdf) {
    const opened = await openPdf(pdf, signal);
    try {
      for await (const page of opened.pages(from)) {
        await send(page, position + added);
        added++;
        localStorage.setItem(uploadKey(bookId), JSON.stringify({ name: pdf.name, size: pdf.size, next: page.number + 1, total: page.total, position: position + added }));
        onProgress?.({ done: page.number, total: page.total });
      }
      localStorage.removeItem(uploadKey(bookId));
    } finally { opened.close(); }
    return added;
  }
  for (const [index, file] of images.entries()) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    await send(await imagePage(file), position + added);
    added++;
    onProgress?.({ done: index + 1, total: images.length });
  }
  return added;
}

function UploadProgress({ progress, onCancel }) {
  if (!progress) return null;
  const share = progress.total ? (progress.done + (progress.part || 0)) / progress.total : 0;
  return <div className="upload-status" role="status">
    <span>{progress.label} {progress.total ? `— page ${Math.min(progress.done + 1, progress.total)} of ${progress.total}` : '— opening…'}</span>
    <span className="upload-progress"><span style={{ width: `${Math.round(share * 100)}%` }} /></span>
    {onCancel && <button type="button" className="portal-secondary" onClick={onCancel}>Stop</button>}
  </div>;
}

function useUploader(bookId, onDone) {
  const [progress, setProgress] = useState(null);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const start = async (source, label) => {
    controller.current = new AbortController();
    setProgress({ label, done: 0, total: source.images?.length || 0 });
    let added = 0;
    try {
      added = await addPages(bookId, source, { signal: controller.current.signal, onProgress: step => setProgress(current => ({ ...current, ...step, part: step.part ?? 0 })) });
      notify(`${added} ${added === 1 ? 'page' : 'pages'} added.`);
    } catch (error) {
      if (error.name === 'AbortError') notify('Upload stopped. The pages already added are kept; choose the same PDF again to continue.', { type: 'info', duration: 8000 });
      else notifyError(error);
    } finally {
      setProgress(null);
      controller.current = null;
      await onDone?.();
    }
    return added;
  };
  return { progress, start, cancel: () => controller.current?.abort(), busy: !!progress };
}

/* ---------- the list: series, class and subject, then Search ---------- */

function LocationFields({ structure, value, onChange, errors = {}, prefix }) {
  const classes = value.seriesId ? classesOf(structure, value.seriesId) : [];
  const subjects = value.seriesId && value.classId ? subjectsOf(structure, value.seriesId, value.classId) : [];
  return <>
    <Field label="Series" error={errors.seriesId}><select id={`${prefix}-series`} value={value.seriesId} onChange={event => onChange({ seriesId: event.target.value, classId: '', subjectId: '' })}><option value="">Select a series</option>{structure.series.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    <Field label="Class" error={errors.classId}><select id={`${prefix}-class`} value={value.classId} disabled={!value.seriesId} onChange={event => onChange({ ...value, classId: event.target.value, subjectId: '' })}><option value="">{value.seriesId && !classes.length ? 'No classes assigned' : 'Select a class'}</option>{classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
    <Field label="Subject" error={errors.subjectId}><select id={`${prefix}-subject`} value={value.subjectId} disabled={!value.classId} onChange={event => onChange({ ...value, subjectId: event.target.value })}><option value="">{value.classId && !subjects.length ? 'No subjects assigned' : 'Select a subject'}</option>{subjects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
  </>;
}

function BookList({ filters, onBookOpen }) {
  const [structure] = useStructure();
  const [draft, setDraft] = useState(filters || { seriesId: '', classId: '', subjectId: '' });
  const [items, setItems] = useState(null);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    if (!filters) { setItems(null); return; }
    setDraft(filters);
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    get(`/admin/books?${params}`).then(result => setItems(result.items), notifyError);
  }, [filters?.seriesId, filters?.classId, filters?.subjectId]);
  if (!structure) return <p className="portal-muted" role="status">Loading…</p>;
  const name = (list, id) => list.find(item => item.id === id)?.name || '';
  const complete = draft.seriesId && draft.classId && draft.subjectId;

  return <div className="assignment-page book-manager">
    <a className="school-back" href="#/admin" aria-label="Back to dashboard">&#8592;</a>
    <div className="portal-page-heading"><div><h1>PDF &amp; Activities</h1><p className="portal-muted">Choose a series, class and subject, then Search</p></div><button type="button" className="portal-primary" disabled={!complete} title={complete ? '' : 'Choose a series, class and subject first'} onClick={() => setCreating(true)}>+ New book</button></div>
    <form className="assignment-filters" onSubmit={event => { event.preventDefault(); location.hash = searchHref(draft); }}>
      <LocationFields structure={structure} value={draft} onChange={setDraft} prefix="books-filter" />
      <div className="assignment-search"><button type="button" className="portal-secondary" onClick={() => { setDraft({ seriesId: '', classId: '', subjectId: '' }); location.hash = BASE; }}>Reset</button><button className="portal-primary">Search</button></div>
    </form>
    {!filters ? <p className="portal-muted">Search to see the books. Leave class or subject empty to see more.</p> : !items ? <p role="status">Loading books…</p> : items.length ? <div className="book-manager-grid">
      {items.map(book => <article key={book.id} className="book-manager-card">
        <img src={book.cover} alt="" loading="lazy" />
        <div>
          <h2><bdi>{book.title}</bdi></h2>
          <p className="portal-muted small">{name(structure.classes, book.classId)} · {name(structure.subjects, book.subjectId)} · {book.pageCount} pages</p>
          <p><span className={`status-badge${book.status === 'published' ? '' : ' inactive'}`}>{book.status === 'published' ? 'Published' : 'Draft'}</span> {book.source === 'bundled' && <span className="portal-pill">Comes with the app</span>}</p>
          <div className="portal-actions">
            <a className="portal-secondary" href={`#/book/${enc(book.id)}/read/1`} onClick={onBookOpen}>Open</a>
            <a className="portal-primary" href={editHref(book.id)}>Edit</a>
          </div>
        </div>
      </article>)}
    </div> : <div className="portal-empty"><h2>No books here yet</h2><p>{complete ? 'Use + New book to upload one.' : 'Choose a subject to add a book.'}</p></div>}
    {creating && <NewBook location={draft} names={{ series: name(structure.series, draft.seriesId), cls: name(structure.classes, draft.classId), subject: name(structure.subjects, draft.subjectId) }} onClose={() => setCreating(false)} />}
  </div>;
}

function NewBook({ location: place, names, onClose }) {
  const { loadCatalog } = useDemo();
  const [title, setTitle] = useState(''), [error, setError] = useState('');
  const [pdf, setPdf] = useState(null), [images, setImages] = useState([]);
  const [bookId, setBookId] = useState(null);
  const uploader = useUploader(bookId, async () => { loadCatalog().catch(() => {}); });
  async function save(event) {
    event.preventDefault();
    if (!title.trim()) { setError('Enter the book title.'); return; }
    try {
      const { id } = await post('/admin/books', { title, ...place });
      // with a PDF or pictures, the effect below adds the pages once the uploader knows this id
      setBookId(id);
      notify('Book saved as a draft.');
      if (!pdf && !images.length) { location.hash = editHref(id); onClose(); }
    } catch (failure) { setError(failure.fields?.title || failure.message); }
  }
  useEffect(() => {
    if (!bookId || (!pdf && !images.length)) return;
    uploader.start(pdf ? { pdf, position: 1 } : { images, position: 1 }, pdf ? `Adding “${pdf.name}”` : 'Adding pictures').then(() => { location.hash = editHref(bookId); onClose(); });
  }, [bookId]);
  return <Modal title="New book" onClose={uploader.busy ? () => {} : onClose}>
    <form onSubmit={save} noValidate>
      <p className="portal-muted small">{names.series} · {names.cls} · {names.subject}</p>
      <Field label="Title *" error={error}><input id="new-book-title" value={title} maxLength={200} autoFocus onChange={event => { setTitle(event.target.value); setError(''); }} /></Field>
      <Field label="PDF (optional)" hint="Each page becomes a picture page. Any number of pages; it uploads one page at a time."><input id="new-book-pdf" type="file" accept="application/pdf" disabled={uploader.busy} onChange={event => { setPdf(event.target.files?.[0] || null); setImages([]); if (!title && event.target.files?.[0]) setTitle(event.target.files[0].name.replace(/\.pdf$/i, '')); }} /></Field>
      <Field label="Or page pictures (optional)" hint="JPEG, PNG or WebP (GIF, BMP and AVIF are converted). HEIC/TIFF: convert to JPEG first. In file-name order."><input id="new-book-images" type="file" multiple accept={IMAGE_ACCEPT} disabled={uploader.busy} onChange={event => { setImages([...event.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))); setPdf(null); }} /></Field>
      <UploadProgress progress={uploader.progress} onCancel={uploader.cancel} />
      <div className="portal-actions"><button type="button" className="portal-secondary" disabled={uploader.busy} onClick={onClose}>Cancel</button><button className="portal-primary" disabled={uploader.busy || !!bookId}>Save</button></div>
    </form>
  </Modal>;
}

/* ---------- the editor: details, cover, pages and their overlays ---------- */

const newId = prefix => `${prefix}-${crypto.randomUUID()}`;
const TEMPLATES = {
  'video-button': () => ({ id: newId('button'), type: 'video-button', x: 70, y: 8, label: 'Watch', icon: '▶️', bg: '#ffbf47', fg: '#17323a', title: '', videos: [{ title: '', url: '' }] }),
  qr: () => ({ id: newId('qr'), type: 'qr', x: 40, y: 40, w: 14, h: 10, title: 'Watch this', videos: [{ title: '', url: '' }] }),
  audio: () => ({ id: newId('audio'), type: 'audio', x: 35, y: 35, w: 20, h: 12, text: '', lang: 'en' }),
  activity: kind => ({ id: newId('activity'), type: 'activity', x: 10, y: 50, w: 60, h: 30, kind, title: ACTIVITY_KINDS[kind], button: { x: 72, y: 52 } })
};
const LABEL = { 'video-button': 'Video button', qr: 'QR code', audio: 'Audio area', activity: 'Activity' };

function BookEditor({ id, onBookOpen }) {
  const { loadCatalog } = useDemo();
  const [structure] = useStructure();
  const [book, setBook] = useState(null), [missing, setMissing] = useState(false);
  const [selected, setSelected] = useState(0);
  const load = useCallback(async () => {
    try { const data = await get(`/admin/books/${enc(id)}`); setBook(data); return data; }
    catch (error) { if (error.status === 404) setMissing(true); else notifyError(error); return null; }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const refresh = async () => { const data = await load(); loadCatalog().catch(() => {}); return data; };
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = event => { event.preventDefault(); event.returnValue = ''; };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (missing) return <div className="book-manager"><a className="school-back" href={BASE} aria-label="Back">&#8592;</a><div className="portal-empty"><h1>Book not found</h1><p>It may have been deleted.</p><a className="portal-primary" href={BASE}>PDF &amp; Activities</a></div></div>;
  if (!book || !structure) return <p className="portal-muted" role="status">Loading book…</p>;
  const page = book.pages[Math.min(selected, book.pages.length - 1)];
  const back = searchHref(book);
  const choosePage = index => { if (dirty && !confirm('This page has unsaved changes. Leave them?')) return; setDirty(false); setSelected(index); };

  return <div className="book-manager book-editor">
    <a className="school-back" href={back} aria-label="Back to the book list" onClick={event => { if (dirty && !confirm('This page has unsaved changes. Leave them?')) event.preventDefault(); }}>&#8592;</a>
    <BookHeader book={book} onChanged={refresh} onBookOpen={onBookOpen} back={back} />
    <div className="book-editor-top">
      <BookDetails book={book} structure={structure} onSaved={refresh} />
      <section className="portal-panel book-cover-panel"><h2>Cover</h2>
        <ImageUpload title="Cover" source={book.cover} previewClass="book-cover-preview"
          upload={async (file, onProgress) => { await upload(`/admin/books/${enc(book.id)}/cover`, file, { method: 'PUT', onProgress }); await refresh(); }}
          remove={book.customCover ? async () => { await del(`/admin/books/${enc(book.id)}/cover`); await refresh(); } : null} />
        <p className="portal-muted small">{book.customCover ? 'Own cover picture.' : book.source === 'bundled' ? 'The book’s own cover.' : 'Without a cover, the first page is shown.'}</p>
      </section>
    </div>
    <div className="book-workspace">
      <PageList book={book} selected={selected} onSelect={choosePage} onChanged={async (next) => { setDirty(false); const data = await refresh(); if (data && next !== undefined) setSelected(Math.max(0, Math.min(next, data.pages.length - 1))); }} />
      {page ? <PageEditor key={page.id} book={book} page={page} onDirty={setDirty} onSaved={async () => { setDirty(false); await refresh(); }} />
        : <div className="portal-empty book-workspace-empty"><h2>No pages yet</h2><p>Add pages from a PDF or pictures with the buttons on the left.</p></div>}
    </div>
  </div>;
}

function BookHeader({ book, onChanged, onBookOpen, back }) {
  const [busy, setBusy] = useState(false);
  const run = async (work, message) => { setBusy(true); try { await work(); notify(message); await onChanged(); } catch (error) { notifyError(error); } finally { setBusy(false); } };
  async function remove() {
    if (!confirm(`Delete “${book.title}” and all its ${book.pages.length} pages? This cannot be undone.`)) return;
    setBusy(true);
    try { await del(`/admin/books/${enc(book.id)}`); notify('Book deleted.'); location.hash = back; }
    catch (error) { notifyError(error); setBusy(false); }
  }
  return <div className="portal-page-heading book-editor-heading">
    <div><h1><bdi>{book.title}</bdi></h1><p className="portal-muted"><span className={`status-badge${book.status === 'published' ? '' : ' inactive'}`}>{book.status === 'published' ? 'Published' : 'Draft'}</span> {book.pages.length} pages {book.source === 'bundled' && '· comes with the app (its pages stay as they are)'}</p></div>
    <div className="portal-actions">
      <a className="portal-secondary" href={`#/book/${enc(book.id)}/read/1`} onClick={onBookOpen}>Open</a>
      {book.status === 'published'
        ? book.source === 'uploaded' && <button type="button" className="portal-secondary" disabled={busy} onClick={() => run(() => post(`/admin/books/${enc(book.id)}/unpublish`, {}), 'Book moved back to draft. Schools no longer see it.')}>Unpublish</button>
        : <button type="button" className="portal-primary" disabled={busy || !book.pages.length} onClick={() => run(() => post(`/admin/books/${enc(book.id)}/publish`, {}), 'Book published. Schools with this subject can open it.')}>Publish</button>}
      {book.source === 'uploaded' && <button type="button" className="portal-secondary danger" disabled={busy} onClick={remove}>Delete</button>}
    </div>
  </div>;
}

function BookDetails({ book, structure, onSaved }) {
  const saved = useMemo(() => ({ title: book.title, seriesId: book.seriesId, classId: book.classId, subjectId: book.subjectId, rtl: book.rtl }), [book]);
  const [value, setValue] = useState(saved), [errors, setErrors] = useState({}), [busy, setBusy] = useState(false);
  useEffect(() => { setValue(saved); }, [saved]);
  const changed = JSON.stringify(value) !== JSON.stringify(saved);
  async function save(event) {
    event.preventDefault();
    setBusy(true); setErrors({});
    try { await put(`/admin/books/${enc(book.id)}`, value); notify('Book details saved.'); await onSaved(); }
    catch (error) { setErrors(error.fields || {}); notifyError(error); }
    finally { setBusy(false); }
  }
  return <form className="portal-panel book-details" onSubmit={save} noValidate>
    <h2>Details</h2>
    <Field label="Title *" error={errors.title}><input id="book-title" value={value.title} maxLength={200} onChange={event => setValue({ ...value, title: event.target.value })} /></Field>
    <div className="book-details-place"><LocationFields structure={structure} value={value} errors={errors} prefix="book-place" onChange={place => {
      const rtl = place.subjectId !== value.subjectId ? !!structure.subjects.find(item => item.id === place.subjectId)?.rtl : value.rtl;
      setValue({ ...value, ...place, rtl });
    }} /></div>
    <label className="check-inline"><input type="checkbox" checked={value.rtl} onChange={event => setValue({ ...value, rtl: event.target.checked })} />Read right to left (Urdu, Islamiat)</label>
    <div className="portal-actions"><button type="button" className="portal-secondary" disabled={!changed || busy} onClick={() => { setValue(saved); setErrors({}); }}>Cancel</button><button className="portal-primary" disabled={!changed || busy}>{busy ? 'Saving…' : 'Save'}</button></div>
  </form>;
}

function PageList({ book, selected, onSelect, onChanged }) {
  const [where, setWhere] = useState('after');
  const pdfInput = useRef(null), imageInput = useRef(null);
  const uploader = useUploader(book.id, null);
  const uploaded = book.source === 'uploaded';
  const count = book.pages.length;
  const positionFor = () => ({ start: 1, end: count + 1, before: selected + 1, after: Math.min(selected + 2, count + 1) }[count ? where : 'end']);
  const resume = (() => { try { return JSON.parse(localStorage.getItem(uploadKey(book.id))); } catch { return null; } })();

  async function addFrom(source, label) {
    const position = source.position ?? positionFor();
    const added = await uploader.start({ ...source, position }, label);
    // show the first page that was added
    await onChanged(added ? position - 1 : undefined);
  }
  function choosePdf(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (resume && resume.name === file.name && resume.size === file.size && resume.next <= resume.total && confirm(`Continue “${file.name}” from page ${resume.next} of ${resume.total}?`)) {
      addFrom({ pdf: file, from: resume.next, position: Math.min(resume.position, count + 1) }, `Continuing “${file.name}”`);
      return;
    }
    addFrom({ pdf: file }, `Adding “${file.name}”`);
  }
  function chooseImages(event) {
    const files = [...event.target.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })); event.target.value = '';
    if (files.length) addFrom({ images: files }, `Adding ${files.length} ${files.length === 1 ? 'picture' : 'pictures'}`);
  }
  async function removePage() {
    const page = book.pages[selected];
    if (!page || !confirm(`Remove page ${page.position}? Its overlays are removed too. This cannot be undone.`)) return;
    try { await del(`/admin/books/${enc(book.id)}/pages/${page.id}`); notify(`Page ${page.position} removed.`); await onChanged(selected); }
    catch (error) { notifyError(error); }
  }

  return <aside className="page-list" aria-label="Pages">
    {uploaded && <div className="page-list-tools">
      <label className="portal-field">Add pages<select value={count ? where : 'end'} disabled={!count || uploader.busy} onChange={event => setWhere(event.target.value)}>
        <option value="start">At the start</option><option value="before">Before page {selected + 1}</option><option value="after">After page {selected + 1}</option><option value="end">At the end</option>
      </select></label>
      <div className="portal-actions">
        <button type="button" className="portal-secondary" disabled={uploader.busy} onClick={() => pdfInput.current.click()}>From PDF</button>
        <button type="button" className="portal-secondary" disabled={uploader.busy} onClick={() => imageInput.current.click()}>From pictures</button>
      </div>
      <input ref={pdfInput} type="file" accept="application/pdf" className="sr-only" tabIndex={-1} aria-label="Choose a PDF" onChange={choosePdf} />
      <input ref={imageInput} type="file" multiple accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} aria-label="Choose page pictures" onChange={chooseImages} />
      {resume && !uploader.busy && <p className="portal-muted small">“{resume.name}” stopped at page {resume.next - 1} of {resume.total}. Choose it again to continue.</p>}
      <UploadProgress progress={uploader.progress} onCancel={uploader.cancel} />
      <button type="button" className="portal-secondary danger" disabled={!count || uploader.busy} onClick={removePage}>Remove page {count ? selected + 1 : ''}</button>
    </div>}
    <ol className="page-thumbs">{book.pages.map((page, index) => <li key={page.id}>
      <button type="button" className={index === selected ? 'selected' : ''} aria-current={index === selected ? 'true' : undefined} onClick={() => onSelect(index)}>
        <img src={page.thumb} alt="" loading="lazy" /><span>{page.position}{page.overlays?.length ? ` · ${page.overlays.length}` : ''}</span>
      </button>
    </li>)}</ol>
  </aside>;
}

/* ---------- one page: overlays placed on the picture, and their settings ---------- */

function PageEditor({ book, page, onDirty, onSaved }) {
  const [items, setItems] = useState(() => structuredClone(page.overlays || []));
  const [text, setText] = useState(page.text || '');
  const [active, setActive] = useState(null);
  const [busy, setBusy] = useState(''), [problems, setProblems] = useState([]);
  const stage = useRef(null);
  const changed = JSON.stringify(items) !== JSON.stringify(page.overlays || []) || text !== (page.text || '');
  useEffect(() => { onDirty(changed); }, [changed]);
  const update = (id, patch) => setItems(list => list.map(item => item.id === id ? { ...item, ...patch } : item));
  const add = item => { setItems(list => [...list, item]); setActive(item.id); };
  const current = items.find(item => item.id === active);

  // dragging: a whole overlay, its corner (size) or an activity's button
  function drag(event, item, mode) {
    event.preventDefault(); event.stopPropagation();
    setActive(item.id);
    const rect = stage.current.getBoundingClientRect();
    const start = { x: event.clientX, y: event.clientY, item: structuredClone(item) };
    const clamp = (value, min, max) => Math.round(Math.min(max, Math.max(min, value)) * 100) / 100;
    const move = moveEvent => {
      const dx = (moveEvent.clientX - start.x) / rect.width * 100, dy = (moveEvent.clientY - start.y) / rect.height * 100;
      const o = start.item;
      if (mode === 'resize') update(item.id, { w: clamp(o.w + dx, 1, 100 - o.x), h: clamp(o.h + dy, 1, 100 - o.y) });
      else if (mode === 'button') update(item.id, { button: { x: clamp(o.button.x + dx, 0, 100), y: clamp(o.button.y + dy, 0, 100) } });
      else update(item.id, { x: clamp(o.x + dx, 0, 100 - (o.w || 0)), y: clamp(o.y + dy, 0, 100 - (o.h || 0)) });
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  }

  async function detectQr() {
    setBusy('qr');
    try {
      const found = await findQrCodes(page.url);
      const fresh = found.filter(code => !items.some(item => item.type === 'qr' && Math.abs(item.x - code.box[0]) < 2 && Math.abs(item.y - code.box[1]) < 2));
      if (!fresh.length) { notify(found.length ? 'These QR codes are already marked.' : 'No QR code found on this page. Add one by hand with QR code.', { type: 'info' }); return; }
      setItems(list => [...list, ...fresh.map(code => {
        const [x, y, w, h] = code.box;
        const link = youtubeId(code.data || '') ? code.data : '';
        return { id: newId('qr'), type: 'qr', x, y, w, h, title: 'Watch this', videos: [{ title: link ? 'Video' : '', url: link }] };
      })]);
      notify(`${fresh.length} QR ${fresh.length === 1 ? 'code' : 'codes'} found. Check each one, add its video titles and Save.`);
    } catch (error) { notifyError(error); }
    finally { setBusy(''); }
  }

  async function save() {
    const { errors } = normalizeOverlays(items);
    setProblems(errors);
    if (errors.length) { notify('Some overlays need attention — see the list under the tools.', { type: 'error' }); return; }
    setBusy('save');
    try { await put(`/admin/books/${enc(book.id)}/pages/${page.id}`, { overlays: items, text }); notify(`Page ${page.position} saved.`); await onSaved(); }
    catch (error) { notifyError(error); }
    finally { setBusy(''); }
  }

  return <div className="page-editor">
    <div className="page-stage-wrap">
      <div className="page-stage" ref={stage} style={{ aspectRatio: `${page.width || 3} / ${page.height || 4}` }} onPointerDown={() => setActive(null)}>
        <img src={page.url} alt={`Page ${page.position}`} draggable="false" />
        {items.map(item => <Overlay key={item.id} item={item} active={item.id === active} onDrag={drag} />)}
      </div>
      <p className="portal-muted small">Drag an overlay to move it; drag its corner to change its size.</p>
    </div>
    <aside className="page-tools" aria-label="Page tools">
      <h2>Page {page.position}</h2>
      <div className="page-tool-buttons">
        <button type="button" className="portal-secondary" onClick={() => add(TEMPLATES['video-button']())}>+ Video button</button>
        <button type="button" className="portal-secondary" onClick={() => add(TEMPLATES.qr())}>+ QR code</button>
        <button type="button" className="portal-secondary" onClick={() => add(TEMPLATES.audio())}>+ Audio area</button>
        {Object.entries(ACTIVITY_KINDS).map(([kind, name]) => <button key={kind} type="button" className="portal-secondary" onClick={() => add(TEMPLATES.activity(kind))}>+ {name}</button>)}
        <button type="button" className="portal-secondary" disabled={!!busy} onClick={detectQr}>{busy === 'qr' ? 'Looking…' : 'Find QR codes'}</button>
      </div>
      <ul className="overlay-list">{items.map((item, index) => <li key={item.id}><button type="button" className={item.id === active ? 'selected' : ''} onClick={() => setActive(item.id)}>{index + 1}. {LABEL[item.type]}{item.type === 'activity' ? ` (${ACTIVITY_KINDS[item.kind]})` : ''}<small>{item.label || item.title || item.text || ''}</small></button></li>)}</ul>
      {current && <OverlayForm key={current.id} item={current} onChange={patch => update(current.id, patch)} onRemove={() => { setItems(list => list.filter(item => item.id !== current.id)); setActive(null); }} />}
      <Field label="Page text (read aloud in Listen)"><textarea id={`page-text-${page.id}`} rows={3} maxLength={4000} value={text} onChange={event => setText(event.target.value)} /></Field>
      {!!problems.length && <ul className="overlay-problems" role="alert">{problems.slice(0, 8).map(problem => <li key={problem}>{problem}</li>)}</ul>}
      <div className="portal-actions sticky-actions">
        <button type="button" className="portal-secondary" disabled={!changed || !!busy} onClick={() => { setItems(structuredClone(page.overlays || [])); setText(page.text || ''); setProblems([]); setActive(null); }}>Cancel</button>
        <button type="button" className="portal-primary" disabled={!changed || !!busy} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save page'}</button>
      </div>
    </aside>
  </div>;
}

function Overlay({ item, active, onDrag }) {
  const cls = `overlay overlay-${item.type}${active ? ' active' : ''}`;
  if (item.type === 'video-button') return <button type="button" className={cls} style={{ left: `${item.x}%`, top: `${item.y}%`, background: item.bg, color: item.fg }} onPointerDown={event => onDrag(event, item, 'move')}><b>{item.icon}</b>{item.label || 'Button'}</button>;
  return <>
    <div className={cls} style={{ left: `${item.x}%`, top: `${item.y}%`, width: `${item.w}%`, height: `${item.h}%` }} onPointerDown={event => onDrag(event, item, 'move')}>
      <span className="overlay-name">{item.type === 'qr' ? 'QR' : item.type === 'audio' ? `🔊 ${item.text || ''}` : ACTIVITY_KINDS[item.kind]}</span>
      <span className="overlay-resize" onPointerDown={event => onDrag(event, item, 'resize')} aria-hidden="true" />
    </div>
    {item.type === 'activity' && <button type="button" className={`overlay overlay-activity-button${active ? ' active' : ''}`} style={{ left: `${item.button.x}%`, top: `${item.button.y}%` }} onPointerDown={event => onDrag(event, item, 'button')}>✏️ {item.title || ACTIVITY_KINDS[item.kind]}</button>}
  </>;
}

function VideoLinks({ videos, onChange, youtubeOnly }) {
  const set = (index, patch) => onChange(videos.map((video, at) => at === index ? { ...video, ...patch } : video));
  return <fieldset className="video-links"><legend>Videos {youtubeOnly ? '(YouTube)' : '(YouTube or a video file link)'}</legend>
    {videos.map((video, index) => <div className="video-link" key={index}>
      <input aria-label={`Video ${index + 1} title`} placeholder="Title, e.g. Story of Letter A" maxLength={120} value={video.title} onChange={event => set(index, { title: event.target.value })} />
      <input aria-label={`Video ${index + 1} link`} placeholder="https://youtu.be/…" maxLength={500} value={video.url} onChange={event => set(index, { url: event.target.value.trim() })} />
      <button type="button" className="portal-secondary" aria-label={`Remove video ${index + 1}`} disabled={videos.length === 1} onClick={() => onChange(videos.filter((_, at) => at !== index))}>×</button>
    </div>)}
    <button type="button" className="portal-secondary" disabled={videos.length >= MAX_VIDEOS} onClick={() => onChange([...videos, { title: '', url: '' }])}>+ Add video</button>
    <small className="field-hint">With more than one video, the reader shows the titles to choose from.</small>
  </fieldset>;
}

function OverlayForm({ item, onChange, onRemove }) {
  const [recording, setRecording] = useState(false);
  async function uploadAudio(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    setRecording(true);
    try { const { id } = await upload('/admin/assets/audio', file); onChange({ assetId: id }); notify('Recording added. Save the page to keep it.'); }
    catch (error) { notifyError(error); }
    finally { setRecording(false); }
  }
  return <div className="overlay-form">
    <h3>{LABEL[item.type]}</h3>
    {item.type === 'video-button' && <>
      <Field label="Button text"><input value={item.label} maxLength={40} onChange={event => onChange({ label: event.target.value })} /></Field>
      <Field label="Window title"><input value={item.title} maxLength={120} placeholder="Shown above the videos" onChange={event => onChange({ title: event.target.value })} /></Field>
      <div className="overlay-colours">
        <label>Button colour<input type="color" value={item.bg} onChange={event => onChange({ bg: event.target.value })} /></label>
        <label>Text colour<input type="color" value={item.fg} onChange={event => onChange({ fg: event.target.value })} /></label>
        <label>Icon<select value={item.icon} onChange={event => onChange({ icon: event.target.value })}>{BUTTON_ICONS.map(icon => <option key={icon}>{icon}</option>)}</select></label>
      </div>
      <VideoLinks videos={item.videos} onChange={videos => onChange({ videos })} />
    </>}
    {item.type === 'qr' && <>
      <Field label="Title"><input value={item.title} maxLength={120} onChange={event => onChange({ title: event.target.value })} /></Field>
      <VideoLinks videos={item.videos} onChange={videos => onChange({ videos })} youtubeOnly />
    </>}
    {item.type === 'audio' && <>
      <Field label="Word or sentence to say"><input value={item.text} maxLength={500} dir="auto" onChange={event => onChange({ text: event.target.value })} /></Field>
      <label className="portal-field">Voice<select value={item.lang} onChange={event => onChange({ lang: event.target.value })}><option value="en">English</option><option value="ur">Urdu</option></select></label>
      <Field label="Or a recording (MP3, M4A, OGG, WAV)" hint={item.assetId ? 'A recording is attached; it plays instead of the voice.' : ''}><input type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav,audio/x-wav,.mp3,.m4a,.ogg,.wav" disabled={recording} onChange={uploadAudio} /></Field>
      {item.assetId && <button type="button" className="portal-secondary" onClick={() => onChange({ assetId: undefined })}>Remove recording</button>}
    </>}
    {item.type === 'activity' && <>
      <label className="portal-field">Kind<select value={item.kind} onChange={event => onChange({ kind: event.target.value })}>{Object.entries(ACTIVITY_KINDS).map(([kind, name]) => <option key={kind} value={kind}>{name}</option>)}</select></label>
      <Field label="Title"><input value={item.title} maxLength={120} onChange={event => onChange({ title: event.target.value })} /></Field>
      <p className="portal-muted small">The box is the part of the page the child works on; its button opens it.</p>
    </>}
    <div className="overlay-position">{item.w !== undefined ? `Position ${item.x}%, ${item.y}% · size ${item.w}% × ${item.h}%` : `Position ${item.x}%, ${item.y}%`}</div>
    <button type="button" className="portal-secondary danger" onClick={onRemove}>Remove this {LABEL[item.type].toLowerCase()}</button>
  </div>;
}
