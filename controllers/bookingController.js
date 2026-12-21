import Stripe from "stripe";
import User from "../models/User.js";
import Service from "../models/Service.js";
import Availability from "../models/Availability.js";
import Booking from "../models/Booking.js";
import { timesOverlap } from "../utils/slotOverlap.js";
import { createEmailOtp, verifyEmailOtp } from "../utils/otp.js";
import { sendOtpEmail, sendBookingEmail } from "../utils/brevo.js";

const getStripe = () => new Stripe(process.env.STRIPE_SECRET_KEY);

const addMinutesToTime = (timeStr, durationMinutes) => {
  const [h, m] = timeStr.split(":").map(Number);
  const total = h * 60 + m + Number(durationMinutes);
  const endH = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${endH}:${endM}`;
};

// Public business page info
export const getPublicBusiness = async (req, res) => {
  try {
    const owner = await User.findOne({ slug: req.params.slug }).select("-password -googleTokens");
    if (!owner) return res.status(404).json({ message: "Business not found" });

    const services = await Service.find({ ownerId: owner._id, isActive: true }).sort({ createdAt: -1 });
    const availability = await Availability.findOne({ ownerId: owner._id });
    const existingBookings = await Booking.find({
      ownerId: owner._id,
      status: { $ne: "cancelled" }
    }).select("date startTime endTime");

    return res.json({ owner, services, availability, existingBookings });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Customer OTP send for public booking
export const sendCustomerOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const otpDoc = await createEmailOtp(email, "registration");
    await sendOtpEmail(email.trim().toLowerCase(), otpDoc.code);
    return res.json({ message: "Verification code sent to your email" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Create booking & Stripe checkout session
export const createCheckoutBooking = async (req, res) => {
  try {
    const { slug, serviceId, customerName, customerEmail, otp, date, startTime } = req.body;

    const owner = await User.findOne({ slug });
    if (!owner) return res.status(404).json({ message: "Business not found" });

    const service = await Service.findOne({ _id: serviceId, ownerId: owner._id, isActive: true });
    if (!service) return res.status(404).json({ message: "Service not available" });

    const otpCheck = await verifyEmailOtp(customerEmail, otp, "registration", true);
    if (!otpCheck.valid) return res.status(400).json({ message: otpCheck.message });

    const endTime = addMinutesToTime(startTime, service.duration);

    const sameDayBookings = await Booking.find({
      ownerId: owner._id,
      date,
      status: { $ne: "cancelled" }
    });

    const hasConflict = sameDayBookings.some((b) =>
      timesOverlap(startTime, endTime, b.startTime, b.endTime)
    );
    if (hasConflict) {
      return res.status(400).json({ message: "Selected time slot is already booked" });
    }

    const platformFee = Number((service.price * 0.1).toFixed(2));
    const payoutAmount = Number((service.price - platformFee).toFixed(2));

    const booking = await Booking.create({
      ownerId: owner._id,
      serviceId: service._id,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      date,
      startTime,
      endTime,
      amount: service.price,
      platformFee,
      payoutAmount,
      paymentStatus: service.price === 0 ? "paid" : "pending",
      status: service.price === 0 ? "confirmed" : "pending"
    });

    if (service.price === 0) {
      await sendBookingEmail({
        toEmail: booking.customerEmail,
        customerName: booking.customerName,
        businessName: owner.businessName,
        serviceTitle: service.title,
        date,
        startTime,
        status: "Confirmed"
      });
      return res.json({ freeBooking: true, bookingId: booking._id });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: booking.customerEmail,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${service.title} - ${owner.businessName}`,
              description: `${date} at ${startTime} (${service.duration} mins)`
            },
            unit_amount: Math.round(service.price * 100)
          },
          quantity: 1
        }
      ],
      success_url: `${process.env.FRONTEND_URL}/booking-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/book/${slug}?cancelled=true`,
      metadata: { bookingId: String(booking._id) }
    });

    booking.stripeSessionId = session.id;
    await booking.save();

    return res.json({ url: session.url, bookingId: booking._id });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Verify Stripe payment on success page
export const verifyStripeSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const booking = await Booking.findOne({ stripeSessionId: sessionId })
      .populate("serviceId")
      .populate("ownerId", "businessName email");

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    if (session.payment_status === "paid" && booking.paymentStatus !== "paid") {
      booking.paymentStatus = "paid";
      booking.status = "confirmed";
      await booking.save();

      await sendBookingEmail({
        toEmail: booking.customerEmail,
        customerName: booking.customerName,
        businessName: booking.ownerId.businessName,
        serviceTitle: booking.serviceId.title,
        date: booking.date,
        startTime: booking.startTime,
        status: "Confirmed"
      });
    }

    return res.json({ paid: session.payment_status === "paid", booking });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Owner: get all bookings
export const getOwnerBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ ownerId: req.user._id })
      .populate("serviceId", "title duration price")
      .sort({ date: 1, startTime: 1 });
    return res.json({ bookings });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Owner: reschedule booking
export const rescheduleBooking = async (req, res) => {
  try {
    const { date, startTime } = req.body;
    const booking = await Booking.findOne({ _id: req.params.id, ownerId: req.user._id }).populate("serviceId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const endTime = addMinutesToTime(startTime, booking.serviceId?.duration || 30);

    const conflicts = await Booking.find({
      _id: { $ne: booking._id },
      ownerId: req.user._id,
      date,
      status: { $ne: "cancelled" }
    });

    if (conflicts.some((b) => timesOverlap(startTime, endTime, b.startTime, b.endTime))) {
      return res.status(400).json({ message: "New slot conflicts with another booking" });
    }

    booking.date = date;
    booking.startTime = startTime;
    booking.endTime = endTime;
    await booking.save();

    await sendBookingEmail({
      toEmail: booking.customerEmail,
      customerName: booking.customerName,
      businessName: req.user.businessName,
      serviceTitle: booking.serviceId?.title || "Appointment",
      date,
      startTime,
      status: "Rescheduled"
    });

    return res.json({ booking });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Owner: cancel booking
export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, ownerId: req.user._id }).populate("serviceId");
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    booking.status = "cancelled";
    await booking.save();

    await sendBookingEmail({
      toEmail: booking.customerEmail,
      customerName: booking.customerName,
      businessName: req.user.businessName,
      serviceTitle: booking.serviceId?.title || "Appointment",
      date: booking.date,
      startTime: booking.startTime,
      status: "Cancelled"
    });

    return res.json({ booking });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};