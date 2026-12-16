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
  splitmoney: "Split money",
  flights: "Flight tickets",
  hotels: "Hotel stay",
  shopping: "Shopping haul",
  bills: "Dinner bill",
  buses: "Bus tickets",
  trains: "Train tickets",
  taj: "Taj Mahal tickets",
  touristspot: "Tourist spot",
  food: "Dinner with friends",
  hospital: "Hospital bill",
  cars: "Car rental",
  movies: "Movie night",
  stays: "Stay booking",
  forex: "Forex exchange",
  cabs: "Cab ride",
};

const PEOPLE: { name: string; initials: string }[] = [
  { name: "Ayesha", initials: "A" },
  { name: "Rohan", initials: "R" },
  { name: "Priya", initials: "P" },
  { name: "Vikram", initials: "V" },
];

// Bills and recharge categories
const BILLS_CATEGORIES = {
  recharge: {
    title: "Recharge",
    items: [
      "Mobile recharge",
      "DTH / cable TV",
      "FASTag recharge",
      "NCMC recharge",
      "EV charge",
    ],
  },
  electricity: {
    title: "Electricity",
    items: [
      "Broadband / Landline",
      "Postpaid mobile",
      "Water",
      "Piped gas",
      "Education",
      "Gas cylinder booking",
      "Prepaid utilities",
    ],
  },
  finTax: {
    title: "Finance & tax",
    items: [
      "LIC / insurance",
      "Local EMI",
      "Credit card",
      "Gold locker",
      "Municipal tax services",
      "NPS",
      "Traffic challan",
    ],
  },
  more: {
    title: "More",
    items: [
      "Subscription",
      "Housing society",
      "Donation",
      "Clubs And association",
      "Gift cards",
      "Rental",
      "Fleet card recharge",
    ],
  },
  regularPayments: {
    title: "Set up regular payments",
    items: [
      "Rent",
      "Maintenance",
      "Newspaper",
      "Grocery / Milk",
      "Domestic health",
      "Family",
      "Fees / Salary",
      "Services",
      "Miscellaneous",
    ],
  },
};
;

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

function ScanIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7V5a1 1 0 0 1 1-1h2" />
      <path d="M17 4h2a1 1 0 0 1 1 1v2" />
      <path d="M20 17v2a1 1 0 0 1-1 1h-2" />
      <path d="M7 20H5a1 1 0 0 1-1-1v-2" />
      <path d="M7 12h10" />
    </svg>
  );
}

/* ── Page ─────────────────────────────────────────────────────────── */

// Derive the display name and initials from stored values or the login email
function deriveProfile() {
  if (typeof window === "undefined") {
    return { displayName: "Ayesha", initials: "AK" };
  }
  const storedName = localStorage.getItem("evenly-name");
  const email = localStorage.getItem("evenly-email");
  if (storedName) {
    return { displayName: storedName.split(" ")[0], initials: localStorage.getItem("evenly-initials") ?? deriveInitialsFromEmail(email) };
  }
  if (email) {
    const localPart = email.split("@")[0].replace(/[._-]/g, " ");
    const words = localPart.split(" ").filter(Boolean);
    return { displayName: words[0] ?? "Ayesha", initials: deriveInitialsFromEmail(email) };
  }
  return { displayName: "Ayesha", initials: "AK" };
}

function deriveInitialsFromEmail(email: string | null): string {
  if (!email) return "AK";
  const localPart = email.split("@")[0].replace(/[._-]/g, " ");
  return localPart.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "AK";
}

