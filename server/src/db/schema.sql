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
