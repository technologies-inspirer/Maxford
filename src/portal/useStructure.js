import { useCallback, useEffect, useState } from 'react';
import { get } from '../api/client.js';
import { notifyError } from './Toasts.jsx';
import { useDemo } from './DemoContext.jsx';

// Series, classes, subjects and what is assigned to what (GET /api/admin/structure), for the admin pages.
// reload() fetches it again after a save; the library's catalog is refreshed too, so readers see the change.
export function useStructure() {
  const { loadCatalog } = useDemo();
  const [structure, setStructure] = useState(null);
  const reload = useCallback(async (refreshCatalog = false) => {
    try {
      const data = await get('/admin/structure');
      setStructure(data);
      if (refreshCatalog) loadCatalog().catch(() => {});
      return data;
    } catch (error) { notifyError(error); return null; }
  }, [loadCatalog]);
  useEffect(() => { reload(); }, [reload]);
  return [structure, reload];
}

export const classesOf = (structure, seriesId) => structure.classes.filter(item => structure.seriesClasses.some(row => row.seriesId === seriesId && row.classId === item.id));
export const subjectsOf = (structure, seriesId, classId) => structure.subjects.filter(item => structure.seriesClassSubjects.some(row => row.seriesId === seriesId && row.classId === classId && row.subjectId === item.id));
export const bookCount = (structure, { seriesId, classId, subjectId }) => structure.bookCounts
  .filter(row => (!seriesId || row.seriesId === seriesId) && (!classId || row.classId === classId) && (!subjectId || row.subjectId === subjectId))
  .reduce((sum, row) => sum + row.count, 0);
