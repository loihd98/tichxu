/**
 * VietQR.io - Free QR code generation for Vietnamese banking
 * No API key required.
 * Docs: https://www.vietqr.io/danh-sach-api/khoi-tao-ma-qr/
 */

const BANK_ID = process.env.BANK_ID || 'TCB';
const BANK_ACCOUNT_NO = process.env.BANK_ACCOUNT_NO || '';
const BANK_ACCOUNT_NAME = process.env.BANK_ACCOUNT_NAME || '';

/**
 * Generate VietQR image URL
 * @param {number} amount - Amount in VND
 * @param {string} addInfo - Transfer content / order code
 * @returns {string} URL to QR image
 */
function generateVietQRUrl(amount, addInfo) {
  if (!BANK_ACCOUNT_NO) {
    throw new Error('BANK_ACCOUNT_NO is not configured in environment variables');
  }

  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: addInfo,
    accountName: BANK_ACCOUNT_NAME,
  });

  return `https://img.vietqr.io/image/${BANK_ID}-${BANK_ACCOUNT_NO}-compact2.png?${params.toString()}`;
}

/**
 * Get bank transfer info for display
 */
function getBankInfo() {
  return {
    bankId: BANK_ID,
    accountNo: BANK_ACCOUNT_NO,
    accountName: BANK_ACCOUNT_NAME,
  };
}

/**
 * Bank name mapping
 */
const BANK_NAMES = {
  TCB: 'Techcombank',
  VCB: 'Vietcombank',
  MB: 'MB Bank',
  ACB: 'ACB',
  BIDV: 'BIDV',
  VTB: 'VietinBank',
  TPB: 'TPBank',
  STB: 'Sacombank',
  HDB: 'HDBank',
  VPB: 'VPBank',
  OCB: 'OCB',
  MSB: 'MSB',
  SHB: 'SHB',
  SSB: 'SeABank',
  BAB: 'BacABank',
};

function getBankName() {
  return BANK_NAMES[BANK_ID] || BANK_ID;
}

module.exports = { generateVietQRUrl, getBankInfo, getBankName };
