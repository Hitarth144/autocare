
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app from './app.js';

// ES Module compatible __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({
  path: path.join(__dirname, '.env'),
});

const PORT = process.env.PORT || 5000;

// Start backend server
app.listen(PORT, () => {
  console.log(
    `[Auto Care Intelligence] Backend server running on http://localhost:${PORT}`
  );
});