export default function HomePage() {
  const { displayName, initials: defaultInitials } = deriveProfile();
  const [initials, setInitials] = useState(defaultInitials);

  const [splits, setSplits] = useState<Split[]>(INITIAL_SPLITS);
  const [sheetCard, setSheetCard] = useState<CategoryCard | null>(null);
  const [splitTitle, setSplitTitle] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [fabOpen, setFabOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "scanning" | "done" | "error">("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "split" | "transaction">("home");
  const [query, setQuery] = useState("");
  const [sendMoneyOpen, setSendMoneyOpen] = useState(false);
  const [sendMoneyPerson, setSendMoneyPerson] = useState<{ name: string } | null>(null);
  const [sendMoneyAmount, setSendMoneyAmount] = useState(0);
  const [payeeService, setPayeeService] = useState<string | null>(null);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanOpenRef = useRef(false);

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

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const openSheet = useCallback((card: CategoryCard) => {
    setSheetCard(card);
    setSplitTitle(DEFAULT_TITLES[card.key] ?? card.label);
    setSplitAmount("");
    setFabOpen(false);
  }, []);

  const closeSheet = useCallback(() => setSheetCard(null), []);

  const closeSendMoney = useCallback(() => {
    setSendMoneyOpen(false);
    setSendMoneyPerson(null);
    setSendMoneyAmount(0);
  }, []);

  const openPayeePicker = useCallback((service: string) => {
    setPayeeService(service);
  }, []);

  const closePayeePicker = useCallback(() => setPayeeService(null), []);

  const openScanner = useCallback(async () => {
    setFabOpen(false);
    setScanOpen(true);
    scanOpenRef.current = true;
    setScanStatus("idle");
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (!scanOpenRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setScanStatus("scanning");
    } catch {
      if (!scanOpenRef.current) return;
      setCameraError("Camera not available. You can still enter the amount manually.");
      setScanStatus("error");
    }
  }, []);

  const closeScanner = useCallback(() => {
    scanOpenRef.current = false;
    stopCamera();
    setScanOpen(false);
    setScanStatus("idle");
    setCameraError(null);
  }, [stopCamera]);

  const handleScanCapture = useCallback(() => {
    const hadCamera = scanStatus === "scanning";
    setScanStatus("done");
    stopCamera();
    setScanOpen(false);
    openSheet(CARD_BY_KEY.bills);
    setSplitTitle(hadCamera ? "Scanned bill" : "Scanned bill");
    showToast(
      hadCamera
        ? "Bill scanned — enter the amount to split"
        : "Enter the bill amount to split",
    );
  }, [openSheet, showToast, stopCamera, scanStatus]);

  useEffect(() => {
    if (scanOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => undefined);
    }
  }, [scanOpen]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  // Lock page scroll + close overlays on Escape.
  useEffect(() => {
    if (!sheetCard && !scanOpen && !fabOpen && !payeeService) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFabOpen(false);
        if (scanOpen) closeScanner();
        else if (payeeService) closePayeePicker();
        else if (sheetCard) setSheetCard(null);
      }
    };
    const previousOverflow = document.body.style.overflow;
    if (sheetCard || scanOpen || payeeService) document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sheetCard, scanOpen, fabOpen, closeScanner, payeeService, closePayeePicker]);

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

  const totalOwed = splits.reduce((sum, item) => sum + (item.delta > 0 ? item.delta : 0), 0);
  const totalOwedCount = splits.filter((item) => item.delta > 0).length;
  const normalizedQuery = query.trim().toLowerCase();
  const searchCards = normalizedQuery
    ? SHOWCASE_CARDS.filter(({ label, key }) => {
        const haystack = `${label} ${key}`.toLowerCase().replace(/\s+/g, "");
        return (
          label.toLowerCase().includes(normalizedQuery) ||
          haystack.includes(normalizedQuery.replace(/\s+/g, ""))
        );
      })
    : [];
  const searchSplits = normalizedQuery
    ? splits.filter((item) => {
        const label = CARD_BY_KEY[item.categoryKey]?.label ?? "";
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          label.toLowerCase().includes(normalizedQuery)
        );
      })
    : [];
  const renderSplitRow = (item: Split) => {
    const card = CARD_BY_KEY[item.categoryKey] ?? CARD_BY_KEY.bills;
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
        transition={{ type: "spring", stiffness: 260, damping: 26 }}
      >
        <span className="home-split-art" style={{ background: card.tint }}>
          <Art />
        </span>
        <div className="home-split-info">
          <h3 className="home-split-title">{item.title}</h3>
          <p className="home-split-meta">{item.meta}</p>
        </div>
        <div className={`home-split-delta ${positive ? "is-pos" : "is-neg"}`}>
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
  };
  const SheetArt = sheetCard?.Art;

  return (
    <MotionConfig reducedMotion="user">
      <div className="home-screen">
        <div className="home-ambient" aria-hidden="true">
          <span className="home-orb home-orb--one" />
          <span className="home-orb home-orb--two" />
        </div>

        <motion.div
          className="home-airplane"
          style={{
            position: "absolute",
            bottom: 0,
            left: "50%",
            transform: "translateX(-50%)",
            width: 40,
            height: 24,
            fontSize: 24,
            zIndex: 0,
          }}
          animate={{ bottom: "20px" }}
          transition={{ type: "spring", duration: 1 }}
        >
          ✈️
        </motion.div>

        <div className="home-inner">
          <header className="home-header">
            <div className="home-hero">
              <span className="home-eyebrow">
                <span className="home-eyebrow-dot" aria-hidden="true" />
                Goa long weekend · 12–15 Dec
              </span>
              <h1 className="home-greeting">
                Good evening, <span>{displayName}.</span>
              </h1>
              <p className="home-sub">
                Dinner, trips, bills — all settled up with friends.
              </p>
            </div>
            <form
              className="home-search"
              role="search"
              onSubmit={(event) => event.preventDefault()}
            >
              <span className="home-search-icon" aria-hidden="true">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.2-3.2" />
                </svg>
              </span>
              <input
                type="search"
                className="home-search-input"
                placeholder="Search trips, stays, splits…"
                aria-label="Search categories and splits"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveTab("home");
                }}
              />
              {query && (
                <button
                  type="button"
                  className="home-search-clear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <CloseIcon />
                </button>
              )}
            </form>
          </header>
          {/* Contact permission access */}
          <div className="home-contact-permission" style={{textAlign: "center", margin: "16px 0", color: "#6f6359"}}>
            <button
              className="home-permission-btn"
              style={{
                appearance: 'none',
                border: 'none',
                background: 'rgba(255, 255, 255, 0.88)',
                borderRadius: 16,
                padding: '10px 24px',
                fontFamily: 'inherit',
                fontSize: 13,
                fontWeight: 500,
                color: '#0b1444',
                cursor: 'pointer',
                boxShadow: '0 4px 12px -4px rgba(11, 20, 68, 0.4)',
                transition: 'background 0.18s ease',
              }}
              onClick={() => {
                if (navigator.permissions) {
                  navigator.permissions.query({name: 'contacts' as any}).then((result) => {
                    if (result.state === 'granted') {
                      showToast('Contacts access granted');
                    } else if (result.state === 'denied') {
                      showToast('Contacts access denied. Please enable in settings.');
                    } else {
                      showToast('Checking contacts permission...');
                    }
                  });
                } else {
                  showToast('Permission API not supported');
                }
              }}
            >
              Access Contacts
            </button>
          </div>
          
          <main className="home-main">
            {normalizedQuery ? (
              <section
                key="search-results"
                className="home-section home-section--search"
                aria-labelledby="home-search-title"
              >
                <div className="home-section-head">
                  <h2 id="home-search-title" className="home-section-title">
                    Search results
                  </h2>
                  <span className="home-section-hint">
                    {searchCards.length + searchSplits.length} found
                  </span>
                </div>

                {searchCards.length > 0 && (
                  <div className="home-cards home-cards--wrap">
                    {searchCards.map(({ key, label, Art, tint }, index) => (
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
                          delay: 0 + index * 0.03,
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
                )}

                {searchSplits.length > 0 && (
                  <div className="home-list">
                    <AnimatePresence initial={false}>
                      {searchSplits.map(renderSplitRow)}
                    </AnimatePresence>
                  </div>
                )}

                {searchCards.length === 0 && searchSplits.length === 0 && (
                  <p className="home-search-empty">
                    No matches for “{query.trim()}”. Try a category like food or
                    hotels.
                  </p>
                )}
              </section>
            ) : activeTab === "home" ? (
              <motion.div
                key="home-tab"
                className="home-tab"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              >
                {/* Send money */}
                <section className="home-section">
                  <button
                    type="button"
                    className="home-send-money-cta"
                    onClick={() => setSendMoneyOpen(true)}
                  >
                    <span className="home-send-money-cta-icon" aria-hidden="true">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M22 2 11 13" />
                        <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
                      </svg>
                    </span>
                    <span className="home-send-money-cta-text">
                      <strong>Send money</strong>
                      <small>Pay a friend or contact</small>
                    </span>
                  </button>
                </section>

                {/* Contacts */}
                <section className="home-section" aria-labelledby="home-people-title">
                  <div className="home-section-head">
                    <h2 id="home-people-title" className="home-section-title">
                      People you can pay
                    </h2>
                    <span className="home-section-hint">
                      {PEOPLE.length} contacts
                    </span>
                  </div>
                  <div className="home-people">
                    {PEOPLE.map((person) => (
                      <button
                        key={person.name}
                        type="button"
                        className="home-person"
                        onClick={() => {
                          setSendMoneyPerson(person);
                          setSendMoneyOpen(true);
                        }}
                      >
                        <span className="home-person-avatar" aria-hidden="true">
                          {person.initials}
                        </span>
                        <span className="home-person-name">{person.name}</span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* Bills & recharge categories */}
                {Object.entries(BILLS_CATEGORIES).map(([key, category]) => (
                  <section
                    key={key}
                    className="home-section"
                    aria-labelledby={`home-${key}-title`}
                  >
                    <div className="home-section-head">
                      <h2 id={`home-${key}-title`} className="home-section-title">
                        {category.title}
                      </h2>
                    </div>
                    <div className="home-bills">
                      {category.items.map((item) => (
                        <button
                          key={item}
                          type="button"
                          className="home-bill"
                          onClick={() => openPayeePicker(item)}
                        >
                          <span className="home-bill-label">{item}</span>
                          <span className="home-bill-arrow" aria-hidden="true">
                            →
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </motion.div>
            ) : activeTab === "split" ? (
              <motion.div
                key="split-tab"
                className="home-tab"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              >
                <section className="home-balance-card" aria-label="You’re owed in total">
                  <p className="home-balance-label">You’re owed in total</p>
                  <p className="home-balance-amount">{inr(totalOwed)}</p>
                  <p className="home-balance-note">
                    From {totalOwedCount} of {splits.length} splits this trip
                  </p>
                </section>

                <section
                  className="home-section home-section--cards"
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
                          delay: 0.08 + index * 0.03,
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
                      {splits.map(renderSplitRow)}
                    </AnimatePresence>
                  </div>
                </section>
              </motion.div>
            ) : (
              <motion.div
                key="transaction-tab"
                className="home-tab"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              >
                <section
                  className="home-section"
                  aria-labelledby="home-tx-title"
                >
                  <div className="home-section-head">
                    <h2 id="home-tx-title" className="home-section-title">
                      Transactions
                    </h2>
                    <span className="home-section-hint">
                      {splits.length} this trip
                    </span>
                  </div>

                  <div className="home-list">
                    <AnimatePresence initial={false}>
                      {splits.map(renderSplitRow)}
                    </AnimatePresence>
                  </div>
                </section>
              </motion.div>
            )}
          </main>
        </div>

        <nav className="home-nav" aria-label="Primary">
          <button
            type="button"
            className={`home-nav-item${activeTab === "home" ? " is-active" : ""}`}
            aria-current={activeTab === "home" ? "page" : undefined}
            onClick={() => {
              setActiveTab("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon>
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
              <path d="M10 20v-6h4v6" />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2-4-2"/></svg>
            </Icon>
            <span>Home</span>
          </button>

          <button
            type="button"
            className={`home-nav-item${activeTab === "split" ? " is-active" : ""}`}
            aria-current={activeTab === "split" ? "page" : undefined}
            onClick={() => {
              setActiveTab("split");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon>
              <path d="M12 2v20" />
              <path d="M16 6c0-1.7-1.8-3-4-3S8 4.3 8 6s1.8 2.6 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3" />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15 8 12 14 9 8"/><circle cx="12" cy="12" r="10"/></svg>
            </Icon>
            <span>Split money</span>
          </button>

          <div className="home-nav-fab-wrap">
            <AnimatePresence>
              {fabOpen && (
                <motion.div
                  className="home-fab-menu"
                  role="menu"
                  aria-label="Add options"
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.94 }}
                  transition={{ type: "spring", stiffness: 340, damping: 26 }}
                >
                  <button
                    type="button"
                    className="home-fab-menu-item"
                    role="menuitem"
                    onClick={() => openSheet(CARD_BY_KEY.bills)}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <PlusIcon />
                    </span>
                    <span>
                      <strong>Add split</strong>
                      <small>Enter a bill manually</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="home-fab-menu-item"
                    role="menuitem"
                    onClick={openScanner}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <ScanIcon />
                    </span>
                    <span>
                      <strong>Scan bill</strong>
                      <small>Use camera to scan</small>
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              className={`home-nav-fab${fabOpen ? " is-open" : ""}`}
              onClick={() => setFabOpen((v) => !v)}
              aria-label="Add a split"
              aria-expanded={fabOpen}
              aria-haspopup="menu"
            >
              <PlusIcon />
            </button>
          </div>

          <button
            type="button"
            className={`home-nav-item${activeTab === "transaction" ? " is-active" : ""}`}
            aria-current={activeTab === "transaction" ? "page" : undefined}
            onClick={() => {
              setActiveTab("transaction");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon>
              <path d="M4 19V5" />
              <path d="M4 19h16" />
              <path d="m7 15 4-4 3 3 5-6" />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17"/><rect x="3" y="3" width="7" height="7"/><path d="M12 3v8"/></svg>
            </Icon>
            <span>Transaction</span>
          </button>

          <button
            type="button"
            className="home-nav-item"
            onClick={() => window.location.href = "/profile"}
          >
            <Icon>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            </Icon>
            <span>Profile</span>
          </button>
        </nav>

        <AnimatePresence>
          {fabOpen && !sheetCard && !scanOpen && (
            <motion.button
              type="button"
              className="home-fab-scrim"
              aria-label="Close menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFabOpen(false)}
            />
          )}
        </AnimatePresence>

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
          {scanOpen && (
            <motion.div
              className="home-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => {
                if (event.target === event.currentTarget) closeScanner();
              }}
            >
              <motion.div
                className="home-sheet home-sheet--scan"
                role="dialog"
                aria-modal="true"
                aria-labelledby="scan-sheet-title"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
              >
                <span className="home-sheet-grip" aria-hidden="true" />
                <div className="home-sheet-head">
                  <span className="home-sheet-art home-sheet-art--scan" aria-hidden="true">
                    <ScanIcon />
                  </span>
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">Scanner</span>
                    <h2 id="scan-sheet-title" className="home-sheet-title">
                      Scan a bill
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="home-sheet-close"
                    onClick={closeScanner}
                    aria-label="Close scanner"
                  >
                    <CloseIcon />
                  </button>
                </div>

                <div className="home-scan-viewport">
                  <video ref={videoRef} className="home-scan-video" playsInline muted autoPlay />
                  <div className="home-scan-frame" aria-hidden="true">
                    <span className="home-scan-corner tl" />
                    <span className="home-scan-corner tr" />
                    <span className="home-scan-corner bl" />
                    <span className="home-scan-corner br" />
                    <span className="home-scan-line" />
                  </div>
                  {cameraError && <p className="home-scan-error">{cameraError}</p>}
                </div>

                <p className="home-scan-hint">
                  {scanStatus === "scanning"
                    ? "Align the bill inside the frame, then capture."
                    : cameraError
                      ? "Camera access is blocked or unavailable."
                      : "Starting camera…"}
                </p>

                <div className="home-scan-actions">
                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={handleScanCapture}
                  >
                    {scanStatus === "scanning" ? "Capture & split" : "Enter manually"}
                  </button>
                  <button
                    type="button"
                    className="home-scan-secondary"
                    onClick={() => {
                      closeScanner();
                      openSheet(CARD_BY_KEY.bills);
                    }}
                  >
                    Skip scan, add manually
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {sendMoneyOpen && (
            <motion.div
              className="home-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => {
                if (event.target === event.currentTarget) closeSendMoney();
              }}
            >
              <motion.div
                className="home-sheet"
                role="dialog"
                aria-modal="true"
                aria-labelledby="send-money-sheet-title"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
              >
                <span className="home-sheet-grip" aria-hidden="true" />

                <div className="home-sheet-head">
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">Send money</span>
                    <h2 id="send-money-sheet-title" className="home-sheet-title">
                      Send to a person
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="home-sheet-close"
                    onClick={closeSendMoney}
                    aria-label="Close send money"
                  >
                    <CloseIcon />
                  </button>
                </div>

                <form
                  className="home-sheet-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (sendMoneyPerson && sendMoneyAmount > 0) {
                      const value = Math.round(sendMoneyAmount);
                      setSplits((previous) => [
                        {
                          id: Date.now(),
                          title: `Sent money to ${sendMoneyPerson.name}`,
                          categoryKey: "visa",
                          amount: value,
                          meta: "You paid a transfer",
                          delta: Math.round((value * 3) / 4),
                        },
                        ...previous,
                      ]);
                      showToast(`Sent ₹${value.toLocaleString("en-IN")} to ${sendMoneyPerson.name}`);
                    }
                    closeSendMoney();
                  }}
                >
                  <label className="home-field">
                    <span>Send to</span>
                    <select
                      value={sendMoneyPerson?.name ?? ""}
                      onChange={(event) => {
                        const person = PEOPLE.find((p) => p.name === event.target.value);
                        setSendMoneyPerson(person ?? null);
                      }}
                      required
                    >
                      <option value="">Choose a person</option>
                      {PEOPLE.map((person) => (
                        <option key={person.name} value={person.name}>
                          {person.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="home-field">
                    <span>Amount</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="1"
                      step="1"
                      value={sendMoneyAmount > 0 ? String(sendMoneyAmount) : ""}
                      onChange={(event) => setSendMoneyAmount(Math.round(Number(event.target.value)) || 0)}
                      placeholder="0"
                      required
                    />
                  </label>

                  <div className="home-sheet-preview">
                    <span>Transfers are split equally with you + 3 friends</span>
                  </div>

                  <button type="submit" className="home-sheet-submit">
                    Send money
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {payeeService && (
            <motion.div
              className="home-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(event) => {
                if (event.target === event.currentTarget) closePayeePicker();
              }}
            >
              <motion.div
                className="home-sheet"
                role="dialog"
                aria-modal="true"
                aria-labelledby="payee-sheet-title"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
              >
                <span className="home-sheet-grip" aria-hidden="true" />

                <div className="home-sheet-head">
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">Select payee</span>
                    <h2 id="payee-sheet-title" className="home-sheet-title">
                      {payeeService}
                    </h2>
                  </div>
                  <button
                    type="button"
                    className="home-sheet-close"
                    onClick={closePayeePicker}
                    aria-label="Close payee picker"
                  >
                    <CloseIcon />
                  </button>
                </div>

                <p className="home-payee-hint">
                  Choose a contact to pay for {payeeService.toLowerCase()}.
                </p>

                <div className="home-payee-list">
                  {PEOPLE.map((person) => (
                    <button
                      key={person.name}
                      type="button"
                      className="home-payee"
                      onClick={() => {
                        showToast(`Selected ${person.name} for ${payeeService}`);
                        closePayeePicker();
                      }}
                    >
                      <span className="home-person-avatar" aria-hidden="true">
                        {person.initials}
                      </span>
                      <span className="home-payee-name">{person.name}</span>
                      <span className="home-payee-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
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
