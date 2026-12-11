import { useEffect, useMemo, useState } from 'react';
import { post, put } from '../api/client.js';
import { books } from '../data/books.js';
import { learningBookMetadata } from '../data/learningCatalog.js';
import { BookTile } from './BookCollection.jsx';
import { CheckList, Chips, EmptyState, Field } from './Shared.jsx';
import { bookCount, classesOf, subjectsOf, useStructure } from './useStructure.js';
import { notify, notifyError } from './Toasts.jsx';

const same = (a, b) => a.length === b.length && a.every(item => b.includes(item));

function SeriesSelect({ structure, value, onChange, id = 'assign-series' }) {
  return <Field label="Series"><select id={id} value={value} onChange={event => onChange(event.target.value)}>
    <option value="">Select a series</option>
    {structure.series.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select></Field>;
}

function PageHead({ title, text }) {
  return <>
    <a className="school-back" href="#/admin" aria-label="Back to dashboard">&#8592;</a>
    <div className="portal-page-heading"><div><h1>{title}</h1><p className="portal-muted">{text}</p></div></div>
  </>;
}

// Assign Classes: a series' classes, chosen from the list one under the other. Saved with Save; Cancel goes back
// to what is saved.
export function AssignClasses() {
  const [structure, reload] = useStructure();
  const [seriesId, setSeriesId] = useState('');
  const [draft, setDraft] = useState([]);
  const [busy, setBusy] = useState(false);
  const saved = useMemo(() => structure && seriesId ? classesOf(structure, seriesId).map(item => item.id) : [], [structure, seriesId]);
  useEffect(() => { setDraft(saved); }, [saved]);
  if (!structure) return <p className="portal-muted" role="status">Loading…</p>;
  const items = structure.classes.map(item => {
    const books = bookCount(structure, { seriesId, classId: item.id });
    return { ...item, locked: books > 0, note: books ? `${books} book${books === 1 ? '' : 's'}` : '' };
  });
  const changed = !same(draft, saved);

  async function save() {
    setBusy(true);
    try {
      await put(`/admin/series/${encodeURIComponent(seriesId)}/classes`, { classIds: draft });
      notify('Classes saved.');
      await reload(true);
    } catch (error) { notifyError(error); }
    finally { setBusy(false); }
  }

  return <div className="assignment-page assign-page">
    <PageHead title="Assign Classes" text="Choose the classes of each series" />
    <div className="assign-layout">
      <section className="portal-panel assign-panel">
        <SeriesSelect structure={structure} value={seriesId} onChange={setSeriesId} />
        {seriesId ? <>
          <CheckList legend="Classes" name="classes" items={items} value={draft} onChange={setDraft} />
          <p className="portal-muted small">A class that has books stays ticked; move or delete its books first.</p>
          <div className="portal-actions">
            <button type="button" className="portal-secondary" disabled={!changed || busy} onClick={() => { setDraft(saved); notify('Changes cancelled.', { type: 'info' }); }}>Cancel</button>
            <button type="button" className="portal-primary" disabled={!changed || busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </> : <p className="portal-muted">Select a series to choose its classes.</p>}
      </section>
      <section className="portal-panel assign-saved" aria-label="Saved classes">
        <h2>Saved</h2>
        {structure.series.map(item => <div key={item.id} className={`assign-saved-row${item.id === seriesId ? ' current' : ''}`}><b>{item.name}</b><Chips items={classesOf(structure, item.id)} empty="No classes yet" /></div>)}
      </section>
    </div>
  </div>;
}

// Assign Subjects: the subjects of one class of a series. A new subject can be added to the list here.
export function AssignSubjects() {
  const [structure, reload] = useStructure();
  const [seriesId, setSeriesId] = useState('');
  const [classId, setClassId] = useState('');
  const [draft, setDraft] = useState([]);
  const [busy, setBusy] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: '', rtl: false, error: '' });
  const saved = useMemo(() => structure && seriesId && classId ? subjectsOf(structure, seriesId, classId).map(item => item.id) : [], [structure, seriesId, classId]);
  useEffect(() => { setDraft(saved); }, [saved]);
  if (!structure) return <p className="portal-muted" role="status">Loading…</p>;
  const classes = seriesId ? classesOf(structure, seriesId) : [];
  const items = structure.subjects.map(item => {
    const books = bookCount(structure, { seriesId, classId, subjectId: item.id });
    return { ...item, locked: books > 0, note: [item.rtl ? 'right to left' : '', books ? `${books} book${books === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ') };
  });
  const changed = !same(draft, saved);

  async function save() {
    setBusy(true);
    try {
      await put(`/admin/series/${encodeURIComponent(seriesId)}/classes/${encodeURIComponent(classId)}/subjects`, { subjectIds: draft });
      notify('Subjects saved.');
      await reload(true);
    } catch (error) { notifyError(error); }
    finally { setBusy(false); }
  }
  async function addSubject(event) {
    event.preventDefault();
    try {
      const created = await post('/admin/subjects', { name: newSubject.name, rtl: newSubject.rtl });
      setNewSubject({ name: '', rtl: false, error: '' });
      notify(`${created.name} added to the subject list. Tick it and Save to assign it.`);
      await reload();
    } catch (error) { setNewSubject(current => ({ ...current, error: error.fields?.name || error.message })); }
  }

  return <div className="assignment-page assign-page">
    <PageHead title="Assign Subjects" text="Choose the subjects of each class in a series" />
    <div className="assign-layout">
      <section className="portal-panel assign-panel">
        <SeriesSelect structure={structure} value={seriesId} onChange={value => { setSeriesId(value); setClassId(''); }} />
        {seriesId && <Field label="Class"><select id="assign-class" value={classId} onChange={event => setClassId(event.target.value)}>
          <option value="">{classes.length ? 'Select a class' : 'No classes assigned yet'}</option>
          {classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></Field>}
        {seriesId && !classes.length && <p className="portal-muted small">Give this series its classes in <a className="portal-textlink" href="#/admin/assign-classes">Assign Classes</a> first.</p>}
        {classId ? <>
          <CheckList legend="Subjects" name="subjects" items={items} value={draft} onChange={setDraft} />
          <div className="portal-actions">
            <button type="button" className="portal-secondary" disabled={!changed || busy} onClick={() => { setDraft(saved); notify('Changes cancelled.', { type: 'info' }); }}>Cancel</button>
            <button type="button" className="portal-primary" disabled={!changed || busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </> : seriesId && classes.length ? <p className="portal-muted">Select a class to choose its subjects.</p> : null}
        <form className="assign-new-subject" onSubmit={addSubject} noValidate>
          <Field label="New subject" error={newSubject.error}><input id="new-subject-name" value={newSubject.name} maxLength={100} placeholder="e.g. Arabic" onChange={event => setNewSubject({ ...newSubject, name: event.target.value, error: '' })} /></Field>
          <label className="check-inline"><input type="checkbox" checked={newSubject.rtl} onChange={event => setNewSubject({ ...newSubject, rtl: event.target.checked })} />Read right to left (Urdu, Arabic)</label>
          <button className="portal-secondary" disabled={!newSubject.name.trim()}>Add to list</button>
        </form>
      </section>
      <section className="portal-panel assign-saved" aria-label="Saved subjects">
        <h2>Saved{seriesId ? `: ${structure.series.find(item => item.id === seriesId)?.name}` : ''}</h2>
        {seriesId ? classes.map(item => <div key={item.id} className={`assign-saved-row${item.id === classId ? ' current' : ''}`}><b>{item.name}</b><Chips items={subjectsOf(structure, seriesId, item.id)} empty="No subjects yet" /></div>)
          : <p className="portal-muted">Select a series to see its classes and subjects.</p>}
      </section>
    </div>
  </div>;
}

// Series & Books: every series with its classes, their subjects and books; the books open from here.
export function SeriesBooks({ onBookOpen }) {
  const [structure] = useStructure();
  const [seriesId, setSeriesId] = useState('');
  if (!structure) return <p className="portal-muted" role="status">Loading…</p>;
  const shown = structure.series.filter(item => !seriesId || item.id === seriesId);
  return <div className="assignment-page series-books-page">
    <PageHead title="Series & Books" text="Each series, its classes, subjects and books" />
    <div className="series-books-filter"><SeriesSelect structure={structure} value={seriesId} onChange={setSeriesId} id="series-books-series" /></div>
    {shown.map(item => {
      const classes = classesOf(structure, item.id);
      return <section key={item.id} className="portal-panel series-books-series">
        <div className="portal-page-heading"><h2>{item.name}</h2><span className="portal-pill">{bookCount(structure, { seriesId: item.id })} books</span></div>
        {classes.length ? classes.map(cls => {
          const subjects = subjectsOf(structure, item.id, cls.id);
          const classBooks = books.filter(book => learningBookMetadata[book.id]?.seriesId === item.id && learningBookMetadata[book.id]?.classId === cls.id);
          return <div key={cls.id} className="series-books-class">
            <h3>{cls.name}</h3>
            <div className="series-books-subjects">{subjects.length ? subjects.map(subject => <span key={subject.id} className="chip">{subject.name}<small>{bookCount(structure, { seriesId: item.id, classId: cls.id, subjectId: subject.id })}</small></span>) : <span className="portal-muted small">No subjects yet — <a className="portal-textlink" href="#/admin/assign-subjects">Assign Subjects</a></span>}</div>
            {!!classBooks.length && <div className="portal-book-grid">{classBooks.map(book => <BookTile key={book.id} book={book} onBookOpen={onBookOpen} showSeries={false} />)}</div>}
          </div>;
        }) : <EmptyState title="No classes yet">Assign classes to this series in <a className="portal-textlink" href="#/admin/assign-classes">Assign Classes</a>.</EmptyState>}
      </section>;
    })}
    <p className="portal-muted small">Add, edit and publish books in <a className="portal-textlink" href="#/admin/pdf-activities">PDF &amp; Activities</a>.</p>
  </div>;
}
