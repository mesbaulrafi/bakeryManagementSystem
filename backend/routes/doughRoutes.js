import express from "express";
import {
  getDough,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  confirmDoughBatch,
} from "../controllers/doughController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("OWNER", "HEAD_BAKER"));

router.get("/", getDough);
router.post("/recipes", createRecipe);
router.patch("/recipes/:id", updateRecipe);
router.delete("/recipes/:id", deleteRecipe);
router.post("/confirm", confirmDoughBatch);

export default router;
