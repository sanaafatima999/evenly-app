# Evenly — Product Management Plan (v1)

## 1) Product Summary
Evenly is a zero-custody, mobile-first PWA for Indian friend groups to log shared expenses, calculate fair splits, and settle via UPI apps outside Evenly.

**Core promise:** fast, fair, private, no-shame expense splitting.  
**Not a:** wallet, payment gateway, escrow, lending/credit product, budgeting app, or booking platform.

## 2) Core Constraints (Non-Negotiable)
- **Mobile-first performance:** fast on mid-range Android (360–412px), variable 4G/5G, installable PWA, 44px+ tap targets.
- **Single-player first:** payer gets value alone (log expense, calculate split, share summary/link). More value when friends join (claim profile, synced balances).
- **Zero custody:** never hold/pool/process money. Only generate UPI deep links (`upi://pay?...`) and manual “paid in UPI app” confirmation.
- **Anti-shame UX:** no public leaderboards, no “top debtor”, no group-wide nagging.
- **Flexible splits:** Equal, Exact amounts, Percentages, Shares/ratios, Itemized/custom participants (multi-payer, exclude members).
- **Strict bilateral privacy:** A owes B visible only to A and B. No group-wide debt tables exposing third-party debts.
- **Trust-preserving monetization:** no settlement fees, no money hostage, no trust breach.
- **Real-world validation:** test with real friend groups before submission.

## 3) User Research & Behavioral Discovery Plan

### Hypotheses
1. Groups start in WhatsApp: one person pays, posts screenshot/amount, others reply “I’ll pay later”.
2. Settlements happen via UPI apps; tracking is the pain, not payment.
3. Users avoid apps that require everyone to sign up before value appears.
4. People hate awkward reminders; they prefer neutral shareable summaries.
5. Real splits are messy: unequal shares, someone didn’t eat/drink, one person covered multiple items.
6. Privacy matters: users don’t want everyone seeing every pairwise debt.

### Interview Script (20–30 min)
**Context**
- “Tell me about the last time your group shared expenses (trip/dinner/flat).”
- “Who paid? How did you decide who owes what?”
- “Where did the calculation happen?” (WhatsApp/calculator/spreadsheet/Splitwise/UPI note)

**Pain points**
- “What was the most annoying part?”
- “Did anyone forget to pay or feel awkward asking?”
- “How did you remind them? What felt okay/not okay?”

**Behavior**
- “Do you split equally or differently? Examples?”
- “Would you log expenses if only you used the app?”
- “What would make you trust an app with this?”

**Adoption**
- “What would make you send a link to the group?”
- “Would you install a PWA/add to home screen?”

### Synthesis Framework
- **Jobs-to-be-done:** record, calculate, explain, remind politely, settle.
- **Pain severity matrix:** frequency x emotional friction x money confusion.
- **Personas signals:** Organizer/Payer, Passive participant, Settler.
- **Opportunity scores:** adoption friction, trust, speed, privacy, split complexity.
- **Evidence tags:** quote, observed behavior, workaround, willingness to try.

## 4) PRD

### Personas
1. **Ayesha (Organizer/Payer, 22-30):** pays first, wants quick split + shareable summary.
2. **Rohan (Friend, 22-30):** joins later, wants to see only what he owes and pay via UPI app.
3. **Meera (Flatmate/Trip planner):** needs unequal/itemized splits and private balances.

### Core User Journeys
1. **Single-user onboarding:** open PWA -> create group/trip -> add members by name/phone (no signup required) -> add expense.
2. **Add complex split:** choose payer(s), amount, mode (equal/exact/percent/shares/itemized), exclude members -> see preview -> save.
3. **Bilateral balance view:** user sees only “You owe X ₹ to A” / “A owes you ₹Y”.
4. **Settlement:** tap “Pay via UPI app” -> UPI deep link opens outside Evenly -> return -> mark “I paid in UPI app” (manual confirmation, optional UPI ref note).
5. **Invite/join:** payer shares link/code -> friend opens, claims profile -> balances sync.

