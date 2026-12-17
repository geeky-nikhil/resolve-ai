import { validateVerificationConfig } from './config/verification.js';
import 'dotenv/config';
import { app } from './app.js';
import { connectDB } from './config/db.js';
import { validateAuthConfig } from './config/authConfig.js';

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';

async function startServer() {
  try {
    validateAuthConfig();
    validateVerificationConfig();

    console.log('Authentication configuration verified');

    await connectDB();

    app.listen(port, host, () => {
      console.log(`Listening on ${port}`);
    });
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exit(1);
  }
}

startServer();

