import axios from "axios";

const sendBrevoEmail = async ({ toEmail, toName = "User", subject, htmlContent }) => {
  if (!process.env.BREVO_API_KEY) {
    console.log(`[DEV EMAIL] To: ${toEmail} | Subject: ${subject}`);
    return { skipped: true };
  }

  const response = await axios.post(
    "https://api.brevo.com/v3/smtp/email",
    {
      sender: {
        name: process.env.SENDER_NAME || "BookMe",
        email: process.env.SENDER_EMAIL || "noreply@bookme.app"
      },
      to: [{ email: toEmail, name: toName }],
      subject,
      htmlContent
    },
    {
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data;
};

export const sendOtpEmail = async (toEmail, code) => {
  return sendBrevoEmail({
    toEmail,
    subject: "BookMe Verification Code",
    htmlContent: `<p>Your BookMe 6-digit verification code is <strong>${code}</strong>. It expires in 10 minutes.</p>`
  });
};

export const sendBookingEmail = async ({ toEmail, customerName, businessName, serviceTitle, date, startTime, status }) => {
  return sendBrevoEmail({
    toEmail,
    toName: customerName,
    subject: `Booking ${status} - ${businessName}`,
    htmlContent: `<p>Hi ${customerName}, your booking for <strong>${serviceTitle}</strong> with <strong>${businessName}</strong> on <strong>${date}</strong> at <strong>${startTime}</strong> is <strong>${status}</strong>.</p>`
  });
};