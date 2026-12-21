// Puts the catalog the server sent (GET /api/catalog) into the lists the library and the reader read: the books
// (src/data/books.js), the series and the classes, subjects and book places (src/data/learningCatalog.js). They are
// filled in place, so every module that imported them sees the database's catalog. The database is the source of
// truth; nothing here is kept in browser storage.
import { books } from '../data/books.js';
import { series } from '../data/series.js';
import { learningBookMetadata, learningClasses, learningSubjects } from '../data/learningCatalog.js';
import { overlaysForReader } from '../data/overlays.js';

// The books that come with the app, as books.js made them (their activities, games and questions by page).
const bundled = new Map(books.map(book => [book.id, book]));
const COLOURS = [['#ffbf47', '#17323a'], ['#7cc6fe', '#123047'], ['#9be29b', '#173a1d'], ['#f7a8c8', '#3a1730'], ['#c7b5ff', '#24174a']];
const assetUrl = id => `/api/files/assets/${id}`;

// A page a demo account may not open: a notice in its place, with nothing to tap on it.
const LOCKED_PAGE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="750" height="1000" viewBox="0 0 750 1000"><rect width="750" height="1000" fill="#f4f1ea"/><g font-family="Segoe UI, Arial, sans-serif" text-anchor="middle" fill="#17323a"><text x="375" y="430" font-size="90">&#128274;</text><text x="375" y="525" font-size="40" font-weight="700">This page is in the full book</text><text x="375" y="585" font-size="28">Contact Maxford Global to open every page.</text></g></svg>');

const replaceAll = (list, items) => { list.splice(0, list.length, ...items); };

function readerPages(catalogPages, original) {
  return catalogPages.map((page, index) => {
    if (page.locked) return { img: LOCKED_PAGE, locked: true, acts: [], zones: [], qrRegions: [], say: [] };
    const own = original?.pages[index] || {};
    const reader = overlaysForReader(page.overlays || [], assetUrl);
    return {
      ...own,
      img: page.url,
      text: page.text || own.text,
      acts: [...(own.acts || []), ...reader.acts],
      qrRegions: reader.qrRegions,
      say: reader.say
    };
  });
}

export function applyCatalog(catalog) {
  const seriesNames = new Map(catalog.series.map(item => [item.id, item.name]));
  const shaped = catalog.books.map((book, index) => {
    const original = book.source === 'bundled' ? bundled.get(book.id) : null;
    const [c1, c2] = COLOURS[index % COLOURS.length];
    return {
      ...(original || { tag: 'Book', c1, c2 }),
      id: book.id,
      title: book.title,
      author: original?.author || seriesNames.get(book.seriesId) || 'Maxford Global',
      rtl: !!book.rtl,
      ratio: book.ratio || original?.ratio || 0.75,
      cover: book.cover,
      frontCover: original ? original.frontCover : false,
      status: book.status,
      source: book.source,
      pages: readerPages(book.pages || [], original)
    };
  });
  replaceAll(books, shaped);

  for (const key of Object.keys(learningBookMetadata)) delete learningBookMetadata[key];
  for (const book of catalog.books) learningBookMetadata[book.id] = { classId: book.classId, seriesId: book.seriesId, subjectId: book.subjectId };

  replaceAll(series, catalog.series.map(item => ({ id: item.id, name: item.name, description: item.description, isOriginal: item.isOriginal, of: book => learningBookMetadata[book.id]?.seriesId === item.id })));
  replaceAll(learningClasses, catalog.classes.map(item => ({ id: item.id, name: item.name })));
  replaceAll(learningSubjects, catalog.subjects.map(item => ({ id: item.id, name: item.name, rtl: item.rtl })));
}

// The series/class/subjects of the catalog in the shape learningCatalog.js's getSubjectAssignments() reads.
export function structureSubjects(catalog) {
  const names = new Map(catalog.subjects.map(item => [item.id, item.name]));
  return catalog.structure.map(row => ({ id: row.subjectId, name: names.get(row.subjectId) || row.subjectId, classId: row.classId, seriesId: row.seriesId }));
}
