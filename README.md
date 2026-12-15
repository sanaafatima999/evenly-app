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
- Placeholder API routes for backend integration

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

- `GET /api/expenses` — list all expenses
- `POST /api/expenses` — create a new expense
- `GET /api/settlements` — list all settlements
- `POST /api/settlements` — create a new settlement
- `GET /api/groups` — list all groups
- `POST /api/groups` — create a new group
- `GET /api/users` — user management
