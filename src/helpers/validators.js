const PAN_REGEX    = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const MOBILE_REGEX = /^\d{10}$/;

function validatePAN(pan) {
  return PAN_REGEX.test(pan);
}

function validateMobile(mobile) {
  return MOBILE_REGEX.test(mobile);
}

module.exports = { validatePAN, validateMobile };
