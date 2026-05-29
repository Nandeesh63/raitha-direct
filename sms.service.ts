import twilio from 'twilio';
import { logger } from '../utils/logger';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken  = process.env.TWILIO_AUTH_TOKEN;
const fromPhone  = process.env.TWILIO_PHONE_NUMBER;

// Create client lazily to allow app to start without credentials in dev
let client: twilio.Twilio | null = null;

function getClient(): twilio.Twilio {
  if (!client) {
    if (!accountSid || !authToken) {
      throw new Error('Twilio credentials not configured');
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

export async function sendOTPSMS(phone: string, otp: string): Promise<boolean> {
  // In development, just log the OTP instead of sending
  if (process.env.NODE_ENV === 'development') {
    logger.info(`[DEV MODE] OTP for ${phone}: ${otp}`);
    return true;
  }

  try {
    const message = await getClient().messages.create({
      body: `Your Raitha Direct verification code is: ${otp}. Valid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share this code.`,
      from: fromPhone,
      to: phone,
    });

    logger.info(`OTP SMS sent to ${phone}. SID: ${message.sid}`);
    return true;
  } catch (error) {
    logger.error(`Failed to send OTP SMS to ${phone}:`, error);
    throw new Error('Failed to send OTP. Please try again.');
  }
}
