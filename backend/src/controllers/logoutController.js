import { Session } from '../models/Session.js';
import { revokeSession } from '../services/sessionService.js';
import { clearRefreshCookie } from '../config/cookies.js';

export async function logout(req, res) {
  await revokeSession({
    sessionId: req.auth.sessionId,
    userId: req.auth.userId,
    orgId: req.auth.orgId
  });

  clearRefreshCookie(res);

  res.set('Cache-Control', 'no-store');
  res.status(204).end();
}

export async function logoutAll(req, res) {
  await Session.updateMany(
    {
      userId: req.auth.userId,
      revokedAt: null
    },
    {
      $set: {
        revokedAt: new Date(),
        currentHash: null
      },
      $inc: {
        version: 1
      }
    }
  );

  clearRefreshCookie(res);

  res.set('Cache-Control', 'no-store');
  res.status(204).end();
}
