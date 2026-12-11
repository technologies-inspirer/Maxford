import { useState } from 'react';
import { post } from '../api/client.js';
import { Field, Modal } from './Shared.jsx';
import { CatalogPage } from './CatalogPage.jsx';
import { bookCount, classesOf, useStructure } from './useStructure.js';
import { notify } from './Toasts.jsx';

function CreateSeriesDialog({ onClose, onSaved }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setErrors({});
    try {
      const created = await post('/admin/series', { name, description });
      onSaved(created);
      onClose();
    } catch (error) {
      setErrors({ ...error.fields, form: Object.keys(error.fields || {}).length ? '' : error.message });
    } finally { setBusy(false); }
  }

  return <Modal title="Add Series" onClose={onClose}>
    <form onSubmit={submit} noValidate>
      {errors.form && <p className="portal-feedback error" role="alert">{errors.form}</p>}
      <Field label="Publisher"><input value="Maxford Global" readOnly /></Field>
      <Field label="Series name" error={errors.name}><input id="series-name" name="name" value={name} onChange={event => setName(event.target.value)} required maxLength={100} placeholder="e.g. Bright Minds Series" autoFocus /></Field>
      <Field label="Description (optional)" error={errors.description}><textarea id="series-description" name="description" value={description} onChange={event => setDescription(event.target.value)} maxLength={500} rows={3} placeholder="A short introduction to this series" /></Field>
      <p className="portal-muted small">A new series starts empty. Next, give it classes in Assign Classes and subjects in Assign Subjects.</p>
      <div className="portal-actions"><button type="button" className="portal-secondary" onClick={onClose}>Cancel</button><button type="submit" className="portal-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
    </form>
  </Modal>;
}

export function AddSeries() {
  const [structure, reload] = useStructure();
  const [open, setOpen] = useState(false);
  if (!structure) return <p className="portal-muted" role="status">Loading series…</p>;
  const fields = [
    { id: 'publisher', label: 'Publisher', initial: 'Maxford Global' },
    { id: 'name', label: 'Series', placeholder: 'Search series name' }
  ];
  const columns = [
    { id: 'publisher', label: 'Publisher', render: () => 'Maxford Global' },
    { id: 'name', label: 'Series' },
    { id: 'description', label: 'Description', render: row => row.description || 'Not added' },
    { id: 'classes', label: 'Classes', render: row => classesOf(structure, row.id).length || 'None yet' },
    { id: 'books', label: 'Books', render: row => bookCount(structure, { seriesId: row.id }) },
    { id: 'type', label: 'Status', render: row => <span className="portal-pill">{row.isOriginal ? 'Original' : 'New series'}</span> }
  ];
  return <CatalogPage title="Add Series" description="Create a series, then assign its classes and subjects" fields={fields} columns={columns} rows={structure.series} matches={(row, filters) => 'maxford global'.includes(filters.publisher.trim().toLowerCase()) && row.name.toLowerCase().includes(filters.name.trim().toLowerCase())} onAdd={() => setOpen(true)} emptyText="No series match your filters.">
    {open && <CreateSeriesDialog onClose={() => setOpen(false)} onSaved={created => { notify(`${created.name} saved. Assign its classes next.`); reload(true); }} />}
  </CatalogPage>;
}
