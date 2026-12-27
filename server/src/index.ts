import { createServer } from 'node:http';
import { createApp } from './app.js';
import { seedAdmin } from './auth.js';
import { loadConfig } from './config.js';
import { createPool, runSqlFile } from './db/pool.js';
import { settlePredictions } from './db/predictions.js';
import { createRunner } from './sim/runner.js';
import { attachWebSocket, createHub } from './ws/hub.js';

const config = loadConfig();
const db = createPool(config.databaseUrl);

// Create tables before accepting any request.
await runSqlFile(db, 'schema.sql');
await runSqlFile(db, 'security.sql');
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
