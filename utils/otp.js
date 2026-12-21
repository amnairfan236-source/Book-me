import Otp from "../models/Otp.js";

export const generateOtpCode = () => {
  return String(Math.floor(100000 + Math.random() * 900000));
};

export const createEmailOtp = async (email, purpose = "registration") => {
  const normalizedEmail = email.trim().toLowerCase();
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await Otp.deleteMany({ email: normalizedEmail, purpose, consumed: false });
  return Otp.create({ email: normalizedEmail, code, purpose, expiresAt, consumed: false });
};

export const verifyEmailOtp = async (email, code, purpose = "registration", consume = false) => {
  const normalizedEmail = email.trim().toLowerCase();
  const record = await Otp.findOne({
    email: normalizedEmail,
    code: String(code).trim(),
    purpose,
    consumed: false
  }).sort({ createdAt: -1 });

  if (!record) {
    return { valid: false, message: "Invalid OTP code" };
  }

  if (new Date() > new Date(record.expiresAt)) {
    return { valid: false, message: "OTP has expired" };
  }

  if (consume) {
    record.consumed = true;
    await record.save();
  }

  return { valid: true, record };
};