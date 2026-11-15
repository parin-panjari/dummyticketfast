const mongoose = require("mongoose");

const airportSchema = new mongoose.Schema(
    {
        code: { type: String, default: "" },
        name: { type: String, default: "" },
        airportCode: { type: String, default: "" },
        airportName: { type: String, default: "" },
        iataCode: { type: String, default: "" },
        city: { type: String, default: "" },
        time: { type: String, default: "" },
        dateTime: { type: String, default: "" },
    },
    { _id: false }
);

const legSchema = new mongoose.Schema(
    {
        legNumber: { type: Number, default: 1 },
        airline: { type: String, default: "" },
        airlineCode: { type: String, default: "" },
        airlineLogo: { type: String, default: "" },
        flightNumber: { type: String, default: "" },
        aircraft: { type: String, default: "" },
        travelClass: { type: String, default: "" },
        cabinClass: { type: String, default: "" },
        legroom: { type: String, default: "" },
        durationMinutes: { type: Number, default: 0 },
        overnight: { type: Boolean, default: false },
        departure: { type: airportSchema, default: () => ({}) },
        arrival: { type: airportSchema, default: () => ({}) },
    },
    { _id: false }
);

const layoverSchema = new mongoose.Schema(
    {
        layoverNumber: { type: Number },
        airportCode: { type: String, default: "" },
        airportName: { type: String, default: "" },
        durationMinutes: { type: Number, default: 0 },
        overnight: { type: Boolean, default: false },
    },
    { _id: false }
);

const flightSchema = new mongoose.Schema(
    {
        id: { type: String, default: "" },
        airline: { type: String, default: "" },
        airlineCode: { type: String, default: "" },
        airlineLogo: { type: String, default: "" },
        departure: { type: airportSchema, default: () => ({}) },
        arrival: { type: airportSchema, default: () => ({}) },
        durationMinutes: { type: Number, default: 0 },
        stops: { type: Number, default: 0 },
        legs: {
            type: [legSchema],
            default: [],
        },
        layovers: {
            type: [layoverSchema],
            default: [],
        },
        segments: {
            type: Array,
            default: [],
        },
        travelClass: {
            type: String,
            default: "",
        },
        cabinClass: {
            type: String,
            default: "",
        },
        tripType: {
            type: String,
            default: "oneway",
        },
    },
    { _id: false }
);

const passengerSchema = new mongoose.Schema(
    {
        prefix: {
            type: String,
            enum: ["Mr", "Mrs", "Ms", "Miss", "Master", "Dr"],
            default: "Mr",
        },

        firstName: {
            type: String,
            default: "",
            trim: true,
        },

        lastName: {
            type: String,
            default: "",
            trim: true,
        },

        type: {
            type: String,
            enum: ["adult", "child", "infant"],
            default: "adult",
        },
    },
    { _id: false }
);

const searchDataSchema = new mongoose.Schema(
    {
        origin: { type: String, default: "" },
        destination: { type: String, default: "" },
        departureDate: { type: String, default: "" },
        returnDate: { type: String, default: "" },
        tripType: { type: String, default: "oneway" },
        cabinClass: { type: String, default: "economy" },
        adults: { type: Number, default: 1 },
        children: { type: Number, default: 0 },
        infants: { type: Number, default: 0 },
    },
    { _id: false }
);

const flightReviewSchema = new mongoose.Schema(
    {
        flight: {
            type: flightSchema,
            required: true,
        },
        searchData: { type: searchDataSchema, default: () => ({}) },
        passengers: {
            type: [passengerSchema],
            default: [],
        },
        totalPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        currency: {
            type: String,
            default: "USD",
        },
        currencyDecimals: { type: Number, default: 2, min: 0, max: 4 },
        perPassengerAmountMinor: { type: Number, default: 0, min: 0 },
        totalPriceMinor: { type: Number, default: 0, min: 0 },
        passengerCount: { type: Number, default: 1, min: 1 },
        paymentCurrency: { type: String, default: "", uppercase: true },
        paymentCurrencyDecimals: { type: Number, default: 2, min: 0, max: 4 },
        chargedAmountMinor: { type: Number, default: null, min: 0 },
        exchangeRate: { type: Number, default: null, min: 0 },
        exchangeRateDate: { type: String, default: "" },
        exchangeRateSource: { type: String, default: "" },
        exchangeRateMarginPercent: { type: Number, default: 0 },
        status: {
            type: String,
            enum: ["pending", "paid", "cancelled"],
            default: "pending",
        },
        bookingId: { type: String, default: "" },
        pnr: { type: String, default: "", uppercase: true, trim: true, index: true },
        bookingReference: { type: String, default: "", uppercase: true, trim: true, index: true },
        email: { type: String, default: "", lowercase: true, trim: true, index: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        isGuest: { type: Boolean, default: true },
        transactionId: { type: String, default: "" },
        paymentIntentId: { type: String, default: "" },
        paymentProvider: { type: String, enum: ["stripe", "razorpay", ""], default: "" },
        razorpayOrderId: { type: String, default: "" },
        razorpayPaymentId: { type: String, default: "" },
        paymentMethod: { type: String, default: "online" },
        paidAt: { type: Date, default: null },
        adult: { type: Number, default: 0 },
        child: { type: Number, default: 0 },
        infant: { type: Number, default: 0 },
        contactEmail: { type: String, default: "" },
        contactPhone: { type: String, default: "" },
    },
    { timestamps: true }
);

module.exports = mongoose.model("FlightBookings", flightReviewSchema);
