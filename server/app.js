import express from "express";
import { insightRoutes } from './routes/insightRoutes.js';
import { errorHandler } from "./middleware/errorHandler.js";
import { transactionRoutes } from "./routes/transactionRoutes.js";
import { authRoutes } from './routes/authRoutes.js';
import { fundRoutes } from "./routes/fundRoutes.js";

export function createApp(store, session) {
  const app = express();
  app.get("/", (_req, res) => {
    res.type("text/plain").send("Ledger API is running.");
  });

  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/auth', authRoutes(store, session));
  app.use('/api/insights', session.require, insightRoutes(store));
  app.use("/api/transactions", session.require, transactionRoutes(store));
  app.use("/api/funds", session.require, fundRoutes(store));

  app.use(errorHandler);
  return app;
}
