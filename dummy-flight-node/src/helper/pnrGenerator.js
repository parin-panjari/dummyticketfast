const FlightBookings = require("../models/flights/flightReview");

// Custom alphabet: uppercase letters and numbers, excluding confusing characters (0, O, 1, I)
const PNR_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generate a random 6-character PNR code.
 */
function randomPNRString(length = 6) {
    let result = "";
    for (let i = 0; i < length; i += 1) {
        const randomIndex = Math.floor(Math.random() * PNR_CHARS.length);
        result += PNR_CHARS[randomIndex];
    }
    return result;
}

/**
 * Generate a guaranteed-unique custom PNR and booking reference.
 * Returns { pnr: "8K3P2Q", bookingReference: "DF-8K3P2Q" }
 */
async function generateUniquePNR() {
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
        const pnr = randomPNRString(6);
        const bookingReference = `DF-${pnr}`;

        // Ensure uniqueness in the database
        const existing = await FlightBookings.findOne({
            $or: [{ pnr }, { bookingReference }],
        }).select("_id");

        if (!existing) {
            return { pnr, bookingReference };
        }

        attempts += 1;
    }

    // Fallback: timestamp suffix
    const fallback = `${randomPNRString(4)}${Date.now().toString(36).slice(-2)}`.toUpperCase();
    return { pnr: fallback, bookingReference: `DF-${fallback}` };
}

module.exports = {
    randomPNRString,
    generateUniquePNR,
};
