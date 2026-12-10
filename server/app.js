import express from "express";
import { fileURLToPath } from "node:url";
import { errorHandler } from "./middleware/errorHandler.js";
import { transactionRoutes } from "./routes/transactionRoutes.js";
import { authRoutes } from './routes/authRoutes.js';
import { fundRoutes } from "./routes/fundRoutes.js";

export function createApp(store, session) {
  const app = express();
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api/auth', authRoutes(store, session));
  app.use("/api/transactions", session.require, transactionRoutes(store));
  app.use("/api/funds", session.require, fundRoutes(store));

  const dist = fileURLToPath(new URL("../client/dist/", import.meta.url));
  app.use(express.static(dist));
  app.get(["/", "/charts", "/funds", "/search", "/login", "/register"], (_req, res) =>
    res.sendFile("index.html", { root: dist }),
  );
  app.use(errorHandler);
  return app;
}
