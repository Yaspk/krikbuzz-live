import { createServer } from 'node:http';
import { createApp } from './app.js';
import { attachWebSocket } from './ws.js';

const port = Number(process.env.PORT) || 3000;
const server = createServer(createApp());
attachWebSocket(server);

server.listen(port, () => console.log(`listening on ${port}`));