### Functional Requirements
- Create group (trip/flat/event), add members by name/phone.
- Add expense with split modes: Equal, Exact, Percent, Shares/ratios, Itemized/custom participants.
- Multi-payer support and exclude participants.
- Bilateral balance calculation and private view.
- Shareable summary link (readable, no third-party debts exposed).
- UPI deep-link generation (`upi://pay?pa=&pn=&am=&cu=INR&tn=`).
- Manual settlement confirmation with optional reference note.
- Join via link/code; claim profile.
- Local-first resilience; sync when backend available.

### Non-Functional Requirements
- FCP fast on mid-range Android; minimal JS; route-level code splitting.
- Works at 360–412px; 44px+ tap targets.
- PWA installable; offline-resilient local state.
- No sensitive money custody. No payment SDK.
- Accessible labels, readable contrast, clear error states.

### Edge Cases
- Rounding/paise remainder (assign deterministically, show transparent).
- Member not signed up / duplicate phone numbers.
- Zero/negative amounts, percent not 100, shares empty.
- Excluded member selected in split.
- Payer is also participant / multiple payers.
- UPI app not installed (show copy details fallback).
- Offline creation then later sync conflicts.

## 5) Privacy & Anti-Shame Architecture

### Visibility Rules
| Data | Visible to |
|---|---|
| Group name/members/expenses metadata | Group members |
| Expense details | Group members involved in that expense (default group context) |
| Bilateral balance (A owes B) | Only A and B |
| “You owe / owed to you” summary | Only the signed-in user |
| Settlement confirmation | Only the two involved users |
| Reminder/share message | Only sender + recipient (1:1) |

**Never show:** group-wide debt table, “who owes most”, overdue badges, public rankings.

### Reminder UX Copy (neutral)
- “Hey! When you get a chance, your share for [expense] is ₹[amount]. Here’s the UPI link.”
- “No rush — just sharing the split for [trip/expense].”
- Avoid: “overdue”, “you still haven’t paid”, “top debtor”.

## 6) Friend-Group Adoption & Growth Loop

### Acquisition
- Start with real trip/flat/dinner organizers (high intent).
- Share link from expense summary into WhatsApp group.
- PWA install prompt after first successful split.

### Cold Start (Single-player first)
- Payer logs expense alone.
- App generates shareable summary + per-person amount + UPI deep link.
- Friends can pay without signing up; joining later improves tracking.

### Metrics (Live Test)
- **Activation:** group created, first expense added, split shared.
- **Collaboration:** invited friend opened link, claimed profile, second member added expense.
- **Retention:** returned within 7 days, second group/expense created.
- **Trust:** settlement completed via UPI link, no-shame feedback score.

## 7) Monetization Strategy (Trust-Preserving)

### Candidates
1. **Evenly Plus (freemium):** receipt OCR, PDF/CSV export, multi-currency conversion, advanced filters.
2. **Trip wrap-up pack:** one-time export/report for a trip (no settlement fee).
3. **Cosmetic/group themes:** optional themes/stickers for groups.

### Evaluation
| Model | Trust | Revenue | Notes |
|---|---|---|---|
| Plus | High | Medium | Best if core split/settle stays free |
| Trip wrap-up | High | Low-Med | Good for occasional users |
| Themes | High | Low | Low friction, low ARPU |

**Chosen direction:** Evenly Plus (core free). Never charge on settlements, never hold money.

### Willingness-to-Pay Test (no payment wall)
- Show non-intrusive “Evenly Plus” waitlist/preview.
- Ask: “Which feature would you pay for?” (OCR/export/multi-currency).
- Measure clicks, waitlist signups, interview responses.

## 8) Pre-Submission Testing & Iteration Checklist

### Usability Tasks (mid-range Android, Chrome)
- Create group and add 3 members without signup.
- Add equal split expense.
- Add unequal split (exact/percent/shares/itemized).
- View “You owe / owed to you” only.
- Generate UPI deep link and return to app.
- Open shared invite link and join/claim.
- Use offline/poor network; reload app.

### Success Criteria
- First expense logged in < 60s.
- Split created without confusion (task success > 90%).
- No third-party debt visible.
- No shame/ranking UI.
- PWA loads acceptably on 4G/variable network.

### Metrics to Capture
- Time to first split
- Split mode usage
- Share/invite CTR
- Join conversion
- Settlement link clicks
- 7-day return rate
- Qualitative trust score (1–5)
