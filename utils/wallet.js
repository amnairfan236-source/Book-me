import Booking from "../models/Booking.js";
import Withdrawal from "../models/Withdrawal.js";

export const getWalletSummary = async (ownerId) => {
  const bookings = await Booking.find({ ownerId, paymentStatus: "paid" }).sort({ createdAt: -1 });
  const withdrawals = await Withdrawal.find({ ownerId }).sort({ createdAt: -1 });

  const totalGross = bookings.reduce((sum, b) => sum + (b.amount || 0), 0);
  const totalFees = bookings.reduce((sum, b) => sum + (b.platformFee || 0), 0);
  const totalEarned = bookings.reduce((sum, b) => sum + (b.payoutAmount || b.amount || 0), 0);

  const withdrawnOrPending = withdrawals
    .filter((w) => w.status === "approved" || w.status === "pending")
    .reduce((sum, w) => sum + (w.amount || 0), 0);

  const availableBalance = Math.max(0, totalEarned - withdrawnOrPending);

  const transactions = [
    ...bookings.map((b) => ({
      id: b._id,
      type: "credit",
      title: `Booking - ${b.customerName}`,
      amount: b.payoutAmount || b.amount,
      status: b.status,
      date: b.createdAt
    })),
    ...withdrawals.map((w) => ({
      id: w._id,
      type: "debit",
      title: `Withdrawal (${w.upiId})`,
      amount: w.amount,
      status: w.status,
      date: w.createdAt
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  return {
    totalGross,
    totalFees,
    totalEarned,
    availableBalance,
    transactions
  };
};