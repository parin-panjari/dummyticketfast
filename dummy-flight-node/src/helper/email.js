const config = require("../config");
const logger = require("../config/logger");

// nodemailer is required lazily so the app runs in dev (no SMTP) even before
// the dependency is installed. The transporter is created once, on first use.
let transporter;

const getTransporter = () => {
  if (transporter !== undefined) return transporter;
  if (!config.smtp.configured) {
    transporter = null;
    return null;
  }
  // eslint-disable-next-line global-require
  const nodemailer = require("nodemailer");
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  return transporter;
};

const sendMail = async ({ to, subject, text, html, attachments }) => {
  const tx = getTransporter();
  if (!tx) {
    logger.warn(`[email] SMTP not configured, skipped sending "${subject}" to ${to}`);
    return { skipped: true };
  }
  const mailOptions = { from: config.smtp.from, to, subject, text, html };
  if (Array.isArray(attachments) && attachments.length) {
    mailOptions.attachments = attachments;
  }
  const info = await tx.sendMail(mailOptions);
  return { messageId: info.messageId };
};

const otpTemplate = (otp) => {
  const mins = config.otp.expMinutes;
  const code = String(otp);

  const text =
    `DummyFlight admin sign-in code\n\n` +
    `Your verification code is ${code}.\n` +
    `It expires in ${mins} minutes.\n\n` +
    `If you did not try to sign in, you can safely ignore this email.`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f1f5f9">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">Your DummyFlight admin code is ${code}. It expires in ${mins} minutes.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 40px -12px rgba(15,23,42,0.18)">
            <tr>
              <td style="background:#161a57;padding:28px 32px">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="font-family:'DM Sans',Arial,sans-serif;font-size:20px;font-weight:800;color:#ffffff">
                      Dummy<span style="color:#8eb5ff">Flight</span>
                      <span style="display:inline-block;margin-left:8px;padding:2px 8px;background:rgba(255,255,255,0.12);border-radius:999px;font-size:11px;font-weight:700;letter-spacing:1px;color:#bcd2ff;vertical-align:middle">ADMIN</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 8px;font-family:'DM Sans',Arial,sans-serif">
                <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#0f172a">Your sign-in code</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569">
                  Use the code below to finish signing in to the DummyFlight admin panel. Select it to copy, then paste it on the sign-in screen.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center">
                      <div style="display:inline-block;background:#f3f6ff;border:1px solid #d9e6ff;border-radius:14px;padding:18px 24px 18px 38px">
                        <span style="font-family:'DM Sans',Consolas,'Courier New',monospace;font-size:38px;font-weight:800;letter-spacing:14px;color:#1c31e1;white-space:nowrap">${code}</span>
                      </div>
                    </td>
                  </tr>
                </table>
                <p style="margin:12px 0 0;text-align:center;font-size:12px;color:#94a3b8">
                  Long-press on mobile, or triple-click on desktop, to copy the code.
                </p>
                <p style="margin:18px 0 0;text-align:center;font-size:13px;color:#64748b">
                  This code expires in <strong style="color:#334155">${mins} minutes</strong>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 32px 32px;font-family:'DM Sans',Arial,sans-serif">
                <div style="height:1px;background:#eef2f7;margin-bottom:20px"></div>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8">
                  Didn't try to sign in? You can safely ignore this email. Your account stays secure and no code was used.
                </p>
              </td>
            </tr>
          </table>
          <p style="max-width:480px;margin:16px auto 0;font-family:'DM Sans',Arial,sans-serif;font-size:12px;color:#94a3b8;text-align:center">
            &copy; ${new Date().getFullYear()} DummyFlight &middot; This is an automated message, please don't reply.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { text, html };
};

const sendOtpEmail = async (to, otp) => {
  const { text, html } = otpTemplate(otp);
  return sendMail({ to, subject: "Your DummyFlight admin login code", text, html });
};

