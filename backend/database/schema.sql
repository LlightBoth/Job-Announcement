CREATE TABLE IF NOT EXISTS users (
  email VARCHAR(255) PRIMARY KEY,
  password TEXT NOT NULL,
  fullname VARCHAR(160) NOT NULL DEFAULT '',
  phone VARCHAR(50) NOT NULL DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  address TEXT NOT NULL DEFAULT '',
  is_role SMALLINT NOT NULL DEFAULT 0 CHECK (is_role IN (0, 1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL UNIQUE,
  icon VARCHAR(120) NOT NULL DEFAULT 'bi bi-briefcase',
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  logo TEXT NOT NULL DEFAULT '',
  location VARCHAR(180) NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  industry VARCHAR(120) NOT NULL DEFAULT '',
  employees VARCHAR(80) NOT NULL DEFAULT '1-50',
  description TEXT NOT NULL DEFAULT '',
  email VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(50) NOT NULL DEFAULT '',
  founded INTEGER,
  ceo VARCHAR(160) NOT NULL DEFAULT '',
  status VARCHAR(40) NOT NULL DEFAULT 'Active',
  address TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  title VARCHAR(220) NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  type VARCHAR(40) NOT NULL DEFAULT 'fulltime',
  "badgeText" VARCHAR(80) NOT NULL DEFAULT 'Full-Time',
  benefit JSONB NOT NULL DEFAULT '[]'::jsonb,
  work_date VARCHAR(180) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  requirement TEXT NOT NULL DEFAULT '',
  salary VARCHAR(100) NOT NULL DEFAULT '',
  company_id TEXT NOT NULL REFERENCES companies(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  "createdAt" DATE NOT NULL DEFAULT CURRENT_DATE,
  "imageURI" TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_jobs_category_id ON jobs(category_id);
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(type);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs("createdAt" DESC);

CREATE TABLE IF NOT EXISTS applications (
  id VARCHAR(80) PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id) ON UPDATE CASCADE ON DELETE SET NULL,
  company_id TEXT REFERENCES companies(id) ON UPDATE CASCADE ON DELETE SET NULL,
  fullname VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL DEFAULT '',
  job_title VARCHAR(220) NOT NULL,
  company_name VARCHAR(180) NOT NULL DEFAULT '',
  cover_letter TEXT NOT NULL DEFAULT '',
  file_name VARCHAR(255) NOT NULL DEFAULT 'Resume.pdf',
  cv_path VARCHAR(255),
  status VARCHAR(40) NOT NULL DEFAULT 'Pending',
  applied_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_applications_email ON applications(email);
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(job_id);

-- Safe for existing Render/PostgreSQL databases when this schema is re-applied.
ALTER TABLE applications ADD COLUMN IF NOT EXISTS cv_path VARCHAR(255);
