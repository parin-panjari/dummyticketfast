const crypto = require("crypto");
const bcrypt = require("bcryptjs");

// Cryptographically-random numeric OTP of the given length (leading zeros kept).
const generateOtp = (length = 6) => {
  let code = "";
  for (let i = 0; i < length; i += 1) code += crypto.randomInt(0, 10);
  return code;
};

const hashOtp = (otp) => bcrypt.hash(otp, 10);
const compareOtp = (otp, hash) => (hash ? bcrypt.compare(otp, hash) : Promise.resolve(false));

module.exports = { generateOtp, hashOtp, compareOtp };
