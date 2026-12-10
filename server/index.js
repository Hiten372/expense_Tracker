import { createSession } from './middleware/session.js';
import { createApp } from "./app.js";
import { openStore } from "./config/database.js";

const session = createSession(process.env.JWT_SECRET);
const store = await openStore(process.env.MONGODB_URI);
const app = createApp(store, session);
const port = Number(process.env.PORT || 3001);
app.listen(port, "127.0.0.1", () =>
  console.log(`Ledger is running at http://localhost:${port} (${store.mode})`),
);
