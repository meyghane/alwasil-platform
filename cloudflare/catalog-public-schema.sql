-- Candidate only. Apply to the dedicated PUBLIC projection D1 database.
CREATE TABLE IF NOT EXISTS catalog_public_chunks (
 sha256 TEXT NOT NULL, idx INTEGER NOT NULL CHECK(idx>=0),
 chunk_sha256 TEXT NOT NULL, byte_length INTEGER NOT NULL CHECK(byte_length>0 AND byte_length<=131072),
 data BLOB NOT NULL CHECK(length(data)=byte_length), created_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY(sha256,idx)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS catalog_public_chunks_age ON catalog_public_chunks(created_at);
CREATE TABLE IF NOT EXISTS catalog_head (
 singleton INTEGER PRIMARY KEY CHECK(singleton=1), revision TEXT NOT NULL,
 public_sha256 TEXT NOT NULL, public_manifest TEXT NOT NULL,
 recovery_sha256 TEXT NOT NULL, recovery_manifest TEXT NOT NULL
);

