-- Maxford Global: accounts, sessions, catalogue, books and their pages, permissions and settings.

CREATE TABLE assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mime text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  sha256 bytea NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX assets_sha256 ON assets (sha256);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('admin', 'user')),
  email text NOT NULL CHECK (email = lower(email)),
  name text NOT NULL,
  password_hash text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  -- simultaneous signed-in browser sessions; NULL = unlimited
  device_limit integer CHECK (device_limit IS NULL OR device_limit > 0),
  -- true: every assigned series/class/subject; false: only the rows in account_content
  all_content boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (email);
CREATE INDEX users_role ON users (role);

CREATE TABLE school_profiles (
  user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  school_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Pakistan',
  province text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  contact_name text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  contact_phone text NOT NULL DEFAULT '',
  modules jsonb NOT NULL DEFAULT '["Books"]',
  login_prefix text NOT NULL DEFAULT '',
  principals jsonb NOT NULL DEFAULT '[]',
  is_head_school boolean NOT NULL DEFAULT false,
  logo_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX school_profiles_city ON school_profiles (city);
CREATE INDEX school_profiles_name ON school_profiles (lower(school_name));
CREATE UNIQUE INDEX school_profiles_one_head ON school_profiles (is_head_school) WHERE is_head_school;

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash bytea NOT NULL UNIQUE,
  csrf_token text NOT NULL,
  user_agent text NOT NULL DEFAULT '',
  ip text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX sessions_active ON sessions (user_id, expires_at) WHERE revoked_at IS NULL;

CREATE TABLE login_attempts (
  id bigserial PRIMARY KEY,
  email text NOT NULL,
  ip text NOT NULL,
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_email ON login_attempts (email, created_at);
CREATE INDEX login_attempts_ip ON login_attempts (ip, created_at);

CREATE TABLE series (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_original boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX series_name_key ON series (lower(name));

CREATE TABLE classes (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
  name text NOT NULL,
  sort integer NOT NULL UNIQUE
);

CREATE TABLE subjects (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,80}$'),
  name text NOT NULL,
  -- right-to-left subjects (Urdu, Islamiat) open their books from the right
  rtl boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX subjects_name_key ON subjects (lower(name));

CREATE TABLE series_classes (
  series_id text NOT NULL REFERENCES series (id) ON DELETE CASCADE,
  class_id text NOT NULL REFERENCES classes (id) ON DELETE CASCADE,
  PRIMARY KEY (series_id, class_id)
);

CREATE TABLE series_class_subjects (
  series_id text NOT NULL,
  class_id text NOT NULL,
  subject_id text NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
  PRIMARY KEY (series_id, class_id, subject_id),
  FOREIGN KEY (series_id, class_id) REFERENCES series_classes (series_id, class_id) ON DELETE CASCADE
);

CREATE TABLE books (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]{1,120}$'),
  title text NOT NULL,
  -- bundled: the book ships with the app (books/<id>/); uploaded: its pages are assets in this database
  source text NOT NULL CHECK (source IN ('bundled', 'uploaded')),
  series_id text NOT NULL REFERENCES series (id),
  class_id text NOT NULL REFERENCES classes (id),
  subject_id text NOT NULL REFERENCES subjects (id),
  rtl boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  ratio real NOT NULL DEFAULT 0.75 CHECK (ratio > 0),
  cover_asset_id uuid REFERENCES assets (id) ON DELETE SET NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_by uuid REFERENCES users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
CREATE INDEX books_location ON books (series_id, class_id, subject_id);

CREATE TABLE book_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id text NOT NULL REFERENCES books (id) ON DELETE CASCADE,
  position integer NOT NULL CHECK (position > 0),
  -- bundled books: the page file number in books/<id>/; uploaded books: the page image asset
  source_page integer CHECK (source_page IS NULL OR source_page > 0),
  asset_id uuid REFERENCES assets (id),
  thumb_asset_id uuid REFERENCES assets (id),
  width integer,
  height integer,
  text text NOT NULL DEFAULT '',
  -- video buttons, QR regions, audio regions and activities placed on this page (validated by the API)
  overlays jsonb NOT NULL DEFAULT '[]',
  CHECK (source_page IS NOT NULL OR asset_id IS NOT NULL),
  CONSTRAINT book_pages_position UNIQUE (book_id, position) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX book_pages_assets ON book_pages (asset_id);

CREATE TABLE account_content (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  series_id text NOT NULL,
  class_id text NOT NULL,
  subject_id text NOT NULL,
  PRIMARY KEY (user_id, series_id, class_id, subject_id),
  FOREIGN KEY (series_id, class_id, subject_id) REFERENCES series_class_subjects (series_id, class_id, subject_id) ON DELETE CASCADE
);

-- replacement pictures for the library's class cards (key = class id) and subject cards (key = class/subject)
CREATE TABLE library_cards (
  kind text NOT NULL CHECK (kind IN ('class', 'subject')),
  key text NOT NULL,
  asset_id uuid NOT NULL REFERENCES assets (id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, key)
);

CREATE TABLE reading_progress (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  book_id text NOT NULL REFERENCES books (id) ON DELETE CASCADE,
  page integer NOT NULL CHECK (page > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, book_id)
);
CREATE INDEX reading_progress_recent ON reading_progress (user_id, updated_at DESC);

CREATE TABLE app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
