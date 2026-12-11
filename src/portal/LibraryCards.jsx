import { useEffect, useState } from 'react';
import { del, get, upload } from '../api/client.js';
import { useDemo } from './DemoContext.jsx';
import { IMAGE_HELP, ImageUpload } from './ImageUpload.jsx';
import { useStructure } from './useStructure.js';
import { notifyError } from './Toasts.jsx';

// The pictures of the cards in Explore Books: one per class (Select Class) and one per subject of a class
// (Select Subject). A card without its own picture keeps the built-in artwork.
export function LibraryCards() {
  const { loadCatalog } = useDemo();
  const [structure] = useStructure();
  const [cards, setCards] = useState(null);
  const [classId, setClassId] = useState('');
  const load = () => get('/admin/library-cards').then(setCards, notifyError);
  useEffect(() => { load(); }, []);
  if (!structure || !cards) return <p className="portal-muted" role="status">Loading…</p>;
  const used = structure.classes.filter(item => structure.seriesClasses.some(row => row.classId === item.id));
  const subjects = classId ? structure.subjects.filter(item => structure.seriesClassSubjects.some(row => row.classId === classId && row.subjectId === item.id)) : [];
  const card = (kind, key, title) => <div className="library-card-item" key={`${kind}:${key}`}>
    <h3>{title}</h3>
    <ImageUpload title={`${title} card`} source={cards[`${kind}:${key}`]}
      upload={async (file, onProgress) => { await upload(`/admin/library-cards/${kind}/${key}`, file, { method: 'PUT', onProgress }); await load(); loadCatalog().catch(() => {}); }}
      remove={async () => { await del(`/admin/library-cards/${kind}/${key}`); await load(); loadCatalog().catch(() => {}); }} />
  </div>;
  return <div className="assignment-page library-cards-page">
    <a className="school-back" href="#/admin" aria-label="Back to dashboard">&#8592;</a>
    <div className="portal-page-heading"><div><h1>Library Cards</h1><p className="portal-muted">Pictures of the class and subject cards schools see in Explore Books</p></div></div>
    <section className="portal-panel"><h2>Class cards</h2>
      {used.length ? <div className="library-card-grid">{used.map(item => card('class', item.id, item.name))}</div> : <p className="portal-muted">Assign classes to a series first.</p>}
    </section>
    <section className="portal-panel"><h2>Subject cards</h2>
      <label className="portal-field">Class<select value={classId} onChange={event => setClassId(event.target.value)}><option value="">Select a class</option>{used.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {classId && (subjects.length ? <div className="library-card-grid">{subjects.map(item => card('subject', `${classId}/${item.id}`, item.name))}</div> : <p className="portal-muted">No subjects in this class yet.</p>)}
    </section>
    <p className="portal-muted small">{IMAGE_HELP} A wide picture (about 4 : 3) fits the cards best.</p>
  </div>;
}
