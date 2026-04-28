/**
 * Generate a unique order code
 * Format: XU{YYYYMMDD}{6-digit-seq}
 * Example: XU20260428000001
 */
let dailyCounter = 0;
let lastDate = '';

function generateOrderCode() {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');

  if (dateStr !== lastDate) {
    dailyCounter = 0;
    lastDate = dateStr;
  }

  dailyCounter += 1;
  const seq = String(dailyCounter).padStart(6, '0');
  // Add random suffix for uniqueness in multi-instance deployments
  const rand = Math.floor(Math.random() * 100).toString().padStart(2, '0');
  return `XU${dateStr}${seq}${rand}`;
}

module.exports = { generateOrderCode };
