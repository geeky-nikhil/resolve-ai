import { randomBytes, createHash } from 'node:crypto';

export function generateRefreshSecret() {
  return randomBytes(32).toString('base64url');
}

export function digestRefreshSecret(secret) {
  return createHash('sha256')
    .update(secret)
    .digest('hex');
}
