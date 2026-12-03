# PunePulse AI

Interactive urban mobility planner for Pune (Maha Metro & PMPML) combining ward-level population density datasets, Pune Metro corridors (Purple, Aqua, and Pink lines), and **Gemini 2.5 Flash** (via Google AI Studio) to generate optimal last-mile feeder routes.

## Local Development (Node.js + npm)

1. Copy `.env.example` to `.env` and add your Google AI Studio key:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and start both the Express API (`:8080`) and Vite UI (`:5173`):
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173`.

> If `GEMINI_API_KEY` is not set, the app runs in **Heuristic Preview** mode so you can still test the full heatmap, route ranking, and brief UI.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Deploy to Google Cloud Run

```bash
gcloud run deploy punepulse-ai \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_google_ai_studio_api_key_here
```
