import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { PUNE_METRO_LINES } from './data/puneMetro.js';
import { computeWardClusters } from './data/puneWards.js';
import { analyzeWardWithGemini } from './services/geminiPlanner.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.PORT) || 8080;
app.use(cors());
app.use(express.json());
const wardClusters = computeWardClusters(PUNE_METRO_LINES);
app.get('/api/health', (_req, res) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    const geminiConfigured = Boolean(key && key !== 'your_google_ai_studio_api_key_here');
    res.json({
        status: 'ok',
        service: 'punepulse-ai',
        geminiConfigured,
        timestamp: new Date().toISOString(),
    });
});
app.get('/api/mobility-data', (_req, res) => {
    res.json({
        wards: wardClusters,
        metroLines: PUNE_METRO_LINES,
    });
});
app.post('/api/analyze-cluster', async (req, res) => {
    const { wardId, customFocus } = req.body;
    if (!wardId) {
        res.status(400).json({ error: 'wardId is required' });
        return;
    }
    const ward = wardClusters.find((w) => w.id === wardId);
    if (!ward) {
        res.status(404).json({ error: `Ward '${wardId}' not found` });
        return;
    }
    const analysis = await analyzeWardWithGemini(ward, PUNE_METRO_LINES, customFocus);
    res.json(analysis);
});
// Serve built Vite SPA in production (Google Cloud Run)
if (process.env.NODE_ENV === 'production') {
    const clientDist = path.resolve(__dirname, '../../dist/client');
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => {
        res.sendFile(path.join(clientDist, 'index.html'));
    });
}
app.listen(PORT, () => {
    console.log(`PunePulse AI server listening on port ${PORT}`);
});
