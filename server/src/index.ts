import { createServer } from 'node:http';
import { createApp } from './app.js';
import { seedAdmin } from './modules/auth/auth.service.js';
import { createLlm } from './modules/ai/llm.js';
import { loadConfig } from './config.js';
import { leaderboard } from './modules/predictions/prediction.repo.js';
import { createPool, runSqlFile } from './db/pool.js';
import { createRunner } from './modules/live/runner.js';
import { attachWebSocket, createHub } from './modules/live/hub.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);

// Create tables before accepting any request.
await runSqlFile(db, 'schema.sql');
await runSqlFile(db, 'security.sql');
if (config.adminEmail && config.adminPassword) {
  await seedAdmin(db, config.adminEmail, config.adminPassword);
}

const hub = createHub(db);
const runner = createRunner(db, hub.publish, async (matchId) => {
  try {
    hub.broadcast(matchId, { type: 'leaderboard', leaderboard: await leaderboard(db, matchId) });
  } catch (err) {
    console.error('leaderboard', (err as Error).message);
  }
});
const server = createServer(createApp(db, config.jwtSecret, runner, {
  llm: createLlm(config.groqApiKey, config.groqModel),
  broadcast: hub.broadcast,
}));
attachWebSocket(server, hub);

server.listen(config.port, () => console.log(`listening on ${config.port}`));
if (config.simulator) runner.start();
