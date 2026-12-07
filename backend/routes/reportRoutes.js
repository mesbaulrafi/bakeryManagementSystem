import express from "express";
import { getHealth, getBakeryState, updateBakeryState } from "../controllers/reportController.js";
import { ensureDefaultUsers } from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/health", getHealth);
router.post("/seed", async (_req, res) => {
  const users = await ensureDefaultUsers();
  res.json({ ok: true, count: users.length });
});

router.get("/bakery", protect, getBakeryState);
router.post("/bakery", protect, authorize("OWNER"), updateBakeryState);

export default router;
