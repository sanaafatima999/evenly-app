# Evenly — Onboarding + Home/Split Page

Live: **https://evenly-app-tau.vercel.app**

## Flow
`/` splash → `/signin` or `/signup` → `/onboarding` (4 steps) → `/home`

## Onboarding (`/onboarding`)
- **Step 1 — "Trips, stays and splits - all in one place"** Image-only category cards (no labels) in three columns endlessly scrolling top → bottom, fading in at the top and dissolving into a soft frosted fade at the bottom before the headline zone; the headline sits in its own area below and never overlaps the cards. Includes Visa, Flights, Hotels, Shopping, Bills, Buses, Trains, Taj Mahal, Food, Hospital, Cars, Movie Tickets, Stays, Forex, Cabs.
- **Step 2 — "Affordable hotel rates the internet never sees."** Depth-stacked villa card with Others ₹16,500 vs Evenly ₹12,500; artwork and price pill gently jiggle.
- **Step 3 — "Split bills, not friendships."** Food plate card + friends card + bill-split card (₹1,200 → ₹300 each, +₹900 back to you); plate, avatars, badge and +₹900 amounts gently jiggle.
- **Step 4 — "Plan, book and adjust your trip in one chat"** Chat feed with receipt-style hotel card (Evenly exclusive rate ₹6,000, Total ₹6,000) and "Go to home" CTA; hotel art and receipt gently bob/jiggle.
- **Headlines on every step** sweep in from the right word-by-word, shifting from a light warm tone to deep navy each time you switch pages.
- Interactions: drag/swipe, keyboard arrows, dots, back button, Skip → `/home`, reduced-motion support (stops flow, jiggle and headline motion).
- PWA service worker cache bumped to `evenly-static-v2` and navigations bypass HTTP cache (`no-store`) so new deployments show up immediately.

## Illustrations (`src/components/onboarding/illustrations.tsx`)
Chunky flat-vector cartoon art with bold `#1C2B4A` outlines. Added: `HotelArt`, `ShoppingArt`, `BillsArt`, `BusArt`, `TrainArt`, `TajMahalArt`, `CarArt`, `MovieArt`, `FoodPlateArt`, `HospitalArt`.
Shared catalog in `src/components/onboarding/cards.ts` (`SHOWCASE_CARDS`, `CARD_BY_KEY`).

## Home (`/home`)
- Header with brand, Install App, AK avatar and a search bar (filters categories + splits live, with empty state)
- **Home tab**: greeting hero (trip eyebrow, greeting, tagline)
- **Split money tab**: "You're owed in total" balance card, horizontally scrollable "Split anything" card rail with all 15 categories, and Recent splits list with animated deltas
- **Transaction tab**: full list of all split transactions
- Center **+** FAB opens a menu: Add split (manual bottom sheet with title, amount, live split preview + toast) or Scan bill (camera scanner sheet with manual fallback)
- Fixed bottom nav (Home / Split money / FAB / Transaction / Profile)

## Styling
- Tailwind v4 via `@import "tailwindcss"; @config "../../tailwind.config.ts";`
- All onboarding + home component styles live as plain CSS in `src/app/globals.css` (no `@apply`).

## PWA
Manifest, icons, service worker, `InstallAppButton` with `beforeinstallprompt` and iOS Share → Add to Home Screen fallback modal.

## Checks
- `npx next build` passes, TypeScript clean
- Verified at 390×844, 360×640, 320×568 and 1280×800: cards keep scrolling continuously, no card/headline/header overlap, no horizontal overflow, no console errors; steps 2–4 jiggle animations active; headline slides in light → dark on every step change and on Back
