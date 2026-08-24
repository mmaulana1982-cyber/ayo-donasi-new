import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import apiApp from './src/server/api.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Mount API routes
app.use(apiApp);

// In production, serve built frontend assets
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// Fallback all other requests to index.html for SPA routing
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
