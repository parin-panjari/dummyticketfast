const search = require("./search");
const review = require("./review");
const payment = require("../../helper/getpaymentSecret");
const razorpay = require("./razorpay");

module.exports = {
    ...search,
    ...review,
    ...payment,
    ...razorpay,
};
