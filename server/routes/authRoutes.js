import express from "express";
import { rateLimit } from "express-rate-limit";
import { authController } from "../controllers/authController.js";

export function authRoutes(store, session) {
  const router = express.Router();
  const controller = authController(store, session);
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
  });
  router.use(express.json({ limit: "8kb" }));
  router.post("/register", limit, controller.register);
  router.post("/login", limit, controller.login);
  router.get("/me", session.require, controller.current);
  router.post("/logout", controller.logout);
  return router;
}
