CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'fan' CHECK (role IN ('fan', 'admin'))
);

CREATE TABLE IF NOT EXISTS matches (
  id     TEXT PRIMARY KEY,
  team_a TEXT NOT NULL,
  team_b TEXT NOT NULL
);

INSERT INTO matches (id, team_a, team_b)
VALUES ('demo', 'Mumbai Mavericks', 'Chennai Chargers')
ON CONFLICT (id) DO NOTHING;

-- One row per delivery. The score is always calculated from these rows.
CREATE TABLE IF NOT EXISTS balls (
  match_id   TEXT    NOT NULL REFERENCES matches (id),
  seq        INTEGER NOT NULL,
  loop_no    INTEGER NOT NULL,
  innings    INTEGER NOT NULL,
  over_no    INTEGER NOT NULL,
  ball_no    INTEGER NOT NULL,
  striker    TEXT    NOT NULL,
  bowler     TEXT    NOT NULL,
  runs_bat   INTEGER NOT NULL,
  extras     INTEGER NOT NULL,
  extra_type TEXT CHECK (extra_type IS NULL OR extra_type IN ('wide', 'noball')),
  wicket     BOOLEAN NOT NULL,
  commentary TEXT,
  PRIMARY KEY (match_id, seq)
);

CREATE TABLE IF NOT EXISTS predictions (
  match_id TEXT    NOT NULL REFERENCES matches (id),
  loop_no  INTEGER NOT NULL,
  innings  INTEGER NOT NULL,
  over_no  INTEGER NOT NULL,
  user_id  INTEGER NOT NULL REFERENCES users (id),
  bucket   TEXT    NOT NULL,
  points   INTEGER, -- empty until the over is finished
  -- One prediction per fan per over, enforced by the database itself.
  PRIMARY KEY (match_id, loop_no, innings, over_no, user_id)
);

-- Added later, so existing databases get the column too.
ALTER TABLE predictions ADD COLUMN IF NOT EXISTS actual_runs INTEGER;

CREATE TABLE IF NOT EXISTS chat_messages (
  id         SERIAL PRIMARY KEY,
  match_id   TEXT    NOT NULL REFERENCES matches (id),
  user_id    INTEGER NOT NULL REFERENCES users (id),
  text       TEXT    NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Commentary lines written by the AI, one set for each kind of delivery.
CREATE TABLE IF NOT EXISTS commentary_lines (
  outcome TEXT PRIMARY KEY,
  lines   TEXT NOT NULL
);

-- Highlights of each finished innings, stored as JSON.
CREATE TABLE IF NOT EXISTS innings_summaries (
  match_id TEXT    NOT NULL REFERENCES matches (id),
  loop_no  INTEGER NOT NULL,
  innings  INTEGER NOT NULL,
  summary  TEXT    NOT NULL,
  PRIMARY KEY (match_id, loop_no, innings)
);

-- Devices that asked for wicket alerts.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT    PRIMARY KEY,
  user_id  INTEGER NOT NULL REFERENCES users (id),
  match_id TEXT    NOT NULL REFERENCES matches (id)
);

-- The server's own key for signing push messages. Never sent to anyone.
CREATE TABLE IF NOT EXISTS push_keys (
  id          INTEGER PRIMARY KEY,
  private_jwk TEXT NOT NULL
);
