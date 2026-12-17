import jwt from 'jsonwebtoken';
import { validateAuthConfig } from '../config/authConfig.js';

const options = {
  issuer: 'resolve-ai',
  audience: 'resolve-api'
};

function getSigningKey() {
  validateAuthConfig();
  return Buffer.from(process.env.JWT_SECRET, 'hex');
}

export function signAccess({ userId, sessionId, orgId }) {
  return jwt.sign(
    {
      sid: String(sessionId),
      org: String(orgId)
    },
    getSigningKey(),
    {
      ...options,
      algorithm: 'HS256',
      subject: String(userId),
      expiresIn: '10m'
    }
  );
}

export function verifyAccess(token) {
  const payload = jwt.verify(token, getSigningKey(), {
    ...options,
    algorithms: ['HS256']
  });

  const validId = value =>
    typeof value === 'string' &&
    /^[a-fA-F0-9]{24}$/.test(value);

  if (
    !validId(payload.sub) ||
    !validId(payload.sid) ||
    !validId(payload.org) ||
    !Number.isInteger(payload.exp)
  ) {
    throw new Error('Invalid access token claims');
  }

  return payload;
}
