# Friend-group validation & charging model

This document is the script for testing Evenly with real friend groups and the
hypothesis for how Evenly can pay for itself without holding money.

## 1. What we are validating

Evenly is a group expense splitter: someone pays, the group records who owes
what (equal or custom shares), and people settle **outside** the app via a UPI
app deep link or cash, then mark it settled. We never hold, move, or lend
money, and we never show group-wide rankings or public balances.

Hypotheses to test with 5–8 real friend groups (3–6 people each):

| # | Hypothesis | Signal we look for |
|---|------------|--------------------|
| H1 | A group can record its first split in under 60 seconds without help. | Task time; number of prompts for help |
| H2 | Voice entry works for how people actually speak (mixed language, names, amounts). | % of voice drafts saved with no or one edit; language notes |
| H3 | Opening the UPI app + marking "already paid" feels like less work than asking in the group chat. | 1–5 ease score ≥ 4 |
| H4 | People trust the app because it never touches their money. | Unprompted trust comments; 1–5 trust score ≥ 4 |
| H5 | Groups return for a second split within 14 days. | Return rate; number of splits per group |

Out of scope and not to be promised in tests: wallets, lending/credit/interest,
rent/landlord payments, business or vendor billing, personal budgeting,
investments, trip/event booking. If a tester asks for one of these, note it and
say it is not part of Evenly.

## 2. Session script (45 minutes per group)

Run sessions in person or over a call with screen share. One facilitator, one
note-taker. Ask people to use their own phones.

**Setup (5 min)**
1. Each participant installs the PWA from the production URL and signs up
   (name, email, phone, password).
2. One participant creates a group "Weekend trip" and shares the invite link
   or code; everyone else joins.

**Task 1 — Manual split (10 min)**
- "You paid ₹1,200 for dinner for the three of you. Add it so everyone knows
  what they owe." (Use the `$` FAB → Food → Add split → equal, 3 people.)
- "Now record that Rohan's share was actually ₹500 and yours and Sara's were
  equal." (Custom amounts; note that custom mode takes the others' amounts and
  computes yours.)
- Observe: time on task, confusion points, whether they find the people
  stepper vs the names field.

**Task 2 — Voice split (10 min)**
- "Add this expense by talking: 'Spent 640 on a cab to the airport with Rohan
  and Sara.'" Ask them to also try in the language they would naturally use
  with friends.
- Observe: does the live draft fill while speaking? Does the review open with
  the right total, description and people? How many corrections are needed?
  Note the phone language and the language spoken.

**Task 3 — Settle outside the app (10 min)**
- "Pay Rohan your share using a UPI app." (Rohan opens the split on his phone
  and taps Pay now → picker opens; or the payer shares the amount. Since the
  picker needs a UPI ID, use whatever payee detail is configured, and do not
  complete a real payment during the test if not comfortable.)
- "Now record that it's settled." Tap "Already paid in cash / paid in UPI app".
- Observe: any expectation that Evenly itself moves money; reaction to the
  "recorded as paid" wording.

**Task 4 — Second device (5 min)**
- Sign in on another phone/tablet (or a laptop) with the same account:
  "Is everything there?" (Only if sync mode is enabled on the deployment.)
- Confirm that a non-member account cannot see the group or its amounts.

**Debrief (5 min)**
- Ease score (1–5) for manual split, voice split, settling.
- Trust score (1–5) and "what would make you trust it more?"
- Would you use it with your friend group again? Why / why not?
- Open feedback; record verbatim quotes.

## 3. Metrics sheet

Keep one row per participant per group. At minimum:

- group id, participant id, phone model + Android version, phone language
- Task 1/2/3 time on task, completed without help (Y/N), number of errors
- Voice: language spoken, transcript shown, corrections needed (0 / 1 / 2+),
  saved (Y/N)
- Ease scores (1–5) and trust score (1–5) per task
- Would use again (Y/N), free-text quotes
- Number of splits created per group in the following 14 days (follow-up)

Targets for a "pass": Task 1 median ≤ 60 s and 80% unassisted; voice drafts
saved with ≤ 1 edit ≥ 70%; ease ≥ 4/5 for Tasks 1–3; trust ≥ 4/5; ≥ 50% of
groups create a second split within 14 days.

## 4. Charging model (to test, not yet live)

Evenly does not move money, so it should not earn per-payment interest or fees
from settlements. The candidate model is a **free core + optional paid group
upgrade**:

1. **Free forever:** unlimited manual splits, voice entry (basic), UPI app
   handoff, manual "already paid" recording, up to N members per group and
   basic history. This keeps the habit and word-of-mouth loop intact — the
   product has to be useful before anyone pays.
2. **Evenly Plus (per group, monthly or per trip):** convenience features that
   cost us money or save the group time — e.g. unlimited voice entries/scan
   receipts, longer history/export, pinned recurring groups (roommates),
   priority sync. Price anchor to test: ₹49–₹99 per group per month, or a
   one-time ₹199 per trip. One person (the group creator) pays, everyone else
   gets the full split experience for free — charging per participant would
   suppress invites.
3. **Not part of the model:** taking a cut of settlements, holding balances,
   lending/credit, interest, ads from lenders/BNPL, selling contact or expense
   data.

**Validation questions for the pricing tests (after the script above):**
- Show a mock paywall for Plus features at the end of the session; ask
  willingness to pay at ₹49 / ₹99 / ₹199 and who in the group would pay.
- Ask which of the Plus features they would actually pay for (receipt scan,
  voice, history, recurring groups) — rank them.
- Track whether the group creator is the one who pays, and whether non-paying
  members stay active (invite health).
- Success signal to move from mock paywall to a real one: ≥ 20% of active
  groups say they would pay ₹49+/month and ≥ 3 groups prepay/commit in a
  concierge test. Until then, keep everything free and focus on H1–H5.

**Cost guardrails:** sync storage (Upstash/Vercel KV), AI parsing and OCR are
the only real per-use costs. To avoid losing money on free users before Plus
exists: use the built-in multilingual parser by default (already the fallback),
cap voice/scan AI calls per user per day, and cache OCR/AI results. Review
cost per active group monthly; if free usage costs exceed a few rupees per
group, move the costly features behind Plus.

## 5. Privacy & permissions checks to include

- A non-member cannot fetch a group or split (API returns 403/401) — covered by
  `docs/ANDROID_QA.md` §4 and the automated API test.
- A member only sees their own owed/owe amounts; other people's balances are
  never listed in group views.
- Removing a split is possible for its creator; settling is a manual record by
  someone involved in that split.
- Nothing in the app asks for card, bank or UPI credentials; the UPI picker
  only opens external apps or marks a payment as already done.
