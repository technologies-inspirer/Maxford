# Maxford Global — Interactive Books

Books that open like real ones: the publisher's videos, picture games, tracing with stars and colouring
with each picture's real colours, for **Play Group**, **Nursery** and **Prep**.

This project was made from the Javed Publishers interactive-books project (the same reader, portals and
activities) and starts with no books. `docs/adding-a-book.md` explains how to add a Maxford book with the
same activities as the earlier Play Group, Nursery and Prep books; their generators, data and tests are in
`templates/` to copy from.

## Run locally

The site needs the API and database in `backend/`. First-time setup (database, admin account) is in
`backend/README.md`. After that, on Windows double-click `start-local.bat`: it starts the database, the API and
the site, then opens http://127.0.0.1:5175/Maxford/app.html. Or run them by hand:

```sh
cd backend && npm run db:start   # terminal 1
cd backend && npm run dev        # terminal 2
npm run dev                      # terminal 3, this folder
```

Sign in with the administrator made by `npm run admin:create`; schools are created in the admin portal.
If PowerShell blocks `npm.ps1`, use `npm.cmd`.

## Check and build

```sh
npm test               # unit tests
npm run prepare:pages  # production build, copied to index.html and site-assets/ for GitHub Pages
npm run check          # every book's pages, activities, QR links and assets are in the build
npm run check:pages    # the published index.html is the current build
```

The site is built for the `/Maxford/` path, for the GitHub Pages repository `Maxford` (https://github.com/technologies-inspirer/Maxford).
To use another repository name, change `base` in `vite.config.js` and the same path in `tools/prepare-pages.mjs`,
`tools/check-pages.mjs` and `tools/check-migration.mjs`.

## Layout

| Path | What it holds |
|---|---|
| `app.html`, `src/`, `app.js`, `styles.css` | the reader and the admin and user portals |
| `books/` | `library.js` (books and their QR videos), one `activities-<book>.js` per book, palettes and colour rules, questions, checklists |
| `tools/` | shared tools: PDF import, QR video linking, tracing ink, palettes, game crops, checks |
| `templates/` | the earlier Play Group, Nursery and Prep books' generators, activity data and tests, as examples |
| `docs/` | how to add a book, colour palettes, PDF authoring, loading animation, mobile testing |
| `assets/` | logos and portal artwork (the Javed Publishers logo is still in place until a Maxford logo is supplied) |
