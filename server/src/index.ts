import { createServer } from 'node:http';
import type { Ball } from '../../shared/scorecard.js';
import { createApp } from './app.js';
import { seedAdmin } from './modules/auth/auth.service.js';
import { createCommentator } from './modules/ai/commentary.js';
import { createLlm } from './modules/ai/llm.js';
import { loadConfig } from './config.js';
import { leaderboard } from './modules/predictions/prediction.repo.js';
import { createPool, runSqlFile } from './db/pool.js';
import { createRunner } from './modules/live/runner.js';
import { createNotifier } from './modules/push/notifier.js';
import { createSummariser } from './modules/summary/summariser.js';
import { attachWebSocket, createHub } from './modules/live/hub.js';
import { createRedisServices } from './modules/live/redis-bus.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);

// Create tables before accepting any request.
await runSqlFile(db, 'schema.sql');
await runSqlFile(db, 'security.sql');
if (config.adminEmail && config.adminPassword) {
  await seedAdmin(db, config.adminEmail, config.adminPassword);
}

const redis = config.redisUrl ? await createRedisServices(config.redisUrl) : undefined;
if (redis) console.log('Redis Pub/Sub and distributed rate limiting enabled');
else console.warn('REDIS_URL is not set; using single-instance in-memory mode');
const hub = createHub(db, redis);
await hub.ready;
// Commentary and summaries are written in the background, so they get more time than a user request.
const backgroundLlm = createLlm(config.groqApiKey, config.groqModel, 15_000, 1500);
const commentator = createCommentator(db, backgroundLlm, hub.broadcast);
const summariser = createSummariser(db, backgroundLlm, hub.broadcast);

const notifier = createNotifier(db, config.vapidSubject);

function onBall(matchId: string, ball: Ball) {
  hub.publish(matchId, ball); // the score goes out first
  commentator.add(matchId, ball).catch((err) => console.error('commentary', err.message));
  if (ball.wicket) notifier.wicket(matchId).catch((err) => console.error('push', err.message));
}

const runner = createRunner(db, onBall, async (matchId) => {
  try {
    hub.broadcast(matchId, { type: 'leaderboard', leaderboard: await leaderboard(db, matchId) });
  } catch (err) {
    console.error('leaderboard', (err as Error).message);
  }
}, (matchId, loopNo, balls) => {
  summariser.add(matchId, loopNo, balls).catch((err) => console.error('summary', err.message));
});
const server = createServer(createApp(db, config.jwtSecret, runner, {
  llm: createLlm(config.groqApiKey, config.groqModel),
  broadcast: hub.broadcast,
  rateLimit: redis ? (scope, userId) => redis.rateLimit(scope, userId) : undefined,
}));
attachWebSocket(server, hub);

server.listen(config.port, () => console.log(`listening on ${config.port}`));
if (config.simulator) runner.start();
