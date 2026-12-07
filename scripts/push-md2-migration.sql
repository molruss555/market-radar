-- Additive migration for existing D1. Existing devices retain digest delivery.
CREATE TABLE IF NOT EXISTS md2_push_prefs (
 endpoint TEXT PRIMARY KEY REFERENCES subscriptions(endpoint) ON DELETE CASCADE,
 digest INTEGER NOT NULL CHECK (digest IN (0,1)),
 urgent INTEGER NOT NULL CHECK (urgent IN (0,1))
);
