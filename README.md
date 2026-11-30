# Nalam Maruthuvar Voice

**A Multilingual Voice-First Healthcare Companion for India**  
*Build for Bharat Hackathon – Round 2 (Theme: Healthcare Access)*

- **Live Application:** https://nalam-maruthuvar-voice.onrender.com
- **YouTube Demo:** https://youtu.be/A5r924B2VSM
- **GitHub Repository:** https://github.com/lokesh-dev2212/Nalam-Maruthuvar-Voice

---

## 1. Product Overview & Problem Statement

Many patients and elderly users across India face barriers to healthcare access due to language differences, low digital literacy, and difficulty understanding handwritten prescriptions and medication schedules. **Nalam Maruthuvar Voice** addresses these challenges with a responsive, voice-first healthcare companion supporting **Tamil**, **English**, and **Hindi**, where voice is the primary interaction method and touch/text remain accessible fallbacks.

---

## 2. Core Implemented Features

### Voice-First Experience
- **Multilingual Onboarding & Dashboard:** Sequential Tamil, English, and Hindi voice greeting with synchronized UI headings and voice-based language selection.
- **Voice-First Navigation:** Navigate across all healthcare modules by voice, text input, or sidebar/bottom navigation (`Repeat`, `Stop`, `Restart`, `Pause`, `Go Home`, `Go Back`), with animated waveforms and live interim speech transcription.

### Hospital Appointment Booking *(Prototype Data)*
- **End-to-End Voice-Guided Flow:** Step-based conversational booking across **City → Department → Hospital → Doctor → Date & Time Slot → Confirmation**.
- **Multi-City Prototype Dataset:** Supports 12 Indian cities (*Chennai, Coimbatore, Madurai, Trichy, Salem, Tirunelveli, Bengaluru, Hyderabad, Kochi, Mumbai, Delhi, Pune*) and 9 departments (*General Medicine, Cardiology, Orthopedics, Dermatology, Pediatrics, ENT, Neurology, Ophthalmology, Dental*) with localized labels and voice aliases.
- **Follow-Up Sync:** Confirmed bookings return a session reference via `POST /api/appointments/book` and automatically appear in Follow-Up Care. All hospital listings, doctor schedules, and bookings are clearly labeled as prototype sample data.

### Doctor–Patient Translation
- **Sarvam AI Integration:** Backend endpoint `POST /api/translation/translate` integrates Sarvam AI (`mayura:v1`) using `SARVAM_API_KEY` stored exclusively on the server.
- **Patient–Doctor Language Mapping:** Dynamically inherits the patient's selected language (Tamil, English, or Hindi) while keeping the doctor's language fixed to English, translating spoken and written turns with automatic voice playback. English-to-English turns bypass the translation API.
- **Clinical Caution:** Includes a localized verification warning and per-turn confirmation controls; machine translation is not presented as clinically verified.

### Prescription Scan & Explanation
- **Google Gemini AI Vision Integration:** Backend endpoint `POST /api/prescription/analyze` uses Google Gemini (`gemini-3.5-flash-lite` default, configurable via `GEMINI_PRESCRIPTION_MODEL` with automatic `503` retry handling) after explicit AI-processing consent.
- **Capture, Extraction & Voice Guidance:** Supports live camera capture with a framing guide and image upload, blurry/incomplete image detection, structured extraction of medicine names, strength, dosage, frequency, timing, duration, and food instructions, and localized voice explanations (using Sarvam AI when non-English translation is configured).
- **Safety & Verification:** Uncertain/unreadable fields are never guessed and are flagged for review. Users can edit details inline and must explicitly confirm doctor/pharmacist verification before eligible recurring medicines are saved to Medication Reminders.

### Medication Reminders
- **Empty State by Default:** Fresh users have no default or sample medication schedule and are shown a localized empty state prompting them to scan a prescription.
- **Verified Schedule Replacement:** Saving a newly verified prescription replaces the active reminder schedule (archiving the previous schedule in browser history) after explicit confirmation, preventing duplicate or stale entries.
- **Time-Aware Voice Queries:** Greets users based on local time of day, answers natural voice questions (*"What medicine should I take now?"*, *"What are my night medicines?"*, *"Have I taken my morning medicine?"*), displays Morning/Afternoon/Night badges and food instructions, and supports **Taken** / **Skip** tracking.

