import Withdrawal from "../models/Withdrawal.js";
import User from "../models/User.js";
import { getWalletSummary } from "../utils/wallet.js";

export const getPaymentsOverview = async (req, res) => {
  try {
    const summary = await getWalletSummary(req.user._id);
    return res.json(summary);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updatePayoutDetails = async (req, res) => {
  try {
    const { upiId } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { upiId: (upiId || "").trim() },
      { new: true }
    ).select("-password");
    return res.json({ user });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const requestWithdrawal = async (req, res) => {
  try {
    const { amount, upiId } = req.body;
    const summary = await getWalletSummary(req.user._id);

    const reqAmount = Number(amount);
    if (!reqAmount || reqAmount <= 0) {
      return res.status(400).json({ message: "Enter a valid amount" });
    }
    if (reqAmount > summary.availableBalance) {
      return res.status(400).json({ message: "Insufficient available balance" });
    }
    const targetUpi = (upiId || req.user.upiId || "").trim();
    if (!targetUpi) {
      return res.status(400).json({ message: "Please add your payout ID / UPI ID first" });
    }

    const withdrawal = await Withdrawal.create({
      ownerId: req.user._id,
      amount: reqAmount,
      upiId: targetUpi,
      status: "pending"
    });

    return res.status(201).json({ withdrawal });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};