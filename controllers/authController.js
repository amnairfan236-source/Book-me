import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Availability from "../models/Availability.js";
import { createEmailOtp, verifyEmailOtp } from "../utils/otp.js";
import { sendOtpEmail } from "../utils/brevo.js";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

const makeSlug = (businessName) => {
  const base = businessName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `${base || "business"}-${Math.floor(1000 + Math.random() * 9000)}`;
};

export const sendOtp = async (req, res) => {
  try {
    const { email, purpose = "registration" } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const normalizedEmail = email.trim().toLowerCase();
    if (purpose === "registration") {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) return res.status(400).json({ message: "Email already exists" });
    }

    const otpDoc = await createEmailOtp(normalizedEmail, purpose);
    await sendOtpEmail(normalizedEmail, otpDoc.code);

    return res.json({ message: "OTP sent successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { email, code, purpose = "registration" } = req.body;
    if (!email || !code) return res.status(400).json({ message: "Email and OTP code are required" });

    const result = await verifyEmailOtp(email, code, purpose, false);
    if (!result.valid) return res.status(400).json({ message: result.message });

    return res.json({ verified: true, message: "Email verified" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const register = async (req, res) => {
  try {
    const { name, businessName, email, password } = req.body;
    if (!name || !businessName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const slug = makeSlug(businessName);

    const user = await User.create({
      name: name.trim(),
      businessName: businessName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      slug,
      role: normalizedEmail === process.env.ADMIN_EMAIL?.toLowerCase() ? "admin" : "owner",
    });

    const defaultDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    await Availability.create({
      ownerId: user._id,
      slots: defaultDays.map((day) => ({
        day,
        startTime: "09:00",
        endTime: "17:00",
        enabled: true,
      })),
    });

    return res.status(201).json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        businessName: user.businessName,
        email: user.email,
        role: user.role,
        slug: user.slug,
        bio: user.bio,
        upiId: user.upiId,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        businessName: user.businessName,
        email: user.email,
        role: user.role,
        slug: user.slug,
        bio: user.bio,
        upiId: user.upiId,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  return res.json({ user: req.user });
};

export const updateProfile = async (req, res) => {
  try {
    const { name, businessName, bio, upiId } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name !== undefined) user.name = name.trim();
    if (businessName !== undefined) user.businessName = businessName.trim();
    if (bio !== undefined) user.bio = bio;
    if (upiId !== undefined) user.upiId = upiId.trim();

    await user.save();
    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        businessName: user.businessName,
        email: user.email,
        role: user.role,
        slug: user.slug,
        bio: user.bio,
        upiId: user.upiId,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};