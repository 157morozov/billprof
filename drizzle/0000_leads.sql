CREATE TABLE leads (
  id TEXT PRIMARY KEY NOT NULL,
  created_at TEXT NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  message TEXT NOT NULL,
  quote TEXT,
  consent_version TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX leads_created_at ON leads (created_at DESC);
