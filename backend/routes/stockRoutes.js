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
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", authorize("OWNER", "MANAGER", "HEAD_BAKER"), getStock);
router.post("/production", authorize("OWNER", "MANAGER", "HEAD_BAKER"), addProduction);

router.post("/materials", authorize("OWNER", "MANAGER"), createMaterial);
router.delete("/materials/:id", authorize("OWNER", "MANAGER"), deleteMaterial);
router.post("/stock-in", authorize("OWNER", "MANAGER"), stockIn);
router.post("/stock-out", authorize("OWNER", "MANAGER"), stockOut);
router.post("/products", authorize("OWNER", "MANAGER"), createProduct);
router.delete("/products/:id", authorize("OWNER", "MANAGER"), deleteProduct);
router.post("/wastage", authorize("OWNER", "MANAGER"), addWastage);

export default router;
