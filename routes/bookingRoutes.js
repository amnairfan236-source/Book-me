import express from "express";
import {
  getPublicBusiness,
  sendCustomerOtp,
  createCheckoutBooking,
  verifyStripeSession,
  getOwnerBookings,
  rescheduleBooking,
  cancelBooking
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/public/:slug", getPublicBusiness);
router.post("/public/send-otp", sendCustomerOtp);
router.post("/public/checkout", createCheckoutBooking);
router.get("/public/verify-session/:sessionId", verifyStripeSession);

// Protected owner routes
router.get("/", protect, getOwnerBookings);
router.patch("/:id/reschedule", protect, rescheduleBooking);
router.patch("/:id/cancel", protect, cancelBooking);

export default router;