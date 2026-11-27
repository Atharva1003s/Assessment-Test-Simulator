const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS job_openings (
  job_opening_id TEXT PRIMARY KEY,
  job_title TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Engineering',
  required_skills TEXT NOT NULL, -- JSON array of skill strings
  required_experience TEXT NOT NULL DEFAULT '1-3 years',
  job_location TEXT NOT NULL DEFAULT 'Remote',
  job_opening_status TEXT NOT NULL DEFAULT 'Open',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS candidates (
  candidate_id TEXT PRIMARY KEY,
  candidate_name TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  mobile_number TEXT NOT NULL DEFAULT '',
  job_opening_id TEXT,
  job_title TEXT NOT NULL DEFAULT '',
  required_skills TEXT NOT NULL DEFAULT '[]', -- JSON array
  candidate_skills TEXT NOT NULL DEFAULT '[]', -- JSON array
  recruitment_stage TEXT NOT NULL DEFAULT 'Engaged',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (job_opening_id) REFERENCES job_openings(job_opening_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS assessments (
  assessment_id TEXT PRIMARY KEY,
  assessment_name TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  passing_cutoff INTEGER NOT NULL DEFAULT 75,
  total_marks INTEGER NOT NULL DEFAULT 100,
  question_type TEXT NOT NULL DEFAULT 'MCQ',
  questions_per_skill INTEGER NOT NULL DEFAULT 1,
  attempts_allowed INTEGER NOT NULL DEFAULT 1,
  total_questions INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Ready',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (job_opening_id) REFERENCES job_openings(job_opening_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  question_order INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  marks INTEGER NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assessment_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  assessment_id TEXT NOT NULL,
  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Expired')),
  invitation_url TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  started_at TEXT,
  expires_at TEXT,
  submitted_at TEXT,
  FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id) ON DELETE CASCADE,
  FOREIGN KEY (job_opening_id) REFERENCES job_openings(job_opening_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS candidate_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  selected_option TEXT CHECK (selected_option IN ('A', 'B', 'C', 'D')),
  is_correct INTEGER NOT NULL DEFAULT 0,
  marks_awarded INTEGER NOT NULL DEFAULT 0,
  answered_at TEXT NOT NULL,
  UNIQUE(assignment_id, question_id),
  FOREIGN KEY (assignment_id) REFERENCES assessment_assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assessment_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assignment_id INTEGER NOT NULL UNIQUE,
  candidate_id TEXT NOT NULL,
  job_opening_id TEXT NOT NULL,
  assessment_id TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  incorrect_answers INTEGER NOT NULL,
  total_marks INTEGER NOT NULL DEFAULT 100,
  marks_obtained INTEGER NOT NULL,
  cutoff_percentage INTEGER NOT NULL DEFAULT 75,
  percentage REAL NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('PASS', 'FAIL')),
  next_stage TEXT NOT NULL,
  skill_breakdown TEXT NOT NULL, -- JSON array
  submitted_at TEXT NOT NULL,
  evaluated_at TEXT NOT NULL,
  FOREIGN KEY (assignment_id) REFERENCES assessment_assignments(id) ON DELETE CASCADE,
  FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id) ON DELETE CASCADE,
  FOREIGN KEY (job_opening_id) REFERENCES job_openings(job_opening_id) ON DELETE CASCADE,
  FOREIGN KEY (assessment_id) REFERENCES assessments(assessment_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS integration_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  direction TEXT NOT NULL CHECK (direction IN ('INBOUND', 'OUTBOUND')),
  endpoint TEXT NOT NULL,
  method TEXT NOT NULL,
  candidate_id TEXT,
  assessment_id TEXT,
  request_payload TEXT,
  response_payload TEXT,
  http_status INTEGER,
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('SUCCESS', 'FAILED', 'SIMULATED', 'PENDING')),
  error_message TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_candidates_job ON candidates(job_opening_id);
CREATE INDEX IF NOT EXISTS idx_questions_assessment ON questions(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assignments_token ON assessment_assignments(token);
CREATE INDEX IF NOT EXISTS idx_assignments_candidate ON assessment_assignments(candidate_id);
CREATE INDEX IF NOT EXISTS idx_results_candidate ON assessment_results(candidate_id);
CREATE INDEX IF NOT EXISTS idx_logs_candidate ON integration_logs(candidate_id);
`;

module.exports = { SCHEMA_SQL };
