"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import SearchMicButton from "~/components/home/SearchMicButton";
import ScanSplitFlow from "~/components/split/ScanSplitFlow";
import VoiceExpenseFlow from "~/components/split/VoiceExpenseFlow";
import {
  CARD_BY_KEY,
  SHOWCASE_CARDS,
  type CategoryCard,
} from "~/components/onboarding/cards";
import { parseVcard } from "~/lib/device-contacts";
import {
  usePayContacts,
  type PayContact,
} from "~/lib/use-pay-contacts";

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
    return { displayName: "You", initials: "Y" };
  }
  const storedName = localStorage.getItem("evenly-name");
  const email = localStorage.getItem("evenly-email");
  if (storedName) {
    return { displayName: storedName.split(" ")[0], initials: localStorage.getItem("evenly-initials") ?? deriveInitialsFromEmail(email) };
  }
  if (email) {
    const localPart = email.split("@")[0].replace(/[._-]/g, " ");
    const words = localPart.split(" ").filter(Boolean);
    return { displayName: words[0] ?? "You", initials: deriveInitialsFromEmail(email) };
  }
  return { displayName: "You", initials: "Y" };
}

function deriveInitialsFromEmail(email: string | null): string {
  if (!email) return "Y";
  const localPart = email.split("@")[0].replace(/[._-]/g, " ");
  return localPart.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "Y";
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
  const [sendMoneyPerson, setSendMoneyPerson] = useState<PayContact | null>(null);
  const [sendMoneyAmount, setSendMoneyAmount] = useState(0);
  const [sendMoneyNotice, setSendMoneyNotice] = useState<string | null>(null);
  const [payeeService, setPayeeService] = useState<string | null>(null);
  const [splitFlowOpen, setSplitFlowOpen] = useState(false);
  const [voiceFlowOpen, setVoiceFlowOpen] = useState(false);
  const [greetingName, setGreetingName] = useState("");

  // Transaction history filter state
  const [txMonth, setTxMonth] = useState<string | null>(null); // "YYYY-MM"
  const [txCategory, setTxCategory] = useState<string | null>(null); // "sent","received","recharge","merchant"
  const [txInstrument, setTxInstrument] = useState<string | null>(null); // "upi","bank","externalupi"
  const [txStatus, setTxStatus] = useState<string | null>(null); // "successful","failed"
  const [txPaymentType, setTxPaymentType] = useState<string | null>(null); // "ipo","externalautopay"

  const {
    contacts,
    status: contactsStatus,
    syncing: contactsSyncing,
    message: contactsMessage,
    error: contactsError,
    canUsePicker: canUseContactPicker,
    syncDevice: syncDeviceContacts,
    importContacts,
  } = usePayContacts();
  const contactFileRef = useRef<HTMLInputElement | null>(null);

  // Read the greeting name on the client (after mount) so the prerendered
  // shell stays stable and never invents a name when none is stored.
  useEffect(() => {
    const timer = setTimeout(() => {
      const { displayName } = deriveProfile();
      setGreetingName(displayName === "You" ? "" : displayName);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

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

  // Transaction history state
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [txData, setTxData] = useState<Array<Record<string, unknown>>>([]);

  const fetchTransactions = useCallback(async () => {
    setTxLoading(true);
    setTxError(null);
    try {
      const response = await fetch("/api/transactions", {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Failed to load transactions");
      const rows: Array<Record<string, unknown>> = payload.data ?? [];
      // Apply filters
      const filtered = rows.filter((tx) => {
        const isDebit = tx.payer_id === "current-user"; // placeholder: will be resolved client-side
        const direction = isDebit ? "sent" : "received";
        const method = tx.method || "ledger";
        const status = tx.status || "recorded";

        // Month filter
        if (txMonth) {
          const created = tx.created_at ? new Date(String(tx.created_at)) : null;
          if (!created) return false;
          const monthKey = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}`;
          if (monthKey !== txMonth) return false;
        }

        // Category filter (sent/received)
        if (txCategory && direction !== txCategory) return false;

        // Instrument filter
        if (txInstrument) {
          const allowed = txInstrument === "upi" ? ["upi"] : txInstrument === "bank" ? ["bank"] : ["externalupi"];
          if (!allowed.includes(method as string)) return false;
        }

        // Status filter
        if (txStatus && status !== txStatus) return false;

        // Payment type filter
        if (txPaymentType) {
          const allowed = txPaymentType === "ipo" ? ["ledger"] : ["upi", "bank"];
          if (!allowed.includes(method as string)) return false;
        }

        return true;
      });
      setTxData(filtered);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load transactions";
      setTxError(message);
      setTxData([]);
      showToast(message);
    } finally {
      setTxLoading(false);
    }
  }, [txMonth, txCategory, txInstrument, txStatus, txPaymentType]);

  // Transaction history fetch ref (initialized on mount via effect)
  const didFetchRef = useRef(false);
  useEffect(() => {
    if (didFetchRef.current === false) {
      didFetchRef.current = true;
      void fetchTransactions();
    }
  }, []);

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
    setSendMoneyNotice(null);
  }, []);

  const openPayeePicker = useCallback((service: string) => {
    setPayeeService(service);
  }, []);

  const closePayeePicker = useCallback(() => setPayeeService(null), []);

  const handleSyncContacts = useCallback(async () => {
    if (canUseContactPicker) {
      await syncDeviceContacts();
      return;
    }
    contactFileRef.current?.click();
  }, [canUseContactPicker, syncDeviceContacts]);

  const handleContactFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      try {
        const parsed = parseVcard(await file.text());
        if (parsed.length === 0) {
          showToast("No phone numbers found in that file.");
          return;
        }
        const saved = await importContacts(parsed);
        if (saved) showToast("Contacts imported.");
      } catch {
        showToast("That file could not be read. Export contacts as .vcf and retry.");
      }
    },
    [importContacts, showToast],
  );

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

  const handleScanSplitCreated = useCallback(
    (summary: {
      id: string;
      title: string;
      amount: number;
      participantCount: number;
      yourShareMinor: number;
    }) => {
      const friends = Math.max(0, summary.participantCount - 1);
      setSplits((previous) => [
        {
          id: Date.now(),
          title: summary.title,
          categoryKey: "bills",
          amount: summary.amount,
          meta: `You paid · split with ${friends} ${
            friends === 1 ? "friend" : "friends"
          }`,
          delta: Math.max(
            0,
            Math.round(summary.amount - summary.yourShareMinor / 100),
          ),
        },
        ...previous,
      ]);
    },
    [],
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
          aria-hidden="true"
          initial={{ y: "12vh", x: "-50%", rotate: -35 }}
          animate={{ y: "-115vh", x: "-50%", rotate: -35 }}
          transition={{ duration: 3.5, ease: "easeInOut" }}
        >
          <span className="home-airplane-emoji">✈️</span>
        </motion.div>

        <div className="home-inner">
          <header className="home-header">
            {activeTab === "home" && (
              <div className="home-hero">
                <button
                  type="button"
                  className="home-eyebrow home-eyebrow--trip"
                  onClick={() => {
                    setActiveTab("split");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  aria-label="Goa long weekend, 12 to 15 December — open Split money"
                >
                  <span className="home-eyebrow-dot" aria-hidden="true" />
                  Goa long weekend · 12–15 Dec
                </button>
                <h1 className="home-greeting">
                  Good evening
                  {greetingName ? (
                    <>
                      , <span>{greetingName}.</span>
                    </>
                  ) : (
                    "."
                  )}
                </h1>
              </div>
            )}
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
              <SearchMicButton
                onTranscript={(text) => {
                  setQuery(text);
                  setActiveTab("home");
                }}
                onError={showToast}
              />
            </form>
          </header>

          {/* Transaction history filter bar */}
          <section className="home-section home-section--filters" style={{ display: activeTab === "home" ? "block" : "none" }}>
            <div className="home-filter-bar">
              <button
                type="button"
                className="home-filter-back"
                onClick={() => setActiveTab("home")}
                aria-label="Go back to home"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
                <span>Go back</span>
              </button>

              <div className="home-filter-controls">
                <div className="home-filter-row">
                  <label className="home-filter-label">Month</label>
                  <select
                    className="home-filter-select"
                    value={txMonth ?? ""}
                    onChange={(e) => setTxMonth(e.target.value || null)}
                  >
                    <option value="">All months</option>
                    <option value="2024-12">Dec 2024</option>
                    <option value="2024-11">Nov 2024</option>
                    <option value="2024-10">Oct 2024</option>
                    <option value="2024-09">Sep 2024</option>
                  </select>
                </div>

                <div className="home-filter-row">
                  <label className="home-filter-label">Category</label>
                  <div className="home-filter-chips">
                    <button
                      type="button"
                      className={`home-filter-chip ${txCategory === "sent" ? "is-active" : ""}`}
                      onClick={() => setTxCategory("sent")}
                      aria-label="Money sent"
                    >
                      Money sent
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txCategory === "received" ? "is-active" : ""}`}
                      onClick={() => setTxCategory("received")}
                      aria-label="Money received"
                    >
                      Money received
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txCategory === "recharge" ? "is-active" : ""}`}
                      onClick={() => setTxCategory("recharge")}
                      aria-label="Recharge & bill payments"
                    >
                      Recharge & bill
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txCategory === "merchant" ? "is-active" : ""}`}
                      onClick={() => setTxCategory("merchant")}
                      aria-label="Merchant payment"
                    >
                      Merchant
                    </button>
                  </div>
                </div>

                <div className="home-filter-row">
                  <label className="home-filter-label">Instrument</label>
                  <div className="home-filter-chips">
                    <button
                      type="button"
                      className={`home-filter-chip ${txInstrument === "upi" ? "is-active" : ""}`}
                      onClick={() => setTxInstrument("upi")}
                      aria-label="UPI"
                    >
                      UPI
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txInstrument === "bank" ? "is-active" : ""}`}
                      onClick={() => setTxInstrument("bank")}
                      aria-label="Bank account"
                    >
                      Bank account
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txInstrument === "externalupi" ? "is-active" : ""}`}
                      onClick={() => setTxInstrument("externalupi")}
                      aria-label="External UPI ID"
                    >
                      External UPI
                    </button>
                  </div>
                </div>

                <div className="home-filter-row">
                  <label className="home-filter-label">Status</label>
                  <div className="home-filter-chips">
                    <button
                      type="button"
                      className={`home-filter-chip ${txStatus === "successful" ? "is-active" : ""}`}
                      onClick={() => setTxStatus("successful")}
                      aria-label="Successful"
                    >
                      Successful
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txStatus === "failed" ? "is-active" : ""}`}
                      onClick={() => setTxStatus("failed")}
                      aria-label="Failed"
                    >
                      Failed
                    </button>
                  </div>
                </div>

                <div className="home-filter-row">
                  <label className="home-filter-label">Payment type</label>
                  <div className="home-filter-chips">
                    <button
                      type="button"
                      className={`home-filter-chip ${txPaymentType === "ipo" ? "is-active" : ""}`}
                      onClick={() => setTxPaymentType("ipo")}
                      aria-label="IPO"
                    >
                      IPO
                    </button>
                    <button
                      type="button"
                      className={`home-filter-chip ${txPaymentType === "externalautopay" ? "is-active" : ""}`}
                      onClick={() => setTxPaymentType("externalautopay")}
                      aria-label="External autopay"
                    >
                      External autopay
                    </button>
                  </div>
                </div>
              </div>

              <div className="home-filter-actions">
                <button
                  type="button"
                  className="home-filter-clear"
                  onClick={() => {
                    setTxMonth(null);
                    setTxCategory(null);
                    setTxInstrument(null);
                    setTxStatus(null);
                    setTxPaymentType(null);
                  }}
                >
                  Clear all
                </button>
                <button
                  type="button"
                  className="home-filter-apply"
                  onClick={() => void fetchTransactions()}
                >
                  Apply
                </button>
              </div>
            </div>
          </section>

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
                    {contacts.length > 0 && (
                      <span className="home-section-hint">
                        {contacts.length} contact{contacts.length === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>

                  {contacts.length > 0 ? (
                    <div className="home-people">
                      {contacts.map((person) => (
                        <button
                          key={person.key}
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
                  ) : (
                    <p className="home-people-empty">
                      {contactsStatus === "loading"
                        ? "Loading your contacts…"
                        : "No one here yet. Import your phone contacts and the people already on Evenly will appear here."}
                    </p>
                  )}

                  <div className="home-people-actions">
                    <button
                      type="button"
                      className="home-people-sync"
                      onClick={() => void handleSyncContacts()}
                      disabled={contactsSyncing}
                    >
                      {contactsSyncing
                        ? "Importing…"
                        : canUseContactPicker
                          ? "Sync phone contacts"
                          : "Import contacts (.vcf)"}
                    </button>
                    <span className="home-people-note">
                      Only a one-way hash of each number is stored — never the
                      number itself.
                    </span>
                  </div>

                  <input
                    ref={contactFileRef}
                    type="file"
                    accept=".vcf,text/vcard,text/x-vcard"
                    className="home-people-file"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      event.target.value = "";
                      void handleContactFile(file);
                    }}
                  />

                  {contactsMessage && (
                    <p className="home-people-feedback" role="status">
                      {contactsMessage}
                    </p>
                  )}
                  {contactsError && (
                    <p className="home-people-feedback is-error" role="alert">
                      {contactsError}
                    </p>
                  )}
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
                <section className="home-balance-card" aria-label="You're owed in total">
                  <p className="home-balance-label">You&rsquo;d owed in total</p>
                  <p className="home-balance-amount">{inr(totalOwed)}</p>
                  <p className="home-balance-note">
                    From {totalOwedCount} of {splits.length} splits this trip
                  </p>
                </section>

                <button
                  type="button"
                  className="home-scan-cta"
                  onClick={() => setSplitFlowOpen(true)}
                >
                  <span className="home-scan-cta-art" aria-hidden="true">
                    <ScanIcon />
                  </span>
                  <span className="home-scan-cta-copy">
                    <strong>Scan &amp; Split</strong>
                    <small>
                      Photograph a bill — we read the items, tax and tip.
                    </small>
                  </span>
                  <span className="home-scan-cta-arrow" aria-hidden="true">
                    →
                  </span>
                </button>

                <button
                  type="button"
                  className="home-voice-cta"
                  onClick={() => setVoiceFlowOpen(true)}
                >
                  <span className="home-voice-cta-art" aria-hidden="true">
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="9" y="2" width="6" height="12" rx="3" />
                      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
                      <path d="M12 18v3M9 21h6" />
                    </svg>
                  </span>
                  <span className="home-voice-cta-copy">
                    <strong>Add Expense with Voice</strong>
                    <small>
                      Say &ldquo;1,800 on lunch, split with Ayesha and Sara.&rdquo;
                    </small>
                  </span>
                  <span className="home-voice-cta-badge">AI</span>
                </button>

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
                <section className="home-section home-section--tx-history">
                  <div className="home-section-head">
                    <h2 id="home-tx-title" className="home-section-title">
                      Transaction history
                    </h2>
                  </div>

                  {/* Month summary: left = month/year, right = total spent */}
                  <div className="home-tx-summary">
                    <span className="home-tx-group-month">
                      {txMonth ?? "All time"}
                    </span>
                        <span className="home-tx-group-total">
                          Total spent: {inr(
                            txData.reduce(
                              (sum, tx) => sum + ((tx.amount_minor ?? 0) as number),
                              0,
                            )
                          )}
                        </span>
                    <p className="home-tx-group-note">
                      {txData.length} transactions
                    </p>
                  </div>

                  {/* Transaction list or empty state */}
                  {txLoading ? (
                    <p className="home-tx-empty">Loading transactions…</p>
                  ) : txError ? (
                    <p className="home-tx-empty">
                      {txError}. Try adjusting filters.
                    </p>
                  ) : txData.length === 0 ? (
                    <p className="home-tx-empty">
                      No transactions match your filters. Clear all to see all.
                    </p>
                  ) : (
                    <div className="home-tx-list">
                      {txData.map((tx, idx) => {
                        const isDebit = tx.payer_id === "current-user";
                        const direction = isDebit ? "sent" : "received";
                        const amount = (tx.amount_minor ?? 0) as number;
                        const method = tx.method || "ledger";
                        const status = tx.status || "recorded";
                        const created = tx.created_at ? new Date(String(tx.created_at)) : null;
                        const monthKey = created
                          ? `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}`
                          : null;

                        // Determine category label
                        let catLabel = "Transaction";
                        if (txCategory === "sent") catLabel = direction === "sent" ? "Money sent" : "Money received";
                        if (txCategory === "recharge") catLabel = "Recharge & bill";
                        if (txCategory === "merchant") catLabel = "Merchant payment";

                        // Determine instrument label
                        let instLabel = "UPI";
                        if (method === "bank") instLabel = "Bank account";
                        if (method === "externalupi") instLabel = "External UPI";

                        // Determine status label
                        let statusLabel = "Recorded";
                        if (status === "authorized") statusLabel = "Authorized";
                        if (status === "captured") statusLabel = "Captured";
                        if (status === "failed") statusLabel = "Failed";
                        if (status === "refunded") statusLabel = "Refunded";

                        // Determine payment type label
                        let payLabel = "Ledger";
                        if (txPaymentType === "ipo") payLabel = "IPO";
                        if (txPaymentType === "externalautopay") payLabel = "External autopay";

                        return (
                          <div
                            key={idx}
                            className="home-tx-row"
                            onClick={() => void showToast(`View: ${tx.reference || idx}`)}
                            role="button"
                            tabIndex={0}
                          >
                            <span className="home-tx-info">
                              <div className="home-tx-title">
                                {(tx.description ?? "Transaction") as string}
                              </div>
                              <div className="home-tx-meta">
                                {catLabel} • {instLabel} • {statusLabel} • {payLabel}
                              </div>
                            </span>
                            <span className="home-tx-amount">
                              {inr(Math.abs(amount))}
                            </span>
                          </div>
                        );
                      })}
                      {txData.length === 0 && (
                        <p className="home-tx-empty">
                          No transactions match your filters. Clear all to see all.
                        </p>
                      )}
                    </div>
                  )}

                  {/* "All transactions" callout */}
                  {txData.length > 0 && (
                    <p className="home-tx-empty" style={{ marginTop: "12px", textAlign: "center" }}>
                      <strong>All transactions</strong>{" "}({txData.length} showing {txMonth ? `in ${txMonth}` : "all time"})
                    </p>
                  )}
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
                    onClick={() => {
                      setFabOpen(false);
                      setSplitFlowOpen(true);
                    }}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <ScanIcon />
                    </span>
                    <span>
                      <strong>Scan &amp; Split</strong>
                      <small>Scan or upload a bill</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="home-fab-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setFabOpen(false);
                      setVoiceFlowOpen(true);
                    }}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <Icon>
                        <rect x="9" y="2" width="6" height="12" rx="3" />
                        <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
                        <path d="M12 18v3M9 21h6" />
                      </Icon>
                    </span>
                    <span>
                      <strong>Add with voice</strong>
                      <small>Describe the expense out loud</small>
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
                    if (!sendMoneyPerson || sendMoneyAmount <= 0) return;
                    // No UPI/PSP provider is connected yet, so never pretend a
                    // transfer happened. Show the truth and keep the sheet open.
                    setSendMoneyNotice(
                      "Transfers aren't connected yet, so no money was sent. You can settle a shared bill from its expense page once a UPI ID is added.",
                    );
                  }}
                >
                  <label className="home-field">
                    <span>Send to</span>
                    <select
                      value={sendMoneyPerson?.key ?? ""}
                      onChange={(event) => {
                        setSendMoneyNotice(null);
                        const person = contacts.find(
                          (c) => c.key === event.target.value,
                        );
                        setSendMoneyPerson(person ?? null);
                      }}
                      required
                    >
                      <option value="">Choose a person</option>
                      {contacts.map((person) => (
                        <option key={person.key} value={person.key}>
                          {person.name}
                          {person.registered ? "" : " (not on Evenly)"}
                        </option>
                      ))}
                    </select>
                    {contacts.length === 0 && (
                      <span className="home-field-hint">
                        No contacts yet. Close this and sync your phone
                        contacts under “People you can pay”.
                      </span>
                    )}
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
                    <span>
                      Real transfers need a connected UPI provider. Nothing is
                      sent from this screen.
                    </span>
                  </div>

                  {sendMoneyNotice && (
                    <p className="home-sheet-notice" role="status">
                      {sendMoneyNotice}
                    </p>
                  )}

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

                {contacts.length > 0 ? (
                  <div className="home-payee-list">
                    {contacts.map((person) => (
                      <button
                        key={person.key}
                        type="button"
                        className="home-payee"
                        disabled={!person.registered}
                        onClick={() => {
                          showToast(
                            `Selected ${person.name} for ${payeeService}`,
                          );
                          closePayeePicker();
                        }}
                      >
                        <span className="home-person-avatar" aria-hidden="true">
                          {person.initials}
                        </span>
                        <span className="home-payee-name">{person.name}</span>
                        {!person.registered && (
                          <span className="home-payee-meta">Not on Evenly</span>
                        )}
                        <span className="home-payee-arrow" aria-hidden="true">
                          →
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="home-payee-empty">
                    <p>No contacts to pay yet.</p>
                    <button
                      type="button"
                      className="home-people-sync"
                      onClick={() => void handleSyncContacts()}
                      disabled={contactsSyncing}
                    >
                      {contactsSyncing
                        ? "Importing…"
                        : canUseContactPicker
                          ? "Sync phone contacts"
                          : "Import contacts (.vcf)"}
                    </button>
                  </div>
                )}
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

      <ScanSplitFlow
        open={splitFlowOpen}
        onClose={() => setSplitFlowOpen(false)}
        showToast={showToast}
        onCreated={handleScanSplitCreated}
      />

      <VoiceExpenseFlow
        open={voiceFlowOpen}
        onClose={() => setVoiceFlowOpen(false)}
        showToast={showToast}
        onCreated={handleScanSplitCreated}
      />
    </MotionConfig>
  );
}
