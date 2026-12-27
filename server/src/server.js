// Must stay first: it loads .env before the other files read it.
import 'dotenv/config';
import { setTimeout as wait } from 'node:timers/promises';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { startReminders } from './services/reminders.js';
import { WEBSITE_FOLDER } from './services/website.js';

const RETRY_MS = 15 * 1000;
const SHUTDOWN_MS = 10 * 1000;
const port = process.env.PORT || 5000;
const isLive = process.env.NODE_ENV === 'production';

const server = createApp({ websiteFolder: isLive ? WEBSITE_FOLDER : null }).listen(port, () => {
  console.log(`Server running on port ${port}${isLive ? '' : `: http://localhost:${port}`}`);
});
// The normal limit is 5 minutes. A 500 MB video takes much longer on a slow connection.
server.requestTimeout = 3 * 60 * 60 * 1000;

// The server keeps running without a database so /api/health can report it. The live site tries
// again, because nobody is there to restart it.
async function startDatabase() {
  try {
    await connectDatabase();
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    if (!isLive) {
      console.error('Check MONGO_URI in server/.env, then restart the server.');
      return;
    }
    await wait(RETRY_MS);
    await startDatabase();
  }
}
startDatabase();
const stopReminders = startReminders();

// Render sends SIGTERM before it stops the server, for example for a new version.
// Running requests may finish first.
process.once('SIGTERM', async () => {
  console.log('Stopping');
  stopReminders();
  const closed = new Promise((resolve) => server.close(resolve));
  await Promise.race([closed, wait(SHUTDOWN_MS)]);
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
});
