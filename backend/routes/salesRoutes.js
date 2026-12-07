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

const router = express.Router();

router.get("/shops", getShops);
router.post("/shops", createShop);

router.get("/sales", getSales);
router.post("/sales", createSale);
router.patch("/sales", collectSaleDue);

router.get("/expenses", getExpenses);
router.post("/expenses", createExpense);

export default router;
