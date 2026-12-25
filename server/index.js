import { timed } from './performance.js';
import { createSession } from './middleware/session.js';
import { createApp } from "./app.js";
import { openStore } from "./config/database.js";

const session = createSession(process.env.JWT_SECRET);
const store = await timed('mongo.startup', () => openStore(process.env.MONGODB_URI));
const app = createApp(store, session);
const port = Number(process.env.PORT || 3001);
const host = process.env.RENDER === "true" ? "0.0.0.0" : "127.0.0.1";
app.listen(port, host, () =>
  console.log(`Ledger is listening on ${host}:${port} (${store.mode})`),
);
