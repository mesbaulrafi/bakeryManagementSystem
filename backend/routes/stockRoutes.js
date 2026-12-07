import express from "express";
import {
  getStock,
  createMaterial,
  deleteMaterial,
  stockIn,
  stockOut,
  createProduct,
  deleteProduct,
  addProduction,
  addWastage,
} from "../controllers/stockController.js";

const router = express.Router();

router.get("/", getStock);
router.post("/materials", createMaterial);
router.delete("/materials/:id", deleteMaterial);
router.post("/stock-in", stockIn);
router.post("/stock-out", stockOut);
router.post("/products", createProduct);
router.delete("/products/:id", deleteProduct);
router.post("/production", addProduction);
router.post("/wastage", addWastage);

export default router;
