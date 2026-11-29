# KarigarAI — AI Marketing Assistant & Voice Coach for Indian Artisans

KarigarAI helps Indian potters, handloom weavers, jewellery makers, and handicraft creators turn product photos into market-ready listings, downloadable promotional posters, and live bilingual business coaching.

---

## Quick Start with Docker (Recommended)

Make sure [Docker](https://docs.docker.com/get-docker/) and Docker Compose are installed, then run:

```bash
docker compose up --build
```

Once the container is healthy, open your browser to:

- **Application URL:** http://localhost:3000
- **Health Check:** http://localhost:3000/api/health

> **No API keys required to launch:** KarigarAI starts immediately without any `.env` file or API keys. You can browse the full landing page, Marketing Studio, sample craft presets, Saved Kits, and build/download 1080px PNG promotional posters right away.

---

## Optional: Enabling Live Gemini AI & Voice Coaching

To enable live AI marketing kit generation (`POST /api/marketing-kit`) and the real-time Gemini Live voice assistant (`WS /ws/live`):

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your Google Gemini API key to `.env`:
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key"
   PORT=3000
   APP_URL="http://localhost:3000"
   ```
3. Rebuild and start with Docker Compose:
   ```bash
   docker compose up --build
   ```

---

## Local Development (Without Docker)

Requirements: **Node.js 22+** and **npm**.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the full-stack development server (Express + Vite + WebSocket on port `3000`):
   ```bash
   npm run dev
   ```
3. Or build and run in production mode:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

Then visit http://localhost:3000.

---

## Key Features

- **Product Image Upload & Craft Presets**: Upload JPG/PNG/WebP product photos or load sample Indian crafts (Terracotta Matka, Banarasi Silk Stole, Meenakari Jhumkas).
- **AI Marketing Kit Generator**: Generates a marketplace title, short & detailed craft stories, 5 SEO tags, Instagram caption, WhatsApp promotional message, and pricing guidance, with one-click copy and `.txt` / `.json` export.
- **Promotional Poster Studio**: Real-time HTML5 Canvas poster builder (`4:5` Instagram, `1:1` Square, `9:16` WhatsApp Status) across 4 curated artisan templates with 1080px PNG download (works fully offline without any API key).
- **Gemini Live Voice Coach**: Real-time bidirectional voice coaching over WebSockets supporting **English**, **Hindi**, and **Hinglish**, with microphone mute, audio interruption, response replay, and live transcripts.


---



## Architecture & Endpoints

- **Frontend**: React 19, Vite, Tailwind CSS v4, TypeScript
- **Backend**: Express + `ws` WebSocket server (`server.ts`, port `3000`)
- **Endpoints**:
  - `GET /api/health` — Server status check
  - `POST /api/marketing-kit` — Multimodal marketing kit generation via `@google/genai`
  - `WS /ws/live` — Bidirectional 16kHz/24kHz PCM bridge to Gemini Live (`gemini-3.8-live`)
 


## Project Information

## Project Name: ** KarigarAI Voice Assistant 

 Category: Artificial Intelligence | Social Impact | Digital Marketing

Target Users: Indian artisans, potters, handloom weavers, jewellery makers and handicraft creators.

## Our Mission

To empower traditional Indian artisans with accessible AI tools, digital marketing support and multilingual voice assistance.

### Hackathon

Developed for the Scaler Flow Hackathon.
