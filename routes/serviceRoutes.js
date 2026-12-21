import express from "express";
import { getMyServices, createService, toggleServiceStatus, deleteService } from "../controllers/serviceController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getMyServices);
router.post("/", protect, createService);
router.patch("/:id/toggle", protect, toggleServiceStatus);
router.delete("/:id", protect, deleteService);

export default router;