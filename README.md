# Evenly - Expense Tracking App

A Next.js 16 web application for tracking and splitting shared expenses among friends, roommates, couples, and travel groups.

## Core Problem Solved
When friends share costs, one or more people pay upfront and the rest promise to settle later. Amounts get forgotten, following up feels awkward, and unsettled money slowly erodes trust within the group.

## Features

### 1. Expense Tracking
- Add new expenses with description, amount, payer, and split members
- View all expenses in a table format
- Track who paid and who owes what

### 2. Group Management
- Create groups for different contexts (travel, roommates, couples)
- Add members to groups by email
- View group membership and history

### 3. Settlement Tracking
- Record settlements between users
- Track pending vs completed settlements
- Monitor who owes whom and how much

### 4. Authentication
- Sign in page
- Sign up page

## Project Structure

```
evenly-next/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API routes
│   │   │   ├── users/          # User API
│   │   │   ├── expenses/       # Expense API
│   │   │   ├── settlements/    # Settlement API
│   │   │   └── groups/         # Group API
│   │   ├── signin/             # Sign in page
│   │   ├── signup/             # Sign up page
│   │   └── create-group/       # Create group page
│   ├── components/             # React components
│   │   ├── expenses/           # ExpenseList component
│   │   ├── groups/             # GroupList component
│   │   └── settlements/        # SettlementList component
│   └── app/globals.css         # TailwindCSS globals
├── tailwind.config.ts          # TailwindCSS configuration
├── package.json                # Project dependencies
└── tsconfig.json               # TypeScript configuration
```

## Tech Stack

- **Next.js 16** with App Router
- **React 19** + **React DOM 19**
- **TailwindCSS 4** with Turbopack
- **TypeScript**
- **API Routes** for backend integration

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000 in your browser
```

## API Endpoints

- `GET /api/expenses` - List all expenses
- `POST /api/expenses` - Create new expense
- `GET /api/settlements` - List all settlements
- `POST /api/settlements` - Create new settlement
- `GET /api/groups` - List all groups
- `POST /api/groups` - Create new group
- `GET /api/users` - User management

## Core Functionality

### Expense Flow
1. One person pays upfront and creates an expense record
2. The expense is split among all group members
3. Others can view and track their share
4. Settlements can be recorded when money is paid back

### Group Flow
1. Create a group for a specific context (travel, roommates, etc.)
2. Add members by email
3. Add expenses to the group
4. Track settlements within the group

### Settlement Flow
1. When someone pays for a shared expense, record a settlement
2. Track who owes whom
3. Mark settlements as completed when paid
4. Maintain trust within the group