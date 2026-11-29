-- Fresh pilot DB for MD 00.1. Do not reuse older schema without migration.
CREATE TABLE IF NOT EXISTS subscriptions (
 endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
 token_hash TEXT NOT NULL, lang TEXT NOT NULL, zone TEXT NOT NULL,
 quiet INTEGER NOT NULL DEFAULT 1, last_revision TEXT NOT NULL DEFAULT '',
 updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TRIGGER IF NOT EXISTS subscriptions_cap BEFORE INSERT ON subscriptions
WHEN NOT EXISTS (SELECT 1 FROM subscriptions WHERE endpoint=NEW.endpoint)
 AND (SELECT COUNT(*) FROM subscriptions)>=100
BEGIN SELECT RAISE(ABORT,'pilot full'); END;
