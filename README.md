# Nalam Maruthuvar Voice

**A Multilingual Voice-First Healthcare Companion for India**  
*Build for Bharat – Round 2 (Theme: Healthcare Access)*

This repository contains the modular project foundation supporting **Tamil**, **English**, and **Hindi**.

## Project Structure

```text
.
├── backend/                 # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/          # Environment & Supabase-ready client
│   │   ├── routes/          # API routes (/api/health)
│   │   ├── services/
│   │   │   ├── ai/          # Reusable AI assistant module
│   │   │   └── speech/      # Reusable STT & TTS modules
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   └── Dockerfile
├── frontend/                # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/      # UI components (LanguageSelector, MicrophoneButton, status)
│   │   ├── modules/
│   │   │   ├── ai/          # Frontend AI companion client stub
│   │   │   └── speech/      # Frontend STT & TTS stubs
│   │   ├── services/        # Backend API client
│   │   └── types/           # Multilingual copy & shared types
│   └── Dockerfile
├── docs/                    # Project documentation
├── compose.yaml             # Root Docker Compose configuration
└── .env.example             # Environment variable placeholders
```

## Quick Start

### Option 1: Docker Compose (Recommended)

No `.env` file or real API keys are required to start the foundation:

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend health check: `http://localhost:4000/api/health`

### Option 2: Local Development (Node.js)

Start the backend:

```bash
cd backend
npm install
npm run dev
```

In a second terminal, start the frontend:

```bash
cd frontend
npm install
npm run dev
```

## Configuration

Copy `.env.example` to `.env` if you want to customize ports or add real credentials later:

```bash
cp .env.example .env
```

- `SUPABASE_URL`, `SUPABASE_ANON_KEY`: Optional in foundation mode; backend reports `supabaseConfigured: false` until provided.
- `AI_PROVIDER`, `AI_API_KEY`, `SPEECH_PROVIDER`, `SPEECH_API_KEY`: Placeholders for future AI, STT, and TTS integrations.