const sendCustomerOtpEmail = async (to, otp) => {
  const code = String(otp);
  const minutes = config.otp.expMinutes;
  const text = `DummyTicketFast sign-in code\n\nYour verification code is ${code}. It expires in ${minutes} minutes. If you did not request it, ignore this email.`;
  const html = `<!doctype html><html><body style="margin:0;padding:32px;background:#f3f7fb;font-family:Arial,sans-serif;color:#102a43"><table role="presentation" style="max-width:480px;margin:auto;background:#fff;border:1px solid #dce5ef;border-radius:16px;padding:32px"><tr><td><strong style="font-size:22px">DummyTicket<span style="color:#2674e8">Fast</span></strong><h1 style="font-size:22px;margin:28px 0 8px">Your sign-in code</h1><p style="color:#52667d;line-height:1.6">Enter this code to sign in or finish creating your account.</p><p style="margin:24px 0;padding:18px;text-align:center;background:#f1f6ff;border-radius:12px;font-size:34px;font-weight:bold;letter-spacing:10px;color:#102a43">${code}</p><p style="font-size:13px;color:#718096">This code expires in ${minutes} minutes. If you did not request it, you can ignore this email.</p></td></tr></table></body></html>`;
  return sendMail({ to, subject: "Your DummyTicketFast sign-in code", text, html });
};

/**
 * HTML & Plaintext Email Template for Customer Flight Booking Confirmation.
 */
