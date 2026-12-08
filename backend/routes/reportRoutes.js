import express from "express";
import { getHealth, getBakeryState, updateBakeryState } from "../controllers/reportController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/health", getHealth);
router.get("/bakery", protect, getBakeryState);
router.post("/bakery", protect, authorize("OWNER"), updateBakeryState);

export default router;
