# Evenly Next.js App - Troubleshooting TailwindCSS v4 Build Errors

## Common "Cannot apply unknown utility class" Errors and Fixes

### 1. `bg-primary` / `bg-[color]` Fix
**Error:** `Cannot apply unknown utility class 'bg-primary'`
**Fix:** Changed to `bg-[var(--primary-color)]` in component files

Files fixed:
- `src/components/expenses/ExpenseList.tsx` (button class)
- `src/components/groups/GroupList.tsx` (button class)
- `src/components/settlements/SettlementList.tsx` (button class)

### 2. `text-white` / `text-[color]` Fix
**Error:** `Cannot apply unknown utility class 'text-white'`
**Fix:** Changed `@apply text-white` to `color: #ffffff;` in CSS rule

File fixed:
- `src/app/globals.css` (line 7: `.btn-primary` definition)

### 3. Utility Classes That Should Work (verified)
These Tailwind CSS v4 utilities are used in the app and should work:
- `text-gray-900`, `text-gray-600`, `text-gray-500` - gray colors
- `text-primary` - primary color from config
- `focus:ring-primary` - focus ring with primary color
- `border-gray-300`, `border-gray-200` - border colors
- `rounded-lg`, `py-3`, `px-4` - structural utilities
- `shadow-sm` - shadow utility
- `inline-block`, `hover:opacity-90` - behavior utilities

### 4. Utility Classes That Require @apply Fix
These were fixed by moving from `@apply` to inline CSS:
- `bg-primary` → `bg-[var(--primary-color)]` with `color: #ffffff;`
- `text-white` → `color: #ffffff;`

### Remaining Potential Issues

If you still see build errors, check for:

**A. Other `@apply` directives with unknown classes**
Search for `@apply` in your CSS and component classNames that might not be resolved.

**B. TypeScript errors**
Run `npx tsc --noEmit` to check for TypeScript issues.

**C. Module import errors**
Ensure all imports are correct and modules exist.

**D. Tailwind content configuration**
Ensure `content:` in `tailwind.config.ts` includes all component paths:
```typescript
content: [
  "./src/**/*.{js,ts,jsx,tsx}",
],
```

**E. Other utility class patterns**
If you see errors about other utility classes (e.g., `shadow-`, `hover-`, `grid-`), the same `@apply` → inline CSS pattern may be needed.

### How to Report Additional Errors

If you encounter other build errors, please provide:
1. The exact error message
2. The file and line number where the error occurs
3. The utility class or code construct causing the error

I'll then apply the appropriate Tailwind CSS v4 fix.