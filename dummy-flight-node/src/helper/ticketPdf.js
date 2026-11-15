/**
 * Generates a DummyTicketFast travel-itinerary PDF from the saved order.
 * PNR-like values are shown only as internal references, never as airline PNRs.
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const axios = require("axios");
const { PNG } = require("pngjs");

const IMAGE_HOSTS = ["gstatic.com", "google.com", "googleusercontent.com", "bstatic.com", "booking.com"];
const BRAND_LOGO_PATH = path.resolve(__dirname, "../../../dummy-flight-react/public/dummy-ticket-fast-logo.png");

function safeText(value) {
  return String(value == null ? "" : value)
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatDate(value, withTime = true) {
  if (!value) return "Not provided";
  if (withTime && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) withTime = false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 30);
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const dateText = weekday + ", " + String(date.getDate()).padStart(2, "0") + " " + month + " " + date.getFullYear();
  if (!withTime) return dateText;
  return withTime ? dateText + "  " + date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }) : dateText;
}

function durationText(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "Duration unavailable";
  const hours = Math.floor(value / 60);
  const rest = value % 60;
  return hours ? (rest ? hours + "h " + rest + "m" : hours + "h") : rest + "m";
}

function titleCase(value) {
  return String(value || "").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function airportDetails(value, fallback = {}) {
  const airport = typeof value === "string" ? { code: value } : (value || {});
  const other = typeof fallback === "string" ? { code: fallback } : (fallback || {});
  return {
    code: airport.code || airport.airportCode || airport.airport_code || airport.iataCode || airport.iata_code || airport.iata || other.code || other.airportCode || other.airport_code || other.iataCode || other.iata_code || other.iata || "",
    name: airport.name || airport.airportName || airport.airport_name || airport.city || airport.title || other.name || other.airportName || other.airport_name || other.city || other.title || "",
    time: airport.time || airport.dateTime || airport.datetime || airport.departureTime || airport.arrivalTime || other.time || other.dateTime || other.datetime || other.departureTime || other.arrivalTime || "",
  };
}

function normaliseLeg(leg = {}, segment = {}, flight = {}) {
  return {
    ...leg,
    airline: leg.airline || segment.airline || flight.airline,
    airlineCode: leg.airlineCode || leg.airline_code || segment.airlineCode || flight.airlineCode,
    airlineLogo: leg.airlineLogo || leg.airline_logo || segment.airlineLogo || flight.airlineLogo,
    flightNumber: leg.flightNumber || leg.flight_number || segment.flightNumber || segment.flight_number,
    travelClass: leg.travelClass || leg.cabinClass || leg.travel_class || segment.travelClass || flight.travelClass || flight.cabinClass,
    durationMinutes: leg.durationMinutes || leg.duration_minutes || leg.duration || segment.durationMinutes || segment.duration_minutes || segment.duration || flight.durationMinutes,
    departure: airportDetails(
      leg.departure || leg.departureAirport || leg.departure_airport || leg.from,
      leg.departureAirport || leg.departure_airport || leg.from || segment.departure || segment.departureAirport || segment.departure_airport || segment.origin || segment.from || flight.departure || flight.departureAirport || flight.origin
    ),
    arrival: airportDetails(
      leg.arrival || leg.arrivalAirport || leg.arrival_airport || leg.to,
      leg.arrivalAirport || leg.arrival_airport || leg.to || segment.arrival || segment.arrivalAirport || segment.arrival_airport || segment.destination || segment.to || flight.arrival || flight.arrivalAirport || flight.destination
    ),
  };
}

function toPdfImage(input, maxDimension = 480) {
  const decoded = PNG.sync.read(input);
  if (!decoded.width || !decoded.height || decoded.width > 2400 || decoded.height > 2400) return null;
  const scale = Math.min(1, maxDimension / Math.max(decoded.width, decoded.height));
  const width = Math.max(1, Math.round(decoded.width * scale));
  const height = Math.max(1, Math.round(decoded.height * scale));
  const rgb = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(decoded.height - 1, Math.floor(y / scale));
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(decoded.width - 1, Math.floor(x / scale));
      const src = (sy * decoded.width + sx) * 4;
      const dst = (y * width + x) * 3;
      const alpha = decoded.data[src + 3] / 255;
      rgb[dst] = Math.round(decoded.data[src] * alpha + 255 * (1 - alpha));
      rgb[dst + 1] = Math.round(decoded.data[src + 1] * alpha + 255 * (1 - alpha));
      rgb[dst + 2] = Math.round(decoded.data[src + 2] * alpha + 255 * (1 - alpha));
    }
  }
  return { width, height, data: zlib.deflateSync(rgb) };
}

function hostAllowed(hostname) {
  const host = String(hostname || "").toLowerCase();
  return IMAGE_HOSTS.some((domain) => host === domain || host.endsWith("." + domain));
}

async function fetchAirlineImage(source) {
  if (!source) return null;
  try {
    const url = new URL(source);
    if (url.protocol !== "https:" || !hostAllowed(url.hostname) || (url.port && url.port !== "443")) return null;
    const response = await axios.get(url.toString(), {
      responseType: "arraybuffer",
      timeout: 2500,
      maxRedirects: 0,
      maxContentLength: 1024 * 1024,
      headers: { Accept: "image/png" },
      validateStatus: (status) => status >= 200 && status < 300,
    });
    if (!String(response.headers["content-type"] || "").toLowerCase().includes("image/png")) return null;
    return toPdfImage(Buffer.from(response.data), 96);
  } catch {
    return null;
  }
}

function generateTicketPdfBuffer(booking = {}) {
  return createTicketPdf(booking);
}

async function createTicketPdf(booking) {
  const flight = booking.flight || {};
  const passengers = Array.isArray(booking.passengers) ? booking.passengers.filter(Boolean) : [];
  const searchData = booking.searchData || {};
  const groups = Array.isArray(flight.segments) && flight.segments.length
    ? flight.segments.map((segment, index) => {
      const fallback = {
        ...segment,
        departure: airportDetails(segment.departure || segment.departureAirport || segment.departure_airport || segment.origin || segment.from, index === 0
          ? { code: searchData.origin, time: searchData.departureDate }
          : { code: searchData.destination, time: searchData.returnDate }),
        arrival: airportDetails(segment.arrival || segment.arrivalAirport || segment.arrival_airport || segment.destination || segment.to, index === 0
          ? { code: searchData.destination }
          : { code: searchData.origin }),
      };
      const legs = Array.isArray(segment.legs) && segment.legs.length
        ? segment.legs.map((leg) => normaliseLeg(leg, fallback, flight))
        : [normaliseLeg({}, fallback, flight)];
      return { label: index === 0 ? "Outbound" : "Return", stops: segment.stops, legs };
    })
    : [{ label: "Outbound", stops: flight.stops, legs: (Array.isArray(flight.legs) && flight.legs.length ? flight.legs : [{}]).map((leg) => normaliseLeg(leg, {}, {
      ...flight,
      departure: flight.departure || { code: searchData.origin, time: searchData.departureDate },
      arrival: flight.arrival || { code: searchData.destination },
    })) }];
  const allLegs = groups.flatMap((group) => group.legs.map((leg, index) => ({
    ...leg,
    segmentLabel: group.label,
    segmentLegIndex: index,
    segmentLegCount: group.legs.length,
    segmentStops: Number.isFinite(Number(group.stops)) ? Number(group.stops) : Math.max(0, group.legs.length - 1),
  })));
  const reference = booking.pnr || booking.bookingReference || booking.bookingId || "Not available";
  const bookingReference = booking.bookingReference || booking.bookingId || reference;
  const issueDate = formatDate(booking.createdAt || new Date(), false);
  const paymentStatus = String(booking.status || "pending").toLowerCase() === "paid" ? "Paid" : "Pending";

  let brandImage = null;
  try {
    brandImage = toPdfImage(fs.readFileSync(BRAND_LOGO_PATH), 480);
  } catch {
    brandImage = null;
  }
  const imageByUrl = new Map();
  for (const leg of allLegs) {
    const url = leg.airlineLogo || flight.airlineLogo;
    if (url && !imageByUrl.has(url)) imageByUrl.set(url, await fetchAirlineImage(url));
  }
  const imageAssets = [];
  const addImage = (image) => {
    if (!image) return null;
    const index = imageAssets.push(image) - 1;
    return "Im" + index;
  };
  const brandImageName = addImage(brandImage);
  const airlineImages = new Map();
  for (const [url, image] of imageByUrl) airlineImages.set(url, addImage(image));

  const pageWidth = 595.28;
  const margin = 28;
  const contentWidth = pageWidth - margin * 2;
  const flightTop = 136;
  const rowHeight = 74;
  const headerHeight = 30;
  const flightRows = Math.max(1, allLegs.length);
  const flightHeight = headerHeight + flightRows * rowHeight;
  const paxTop = flightTop + flightHeight + 20;
  const paxHeaderHeight = 24;
  const paxRowHeight = 33;
  const paxTitleHeight = 30;
  const paxHeight = paxTitleHeight + paxHeaderHeight + Math.max(1, passengers.length) * paxRowHeight;
  const infoTop = paxTop + paxHeight + 20;
  const infoHeight = 228;
  const footerY = infoTop + infoHeight + 24;
  const pageHeight = Math.max(720, footerY + 42);
  const commands = [];
  const y = (top) => pageHeight - top;
  const navy = [0.05, 0.14, 0.29];
  const blue = [0.12, 0.42, 0.91];
  const muted = [0.38, 0.44, 0.53];
  const border = [0.77, 0.84, 0.93];
  const paleBlue = [0.91, 0.95, 1];

  function fillRect(x, top, width, height, color) {
    commands.push(color.join(" ") + " rg " + x.toFixed(2) + " " + y(top + height).toFixed(2) + " " + width.toFixed(2) + " " + height.toFixed(2) + " re f");
  }
  function strokeRect(x, top, width, height, color = border, lineWidth = 0.8) {
    commands.push(color.join(" ") + " RG " + lineWidth + " w " + x.toFixed(2) + " " + y(top + height).toFixed(2) + " " + width.toFixed(2) + " " + height.toFixed(2) + " re S");
  }
  function line(x1, top1, x2, top2, color = border, lineWidth = 0.8) {
    commands.push(color.join(" ") + " RG " + lineWidth + " w " + x1.toFixed(2) + " " + y(top1).toFixed(2) + " m " + x2.toFixed(2) + " " + y(top2).toFixed(2) + " l S");
  }
  function text(value, x, top, size = 9, font = "F1", color = navy) {
    if (value == null || value === "") return;
    commands.push("BT /" + font + " " + size + " Tf " + color.join(" ") + " rg 1 0 0 1 " + x.toFixed(2) + " " + y(top).toFixed(2) + " Tm (" + safeText(value) + ") Tj ET");
  }
  function wrapped(value, x, top, maxChars, size = 8, color = muted, gap = 11) {
    const words = String(value || "").split(/\s+/);
    let row = "";
    let count = 0;
    for (const word of words) {
      const next = row ? row + " " + word : word;
      if (next.length > maxChars && row) {
        text(row, x, top + count * gap, size, "F1", color);
        count += 1;
        row = word;
      } else row = next;
    }
    if (row) text(row, x, top + count * gap, size, "F1", color);
    return count + 1;
  }
  function drawImage(name, x, top, width, height) {
    if (!name) return;
    commands.push("q " + width.toFixed(2) + " 0 0 " + height.toFixed(2) + " " + x.toFixed(2) + " " + y(top + height).toFixed(2) + " cm /" + name + " Do Q");
  }
  function drawBrandFallback(x, top) {
    fillRect(x, top, 45, 45, blue);
    text("D", x + 16, top + 30, 23, "F2", [1, 1, 1]);
    text("DummyTicketFast", x + 54, top + 25, 15, "F2", navy);
    text("Travel itinerary", x + 54, top + 40, 8, "F1", muted);
  }
  function drawLogoBadge(leg, x, top) {
    const url = leg.airlineLogo || flight.airlineLogo;
    const imageName = url ? airlineImages.get(url) : null;
    if (imageName) {
      drawImage(imageName, x, top, 42, 42);
      return;
    }
    fillRect(x, top, 42, 42, blue);
    strokeRect(x, top, 42, 42, blue, 0.5);
    const code = String(leg.airlineCode || flight.airlineCode || "AIR").slice(0, 3).toUpperCase();
    const width = code.length * 6;
    text(code, x + Math.max(4, (42 - width) / 2), top + 24, 10, "F2", [1, 1, 1]);
  }
  function sectionHeader(title, top, iconLetter) {
    fillRect(margin, top, contentWidth, 30, paleBlue);
    strokeRect(margin, top, contentWidth, 30, border);
    text(iconLetter, margin + 12, top + 20, 13, "F2", blue);
    text(title, margin + 34, top + 20, 11, "F2", navy);
  }

  // Header and internal reference.
  if (brandImageName) drawImage(brandImageName, margin, 28, 204, 68);
  else drawBrandFallback(margin, 36);
  const refX = margin + 278;
  line(refX - 15, 33, refX - 15, 88, [0.72, 0.77, 0.84]);
  text("PNR / INTERNAL REF.", refX, 45, 7.5, "F1", muted);
  text(reference, refX, 66, 13, "F2", navy);
  const issueX = margin + 430;
  line(issueX - 15, 33, issueX - 15, 88, [0.72, 0.77, 0.84]);
  text("ISSUE DATE", issueX, 45, 7.5, "F1", muted);
  text(issueDate, issueX, 66, 9, "F2", navy);
  line(margin, 108, pageWidth - margin, 108, blue, 1.2);

  // Flight detail card with actual carrier, logo, route and dates from the saved itinerary.
  sectionHeader("Flight Details", flightTop, "");
  fillRect(margin, flightTop + headerHeight, contentWidth, flightHeight - headerHeight, [1, 1, 1]);
  strokeRect(margin, flightTop, contentWidth, flightHeight, border);
  if (!allLegs.length) {
    text("Flight details are unavailable for this order.", margin + 14, flightTop + 53, 8, "F1", muted);
  }
  allLegs.forEach((leg, index) => {
    const rowTop = flightTop + headerHeight + index * rowHeight;
    const dep = airportDetails(leg.departure, index === 0 ? { code: searchData.origin, time: searchData.departureDate } : {});
    const arr = airportDetails(leg.arrival, index === allLegs.length - 1 ? { code: searchData.destination } : {});
    const airline = leg.airline || flight.airline || leg.airlineCode || flight.airlineCode || "Airline";
    const flightNumber = leg.flightNumber || "";
    const cabin = titleCase(leg.travelClass || leg.cabinClass || flight.travelClass || flight.cabinClass || searchData.cabinClass || "Not provided");
    drawLogoBadge(leg, margin + 12, rowTop + 14);
    text(airline, margin + 62, rowTop + 28, 8.5, "F2", navy);
    text(flightNumber, margin + 62, rowTop + 44, 7, "F1", muted);
    line(margin + 139, rowTop + 10, margin + 139, rowTop + 64, border);
    text(dep.code || "--", margin + 151, rowTop + 22, 14, "F2", navy);
    wrapped(dep.name || "Airport details unavailable", margin + 151, rowTop + 35, 24, 6.5, muted, 8);
    text(formatDate(dep.time), margin + 151, rowTop + 58, 6.8, "F1", muted);
    line(margin + 270, rowTop + 36, margin + 331, rowTop + 36, [0.28, 0.55, 0.93], 1);
    text(durationText(leg.durationMinutes || flight.durationMinutes), margin + 278, rowTop + 23, 6.8, "F1", muted);
    const stopLabel = leg.segmentLegCount === 1
      ? (leg.segmentStops === 0 ? "Non-stop" : leg.segmentStops + " stop(s)")
      : leg.segmentLabel + " segment " + (leg.segmentLegIndex + 1) + "/" + leg.segmentLegCount;
    text(stopLabel, margin + 278, rowTop + 51, 6.8, "F2", blue);
    text(arr.code || "--", margin + 342, rowTop + 22, 14, "F2", navy);
    wrapped(arr.name || "Airport details unavailable", margin + 342, rowTop + 35, 23, 6.5, muted, 8);
    text(formatDate(arr.time), margin + 342, rowTop + 58, 6.8, "F1", muted);
    line(margin + 451, rowTop + 10, margin + 451, rowTop + 64, border);
    text("Cabin", margin + 461, rowTop + 26, 6.5, "F1", muted);
    wrapped(cabin, margin + 461, rowTop + 41, 10, 7.2, navy, 9);
    if (index < allLegs.length - 1) line(margin + 1, rowTop + rowHeight, pageWidth - margin - 1, rowTop + rowHeight, border);
  });

  // Passenger table retains the reference design while making the internal reference explicit.
  sectionHeader("Passenger Details (" + passengers.length + ")", paxTop, "U");
  fillRect(margin, paxTop + paxTitleHeight, contentWidth, paxHeight - paxTitleHeight, [1, 1, 1]);
  strokeRect(margin, paxTop, contentWidth, paxHeight, border);
  fillRect(margin, paxTop + paxTitleHeight, contentWidth, paxHeaderHeight, paleBlue);
  line(margin, paxTop + paxTitleHeight + paxHeaderHeight, margin + contentWidth, paxTop + paxTitleHeight + paxHeaderHeight, border);
  text("PASSENGER NAME", margin + 14, paxTop + paxTitleHeight + 16, 7, "F2", navy);
  text("PNR / INTERNAL REF.", margin + 205, paxTop + paxTitleHeight + 16, 7, "F2", navy);
  text("BAGGAGE", margin + 370, paxTop + paxTitleHeight + 16, 7, "F2", navy);
  if (!passengers.length) text("Passenger details unavailable.", margin + 14, paxTop + paxTitleHeight + paxHeaderHeight + 19, 8, "F1", muted);
  passengers.forEach((passenger, index) => {
    const rowTop = paxTop + paxTitleHeight + paxHeaderHeight + index * paxRowHeight;
    const name = [passenger.prefix, passenger.firstName, passenger.lastName].filter(Boolean).join(" ") || "Name not provided";
    const type = passenger.type ? " (" + passenger.type + ")" : "";
    const baggage = passenger.baggage || passenger.baggageAllowance || "Check with airline";
    text(name + type, margin + 14, rowTop + 21, 8, "F2", navy);
    text(reference, margin + 205, rowTop + 21, 7.5, "F1", navy);
    text(baggage, margin + 370, rowTop + 21, 7, "F1", muted);
    if (index < passengers.length - 1) line(margin + 1, rowTop + paxRowHeight, margin + contentWidth - 1, rowTop + paxRowHeight, border);
  });

  // Important information: reservation is always pending until a real airline booking exists.
  sectionHeader("Important Information", infoTop, "i");
  fillRect(margin, infoTop + 30, contentWidth, infoHeight - 30, [1, 1, 1]);
  strokeRect(margin, infoTop, contentWidth, infoHeight, border);
  const info = [
    "This document is a DummyTicketFast travel itinerary and is not a fully paid airline ticket or confirmed airline reservation.",
    "The reference shown above is created by DummyTicketFast; it is not an airline-issued PNR and cannot be used for airline verification.",
    "Flight times and schedules may change without prior notice. Confirm current details with the airline before travel.",
    "Check-in usually starts 2-3 hours before departure. Confirm the latest check-in policy with the airline.",
    "Baggage allowances and fare rules vary by airline. Confirm the conditions that apply to your selected flight.",
    "For fare rules, changes or cancellation, refer to the airline's terms and conditions.",
  ];
  let infoY = infoTop + 50;
  info.forEach((item) => {
    fillRect(margin + 14, infoY - 4, 3, 3, blue);
    const lineCount = wrapped(item, margin + 25, infoY, 98, 7.1, [0.16, 0.20, 0.27], 9);
    infoY += Math.max(16, lineCount * 9 + 2);
  });
  const statusLineY = infoTop + infoHeight - 34;
  line(margin + 14, statusLineY, pageWidth - margin - 14, statusLineY, border);
  text("Reservation Status:", margin + 16, statusLineY + 18, 8.5, "F1", [0.59, 0.63, 0.68]);
  text("PENDING", margin + 96, statusLineY + 18, 8.5, "F2", [0.76, 0.20, 0.20]);
  text("Service fee payment:", margin + 190, statusLineY + 18, 8, "F1", muted);
  text(paymentStatus.toUpperCase(), margin + 278, statusLineY + 18, 8, "F2", paymentStatus === "Paid" ? [0.12, 0.48, 0.34] : [0.76, 0.20, 0.20]);

  // Footer retains the reference layout: prepared by the brand and website.
  line(margin, footerY, pageWidth - margin, footerY, blue, 1.1);
  text("Prepared by", margin + 3, footerY + 20, 8, "F1", muted);
  text("DummyTicketFast", margin + 55, footerY + 20, 9, "F2", navy);
  line(margin + 346, footerY + 7, margin + 346, footerY + 25, border);
  text("www.dummyticketfast.com", margin + 365, footerY + 20, 8, "F1", muted);

  const stream = commands.join("\n");
  const firstImageId = 6;
  const contentId = firstImageId + imageAssets.length;
  const xObjects = imageAssets.map((image, index) => "/Im" + index + " " + (firstImageId + index) + " 0 R").join(" ");
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWidth + " " + pageHeight + "] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << " + xObjects + " >> >> /Contents " + contentId + " 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  ];
  imageAssets.forEach((image, index) => {
    objects.push((firstImageId + index) + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + image.width + " /Height " + image.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length " + image.data.length + " >>\nstream\n" + image.data.toString("binary") + "\nendstream\nendobj\n");
  });
  objects.push(contentId + " 0 obj\n<< /Length " + Buffer.byteLength(stream, "utf8") + " >>\nstream\n" + stream + "\nendstream\nendobj\n");
  let body = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((object) => {
    offsets.push(Buffer.byteLength(body, "binary"));
    body += object;
  });
  const xrefOffset = Buffer.byteLength(body, "binary");
  let xref = "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  offsets.forEach((offset) => { xref += String(offset).padStart(10, "0") + " 00000 n \n"; });
  const trailer = "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF\n";
  return Buffer.from(body + xref + trailer, "binary");
}

module.exports = { generateTicketPdfBuffer: async (booking) => createTicketPdf(booking || {}) };
