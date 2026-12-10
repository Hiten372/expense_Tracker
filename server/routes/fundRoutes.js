import express from "express";
import { fundController } from "../controllers/fundController.js";

export function fundRoutes(store) {
  const router = express.Router();
  const controller = fundController(store);
  router.use(express.json({ limit: "8kb" }));
  router.get("/", controller.list);
  router.post("/", controller.create);
  return router;
}