const bookingConfirmationTemplate = (booking) => {
  const pnr = booking.pnr || booking.bookingReference || booking.bookingId || "Not available";
  const bookingRef = booking.bookingReference || booking.bookingId || pnr;
  const flight = booking.flight || {};
  const legs = Array.isArray(flight.legs) && flight.legs.length ? flight.legs : [];
  const firstLeg = legs[0] || {};
  const airline = flight.airline || firstLeg.airline || "Commercial Airline";
  const airlineCode = flight.airlineCode || firstLeg.airlineCode || "";
  const flightNumber = firstLeg.flightNumber || "";
  const travelClass = flight.travelClass || flight.cabinClass || firstLeg.travelClass || "Economy";
  const dep = flight.departure || firstLeg.departure || {};
  const arr = flight.arrival || firstLeg.arrival || {};
  const depCode = dep.code || "DEP";
  const arrCode = arr.code || "ARR";
  const depName = dep.name || "";
  const arrName = arr.name || "";
  const depTime = dep.time || "";
  const arrTime = arr.time || "";
  const duration = flight.durationMinutes ? `${Math.floor(flight.durationMinutes / 60)}h ${flight.durationMinutes % 60}m` : "Duration unavailable";
  const passengers = Array.isArray(booking.passengers) && booking.passengers.length ? booking.passengers : [{ prefix: "Mr", firstName: "Passenger", lastName: "" }];
  const totalPrice = Number(booking.totalPrice || 0).toFixed(2);
  const currency = booking.currency || "USD";
  const clientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || "http://localhost:3100";
  const verifyUrl = `${clientUrl}/flights/booking/${encodeURIComponent(booking.bookingReference || booking.bookingId || pnr)}`;

  const paxListText = passengers.map((p, i) => `${i + 1}. ${p.prefix} ${p.firstName} ${p.lastName} (${p.type || "Adult"})`).join("\n");
  const paxListHtml = passengers.map((p, i) => `
    <tr>
      <td style="padding:8px 0;font-size:14px;color:#0f172a;border-bottom:1px solid #f1f5f9">
        <strong>${i + 1}. ${p.prefix} ${p.firstName} ${p.lastName}</strong>
      </td>
      <td align="right" style="padding:8px 0;font-size:12px;color:#16a34a;font-weight:600;border-bottom:1px solid #f1f5f9">
        ${(p.type || "Adult").replace(/[<>]/g, "")}
      </td>
    </tr>
  `).join("");

  const text =
    `DUMMYTICKETFAST - FLIGHT ITINERARY\n\n` +
    `Hello,\n\n` +
    `Your DummyTicketFast flight itinerary is ready. The reference below is internal and is not an airline-issued PNR.\n\n` +
    `PNR / Internal Booking Reference: ${pnr}\n` +
    `Booking Reference: ${bookingRef}\n` +
    `Reservation Status: PENDING\n` +
    `Service Fee Payment: ${String(booking.status || "pending").toUpperCase()}\n\n` +
    `FLIGHT DETAILS:\n` +
    `Route: ${depCode} (${depName}) -> ${arrCode} (${arrName})\n` +
    `Airline: ${airline} ${flightNumber} (${travelClass})\n` +
    `Departure: ${depTime}\n` +
    `Arrival: ${arrTime}\n` +
    `Duration: ${duration}\n` +
    
    `PASSENGER(S):\n${paxListText}\n\n` +
    `SERVICE FEE: ${totalPrice} ${currency}\n\n` +
    `ATTACHMENT:\nYour DummyTicketFast itinerary PDF is attached to this email.\n\n` +
    `ONLINE VERIFICATION:\nYou can view your order details at:\n${verifyUrl}\n\n` +
    `Thank you for choosing DummyTicketFast.`;

  const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Flight Booking Confirmation - ${pnr}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:32px 16px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.06)">
            
            <!-- Brand Header -->
            <tr>
              <td style="background-color:#1e40af;padding:24px 32px;text-align:left">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:-0.5px">
                        DummyTicket<span style="color:#93c5fd">Fast</span>
                      </span>
                    </td>
                    <td align="right">
                      <span style="display:inline-block;padding:4px 12px;background-color:#475569;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.5px;color:#ffffff;text-transform:uppercase">
                        Reservation pending
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Title & Intro -->
            <tr>
              <td style="padding:32px 32px 16px">
                <h1 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#0f172a">
                  Your flight itinerary is ready
                </h1>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#64748b">
                  Your DummyTicketFast itinerary PDF is attached. The reference is an internal booking reference, not an airline-issued PNR. Reservation status is pending; service-fee payment status is shown separately.
                </p>
              </td>
            </tr>

            <!-- PNR Box -->
            <tr>
              <td style="padding:0 32px 24px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:16px 20px">
                  <tr>
                    <td>
                      <p style="margin:0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;color:#1e40af">
                        PNR / INTERNAL REFERENCE · NOT AIRLINE-ISSUED
                      </p>
                      <p style="margin:4px 0 0;font-size:26px;font-weight:900;letter-spacing:3px;color:#1e3a8a">
                        ${pnr}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Flight Details Card -->
            <tr>
              <td style="padding:0 32px 24px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;padding:20px">
                  <tr>
                    <td colspan="3" style="padding-bottom:14px;border-bottom:1px solid #f1f5f9">
                      <strong style="font-size:14px;color:#0f172a">${airline}</strong>
                      <span style="font-size:12px;color:#64748b;margin-left:6px">${flightNumber}</span>
                      <span style="display:inline-block;margin-left:8px;padding:2px 8px;background-color:#eff6ff;border:1px solid #dbeafe;border-radius:4px;font-size:11px;font-weight:700;color:#1d4ed8;text-transform:capitalize">${travelClass}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding-top:16px;vertical-align:top;width:40%">
                      <p style="margin:0;font-size:22px;font-weight:900;color:#0f172a">${depCode}</p>
                      <p style="margin:2px 0 0;font-size:13px;font-weight:700;color:#1d4ed8">${depTime || "Scheduled"}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#64748b">${depName}</p>
                    </td>
                    <td style="padding-top:16px;vertical-align:middle;text-align:center;width:20%">
                      <p style="margin:0;font-size:11px;color:#64748b;font-weight:600">${duration}</p>
                      <p style="margin:4px 0 0;color:#2563eb;font-size:16px">✈</p>
                    </td>
                    <td style="padding-top:16px;vertical-align:top;text-align:right;width:40%">
                      <p style="margin:0;font-size:22px;font-weight:900;color:#0f172a">${arrCode}</p>
                      <p style="margin:2px 0 0;font-size:13px;font-weight:700;color:#1d4ed8">${arrTime || "Scheduled"}</p>
                      <p style="margin:2px 0 0;font-size:11px;color:#64748b">${arrName}</p>
                    </td>
                  </tr>
                  <tr>
                    <td colspan="3" style="padding-top:14px;border-top:1px solid #f1f5f9;margin-top:14px">
                      <span style="font-size:11px;color:#64748b">Cabin: ${travelClass}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Passengers Section -->
            <tr>
              <td style="padding:0 32px 24px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;padding:16px 20px">
                  <tr>
                    <td colspan="2" style="padding-bottom:10px">
                      <strong style="font-size:13px;text-transform:uppercase;letter-spacing:0.5px;color:#64748b">
                        Passenger(s)
                      </strong>
                    </td>
                  </tr>
                  ${paxListHtml}
                </table>
              </td>
            </tr>

            <!-- Receipt & Service Fee -->
            <tr>
              <td style="padding:0 32px 24px">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px 20px">
                  <tr>
                    <td>
                      <span style="font-size:13px;color:#64748b">Service Fee</span>
                    </td>
                    <td align="right">
                      <strong style="font-size:18px;color:#0f172a">${currency} ${totalPrice}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td align="right">
                      <span style="font-size:11px;color:#64748b">${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Action Button -->
            <tr>
              <td align="center" style="padding:0 32px 32px">
                <a href="${verifyUrl}" target="_blank" style="display:inline-block;background-color:#2563eb;color:#ffffff;font-size:14px;font-weight:700;padding:14px 28px;border-radius:8px;text-decoration:none;box-shadow:0 2px 8px rgba(37,99,235,0.25)">
                  View Order Details →
                </a>
                <p style="margin:12px 0 0;font-size:12px;color:#64748b">
                  📎 <strong>Itinerary PDF Attached:</strong> You can download or print the attached itinerary for your travel documentation.
                </p>
              </td>
            </tr>

            <!-- Embassy Compliance Notice -->

            <!-- Footer -->
            <tr>
              <td style="padding:20px 32px;text-align:center;font-size:11px;color:#94a3b8">
                &copy; ${new Date().getFullYear()} DummyTicketFast. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject: `Flight itinerary and booking reference (${pnr}) - DummyTicketFast`, text, html };
};

