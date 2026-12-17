export const verificationPolicy = Object.freeze({
  codeLength: 6,
  expiryMs: 5 * 60 * 1000,
  maxAttempts: 5,
  resendCooldownMs: 60 * 1000
});

export function validateVerificationConfig() {
  const key = process.env.OTP_SECRET;

  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error('Invalid OTP configuration');
  }

  if (
    key.toLowerCase() ===
    process.env.JWT_SECRET?.toLowerCase()
  ) {
    throw new Error('OTP and JWT keys must be separate');
  }
}
