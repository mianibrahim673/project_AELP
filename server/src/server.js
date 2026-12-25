// Must stay first: it loads .env before the other files read it.
import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';

const port = process.env.PORT || 5000;

const server = createApp().listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
// The normal limit is 5 minutes. A 500 MB video takes much longer on a slow connection.
server.requestTimeout = 3 * 60 * 60 * 1000;

// The server keeps running without a database so /api/health can report it.
connectDatabase().catch((error) => {
  console.error(`Database connection failed: ${error.message}`);
  console.error('Check MONGO_URI in server/.env, then restart the server.');
});
