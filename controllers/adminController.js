import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Withdrawal from "../models/Withdrawal.js";

export const getAdminStats = async (req, res) => {
  try {
    const users = await User.find({ role: "owner" }).select("-password").sort({ createdAt: -1 });
    const bookings = await Booking.find()
      .populate("ownerId", "businessName email")
      .populate("serviceId", "title")
      .sort({ createdAt: -1 });
    const withdrawals = await Withdrawal.find()
      .populate("ownerId", "name businessName email")
      .sort({ createdAt: -1 });

    const paidBookings = bookings.filter((b) => b.paymentStatus === "paid");
    const totalRevenue = paidBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
    const totalPlatformFees = paidBookings.reduce((sum, b) => sum + (b.platformFee || 0), 0);
    const totalProviderPayouts = paidBookings.reduce((sum, b) => sum + (b.payoutAmount || 0), 0);

    return res.json({
      stats: {
        totalUsers: users.length,
        totalBookings: bookings.length,
        totalRevenue,
        totalPlatformFees,
        totalProviderPayouts
      },
      users,
      bookings,
      withdrawals
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateWithdrawalStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const withdrawal = await Withdrawal.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!withdrawal) return res.status(404).json({ message: "Withdrawal not found" });

    return res.json({ withdrawal });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};