-- Candidate only. Apply to the distinct PRIVATE D1 database. Ciphertext only.
CREATE TABLE IF NOT EXISTS catalog_recovery_chunks (
 sha256 TEXT NOT NULL, idx INTEGER NOT NULL CHECK(idx>=0),
 chunk_sha256 TEXT NOT NULL, byte_length INTEGER NOT NULL CHECK(byte_length>0 AND byte_length<=131072),
 data BLOB NOT NULL CHECK(length(data)=byte_length), created_at INTEGER NOT NULL DEFAULT (unixepoch()), PRIMARY KEY(sha256,idx)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS catalog_recovery_chunks_age ON catalog_recovery_chunks(created_at);

