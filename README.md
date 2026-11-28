# Nalam Maruthuvar Voice

**A Multilingual Voice-First Healthcare Companion for India**  
*Build for Bharat – Round 2 (Theme: Healthcare Access)*

A responsive, glassmorphic voice-first healthcare companion supporting **Tamil**, **English**, and **Hindi**.

## Implemented Screens & Core Flow

1. **Voice Home Dashboard** — Multilingual greeting, Tamil/English/Hindi selection, central microphone with listening/waveform states, accessible text fallback, and quick-access navigation.
2. **Hospital & Appointment Booking (Core End-to-End Flow)** — Voice/text hospital and doctor search backed by `GET /api/appointments/hospitals` and `POST /api/appointments/book` using clearly labeled prototype sample data.
3. **Doctor–Patient Translation** — Separate patient/doctor language controls, independent speak buttons, voice playback, and confirmation toggles (live medical translation AI API is a pending integration).
4. **Prescription Scan & Explanation** — Prescription image capture/upload, sample medicine explanations in Tamil/English/Hindi, and mandatory doctor/pharmacist verification before activating schedules (OCR API is a pending integration).
5. **Medication Reminders** — Verified schedule display, before/after-food badges, voice query responses, and Taken/Skip tracking.
6. **Follow-Up Appointments** — Displays confirmed session bookings or sample follow-up details, reminder preferences, and voice follow-up queries.

## Quick Start

### Production Mode (Docker Compose, no `.env` or API keys required)

```bash
docker compose up --build
```

### Development Mode with Hot Reload (Docker Compose)

Reflects frontend (Vite HMR) and backend (`tsx watch`) changes automatically without rebuilding containers:

```bash
docker compose -f compose.dev.yaml up --build
```

- Frontend: `http://localhost:5173`
- Backend health check: `http://localhost:4000/api/health`

### Local Development

```bash
cd backend && npm install && npm run dev
```

In a second terminal:

```bash
cd frontend && npm install && npm run dev
```

## Configuration

Copy `.env.example` to `.env` only if you want to customize ports or add real Supabase/AI/Speech credentials later. Missing credentials are handled gracefully.
