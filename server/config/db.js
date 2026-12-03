
const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "..", "triagex.db"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 first_name TEXT NOT NULL,
 middle_name TEXT,
 last_name TEXT NOT NULL,
 country TEXT,
 city TEXT,
 phone TEXT,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 password_hash TEXT NOT NULL,
 role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin')),
 email_verified INTEGER NOT NULL DEFAULT 0,
 terms_accepted INTEGER NOT NULL DEFAULT 0,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tickets(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id),
 subject TEXT NOT NULL,
 customer_email TEXT NOT NULL,
 product_area TEXT NOT NULL CHECK(product_area IN ('Billing','Bug','Feature Request','Account')),
 status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open','Closed')),
 priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low','Medium','High','Urgent')),
 ai_summary TEXT,
 synthesis_cost REAL,
 input_tokens INTEGER DEFAULT 0,
 output_tokens INTEGER DEFAULT 0,
 total_synthesis_cost REAL DEFAULT 0,
 total_input_tokens INTEGER DEFAULT 0,
 total_output_tokens INTEGER DEFAULT 0,
 synthesis_count INTEGER DEFAULT 0,
 ai_priority TEXT,
 priority_source TEXT NOT NULL DEFAULT 'AI',
 priority_updated_at TEXT,
 domain_flag TEXT DEFAULT 'Unknown',
 reply_count INTEGER DEFAULT 0,
 last_activity TEXT,
 synthesis_status TEXT DEFAULT 'Pending',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS replies(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 sender_type TEXT NOT NULL CHECK(sender_type IN ('Customer','Agent')),
 message TEXT NOT NULL,
 is_internal INTEGER NOT NULL DEFAULT 0,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 subject TEXT NOT NULL,
 customer_email TEXT NOT NULL,
 reply_snippet TEXT NOT NULL,
 priority TEXT NOT NULL DEFAULT 'Medium',
 synthesis_status TEXT NOT NULL DEFAULT 'Pending',
 is_read INTEGER NOT NULL DEFAULT 0,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_synthesis_runs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
 status TEXT NOT NULL CHECK(status IN ('Completed','Failed')),
 input_tokens INTEGER,
 output_tokens INTEGER,
 cost REAL,
 suggested_priority TEXT,
 error_message TEXT,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_history(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 password_hash TEXT NOT NULL,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS otp_verifications(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 otp_hash TEXT NOT NULL,
 purpose TEXT NOT NULL CHECK(purpose IN ('email_verification','password_reset')),
 expires_at TEXT NOT NULL,
 resend_after TEXT NOT NULL,
 attempts INTEGER NOT NULL DEFAULT 0,
 used_at TEXT,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ticket_user ON tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_ticket_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_ticket_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_ticket_created ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_activity ON tickets(last_activity DESC);
CREATE INDEX IF NOT EXISTS idx_reply_ticket ON replies(ticket_id);
CREATE INDEX IF NOT EXISTS idx_reply_ticket_sender ON replies(ticket_id, sender_type, is_internal, created_at);
CREATE INDEX IF NOT EXISTS idx_otp_user ON otp_verifications(user_id);
`);

function addColumn(table, column, definition) {
 const columns = db.prepare(`PRAGMA table_info(${table})`).all();

 if (!columns.some(item => item.name === column)) {
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
 }
}

addColumn("users", "middle_name", "TEXT");
addColumn("users", "country", "TEXT");
addColumn("users", "city", "TEXT");
addColumn("users", "phone", "TEXT");
addColumn("users", "terms_accepted", "INTEGER DEFAULT 0");

addColumn("tickets", "input_tokens", "INTEGER DEFAULT 0");
addColumn("tickets", "output_tokens", "INTEGER DEFAULT 0");
addColumn("tickets", "total_synthesis_cost", "REAL DEFAULT 0");
addColumn("tickets", "total_input_tokens", "INTEGER DEFAULT 0");
addColumn("tickets", "total_output_tokens", "INTEGER DEFAULT 0");
addColumn("tickets", "synthesis_count", "INTEGER DEFAULT 0");
addColumn("tickets", "ai_priority", "TEXT");
addColumn("tickets", "priority_source", "TEXT NOT NULL DEFAULT 'AI'");
addColumn("tickets", "priority_updated_at", "TEXT");

// Message moderation fields. Existing replies are preserved during migration.
addColumn("replies", "sender_user_id", "INTEGER REFERENCES users(id)");
addColumn("replies", "is_deleted", "INTEGER NOT NULL DEFAULT 0");
addColumn("replies", "edited_at", "TEXT");
addColumn("replies", "deleted_at", "TEXT");
addColumn("replies", "deleted_by", "INTEGER REFERENCES users(id)");

// Keep an audit trail whenever an administrator removes abusive content.
db.exec(`
 CREATE TABLE IF NOT EXISTS reply_moderation_logs(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reply_id INTEGER NOT NULL REFERENCES replies(id),
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  moderator_user_id INTEGER NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
 );
 CREATE INDEX IF NOT EXISTS idx_reply_moderation_ticket
 ON reply_moderation_logs(ticket_id, created_at DESC);
`);

db.exec(`
 CREATE INDEX IF NOT EXISTS idx_notifications_created
 ON notifications(created_at DESC);
 CREATE INDEX IF NOT EXISTS idx_notifications_read
 ON notifications(is_read, created_at DESC);
 CREATE INDEX IF NOT EXISTS idx_ai_runs_ticket
 ON ai_synthesis_runs(ticket_id, created_at DESC);
 CREATE INDEX IF NOT EXISTS idx_ai_runs_created
 ON ai_synthesis_runs(created_at DESC);
`);

// Preserve the usage of tickets synthesized before cumulative tracking was added.
db.prepare(`
 UPDATE tickets
 SET
  total_synthesis_cost = synthesis_cost,
  total_input_tokens = COALESCE(input_tokens, 0),
  total_output_tokens = COALESCE(output_tokens, 0),
  synthesis_count = 1
 WHERE synthesis_status = 'Completed'
 AND synthesis_count = 0
`).run();

db.prepare(`
 UPDATE tickets
 SET ai_priority = priority
 WHERE ai_priority IS NULL AND synthesis_status = 'Completed'
`).run();

// A process restart may interrupt an in-flight request. Make those jobs retryable.
db.prepare(`
 UPDATE tickets
 SET synthesis_status = 'Failed'
 WHERE synthesis_status = 'Processing'
`).run();

db.prepare(`
 UPDATE notifications
 SET synthesis_status = 'Failed'
 WHERE synthesis_status = 'Pending'
 AND ticket_id IN (
  SELECT id FROM tickets WHERE synthesis_status = 'Failed'
 )
`).run();

db.exec(`
 CREATE INDEX IF NOT EXISTS idx_password_history_user
 ON password_history(user_id, id DESC);

 CREATE UNIQUE INDEX IF NOT EXISTS idx_user_phone
 ON users(phone)
 WHERE phone IS NOT NULL AND phone != '';
`);

module.exports = db;
