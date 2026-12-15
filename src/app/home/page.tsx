"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import InstallAppButton from "~/components/pwa/InstallAppButton";
import {
  CARD_BY_KEY,
  SHOWCASE_CARDS,
  type CategoryCard,
} from "~/components/onboarding/cards";

type Split = {
  id: number;
  title: string;
  categoryKey: string;
  amount: number;
  meta: string;
  /** Positive = money coming back to you, negative = your share to pay. */
  delta: number;
};

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const INITIAL_OWED = 4250;

const INITIAL_SPLITS: Split[] = [
  {
    id: 1,
    title: "Taj Mahal tickets",
    categoryKey: "taj",
    amount: 3600,
    meta: "You paid · split with 3 friends",
    delta: 2700,
  },
  {
    id: 2,
    title: "Dinner at Vinayak",
    categoryKey: "food",
    amount: 1850,
    meta: "Rohan paid · your share",
    delta: -462,
  },
  {
    id: 3,
    title: "Cab to airport",
    categoryKey: "cabs",
    amount: 640,
    meta: "You paid · split with 3 friends",
    delta: 480,
  },
];

const DEFAULT_TITLES: Record<string, string> = {
  visa: "Visa fees",
  flights: "Flight tickets",
  hotels: "Hotel stay",
  shopping: "Shopping haul",
  bills: "Dinner bill",
  buses: "Bus tickets",
  trains: "Train tickets",
  taj: "Taj Mahal tickets",
  food: "Dinner with friends",
  hospital: "Hospital bill",
  cars: "Car rental",
  movies: "Movie night",
  stays: "Stay booking",
  forex: "Forex exchange",
  cabs: "Cab ride",
};

const FRIENDS = ["AK", "RS", "MP", "ZN"] as const;
const FRIEND_TONES = ["#FFD7C2", "#CDEFFA", "#FFE6A8", "#D9F2DF"] as const;

function inr(value: number) {
  return "₹" + Math.round(value).toLocaleString("en-IN");
}

