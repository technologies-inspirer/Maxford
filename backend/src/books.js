// How books and their pages are sent to the browser (the library, the reader and the admin's editor).

export const pageUrl = (bookId, page) => `/api/files/books/${encodeURIComponent(bookId)}/pages/${page.position}?v=${page.asset_id || 'b'}`;
export const thumbUrl = (bookId, page) => page.thumb_asset_id ? `/api/files/books/${encodeURIComponent(bookId)}/thumbs/${page.position}?v=${page.thumb_asset_id}` : pageUrl(bookId, page);
export const coverUrl = book => `/api/files/books/${encodeURIComponent(book.id)}/cover?v=${book.cover_asset_id || 'b'}`;
export const assetUrl = id => `/api/files/assets/${id}`;

export function serializeBook(book, pages = null) {
  return {
    id: book.id, title: book.title, source: book.source, status: book.status,
    seriesId: book.series_id, classId: book.class_id, subjectId: book.subject_id,
    rtl: book.rtl, ratio: book.ratio, cover: coverUrl(book), customCover: !!book.cover_asset_id,
    pageCount: pages ? pages.length : book.page_count ?? undefined,
    updatedAt: book.updated_at, publishedAt: book.published_at,
    demo: book.page_limit != null,
    ...(pages ? { pages: pages.map(page => book.page_limit != null && page.position > book.page_limit ? { id: page.id, position: page.position, locked: true } : ({
      id: page.id, position: page.position, url: pageUrl(book.id, page), thumb: thumbUrl(book.id, page),
      width: page.width, height: page.height, text: page.text, overlays: page.overlays
    })) } : {})
  };
}

// The books (with their pages) of a list of book rows, in one query.
export async function booksWithPages(db, books) {
  if (!books.length) return [];
  const { rows } = await db.query(
    'SELECT id, book_id, position, asset_id, thumb_asset_id, width, height, text, overlays FROM book_pages WHERE book_id = ANY($1) ORDER BY book_id, position',
    [books.map(book => book.id)]);
  const byBook = new Map(books.map(book => [book.id, []]));
  rows.forEach(row => byBook.get(row.book_id).push(row));
  return books.map(book => serializeBook(book, byBook.get(book.id)));
}
