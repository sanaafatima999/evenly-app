# Evenly — Onboarding + Home/Split Page

Live: **https://evenly-app-tau.vercel.app**

## Flow
`/` splash → `/signin` or `/signup` → `/onboarding` (4 steps) → `/home`

## Onboarding (`/onboarding`)
- **Step 1 — "Everything in one place."** Image-only category cards (no labels) in three columns flowing top → bottom, fading out at the top/bottom edges; the headline reveals after the cards start moving. Includes Visa, Flights, Hotels, Shopping, Bills, Buses, Trains, Taj Mahal, Food, Hospital, Cars, Movie Tickets, Stays, Forex, Cabs.
- **Step 2 — "Affordable hotel rates the internet never sees."** Depth-stacked villa card with Others ₹16,500 vs Evenly ₹12,500.
- **Step 3 — "Split dinner with friends, down to the last rupee."** Food plate card + friends card + bill-split card (₹1,200 → ₹300 each, +₹900 back to you).
- **Step 4 — "Claim a welcome gift on your next stay."** Chat feed with receipt-style hotel card (Evenly exclusive rate ₹6,000, Total ₹6,000) and "Go to home" CTA.
- Interactions: drag/swipe, keyboard arrows, dots, back button, Skip → `/home`, reduced-motion support.

## Illustrations (`src/components/onboarding/illustrations.tsx`)
Chunky flat-vector cartoon art with bold `#1C2B4A` outlines. Added: `HotelArt`, `ShoppingArt`, `BillsArt`, `BusArt`, `TrainArt`, `TajMahalArt`, `CarArt`, `MovieArt`, `FoodPlateArt`, `HospitalArt`.
Shared catalog in `src/components/onboarding/cards.ts` (`SHOWCASE_CARDS`, `CARD_BY_KEY`).

## Home (`/home`)
- Greeting + total owed balance card, Settle up / Add a split buttons
- Horizontally scrollable "Split anything" card rail with all 15 categories
- Recent splits list with animated deltas
- Add-split bottom sheet (title, amount, live split preview) with toast confirmation
- Fixed bottom nav (Home / Trips / FAB / Activity / Profile)

## Styling
- Tailwind v4 via `@import "tailwindcss"; @config "../../tailwind.config.ts";`
- All onboarding + home component styles live as plain CSS in `src/app/globals.css` (no `@apply`).

## PWA
Manifest, icons, service worker, `InstallAppButton` with `beforeinstallprompt` and iOS Share → Add to Home Screen fallback modal.

## Checks
- `npx next build` passes, TypeScript clean
- Verified at 390×844, 360×640 and 1280×800: no card/headline overlap, no horizontal overflow, no console errors
