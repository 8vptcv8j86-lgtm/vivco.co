CREATE TABLE IF NOT EXISTS pilot_submissions (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE,
  payload_hash TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  pack TEXT NOT NULL,
  destination TEXT NOT NULL,
  selling TEXT NOT NULL,
  timing TEXT NOT NULL,
  budget TEXT NOT NULL,
  approval TEXT NOT NULL,
  blocker TEXT NOT NULL,
  qualified INTEGER NOT NULL CHECK (qualified IN (0,1)),
  fee_usd INTEGER NOT NULL CHECK (fee_usd = 750)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pilot_submitted_at ON pilot_submissions(submitted_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pilot_email_submitted_at ON pilot_submissions(email,submitted_at);
