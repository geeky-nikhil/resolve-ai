import express from 'express';

export const app = express();

app.use(express.json({ limit: '100kb' }));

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