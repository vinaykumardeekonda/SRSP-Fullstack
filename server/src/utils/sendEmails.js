// src/utils/sendEmail.js
import nodemailer from "nodemailer";

const sendEmail = async (to, subject, text, html = null) => {
  try {
    console.log("📤 Preparing to send email with:", { to, subject });

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true, // SSL
      auth: {
        user: process.env.EMAIL_FROM,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Verify connection
    await transporter.verify();
    console.log("✅ Email transporter is ready");

    const mailOptions = {
      from: `"Student Portal" <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      text,
      ...(html && { html }),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`📨 Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error("❌ Error sending email:", error);
    throw new Error("Failed to send email");
  }
};

export default sendEmail;
