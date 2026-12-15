# Evenly Next.js App — Build Status

## Current state

- `npx next build` passes; routes: `/`, `/onboarding`, `/signin`, `/signup`, `/manifest.webmanifest` and the API placeholders.
- TailwindCSS v4 is wired through `@tailwindcss/turbopack` in `next.config.ts`. `src/app/globals.css` starts with `@import "tailwindcss";` and loads the legacy theme from `tailwind.config.ts` via `@config`.
- No `@apply` rules are used; component classes are written as plain CSS inside `@layer components`.

## Onboarding + PWA

- `/onboarding`: 4-screen swipeable carousel built with Framer Motion (`framer-motion`), Playfair Display headlines, custom flat vector SVG illustrations.
- Sign in / sign up redirect to `/onboarding` after the simulated auth delay.
- PWA: `src/app/manifest.ts`, `public/sw.js` (registered in production only by `PwaProvider`), icons in `public/icons/`, and `InstallAppButton` with `beforeinstallprompt` + iOS/desktop fallback instructions.

## API routes (placeholders)

- `GET/POST /api/expenses`
- `GET/POST /api/settlements`
- `GET/POST /api/groups`
- `GET/POST /api/users`

## Running the app

```bash
cd C:\Users\Abdullah\OneDrive\Pictures\evenly-next
npm install
npm run dev
```

Open http://localhost:3000 in your browser.
