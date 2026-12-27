import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createPool, runSqlFile } from './db/pool.js';
import { seedAdmin } from './db/seeds/seed-admin.js';
import { createHub } from './modules/live-feed/live.gateway.js';
import { createRunner } from './modules/live-feed/simulator/runner.js';
import { settlePredictions } from './modules/predictions/prediction.service.js';
import { attachWebSocket } from './websocket/websocket.server.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);

// Create tables before accepting any request.
await runSqlFile(db, 'migrations/001_schema.sql');
await runSqlFile(db, 'migrations/002_security.sql');
if (config.adminEmail && config.adminPassword) {
  await seedAdmin(db, config.adminEmail, config.adminPassword);
}

const hub = createHub(db);
const runner = createRunner(db, (matchId, ball) => {
  hub.publish(matchId, ball);
  // Not awaited, so scoring predictions never delays the live feed.
  settlePredictions(db, matchId).catch((err) => console.error('scoring', err.message));
});
const server = createServer(createApp(db, config.jwtSecret, runner));
attachWebSocket(server, hub);

server.listen(config.port, () => console.log(`listening on ${config.port}`));
if (config.simulator) runner.start();
