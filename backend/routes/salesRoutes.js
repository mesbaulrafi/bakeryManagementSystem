import express from "express";
import {
  getShops,
  createShop,
  getSales,
  createSale,
  collectSaleDue,
  getExpenses,
  createExpense,
} from "../controllers/salesController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, authorize("OWNER", "MANAGER"));

router.get("/shops", getShops);
router.post("/shops", createShop);

router.get("/sales", getSales);
router.post("/sales", createSale);
router.patch("/sales", collectSaleDue);

router.get("/expenses", getExpenses);
router.post("/expenses", createExpense);

export default router;
