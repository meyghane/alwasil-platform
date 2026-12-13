-- Additive storage only. No import from the old Sheets webhook.
CREATE TABLE IF NOT EXISTS internal_chat_messages (
 id uuid PRIMARY KEY,
 channel text NOT NULL CHECK (channel IN ('general', 'admin')),
 body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
 author text NOT NULL,
 author_role text NOT NULL CHECK (author_role IN ('admin', 'modo')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (channel <> 'admin' OR author_role = 'admin')
);
CREATE INDEX IF NOT EXISTS internal_chat_messages_channel_recent
 ON internal_chat_messages (channel, created_at DESC, id DESC);
