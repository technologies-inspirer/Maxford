-- Demo access: a class/subject given as a demo opens only the first users.demo_pages pages of its books.
ALTER TABLE users ADD COLUMN demo_pages integer NOT NULL DEFAULT 12 CHECK (demo_pages BETWEEN 1 AND 500);
ALTER TABLE account_content ADD COLUMN demo boolean NOT NULL DEFAULT false;
