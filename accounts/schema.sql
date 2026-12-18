PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1), policy TEXT NOT NULL, quota INTEGER NOT NULL);
INSERT OR IGNORE INTO settings VALUES(1,'manual',100);
CREATE TABLE IF NOT EXISTS users(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT, google TEXT UNIQUE,
 status TEXT NOT NULL CHECK(status IN ('pending','active','locked')), admin INTEGER DEFAULT 0,
 quota INTEGER, created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS trees(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), title TEXT NOT NULL,
 version INTEGER NOT NULL, state TEXT NOT NULL, updated INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS memberships(
 tid TEXT REFERENCES trees(id), uid TEXT REFERENCES users(id), role TEXT CHECK(role IN ('editor','viewer')), PRIMARY KEY(tid,uid)
);
CREATE TABLE IF NOT EXISTS revisions(
 tid TEXT REFERENCES trees(id), version INTEGER, uid TEXT REFERENCES users(id), stamp INTEGER, state TEXT, PRIMARY KEY(tid,version)
);
CREATE TABLE IF NOT EXISTS links(
 token TEXT UNIQUE NOT NULL, id TEXT PRIMARY KEY, email TEXT NOT NULL, tid TEXT REFERENCES trees(id),
 role TEXT NOT NULL CHECK(role IN ('activate','viewer','editor')), expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, stamp INTEGER, uid TEXT, action TEXT, target TEXT);
CREATE TABLE IF NOT EXISTS oauth(state TEXT PRIMARY KEY, verifier TEXT, expires INTEGER);
CREATE INDEX IF NOT EXISTS member_trees ON memberships(uid);
CREATE INDEX IF NOT EXISTS owned ON trees(owner);
CREATE INDEX IF NOT EXISTS invited ON links(tid,email);
CREATE TABLE IF NOT EXISTS legacy_copies(
 uid TEXT PRIMARY KEY REFERENCES users(id), tid TEXT UNIQUE NOT NULL REFERENCES trees(id)
);
