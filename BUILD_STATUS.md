# Evenly Next.js App - Build Status

## ✅ Fixed: TailwindCSS `bg-primary` Utility Class Error

The following `bg-primary` occurrences were changed from direct utility class to `var()` function call:

| File | Line | Change |
|------|------|--------|
| `src/components/expenses/ExpenseList.tsx` | 118 | `bg-primary` → `bg-[var(--primary-color)]` |
| `src/components/groups/GroupList.tsx` | 99 | `bg-primary` → `bg-[var(--primary-color)]` |
| `src/components/settlements/SettlementList.tsx` | 118 | `bg-primary` → `bg-[var(--primary-color)]` |

## Note: Valid TailwindCSS Syntax Remaining

The following `bg-primary` usages remain and are **valid** Tailwind CSS v4 syntax:

- `bg-primary/5` - Background color with 20% opacity (used in signin, signup, create-group, and page components)
- `focus-ring-primary` - Focus ring effect (uses `primary` color from tailwind.config.ts)

These remaining usages do **not** cause the "Cannot apply unknown utility class" error.

## Tech Stack

- **Next.js 16** with App Router
- **TailwindCSS 4** with Turbopack
- **React 19** + **React DOM 19**
- **TypeScript**

## API Routes (Connected to Backend)

- `GET/POST /api/expenses`
- `GET/POST /api/settlements`
- `GET/POST /api/groups`
- `GET/POST /api/users`

## Running the App

```bash
cd C:\Users\Abdullah\OneDrive\Pictures\evenly-next
npm install
npm run dev
```

Open http://localhost:3000 in your browser