# Evenly — Shared expenses & travel, settled fairly

A mobile-first Next.js 16 web app for splitting shared expenses with friends, roommates, couples, and travel groups — plus a travel concierge, member-only rates, and an installable PWA experience.

## Features

### 1. Splash, sign in & sign up
- Animated splash screen (`/`) that smoothly hands off to `/signin`
- Mobile-first sign in (`/signin`) and create account (`/signup`) screens
- Successful sign in or sign up routes to the onboarding carousel

### 2. Onboarding carousel (`/onboarding`)
A 4-screen, swipeable, spring-animated onboarding flow shown after authentication:
1. **Everything travel in one place.** — fan of five overlapping cards (Flights, Cabs, Stays, Forex, Visa) with flat 2D cartoon illustrations
2. **Member-only hotel rates the internet never sees.** — depth stack of cards with an overwater villa, comparing Others `₹16,500` vs Crew `₹12,500`
3. **Travels with you every step of the trip.** — peeking travel cards above a concierge chat bubble
4. **Claim a welcome gift on your next stay.** — staggered chat-style feed with a receipt-style hotel card showing the Crew exclusive rate and total

Interactions: drag/swipe, keyboard arrows, morphing pagination dots, Skip, circular back button, and a warm-gradient "Sign in" CTA on the final screen.

### 3. PWA support
- Web app manifest (`/manifest.webmanifest`) with standalone display, theme colors, and 192/512/maskable icons
- **Install App** button in the onboarding header using the browser's `beforeinstallprompt` event
- Fallback install instructions modal (with a dedicated iOS Safari "Share → Add to Home Screen" guide)
- Service worker (`public/sw.js`) registered in production for offline-friendly navigation and static asset caching

### 4. Expense tracking, groups & settlements
- Add new expenses with description, amount, payer, and split members
- Create groups for different contexts (travel, roommates, couples)
- Record settlements and track who owes whom
- Backed by Supabase auth + Postgres (see `supabase/schema.sql`)

### 5. Scan & Split
- Photograph or upload a bill; OCR reads the merchant, items, tax, service and tip
- Everything stays editable before saving — nothing is invented
- Add people from synced contacts or by name/mobile search; the payer is included
- Equal, unequal or per-item splitting that always reconciles to the exact total
- Creates a shared expense, updates balances, notifies participants, and opens an
  expense detail page with contributions, statuses, reminders and history

### 6. AI Voice Expense Entry
- "Add Expense with Voice" in Split Money captures real speech via the browser
  SpeechRecognition API (`en-IN` / `en-US`)
- The transcript goes to the server, where an AI model returns a validated JSON
  draft: amount, category, description, date, participants, split method
- Spoken names are matched against contacts and the Evenly directory; ambiguous
  names always require the user to choose (never auto-selected)
- The draft is fully editable and can be corrected by voice ("change the total to
  2,000", "remove Sara", "make my share 500")
- Nothing is written to the database until the user confirms; balances,
  notifications and the expense detail page then follow the normal flow
- If the mic is denied or the AI is not configured, manual entry still works


## Project Structure

```
evenly-next/
├─ public/
│  ├─ icons/                  # PWA icons (192, 512, maskable, apple-touch)
│  └─ sw.js                   # Service worker
├─ src/
│  ├─ app/
│  │  ├─ api/                 # API route placeholders (users, expenses, groups, settlements)
│  │  ├─ onboarding/          # 4-step animated onboarding carousel
│  │  ├─ signin/              # Sign in page
│  │  ├─ signup/              # Sign up page
│  │  ├─ globals.css          # Tailwind v4 entry + custom design-system CSS
│  │  ├─ layout.tsx           # Fonts, metadata, PWA provider
│  │  ├─ manifest.ts          # Web app manifest
│  │  └─ page.tsx             # Splash screen
│  ├─ components/
│  │  ├─ onboarding/          # Flat vector cartoon SVG illustrations
│  │  ├─ pwa/                 # PwaProvider + InstallAppButton
│  │  ├─ expenses/            # ExpenseList
│  │  ├─ groups/              # GroupList
│  │  └─ settlements/         # SettlementList
│  └─ lib/pwa.ts              # beforeinstallprompt / iOS helpers
├─ next.config.ts
├─ tailwind.config.ts
└─ package.json
```

## Tech Stack

- **Next.js 16** with App Router, Turbopack, Cache Components
- **React 19**
- **TailwindCSS 4** (`@import "tailwindcss"` + `@config` for the legacy theme)
- **Framer Motion** for spring transitions, staggered reveals, shared layout animations and swipe gestures
- **next/font** — Playfair Display (headlines), Poppins & Inter (UI)
- **TypeScript**

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser. The service worker only registers in production builds (`npm run build && npm run start`).

## API Endpoints

- `GET/POST /api/expenses` — list / create expenses
- `GET/POST /api/settlements` — list / create settlements
- `GET/POST /api/groups` — list / create groups
- `GET/POST /api/users` — read / update the signed-in profile
- `GET /api/users/search` — find registered users by name or phone
- `GET/POST /api/contacts` — sync contacts (hashed phones) / list matches
- `POST /api/contacts/match` — rank match candidates for spoken names
- `POST /api/ai/expense/parse` — turn a speech transcript into a validated draft
- `POST /api/bills/scan` — upload a bill image and extract fields
- `GET/POST /api/bills` — list bills / create a reviewed split
- `GET/DELETE /api/bills/[id]` — detail or cancel a bill
- `POST /api/bills/[id]/remind` — notify unsettled participants
- `GET /api/balances` — outstanding peer balances
- `POST /api/payments/upi/intent` — create a UPI intent (provider-gated)
- `POST /api/payments/upi/webhook` — verified settlement callback
- `GET /api/health` — configuration/health check

## Configuration

Copy `.env.example` to `.env.local`. Required for the app to run: Supabase URL,
anon key and service-role key. Optional integrations are clearly marked:

- **OCR** (`OCR_PROVIDER`, `OCR_API_KEY`) — camera/gallery bill reading. Without
  it, bill fields are entered manually.
- **AI** (`AI_EXTRACTION_API_KEY`, `AI_BASE_URL`, `AI_EXTRACTION_MODEL`,
  `AI_VOICE_MODEL`) — bill structuring and voice understanding. Without it,
  voice entry reports "not configured" and manual entry remains available.
- **Payments** (`UPI_*`) — real money movement requires a PSP/UPI provider and
  webhook secret. Until then the app is ledger-only and never marks a payment as
  settled on its own.
- **SMS** (`SMS_PROVIDER`, `SMS_API_KEY`) — OTP delivery; in development the OTP
  is logged server-side.

