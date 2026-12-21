import express from "express";
import { getAdminStats, updateWithdrawalStatus } from "../controllers/adminController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/overview", protect, adminOnly, getAdminStats);
router.patch("/withdrawals/:id", protect, adminOnly, updateWithdrawalStatus);

export default router;