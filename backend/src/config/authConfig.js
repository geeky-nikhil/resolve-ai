export function validateAuthConfig() {
  const secret = process.env.JWT_SECRET;

  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    throw new Error(
      'JWT_SECRET must contain 64 hexadecimal characters'
    );
  }
}
