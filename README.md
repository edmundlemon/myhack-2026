# Connect 2026 — AI-Enabled Ecosystem Linkage Automation Platform

> **MyHack 2026 Submission**
> *Automating Ecosystem Linkages Instead of Manual Coordination*

---

## Table of Contents

1. [Overview](#overview)
2. [Problem Statement](#problem-statement)
3. [Solution](#solution)
4. [Key Features](#key-features)
5. [Technical Architecture](#technical-architecture)
6. [Data Model](#data-model)
7. [AI Integration](#ai-integration)
8. [Security Model](#security-model)
9. [Project Structure](#project-structure)
10. [How to Run](#how-to-run)
11. [Environment Variables](#environment-variables)
12. [Admin Portal](#admin-portal)
13. [API Reference](#api-reference)

---

## Overview

**Connect 2026** is a full-stack, AI-powered ecosystem platform that automates the creation, management, and governance of innovation ecosystem relationships. It addresses the core problem of manual coordination in regional innovation ecosystems by treating linkages — connections between founders, mentors, investors, and talent — as **first-class, programmable entities** that can be defined, automated, reused, and improved across programmes and geographies.

The platform is built on a **React + Vue + Firebase** stack, powered by **Google Gemini AI** for intelligent matching, verification, and insight generation, with an **Express.js** backend serving as a secure AI proxy.

---

## Problem Statement

Regional innovation ecosystems rely on manual, ad hoc coordination to manage relationships between companies, mentors, investors, service providers, and programme administrators. Key pain points include:

- **No structured linkage entities** — relationships are managed informally rather than as governed system objects
- **No reusability** — each new programme starts relationship management from scratch
- **No intelligence layer** — past engagement data is not used to improve future matching
- **No scalability** — as ecosystems grow across countries and cohorts, manual processes become bottlenecks

---

## Solution

Connect 2026 solves this by introducing **Linkage** as a core domain entity — a structured, trackable relationship with a defined lifecycle (`discovery → engagement → value-realization → conclusion`), AI-generated matching reasoning, and measurable engagement scores.

Core capabilities:

- **AI-automated participant verification** via Gemini
- **Intelligent cross-role matching** (mentor-mentee, investor-founder, talent-startup, peer)
- **Programme-scoped linkage governance** with configurable rules
- **Historical engagement analytics** to improve future matching
- **Admin oversight portal** for ecosystem administrators
- **Cross-border linkage tracking** with international strategy recommendations

---

## Key Features

### Participant App (React — `/`)

| Feature | Description |
|---|---|
| Google Authentication | Sign in with Google via Firebase Auth |
| AI Profile Auto-fill | Gemini analyzes GitHub/LinkedIn URLs and populates profile fields automatically |
| Role-based Profiles | Founder, Investor, Talent, and Mentor roles with tailored fields |
| AI Startup Verification | Gemini evaluates startup legitimacy and readiness on submission |
| Discovery Hub | Browse and filter ecosystem participants with AI-powered recommendations |
| Linkage Matching | Initiate connections; Gemini generates structured proposals with expected outcomes and stages |
| Matches Dashboard | View all active linkages, their lifecycle stage, engagement score, and outcomes |
| Programmes | Browse active innovation programmes and their eligibility rules |
| Careers | Job listings from registered startups with AI-powered application screening |
| Ecosystem Perks | Curated partner benefits (cloud credits, legal, workspace) filtered by role |
| Dashboard Analytics | Live charts: Linkage Density by Region (bar chart), Linkage Velocity over time (area chart), and global globe visualization |

### Admin Portal (Vue 3 — `/admin`)

| Feature | Description |
|---|---|
| Ecosystem Health Dashboard | Aggregate stats: total users, pending approvals, active linkages, inactive mentors |
| AI Health Reports | Gemini generates an ecosystem health analysis on demand |
| Approval Queue | Review and verify/reject pending user and startup submissions |
| Match Oversight | Monitor all linkages across the ecosystem with admin controls |
| Mentor Hub | Manage mentor assignments, availability, and performance |
| Programme Manager | Create and configure innovation programmes with matching rules |

---

## Technical Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser Clients                           │
│                                                                   │
│   ┌────────────────────────┐    ┌──────────────────────────┐    │
│   │  Participant App        │    │    Admin Portal           │    │
│   │  React 19 + TypeScript  │    │    Vue 3 + Pinia          │    │
│   │  React Router v7        │    │    Vue Router v4          │    │
│   │  Recharts + D3 + Motion │    │    Lucide Vue Icons       │    │
│   └────────────┬───────────┘    └────────────┬─────────────┘    │
└────────────────┼────────────────────────────┼──────────────────┘
                 │                            │
                 ▼                            ▼
┌─────────────────────────────────────────────────────────────────┐
│               Express.js Server  (server.ts / port 3000)         │
│                                                                   │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│   │ /api/verify- │  │ /api/generate│  │ /api/recommend-users │  │
│   │ startup      │  │ -linkage-    │  │ /api/autofill        │  │
│   │              │  │ proposal     │  │ /api/gemini          │  │
│   └──────────────┘  └──────────────┘  └──────────────────────┘  │
│                                                                   │
│   Request cache (5-min TTL) + Exponential backoff retry (3x)     │
│                                                                   │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │              Vite Dev Server Middleware                   │   │
│   │  Serves React app at / and Vue admin at /admin           │   │
│   └─────────────────────────────────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
           ┌────────────────┴────────────────┐
           ▼                                  ▼
┌──────────────────────┐          ┌──────────────────────────┐
│  Google Gemini API    │          │  Firebase (Google Cloud)  │
│  @google/genai SDK    │          │                           │
│  Model: gemini-3.1-   │          │  Firestore Database       │
│  flash-lite           │          │  (custom DB instance)     │
│                       │          │                           │
│  Endpoints used:      │          │  Firebase Auth            │
│  • generateContent    │          │  (Google OAuth)           │
└──────────────────────┘          └──────────────────────────┘
```

### Build & Bundling

The project uses **Vite** with a multi-entry build, producing two separate HTML apps from a single server:

- `index.html` → React participant app (entry: `src/main.tsx`)
- `admin/index.html` → Vue admin portal (entry: `admin/src/main.js`)

Both apps are served by the same Express server, with the Vite dev middleware in development and static file serving in production.

---

## Data Model

All entities are stored in **Google Firestore**. The following are the core domain types:

### `UserProfile`
Stores every ecosystem participant. Roles: `founder | investor | talent | mentor`.

Key fields: `uid`, `name`, `email`, `role`, `skills[]`, `interests[]`, `region`, `country`, `isVerified`, `expertise[]`, `experienceYears`, `mentorshipFocus`

### `Startup`
Represents a company registered by a founder.

Key fields: `id`, `founderId`, `name`, `description`, `industry`, `stage` (ideation → mvp → early-traction → scaling), `isVerified`, `metrics`

### `Programme`
A governed innovation initiative with configurable participation rules.

Key fields: `id`, `name`, `objective`, `rules.allowedRoles[]`, `rules.autoVerification`, `rules.matchingCriteria[]`, `capacity`, `status` (active | archived | draft)

### `Linkage` — *The Core Entity*
A first-class ecosystem relationship with full lifecycle tracking.

Key fields:
- `type`: `mentor-mentee | investor-founder | talent-startup | peer`
- `status`: `pending | active | completed | dormant`
- `stage`: `discovery | engagement | value-realization | conclusion`
- `matchReasoning`: AI-generated text explaining the match
- `engagementScore`: 0–100 quality score
- `outcomes[]`: Recorded value outcomes
- `programmeId`: Optional association to a Programme
- `region`: For cross-border linkage tracking

### `LinkageEvent`
An audit trail entry for a Linkage. Tracks interactions with a `qualityScore`.

### Supporting Types
`Job`, `Application`, `Perk`, `InvestorRecord`

---

## AI Integration

The Express backend acts as a **secure Gemini AI proxy**, ensuring the API key is never exposed to the browser. All AI calls use `gemini-3.1-flash-lite`.

### AI Endpoints

**`POST /api/verify-startup`**
Receives startup profile data and asks Gemini to assess legitimacy, readiness, and scalability. Returns `{ verified: boolean, reasoning: string, score: 0-1 }`.

**`POST /api/generate-linkage-proposal`**
The core matching engine. Sends profiles of both parties, the programme context, the relationship type, and historical engagement data to Gemini. Returns a structured proposal with:
- `proposal`: Full narrative match reasoning
- `stages`: 3 evolution stages for the relationship
- `expectedScore`: Predicted engagement score (0–100)
- `suggestedOutcomes`: Quantifiable value outcomes
- `internationalStrategy`: Cross-border expansion advice (when applicable)

**`POST /api/autofill`**
Accepts GitHub and LinkedIn URLs, sends them to Gemini with a research prompt, and returns extracted `name`, `bio`, and `skills[]` for profile auto-population.

**`POST /api/recommend-users`**
Accepts a natural language search query, the user's role, and a list of candidate profiles. Gemini selects up to 3 best matches with strategic reasoning.

**`POST /api/gemini`**
General-purpose proxy used by the Admin Portal's Gemini composable for ecosystem health analysis and ad hoc AI insights.

### Resilience Features
- **Request caching**: Identical prompts are cached for 5 minutes to avoid duplicate API calls
- **Exponential backoff**: Up to 3 retries on rate-limit (429) errors with jitter (1s → 2s → 4s + random)
- **Graceful fallbacks**: Every endpoint returns a sensible default response rather than surfacing errors to users

---

## Security Model

Firestore security rules enforce the following invariants:

- **Default deny** — all paths are locked by default
- **Owner-only creation** — users can only create their own profile (UID must match auth UID)
- **Immutable verification** — users cannot set `isVerified: true` on their own profile
- **Field-level update control** — profile updates are limited to a whitelist of safe fields (name, bio, skills, region, etc.)
- **Startup ownership** — only the `founderId` can update their startup
- **Linkage access control** — linkages are only readable by their sender or receiver
- **Admin role** — a hardcoded admin list enables privileged writes to users, programmes, mentors, and linkage events
- **Input validation** — IDs are validated (≤128 chars, alphanumeric), profile fields have size limits, and enum fields are strictly validated

See `firestore.rules` for full rules and `security_spec.md` for the "Dirty Dozen" threat model covering spoofed UIDs, shadow fields, ID poisoning, role swaps, and more.

---

## Project Structure

```
myhack-2026-main/
│
├── server.ts                  # Express server: AI proxy endpoints + Vite middleware
├── vite.config.ts             # Multi-entry Vite build (React + Vue)
├── package.json               # Dependencies and npm scripts
├── tsconfig.json              # TypeScript config
├── firestore.rules            # Production Firestore security rules
├── firebase-blueprint.json    # Firestore entity schema (JSON Schema format)
├── security_spec.md           # Security threat model and test payloads
├── .env.example               # Environment variable template
│
├── index.html                 # Participant app entry point
├── src/                       # React participant app
│   ├── main.tsx               # React entry point
│   ├── App.tsx                # Root component, auth state, routing
│   ├── types.ts               # TypeScript domain interfaces
│   ├── index.css              # Global styles (Tailwind v4)
│   ├── lib/
│   │   ├── firebase.ts        # Firebase init, Auth, Firestore exports
│   │   ├── seed.ts            # Dev-time data seeding for mentors
│   │   └── error-handler.ts   # Firestore error utilities
│   └── components/
│       ├── Dashboard.tsx      # Main dashboard with stats and charts
│       ├── Discovery.tsx      # Browse ecosystem participants
│       ├── Matches.tsx        # View and manage linkages
│       ├── Programmes.tsx     # Browse innovation programmes
│       ├── ProfileSetup.tsx   # Profile creation/editing with AI autofill
│       ├── Careers.tsx        # Job board and applications
│       ├── EcosystemPerks.tsx # Partner perks catalogue
│       ├── GlobalGlobe.tsx    # D3 globe visualization
│       ├── LinkageDensityChart.tsx  # Regional bar chart
│       └── LinkageVelocityChart.tsx # Velocity area chart
│
└── admin/                     # Vue 3 admin portal
    ├── index.html             # Admin app entry point
    └── src/
        ├── main.js            # Vue app init
        ├── App.vue            # Root component
        ├── router/index.js    # Vue Router config
        ├── stores/authStore.js # Pinia auth store
        ├── lib/firebase.js    # Firebase init for admin
        ├── composables/
        │   ├── useFirestore.js # Firestore composable (collection/doc helpers)
        │   └── useGemini.js    # Gemini composable (health analysis, insights)
        ├── components/
        │   ├── AppNav.vue          # Sidebar navigation
        │   ├── ApprovalCard.vue    # Pending approval item
        │   ├── GeminiInsightPanel.vue # AI analysis panel
        │   ├── MatchCard.vue       # Linkage overview card
        │   ├── MentorCard.vue      # Mentor summary card
        │   ├── ProgrammeCard.vue   # Programme overview card
        │   ├── StatCard.vue        # KPI metric card
        │   ├── StatusBadge.vue     # Status pill component
        │   └── ConfirmModal.vue    # Action confirmation dialog
        └── views/
            ├── LoginView.vue           # Admin login
            ├── DashboardView.vue       # Ecosystem KPIs + AI health report
            ├── ApprovalQueueView.vue   # Pending user/startup approvals
            ├── MatchOversightView.vue  # All linkages management
            ├── MentorHubView.vue       # Mentor roster management
            └── ProgrammeManagerView.vue # Programme CRUD
```

---

## How to Run

### Prerequisites

- **Node.js** v18 or higher
- A **Google Gemini API key** (get one at [aistudio.google.com](https://aistudio.google.com))
- A **Firebase project** with Firestore and Google Authentication enabled

### Step 1 — Clone and install

```bash
git clone <repo-url>
cd myhack-2026-main
npm install
```

### Step 2 — Configure environment

Copy the example env file and fill in your keys:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
GEMINI_API_KEY=your_gemini_api_key_here

VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

VITE_ADMIN_EMAILS=admin@yourorg.com
```

### Step 3 — Deploy Firestore rules

Using the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```

### Step 4 — Run in development

```bash
npm run dev
```

The server starts at **http://localhost:3000**

- Participant app: `http://localhost:3000/`
- Admin portal: `http://localhost:3000/admin`

### Step 5 — Build for production

```bash
npm run build
npm start
```

This bundles both the React and Vue apps into `dist/`, and runs the compiled Express server.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Gemini API key for server-side AI calls |
| `VITE_GEMINI_API_KEY` | No | Gemini API key for client-side admin composable |
| `VITE_FIREBASE_API_KEY` | Yes | Firebase project API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Yes | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Yes | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Yes | Firebase app ID |
| `VITE_ADMIN_EMAILS` | Yes | Comma-separated list of admin email addresses |

---

## Admin Portal

Access the admin portal at `/admin`. Only users whose email matches `VITE_ADMIN_EMAILS` (or the hardcoded admin UID in `firestore.rules`) will have write access.

Admin capabilities:

- **Dashboard**: Live ecosystem KPIs with an on-demand AI health report generated by Gemini
- **Approval Queue**: Review registrations flagged for manual verification; accept or reject with one click
- **Match Oversight**: Full visibility into all ecosystem linkages; update status and stage
- **Mentor Hub**: Track mentor availability, activity, and inactive assignments
- **Programme Manager**: Create, configure, and archive innovation programmes with eligibility rules and matching criteria

---

## API Reference

All endpoints are served by the Express backend at the same origin as the app.

| Method | Path | Body | Returns |
|---|---|---|---|
| `POST` | `/api/verify-startup` | `{ startup: Startup }` | `{ verified, reasoning, score }` |
| `POST` | `/api/generate-linkage-proposal` | `{ partyA, partyB, programme, type, history }` | `{ proposal, stages, expectedScore, suggestedOutcomes, internationalStrategy }` |
| `POST` | `/api/autofill` | `{ githubUrl, linkedinUrl }` | `{ name, bio, skills }` |
| `POST` | `/api/recommend-users` | `{ query, userRole, candidates }` | `{ recommendation }` |
| `POST` | `/api/gemini` | `{ fnName, prompt, systemInstruction }` | `{ text }` |

All endpoints handle errors gracefully and return sensible fallback values rather than HTTP error codes, ensuring the UI remains functional even when the AI service is rate-limited or unavailable.

---

*Built for MyHack 2026 — Connect 2026 | Powered by Google Gemini & Firebase*
