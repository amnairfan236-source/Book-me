import express from "express";
import { getPaymentsOverview, updatePayoutDetails, requestWithdrawal } from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getPaymentsOverview);
router.put("/payout-details", protect, updatePayoutDetails);
router.post("/withdrawals", protect, requestWithdrawal);

export default router;