/* ── Small line icons ─────────────────────────────────────────────── */

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function HomePage() {
  const [splits, setSplits] = useState<Split[]>(INITIAL_SPLITS);
  const [owed, setOwed] = useState(INITIAL_OWED);
  const [sheetCard, setSheetCard] = useState<CategoryCard | null>(null);
  const [splitTitle, setSplitTitle] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const cardsRef = useRef<HTMLElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const openSheet = useCallback((card: CategoryCard) => {
    setSheetCard(card);
    setSplitTitle(DEFAULT_TITLES[card.key] ?? card.label);
    setSplitAmount("");
  }, []);

  const closeSheet = useCallback(() => setSheetCard(null), []);

  // Lock page scroll + close the sheet on Escape while it is open.
  useEffect(() => {
    if (!sheetCard) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetCard(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sheetCard]);

  const scrollToCards = useCallback(() => {
    cardsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleAddSplit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!sheetCard) return;

      const value = Math.round(Number(splitAmount));
      if (!Number.isFinite(value) || value <= 0) return;

      const delta = Math.round((value * 3) / 4);
      const title =
        splitTitle.trim() || DEFAULT_TITLES[sheetCard.key] || sheetCard.label;

      setSplits((previous) => [
        {
          id: Date.now(),
          title,
          categoryKey: sheetCard.key,
          amount: value,
          meta: "You paid · split with 3 friends",
          delta,
        },
        ...previous,
      ]);
      setOwed((previous) => previous + delta);
      setSheetCard(null);
      showToast(`Split added — ${inr(delta)} comes back to you`);
    },
    [sheetCard, splitAmount, splitTitle, showToast],
  );

  const parsedAmount = Number(splitAmount);
  const previewDelta =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? Math.round((parsedAmount * 3) / 4)
      : 0;

  const SheetArt = sheetCard?.Art;

  return (
    <MotionConfig reducedMotion="user">
      <div className="home-screen">
        <div className="home-ambient" aria-hidden="true">
          <span className="home-orb home-orb--one" />
          <span className="home-orb home-orb--two" />
        </div>

        <div className="home-inner">
          <header className="home-header">
            <span className="wordmark home-brand">evenly</span>
            <div className="home-header-actions">
              <InstallAppButton />
              <span className="home-avatar" aria-hidden="true">
                AK
              </span>
            </div>
          </header>

          <main className="home-main">
            <motion.section
              className="home-hero"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE_OUT }}
            >
              <span className="home-eyebrow">
                <span className="home-eyebrow-dot" aria-hidden="true" />
                Goa long weekend · 12–15 Dec
              </span>
              <h1 className="home-greeting">
                Good evening, <span>Ayesha.</span>
              </h1>
              <p className="home-sub">
                Dinner, trips, bills — all settled up with friends.
              </p>
            </motion.section>

            <motion.section
              className="home-balance"
              aria-label="Total owed to you"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 160,
                damping: 22,
                delay: 0.08,
              }}
            >
              <span
                className="home-balance-ring home-balance-ring--one"
                aria-hidden="true"
              />
              <span
                className="home-balance-ring home-balance-ring--two"
                aria-hidden="true"
              />

              <div className="home-balance-top">
                <span className="home-balance-label">
                  You&apos;re owed in total
                </span>
                <span className="home-balance-trend">+₹1,000 this month</span>
              </div>

              <div className="home-balance-amount">{inr(owed)}</div>

              <div className="home-balance-foot">
                <div className="home-avatar-stack" aria-hidden="true">
                  {FRIENDS.map((initials, index) => (
                    <span
                      key={initials}
                      style={{ background: FRIEND_TONES[index] }}
                    >
                      {initials}
                    </span>
                  ))}
                </div>
                <span>Across 3 groups · 4 friends</span>
              </div>

              <div className="home-balance-actions">
                <button
                  type="button"
                  className="home-pill home-pill--solid"
                  onClick={() => showToast("Settle up is coming soon")}
                >
                  Settle up
                </button>
                <button
                  type="button"
                  className="home-pill home-pill--ghost"
                  onClick={scrollToCards}
                >
                  Add a split
                </button>
              </div>
            </motion.section>

            <section
              className="home-section home-section--cards"
              ref={cardsRef}
              aria-labelledby="home-cards-title"
            >
              <div className="home-section-head">
                <h2 id="home-cards-title" className="home-section-title">
                  Split anything
                </h2>
                <span className="home-section-hint">
                  Tap a card to split it
                </span>
              </div>

              <div className="home-cards">
                {SHOWCASE_CARDS.map(({ key, label, Art, tint }, index) => (
                  <motion.button
                    key={key}
                    type="button"
                    className="home-card"
                    onClick={() => openSheet(CARD_BY_KEY[key])}
                    initial={{ opacity: 0, y: 24, rotate: -2.5 }}
                    animate={{ opacity: 1, y: 0, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 190,
                      damping: 22,
                      delay: 0.16 + index * 0.035,
                    }}
                    whileTap={{ scale: 0.94 }}
                    style={{ "--tint": tint } as React.CSSProperties}
                  >
                    <span className="home-card-art" style={{ background: tint }}>
                      <Art />
                    </span>
                    <span className="home-card-label">{label}</span>
                    <span className="home-card-plus" aria-hidden="true">
                      +
                    </span>
                  </motion.button>
                ))}
              </div>
            </section>

            <section
              className="home-section"
              aria-labelledby="home-recent-title"
            >
              <div className="home-section-head">
                <h2 id="home-recent-title" className="home-section-title">
                  Recent splits
                </h2>
                <span className="home-section-hint">
                  {splits.length} this trip
                </span>
              </div>

              <div className="home-list">
                <AnimatePresence initial={false}>
                  {splits.map((item) => {
                    const card =
                      CARD_BY_KEY[item.categoryKey] ?? CARD_BY_KEY.bills;
                    const Art = card.Art;
                    const positive = item.delta >= 0;

                    return (
                      <motion.article
                        key={item.id}
                        className="home-split"
                        layout
                        initial={{ opacity: 0, y: -16, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 26,
                        }}
                      >
                        <span
                          className="home-split-art"
                          style={{ background: card.tint }}
                        >
                          <Art />
                        </span>
                        <div className="home-split-info">
                          <h3 className="home-split-title">{item.title}</h3>
                          <p className="home-split-meta">{item.meta}</p>
                        </div>
                        <div
                          className={`home-split-delta ${
                            positive ? "is-pos" : "is-neg"
                          }`}
                        >
                          <span className="home-split-amount">
                            {positive ? "+" : "−"}
                            {inr(Math.abs(item.delta))}
                          </span>
                          <span className="home-split-note">
                            {positive ? "you get back" : "you owe"}
                          </span>
                        </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>
          </main>
        </div>

        <nav className="home-nav" aria-label="Primary">
          <button
            type="button"
            className="home-nav-item is-active"
            aria-current="page"
            onClick={() =>
              window.scrollTo({ top: 0, behavior: "smooth" })
            }
          >
            <Icon>
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
              <path d="M10 20v-6h4v6" />
            </Icon>
            <span>Home</span>
          </button>

          <button
            type="button"
            className="home-nav-item"
            onClick={() => showToast("Trips are coming soon")}
          >
            <Icon>
              <path d="M3 19h18" />
              <path d="M5 19V8l7-5 7 5v11" />
              <path d="M9 19v-5h6v5" />
            </Icon>
            <span>Trips</span>
          </button>

          <button
            type="button"
            className="home-nav-fab"
            onClick={() => openSheet(CARD_BY_KEY.bills)}
            aria-label="Add a split"
          >
            <PlusIcon />
          </button>

          <button
            type="button"
            className="home-nav-item"
            onClick={() => showToast("Activity is coming soon")}
          >
            <Icon>
              <path d="M4 19V5" />
              <path d="M4 19h16" />
              <path d="m7 15 4-4 3 3 5-6" />
            </Icon>
            <span>Activity</span>
          </button>

          <button
            type="button"
            className="home-nav-item"
            onClick={() => showToast("Profile is coming soon")}
          >
            <Icon>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            </Icon>
            <span>Profile</span>
          </button>
        </nav>

        <AnimatePresence>
          {toast && (
            <motion.div
              className="home-toast"
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {sheetCard && SheetArt && (
            <motion.div
              className="home-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => {
                if (event.target === event.currentTarget) closeSheet();
              }}
            >
              <motion.div
                className="home-sheet"
                role="dialog"
                aria-modal="true"
                aria-labelledby="split-sheet-title"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
              >
                <span className="home-sheet-grip" aria-hidden="true" />

                <div className="home-sheet-head">
                  <span
                    className="home-sheet-art"
                    style={{ background: sheetCard.tint }}
                  >
                    <SheetArt />
                  </span>
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">
                      New split · {sheetCard.label}
                    </span>
                    <h2 id="split-sheet-title" className="home-sheet-title">
                      Split it equally
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="home-sheet-close"
                    onClick={closeSheet}
                    aria-label="Close new split"
                  >
                    <CloseIcon />
                  </button>
                </div>

                <form className="home-sheet-form" onSubmit={handleAddSplit}>
                  <label className="home-field">
                    <span>What was it for?</span>
                    <input
                      type="text"
                      value={splitTitle}
                      onChange={(event) => setSplitTitle(event.target.value)}
                      placeholder="e.g. Taj Mahal tickets"
                      maxLength={40}
                      required
                    />
                  </label>

                  <label className="home-field">
                    <span>Amount you paid</span>
                    <div className="home-amount-wrap">
                      <span className="home-amount-prefix" aria-hidden="true">
                        ₹
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        step="1"
                        value={splitAmount}
                        onChange={(event) => setSplitAmount(event.target.value)}
                        placeholder="0"
                        required
                      />
                    </div>
                  </label>

                  <div className="home-sheet-preview">
                    <span>Split equally with you + 3 friends</span>
                    <strong>
                      {previewDelta > 0
                        ? `${inr(previewDelta)} comes back to you`
                        : "Each friend pays an equal share"}
                    </strong>
                  </div>

                  <button
                    type="submit"
                    className="home-sheet-submit"
                    disabled={!(parsedAmount > 0)}
                  >
                    Add split
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
