# Android real-device QA checklist

Use a mid-range Android phone (e.g. 4–6 GB RAM, Android 12–14) with Chrome
stable. This checklist covers the three things that only a physical device can
prove: PWA install, voice entry with the mic, and UPI handoff.

Record: phone model, Android version, Chrome version, date/tester, and the
production URL tested (`https://evenly-app-tau.vercel.app`).

## 0. Before you start

- [ ] Confirm `GET /api/health` returns `{"data":{"ok":true,"mode":"sync",...}}`
      if cross-device sync is expected to work. If it returns `"mode":"local"`,
      the KV env vars are missing on Vercel (see `.env.example`).
- [ ] Fresh Chrome profile or clear site data for the domain so old service
      worker caches are not in play.
- [ ] Have another phone (or desktop browser) with a second Evenly account ready
      for the two-device sync test.

## 1. Install as a PWA

- [ ] Open the production URL in Chrome on Android.
- [ ] Sign up with name, email, phone, password.
- [ ] Chrome menu → **Add to Home screen / Install app**. The install prompt
      (or the onboarding "Install App" button) should appear.
- [ ] Launch from the home-screen icon: opens standalone (no browser URL bar),
      splash/theme colour matches the cream/orange UI.
- [ ] Rotate the phone and background/foreground the app: layout stays usable,
      no horizontal scroll on the home screen, `$` FAB and bottom nav remain
      reachable.
- [ ] Toggle airplane mode and reopen: the app shell still loads; a banner-free
      offline home is acceptable, network actions show a toast/error and do not
      crash.

## 2. Voice entry (mic + live auto-fill)

Open `$` FAB → **Add with voice** ("Add expense with voice").

- [ ] First tap on the mic shows the Android microphone permission prompt.
      Allow → mic pulses, title shows "Listening… tap to stop".
- [ ] Deny the permission once: a clear inline message appears, no crash, and
      "Enter manually instead" still works. Re-enabling the permission in site
      settings restores the mic.
- [ ] The mic screen shows only: mic, title, live transcript, one short hint,
      one auto-language caption and "Enter manually instead" — **no language
      dropdown and no "What you can say" list**.
- [ ] Speak in English: "Spent 1800 on lunch with Ayesha and Sara." While
      speaking, the total (`₹1,800`), description and people chips appear live
      on the listen screen. When you stop, the review opens with the amount,
      description, category, and Ayesha + Sara filled in as people.
- [ ] Tap the mic, stay silent: "We didn't hear anything…" appears (or it
      simply returns to idle), no stuck spinner.
- [ ] Speak a correction on the review step: "Change the total to 2000" →
      total updates and the shares still add up.
- [ ] Confirm & save: a success screen appears, TTS says "Expense saved." in the
      device language, and the UPI picker opens for the share.
- [ ] Repeat once in the phone's system language if it is Hindi, Bengali,
      Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia,
      Assamese or Urdu — the recognition language follows the phone language
      automatically and the parser accepts native script or romanised input.
      Note any language where accuracy is poor (attach the transcript).

## 3. UPI handoff (no money moves inside Evenly)

- [ ] After saving a split, the UPI app picker lists PhonePe, Google Pay,
      Paytm, BHIM and "Any UPI app".
- [ ] Tap **PhonePe** (or another installed app): the phone switches to that
      UPI app's payment screen pre-filled with the payee/amount/note. Evenly is
      not in the payment path and never receives money.
- [ ] Return to Evenly: the split is still intact.
- [ ] In the picker choose **Already paid in cash** (or "I've paid in the app"):
      the split is marked as recorded paid (delta 0, meta notes how), and a
      notification is logged in Alerts. This is a manual record only.
- [ ] Test on a phone where PhonePe/GPay is NOT installed: tapping it should
      not crash; the picker falls back to another app or the generic UPI link.

## 4. Cross-device sync (two devices, two accounts)

Requires `"mode":"sync"` from `/api/health`.

- [ ] Device A signs up as user A; Device B signs up as user B (different
      emails).
- [ ] Device A creates a group (e.g. "Goa trip") and shares/copies the invite
      link or code.
- [ ] Device B opens the invite link (or enters the code in Join group):
      the same group appears in B's list.
- [ ] Device A adds a split in the group with A + B. Device B refreshes home:
      the split appears with "You owe" = B's share for B, and the same split
      shows "You're owed" = A's share for A.
- [ ] A third account C does not see the group, the split, or its amounts
      anywhere (no public group balances).
- [ ] Device A saves a UPI ID under Profile → Payment method. On Device B, tap
      "Pay now" on that split: the UPI picker shows "Paying <A's name>" with A's
      UPI ID pre-filled. If A has no UPI ID saved, the picker says so and lets B
      type it or pay by number.
- [ ] Device B taps "Pay now" → UPI app / cash → record paid. Device A refreshes:
      the split shows as settled (delta 0) and A's Alerts shows "Payment recorded".
- [ ] Alerts sync across devices: A's alerts appear on A's other devices; "Clear
      all" / opening Alerts (mark read) is reflected on refresh.
- [ ] Group page → "+ Add people" opens an inline field (no browser prompt):
      typing a name shows registered matches under "On Evenly"; picking one adds
      them as a real member, or submit the typed name to add a guest.
- [ ] Device A deletes the split: it disappears for both A and B on refresh.
- [ ] Sign out on a device and sign back in: data is restored from the server.
- [ ] Kill and relaunch the installed PWA: session persists (cookie + local
      session), no repeated onboarding.

## 5. Regression pass on the same device

- [ ] Manual Add split (`$` FAB → any category): the sheet shows only title,
      total amount, people stepper, optional names, Equal / Custom amounts,
      and **Add split**. No budget step, no "Find options", no vendor/hotel
      cards, no "Plan & Split" heading.
- [ ] Custom amounts: entering other people's shares computes your share live;
      shares exceeding the total disable **Add split** with a clear message.
- [ ] Equal split with an odd amount (e.g. ₹100 among 3): shares add up to
      exactly ₹100, and the saved split shows the right delta.
- [ ] Scan flow opens the camera (or shows the manual fallback when denied).
- [ ] Contacts: tapping "Sync contacts" first shows Evenly's permission card
      ("Allow Evenly to access your contacts?"); only "Allow & sync contacts"
      opens the real device contact picker (or the `.vcf` import fallback when
      the picker is unsupported). After denying, the app does not prompt again
      and shows the blocked note with the `.vcf` import option. With sync
      enabled, imported contacts show which friends are already on Evenly, and
      the Payee list lists registered friends first.
- [ ] Alerts bell shows notifications; no pop-up dialogs appear on home.
