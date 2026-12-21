// Who may read which book. The same rule serves the library, the reader's files and the assets on its pages.
//
// A school account reads a book when the book is published, its series/class/subject is assigned in Series &
// Books, and the account has "all content" or that series/class/subject among its allowed content. An admin
// reads every book, drafts included.

// SQL condition for book alias `b`, given the user's id as parameter `userParam`. The users table is read here
// (not passed in), so a change an admin saves applies at once.
export function readableBy(userParam, b = 'b') {
  return `(
    EXISTS (SELECT 1 FROM users ru WHERE ru.id = ${userParam} AND ru.role = 'admin')
    OR (${b}.status = 'published'
      AND EXISTS (SELECT 1 FROM series_class_subjects scs WHERE scs.series_id = ${b}.series_id AND scs.class_id = ${b}.class_id AND scs.subject_id = ${b}.subject_id)
      AND (EXISTS (SELECT 1 FROM users ru WHERE ru.id = ${userParam} AND ru.all_content)
        OR EXISTS (SELECT 1 FROM account_content ac WHERE ac.user_id = ${userParam} AND ac.series_id = ${b}.series_id AND ac.class_id = ${b}.class_id AND ac.subject_id = ${b}.subject_id)))
  )`;
}

// How many pages of book alias `b` the account may open: NULL for the whole book, a number when the book's
// series/class/subject was given to the account as a demo. Admins and "all content" accounts are never limited.
export function pageLimit(userParam, b = 'b') {
  return `(SELECT du.demo_pages FROM users du JOIN account_content dc ON dc.user_id = du.id
    WHERE du.id = ${userParam} AND du.role <> 'admin' AND NOT du.all_content AND dc.demo
      AND dc.series_id = ${b}.series_id AND dc.class_id = ${b}.class_id AND dc.subject_id = ${b}.subject_id)`;
}

export async function readableBook(db, userId, bookId) {
  const { rows: [book] } = await db.query(`SELECT b.*, ${pageLimit('$1')} AS page_limit FROM books b WHERE b.id = $2 AND ${readableBy('$1')}`, [userId, bookId]);
  return book || null;
}

// The series/class/subject rows an account may open in the library.
export async function allowedStructure(db, user) {
  if (user.role === 'admin' || user.all_content) {
    return (await db.query('SELECT series_id, class_id, subject_id FROM series_class_subjects')).rows;
  }
  return (await db.query('SELECT series_id, class_id, subject_id FROM account_content WHERE user_id = $1', [user.id])).rows;
}
