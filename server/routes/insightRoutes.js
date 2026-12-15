import express from "express";
import { calculateInsights, periodFor } from "../services/insights.js";

const validMonth = /^20\d\d-(0[1-9]|1[0-2])$/;

export function insightRoutes(store) {
  const router = express.Router();
  router.get("/", async (req, res) => {
    const { timeZone = "Asia/Kolkata", year, month } = req.query;
    let today;
    try {
      if (typeof timeZone !== "string") throw new RangeError();
      today = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date());
    } catch {
      return res.status(400).json({ error: "Invalid time zone." });
    }
    if (
      (year !== undefined &&
        (typeof year !== "string" || !/^20\d\d$/.test(year))) ||
      (month !== undefined && typeof month !== "string")
    ) {
      return res.status(400).json({ error: "Invalid period." });
    }
    const key =
      year === undefined && month?.includes("-")
        ? month
        : (year ?? today.slice(0, 4)) +
          "-" +
          (month ?? today.slice(5, 7)).padStart(2, "0");
    if (!validMonth.test(key))
      return res.status(400).json({ error: "Invalid month." });
    const period = periodFor(key, today);
    const entries =
      period.start <= today
        ? await store.insightHistory(req.userId, period.history, period.end)
        : [];
    res.json({ month: key, insights: calculateInsights(entries, period) });
  });
  return router;
}
