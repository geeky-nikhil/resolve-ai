import { requireVerified } from './middleware/requireVerified.js';
﻿import { members } from './routes/members.js';
import { requireAuth } from './middleware/auth.js';
import cookieParser from 'cookie-parser';
import { auth } from './routes/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import express from 'express';
import { tickets } from './routes/tickets.js';
export const app = express();

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api/auth', auth);
app.use('/api/tickets', requireAuth, requireVerified, tickets);
app.use('/api/members', requireAuth, requireVerified, members);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', test: true });
});
app.get('/api/info', (_req, res) => {
  res.json({
    name: 'ResolveAI',
    version: '1.0.0'
  });
});
app.get('/api/echo', (req, res) => {
  res.json({
    name: req.query.name || 'Guest'
  });
});
app.get('/api/async-demo', async (_req, res) => {
  const message = await new Promise((resolve) => {
    setTimeout(() => resolve('Async operation completed'), 2000);
  });

  res.json({ message });
});
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});
app.use(errorHandler);





