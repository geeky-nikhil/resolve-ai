export const ACCESS_TOKEN_LIFETIME_SECONDS = 600;

export const SESSION_LIFETIME_MS =
  7 * 24 * 60 * 60 * 1000;

export function validateAuthConfig() {
  const secret = process.env.JWT_SECRET;

  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error('Invalid JWT configuration');
  }

  const origin = process.env.APP_ORIGIN;

  if (!origin) {
    throw new Error('APP_ORIGIN is missing');
  }

  const parsed = new URL(origin);

  if (parsed.origin !== origin) {
    throw new Error('APP_ORIGIN must be a valid origin');
  }

  if (
    process.env.NODE_ENV === 'production' &&
    parsed.protocol !== 'https:'
  ) {
    throw new Error('Production requires HTTPS');
  }
}
