import express from "express";
import {
  getDough,
  createRecipe,
  updateRecipe,
  deleteRecipe,
  confirmDoughBatch,
} from "../controllers/doughController.js";

const router = express.Router();

router.get("/", getDough);
router.post("/recipes", createRecipe);
router.patch("/recipes/:id", updateRecipe);
router.delete("/recipes/:id", deleteRecipe);
router.post("/confirm", confirmDoughBatch);

export default router;
