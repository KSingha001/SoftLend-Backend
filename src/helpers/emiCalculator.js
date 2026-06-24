// EMI = [P × r × (1+r)^n] / [(1+r)^n - 1]
// r = annual_rate / 12 / 100,  n = tenure_months
function calculateEMI(principal, annualRate, tenureMonths) {
  const r   = annualRate / 12 / 100;
  const n   = tenureMonths;
  const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  return parseFloat(emi.toFixed(2));
}

module.exports = { calculateEMI };
