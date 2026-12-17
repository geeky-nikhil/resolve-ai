import { HttpError } from './errorHandler.js';

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) {
      throw new HttpError(401, 'Unauthorized');
    }

    if (!roles.includes(req.auth.role)) {
      throw new HttpError(403, 'Forbidden');
    }

    next();
  };
}

export function ticketScope(auth) {
  if (
    !auth?.orgId ||
    !auth?.userId ||
    !['ADMIN', 'AGENT', 'CUSTOMER'].includes(auth.role)
  ) {
    throw new HttpError(403, 'Forbidden');
  }

  const filter = { orgId: auth.orgId };

  if (auth.role === 'CUSTOMER') {
    filter.createdBy = auth.userId;
  }

  return filter;
}
