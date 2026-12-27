# Architecture

One Node process serves the REST API, the WebSocket and the built React app. Postgres is the source
of truth. Redis is optional and only carries messages between instances.

```
simulator -> runner -> Postgres (insert) -> hub -> WebSocket clients
                          |                  \-> Redis pub/sub -> other instances
                          \-> commentary, predictions, summary, wicket alerts
```

## Data model

| Table | Holds |
|---|---|
| `users` | email, bcrypt password hash, role (`fan` or `admin`) |
| `matches` | team names |
| `balls` | one row per delivery, key `(match_id, seq)`, with `loop_no` for each replay of the match |
| `predictions` | one row per `(match, loop, innings, over, user)`, with points |
| `chat_messages` | latest 500 messages |
| `commentary_lines` | AI-written line templates for each kind of ball |
| `innings_summaries` | three highlights per finished innings |
| `push_subscriptions`, `push_keys` | wicket alert devices and the server's signing key |

The score is never stored. It is calculated from the ball rows, so it cannot drift from them.
Wides and no-balls add runs but do not count towards the over.
Row level security is on with no policies, which blocks Supabase's public REST API.

## Live feed and reconnect replay

Every ball has an increasing `seq`, taken from the database. It is stored before it is sent.

A client connects with `/ws?matchId=demo&since=<last seq it has>`:

1. The server adds it to the room first and buffers any new balls.
2. It reads balls after `since` from Postgres in pages of 500 and sends them in order.
3. It sends the buffer, skipping any `seq` already sent, then goes live.

Joining before reading means no ball can fall between the replay and the live feed. The app reconnects
with a growing, randomised delay. A new viewer starts from the current match run. About the last
20,000 balls (14 hours) are kept, so a longer absence replays only what is still stored.

## Prediction locking and scoring

The open over is the next one that has not started. Saving is a single
`INSERT ... SELECT ... WHERE NOT EXISTS (a ball of that over)`, and the table's primary key allows one
prediction per fan per over. After each ball the server scores finished overs: 10 points for the right
bucket, 3 for the neighbouring one. Only rows without points are updated, so scoring twice is harmless.

## AI guardrails: how it cannot invent stats

The server writes every number. The model never does.

- **Ask the match:** the server builds fact sentences from stored balls. The model only replies with
  the numbers of the facts that answer the question. The reply shown is our own sentences. Anything else
  falls back to keyword matching or "I can't answer that from this match's data."
- **Highlights:** the server calculates the candidate highlights. The model only picks three.
- **Commentary:** the model writes templates with `{batter}` and `{bowler}`. Lines containing digits or
  claims about history are rejected. The ball is sent first, so a slow model never delays the score.
- **Moderation:** a word list, then the model. If the model is down, only the word list applies.
  The limit of 5 messages per 10 seconds is checked first.

## Scaling and what breaks first at 100,000 fans

With `REDIS_URL`, each instance publishes balls to Redis and sends them to its own clients. Only one
instance should run the simulator. Redis pub/sub does not store messages: if an instance loses Redis,
its clients can miss balls until they reconnect and replay from Postgres. A fix would be to check for a
gap in `seq` and fill it from the database.

At 100,000 fans, in the order I expect:

1. **One process's memory and CPU for WebSockets.** Add many instances behind a load balancer.
2. **Reconnect storms** after a deploy, when every client replays from Postgres at once. Cache the
   current match run in memory and spread reconnects further apart.
3. **Database connections and per-request work.** Each match, ask and history request reads a whole
   match run. Cache it and add read replicas.
4. **Fan-out of leaderboards and chat** to everyone. Batch them every few seconds.
5. **AI quota.** Commentary and highlights cost little because they are shared by all fans, but chat
   moderation and Ask grow with users and would need a queue or a paid plan.

These are estimates. The load test covers 50 clients only.

## Trade-offs

| Choice | Why | Cost |
|---|---|---|
| One service for API, WebSocket, web app and simulator | Simple to deploy and explain | They cannot scale separately |
| Score calculated from balls, never stored | It cannot disagree with the ball history | Some requests read a whole match run |
| Model picks facts instead of writing answers | It cannot invent numbers | Answers are less flexible |
| Commentary from AI-written templates | Fast, cheap and safe | Lines repeat |
| Redis pub/sub for fan-out | Very small amount of code | Messages are not stored, so a gap is possible |
| Keep about 20,000 balls | Database and replay stay bounded | Older history is lost |
| Login token in `localStorage` | Simple Bearer auth, as the API requires | A script injection could read it |
| Chat moderation allows messages if the model fails | Chat keeps working | Only the word list protects it then |
