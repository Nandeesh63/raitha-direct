import crypto from 'crypto';

const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6');

/**
 * Generate a cryptographically secure numeric OTP
 */
export function generateOTP(): string {
  const max = Math.pow(10, OTP_LENGTH);
  const min = Math.pow(10, OTP_LENGTH - 1);
  // Use crypto for security
  const randomBytes = crypto.randomBytes(4);
  const randomNum = randomBytes.readUInt32BE(0);
  const otp = min + (randomNum % (max - min));
  return otp.toString().padStart(OTP_LENGTH, '0');
}

/**
 * Get OTP expiry date
 */
export function getOTPExpiry(): Date {
  const minutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutes);
  return expiry;
}

/**
 * Check if OTP is expired
 */
export function isOTPExpired(expiresAt: Date): boolean {
  return new Date() > expiresAt;
}

/**
 * Normalize phone number to E.164 format
 * Handles Indian numbers (+91XXXXXXXXXX or 0XXXXXXXXXX or 10-digit)
 */
export function normalizePhone(phone: string): string {
  // Remove spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-().]/g, '');

  // Already E.164
  if (cleaned.startsWith('+')) {
    return cleaned;
  }

  // Indian number with country code without +
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned}`;
  }

  // Indian number with leading 0
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return `+91${cleaned.slice(1)}`;
  }

  // 10-digit Indian number
  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }

  // Return as-is (let validation catch it)
  return cleaned;
}
