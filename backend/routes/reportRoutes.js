import express from "express";
import { getHealth, getBakeryState, updateBakeryState } from "../controllers/reportController.js";

const router = express.Router();

router.get("/health", getHealth);
router.get("/bakery", getBakeryState);
router.post("/bakery", updateBakeryState);

export default router;
