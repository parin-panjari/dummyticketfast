const mongoose = require("mongoose");

const airportFields = new mongoose.Schema({
    code: { type: String, index: true, unique: true },
    name: { type: String, index: true },
    citycode: { type: String, index: true },
    city: { type: String, index: true },
    country: { type: String, index: true },
    countrycode: { type: String, index: true },
});

module.exports = mongoose.model("airports", airportFields);