### Follow-Up Care
- Displays confirmed prototype session bookings (hospital, doctor, department, date, time, booking reference, and status) or a localized empty state when no booking exists, alongside reminder preference controls and voice follow-up queries.

---

## 3. Technology Stack & Architecture

| Layer | Implementation |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS v4, Lucide icons |
| **Backend** | Node.js, Express, TypeScript (`tsx` in dev, compiled `dist/server.js` in prod) |
| **Speech (Voice I/O)** | Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` & `speechSynthesis`) |
| **AI Integrations** | **Sarvam AI** (`mayura:v1`) for medical conversation & instruction translation; **Google Gemini** (`gemini-3.5-flash-lite`) for prescription OCR |
| **Active Storage** | Backend in-memory session storage (prototype hospitals & bookings); browser `localStorage` (language preference, voice auth, active & archived medication reminders) |
| **Future Database** | Optional Supabase configuration placeholders (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) — not active in the current prototype |
| **Deployment** | Docker Compose (`docker-compose.yml`, `compose.dev.yaml`) and Render |

---

## 4. Docker Quick Start

Start the full application without a `.env` file or API keys:

```bash
docker compose up
```

*(Use `docker compose up --build` if building containers for the first time.)*

- **Application URL:** `http://localhost:5173`
- **Backend Health Check:** `http://localhost:4000/api/health`

**Behavior Without API Keys:** The application, voice navigation, appointment booking, English-to-English consultation, and medication reminders run without any credentials. Non-English Sarvam translation and Gemini prescription OCR gracefully return `503` configuration errors with localized retry messages instead of fake results.

---

## 5. Development & Configuration

### Docker Development Mode (Hot Reload)

Automatically reflects frontend (Vite HMR) and backend (`tsx watch`) changes on macOS/Linux:

```bash
docker compose -f compose.dev.yaml up --build
```

### Local Development (Without Docker)

```bash
cd backend && npm install && npm run dev
```

In a second terminal:

```bash
cd frontend && npm install && npm run dev
```

### Environment Configuration

Copy `.env.example` to `.env` to add optional backend credentials:

- `SARVAM_API_KEY` — Enables Tamil/Hindi medical translation and localized prescription explanations.
- `GEMINI_API_KEY` — Enables prescription image analysis via Google Gemini Vision.
- `GEMINI_PRESCRIPTION_MODEL` — Defaults to `gemini-3.5-flash-lite`.
- `GEMINI_PRESCRIPTION_FALLBACK_MODEL` — Optional fallback model override.
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` — Optional placeholders for future persistent database integration.

Never commit `.env` files or expose API keys in client-side code or logs.

---

## 6. Third-Party Dependencies & Limitations

- **Browser Web Speech API:** Speech recognition and TTS quality, autoplay behavior, and Tamil/Hindi voice availability depend on the user's browser and OS voice packs (best experienced in Chromium/Chrome with microphone permission granted).
- **Sarvam AI & Google Gemini:** Dependent on external API availability, rate limits, and valid backend API keys.
- **Render Hosting:** Free-tier backend instances may experience cold-start delays after periods of inactivity.

---

## 7. Medical Safety, Privacy & Prototype Limitations

- **Not Medical Advice:** Nalam Maruthuvar Voice does not diagnose conditions, prescribe medicines, or alter dosage instructions. All AI-extracted prescription details and translations require verification by a licensed doctor or pharmacist.
- **Prototype Data:** All hospitals, doctors, slots, and appointment bookings are simulated prototype records and do not represent real hospital availability or reservations.
- **Storage & Privacy:** Prescription images and transcripts are processed in-session and are not persisted on the backend; active/archived reminders and preferences are stored only in the user's browser `localStorage` and backend session memory.

---

## 8. Future Enhancements

- Expanded Indian regional language support beyond Tamil, English, and Hindi.
- Broader hands-free voice accessibility across every secondary control and form.
- Integration with real hospital scheduling systems and verified pharmacy/medicine databases.
- Persistent cloud database storage (e.g., Supabase) and reliable push/SMS medication notifications.
- Voice-initiated emergency ambulance calling with explicit user confirmation.
