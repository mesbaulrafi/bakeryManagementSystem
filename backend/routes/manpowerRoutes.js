import express from "express";
import {
  getManpower,
  createStaff,
  updateStaff,
  deleteStaff,
  toggleAttendance,
  giveAdvance,
  settleWeek,
} from "../controllers/manpowerController.js";

const router = express.Router();

router.get("/", getManpower);
router.post("/staff", createStaff);
router.patch("/staff/:id", updateStaff);
router.delete("/staff/:id", deleteStaff);
router.patch("/staff/:id/attendance", toggleAttendance);
router.post("/advance", giveAdvance);
router.post("/settle-week", settleWeek);

export default router;