/**
 * Send customer booking confirmation email with attached official PDF ticket.
 */
const sendBookingConfirmationEmail = async (booking) => {
  const to = String(booking.email || booking.contactEmail || "").trim();
  if (!to) {
    logger.warn(`[email] Booking ${booking.pnr || booking._id} has no customer email, skipping confirmation email.`);
    return { skipped: true, reason: "no_email" };
  }

  try {
    const { generateTicketPdfBuffer } = require("./ticketPdf");
    const attachments = [];
    try {
      const pdfBuffer = await generateTicketPdfBuffer(booking);
      if (pdfBuffer && pdfBuffer.length) {
        attachments.push({
          filename: `${booking.bookingReference || booking.bookingId || "FLIGHT"}_ITINERARY.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        });
      }
    } catch (pdfErr) {
      logger.error("[email] Error generating PDF ticket attachment for email:", pdfErr);
    }

    const { subject, text, html } = bookingConfirmationTemplate(booking);
    const result = await sendMail({ to, subject, text, html, attachments });
    logger.info(`[email] Booking confirmation email sent successfully to ${to} for PNR ${booking.pnr} (messageId: ${result.messageId})`);
    return result;
  } catch (err) {
    logger.error(`[email] Failed to send booking confirmation email to ${to}:`, err);
    throw err;
  }
};

module.exports = {
  sendMail,
  sendOtpEmail,
  sendCustomerOtpEmail,
  sendBookingConfirmationEmail,
};
