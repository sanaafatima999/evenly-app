"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import SearchMicButton from "~/components/home/SearchMicButton";
import UpiAppPicker, { type UpiTarget } from "~/components/payments/UpiAppPicker";
import ScanSplitFlow from "~/components/split/ScanSplitFlow";
import VoiceExpenseFlow from "~/components/split/VoiceExpenseFlow";
import AnimatedUtilityIcon from "~/components/AnimatedUtilityIcon";
import { getCategoryOptions, getOptionPerPerson, getOptionTotal, formatOptionSummary, type CategoryOption } from "~/data/categoryOptions";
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
  peopleCount?: number;
  participants?: string[];
  groupId?: string;
  groupName?: string;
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
  splitmoney: "Split money",
  shopping: "Shopping",
  bills: "Shared bill",
  food: "Food with friends",
  cabs: "Cab ride",
  electricity: "Utility bill",
  recharge: "Recharge",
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
    ],
  },
  electricity: {
    title: "Utilities",
    items: [
      "Broadband / Landline",
      "Postpaid mobile",
      "Water",
      "Piped gas",
      "Gas cylinder",
      "Electricity bill",
    ],
  },
  more: {
    title: "More",
    items: [
      "Education",
      "Donation",
      "Clubs And association",
    ],
  },
};

function inr(value: number) {
  return "₹" + Math.round(value).toLocaleString("en-IN");
}

function HeroSwapIcon() {
  const items = [



    { key: "cab", label: "Cab" },
    { key: "food", label: "Food" },
  ] as const;
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((v) => (v + 1) % items.length), 1800);
    return () => window.clearInterval(t);
  }, []);
  const k = items[i].key;
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "#D96C4A", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <div style={{ width: 44, height: 44, borderRadius: 14, background: "#FFF6F1", border: "1px solid rgba(217,108,74,0.14)", display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto", overflow: "hidden", position: "relative" }} aria-hidden="true" title={items[i].label}>
      <motion.div key={k} initial={{ opacity: 0, y: 8, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.28 }} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>



        {k === "cab" && (<svg {...common}><path d="M5 17h14v2a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-2Z"/><path d="M6 17l1.5-4.5A2 2 0 0 1 9.4 11h5.2a2 2 0 0 1 1.9 1.5L18 17"/><circle cx="8.5" cy="17" r="1.2" fill="#FBE9E2"/><circle cx="15.5" cy="17" r="1.2" fill="#FBE9E2"/><path d="M10 8h4" stroke="#E8A44A"/></svg>)}
        {k === "food" && (<svg {...common}><path d="M7 3v7M5 3v4a2 2 0 0 0 4 0V3M17 3v8M17 7h2M12 21V3" /><path d="M17 11v10" stroke="#E8A44A"/></svg>)}
      </motion.div>
    </div>
  );
}

function getGreeting(date: Date) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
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

type SplitGroup = { id: string; name: string; type: string; code: string; members: string[]; createdAt: string; };
type AppNotification = {
  id: string;
  title: string;
  detail?: string;
  at: string;
  read: boolean;
};

const NOTIF_KEY = "evenly-notifications";
const GROUPS_KEY = "evenly-groups";
const SPLITS_KEY = "evenly-splits";
const ALERT_OFFERS = [
  { id: "o1", title: "Split & save on group plans", detail: "Create a group and share a link to split shared expenses." },
  { id: "o2", title: "UPI reminder", detail: "Use “Open in UPI app (outside Evenly)” to settle outside Evenly. No money is held in the app." },
  { id: "o3", title: "New: Create a group", detail: "Make a group and invite friends with a code." },
];

function loadNotifications(): AppNotification[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function saveNotifications(items: AppNotification[]) {
  try { localStorage.setItem(NOTIF_KEY, JSON.stringify(items.slice(0, 50))); } catch {}
}

export default function HomePage() {
  const router = useRouter();
  const { displayName, initials: defaultInitials } = deriveProfile();
  const [initials, setInitials] = useState(defaultInitials);

  const [splits, setSplits] = useState<Split[]>(INITIAL_SPLITS);
  const [sheetCard, setSheetCard] = useState<CategoryCard | null>(null);
  const [splitTitle, setSplitTitle] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [splitStep, setSplitStep] = useState<1 | 2 | 3 | 4>(1);
  const [budgetInput, setBudgetInput] = useState("");
  const [splitPeople, setSplitPeople] = useState(4);
  const [selectedOption, setSelectedOption] = useState<CategoryOption | null>(null);
  const [detailOption, setDetailOption] = useState<CategoryOption | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [fabOpen, setFabOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "scanning" | "done" | "error">("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"home" | "alert">("home");
  const [query, setQuery] = useState("");
  const [sendMoneyOpen, setSendMoneyOpen] = useState(false);
  const [sendMoneyPerson, setSendMoneyPerson] = useState<PayContact | null>(null);
  const [sendMoneyAmount, setSendMoneyAmount] = useState(0);
  const [sendMoneyNotice, setSendMoneyNotice] = useState<string | null>(null);
  const [payeeService, setPayeeService] = useState<string | null>(null);
  const [splitFlowOpen, setSplitFlowOpen] = useState(false);
  const [voiceFlowOpen, setVoiceFlowOpen] = useState(false);
  const [splitSearchOpen, setSplitSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [groups, setGroups] = useState<SplitGroup[]>([]);
  const [groupModal, setGroupModal] = useState<"create" | "join" | null>(null);
  const [groupName, setGroupName] = useState("");
  const [groupType, setGroupType] = useState("Friends");
  const [joinCode, setJoinCode] = useState("");
  const [selectedSplit, setSelectedSplit] = useState<Split | null>(null);
  const [showBalance, setShowBalance] = useState(false);
  const [showOwedDetails, setShowOwedDetails] = useState(false);
  const [greeting, setGreeting] = useState("Good evening");
  const [selectedGroup, setSelectedGroup] = useState<SplitGroup | null>(null);
  const [groupAmount, setGroupAmount] = useState("");
  const [upiTarget, setUpiTarget] = useState<UpiTarget | null>(null);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [payPhoneOpen, setPayPhoneOpen] = useState(false);
  const [payPhone, setPayPhone] = useState("");
  const [payPhoneAmount, setPayPhoneAmount] = useState("");
  const [payPhoneNote, setPayPhoneNote] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("evenly-session");
      const session = raw ? JSON.parse(raw) : null;
      if (!session?.email) { window.location.href = "/signin"; return; }
    } catch { window.location.href = "/signin"; return; }
    setGreeting(getGreeting(new Date()));
    setNotifications(loadNotifications());
    try { const raw = localStorage.getItem(GROUPS_KEY); if (raw) setGroups(JSON.parse(raw)); } catch {}
    try {
      const rawSplits = localStorage.getItem(SPLITS_KEY);
      if (rawSplits) {
        const parsed = JSON.parse(rawSplits);
        if (Array.isArray(parsed) && parsed.length > 0) setSplits(parsed);
      }
    } catch {}
    try {
      const url = new URL(window.location.href);
      const join = url.searchParams.get("join");
      if (join) { setJoinCode(join.toUpperCase()); setGroupModal("join"); setActiveTab("home"); }
    } catch {}
  }, []);

  useEffect(() => {
    try { localStorage.setItem(SPLITS_KEY, JSON.stringify(splits.slice(0, 100))); } catch {}
  }, [splits]);

  const pushNotification = useCallback((title: string, detail?: string) => {
    setNotifications((prev) => {
      const next: AppNotification[] = [{ id: String(Date.now()) + Math.random().toString(36).slice(2,7), title, detail, at: new Date().toISOString(), read: false }, ...prev].slice(0, 50);
      saveNotifications(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const saveGroups = useCallback((next: SplitGroup[]) => {
    setGroups(next);
    try { localStorage.setItem(GROUPS_KEY, JSON.stringify(next.slice(0, 30))); } catch {}
  }, []);

  const createGroup = useCallback(() => {
    const name = groupName.trim();
    if (!name) return;
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const g: SplitGroup = { id: Date.now().toString(), name, type: groupType, code, members: ["You"], createdAt: new Date().toISOString() };
    const next = [g, ...groups];
    saveGroups(next);
    setGroupModal(null);
    setGroupName("");
    showToast(`Group created. Code: ${code}`);
    pushNotification("Group created", `${name} (${groupType}) · code ${code}`);
  }, [groupName, groupType, groups, saveGroups, showToast, pushNotification]);

  const joinGroup = useCallback(() => {
    const raw = joinCode.trim();
    const m = raw.match(/[?&]join=([^&]+)/i) || raw.match(/\/join\/([^/?#]+)/i);
    const code = (m?.[1] ? decodeURIComponent(m[1]) : raw).trim().toUpperCase();
    if (!code) return;
    const existing = groups.find((g) => g.code.toUpperCase() === code);
    if (existing) {
      showToast(`You already joined ${existing.name}.`);
      setGroupModal(null);
      return;
    }
    const g: SplitGroup = { id: Date.now().toString(), name: `Joined group ${code}`, type: "Group", code, members: ["You"], createdAt: new Date().toISOString() };
    const next = [g, ...groups];
    saveGroups(next);
    setGroupModal(null);
    setJoinCode("");
    showToast("Joined group with link/code.");
    pushNotification("Joined group", `Joined using code ${code}`);
  }, [joinCode, groups, saveGroups, showToast, pushNotification]);

  const copyGroupLink = useCallback(async (code: string) => {
    const g = groups.find((x) => x.code.toUpperCase() === code.toUpperCase());
    const payload = g ? btoa(unescape(encodeURIComponent(JSON.stringify({ name: g.name, type: g.type, code: g.code, members: g.members })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") : "";
    const link = `${window.location.origin}/home?join=${encodeURIComponent(code)}${payload ? `&g=${payload}` : ""}`;
    try { await navigator.clipboard.writeText(link); showToast("Group link copied."); }
    catch { window.prompt("Copy this group link:", link); }
  }, [groups, showToast]);



  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(next);
      return next;
    });
  }, []);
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



  const deleteSplit = useCallback((id: number) => {
    setSplits((prev) => prev.filter((item) => item.id !== id));
    showToast("Split deleted");
    pushNotification("Split deleted", "A split was removed from your list.");
  }, [showToast, pushNotification]);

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
      // Frontend-only: derive simple transaction rows from local splits.
      const rows: Array<Record<string, unknown>> = splits.map((sp) => ({
        id: sp.id,
        description: sp.title,
        amount: sp.amount,
        payer_id: "current-user",
        method: "ledger",
        status: "recorded",
        created_at: new Date(sp.id).toISOString(),
      }));
      setTxData(rows);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load transactions";
      setTxError(message);
      setTxData([]);
    } finally {
      setTxLoading(false);
    }
  }, [splits]);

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

  const closeSheet = useCallback(() => {
    setSheetCard(null);
    setSplitStep(1);
    setSelectedOption(null);
    setDetailOption(null);
  }, []);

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

      const people = Math.max(2, splitPeople);
      const perPerson = Math.ceil(value / people);
      const delta = Math.max(0, value - perPerson);
      const title =
        splitTitle.trim() || DEFAULT_TITLES[sheetCard.key] || sheetCard.label;

      const newId = Date.now();
      setSplits((previous) => [
        {
          id: newId,
          title,
          categoryKey: sheetCard.key,
          amount: value,
          meta: `You paid · split with ${people - 1} friends`,
          delta,
          peopleCount: people,
          participants: ["You", ...Array.from({ length: Math.max(0, people - 1) }, (_, i) => `Friend ${i + 1}`)],
        },
        ...previous,
      ]);
      setSheetCard(null);
      setSplitStep(1);
      setSelectedOption(null);
      showToast(`Split added — ${inr(perPerson)} per person`);
      pushNotification("Split added", `${title} · ${inr(value)} total · ${inr(perPerson)}/person`);
      setUpiTarget({ title, amount: perPerson, note: `Evenly: ${title}`, splitId: newId });
    },
    [sheetCard, splitAmount, splitTitle, splitPeople, showToast, pushNotification],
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
      const newId = Date.now();
      const yourShare = Math.max(
        1,
        Math.round(summary.yourShareMinor > 0 ? summary.yourShareMinor / 100 : summary.amount / Math.max(1, summary.participantCount)),
      );
      setSplits((previous) => [
        {
          id: newId,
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
      setUpiTarget({ title: summary.title, amount: yourShare, note: `Evenly: ${summary.title}`, splitId: newId });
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
  const totalIOwe = splits.reduce((sum, item) => sum + (item.delta < 0 ? Math.abs(item.delta) : 0), 0);
  const normalizedQuery = query.trim().toLowerCase();
  const detectIntent = (q: string) => {
    const t = q.toLowerCase().trim();
    const has = (...words: string[]) => words.some((w) => t.includes(w));
    if (has("split","spllit","slit","baant","bant","banto","baanto","hisaab","hisab","udhar","udhaar","lend","owe","dost","friend","group","party","bill split","share")) return "split";
    if (has("recharge","rechrg","mobile","dth","bijli","bill","paani","pani","water","gas","fastag","emi","loan","insurance","nps","challan","tax","broadband","wifi","rent")) return "bills";
    if (has("profile","account","logout","log out","contact","setting","settings")) return "profile";
    return null;
  };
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
        const haystack = `${item.title} ${item.meta} ${(item.participants || []).join(" ")} ${label}`.toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : [];
  const searchGroups = normalizedQuery
    ? groups.filter((g) =>
        `${g.name} ${g.type} ${g.code} ${g.members.join(" ")}`.toLowerCase().includes(normalizedQuery),
      )
    : [];
  const visibleGroups = normalizedQuery ? searchGroups : groups;
  const visibleSplits = normalizedQuery ? searchSplits : splits;
  function SwipeableSplitRow({ item, onDelete, onOpen }: { item: Split; onDelete: (id: number) => void; onOpen: (item: Split) => void }) {
    const card = CARD_BY_KEY[item.categoryKey] ?? CARD_BY_KEY.bills;
    const Art = card.Art;
    const positive = item.delta >= 0;
    const [dx, setDx] = useState(0);
    const startX = useRef<number | null>(null);
    const startDx = useRef(0);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      startX.current = e.clientX;
      startDx.current = dx;
      (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (startX.current == null) return;
      const next = Math.min(0, Math.max(-96, startDx.current + (e.clientX - startX.current)));
      setDx(next);
    };
    const onPointerUp = () => {
      if (startX.current == null) return;
      startX.current = null;
      setDx((v) => (v < -48 ? -88 : 0));
    };

    return (
      <div className="home-split-swipe" style={{ position: "relative", overflow: "hidden", borderRadius: 18 }}>
        <button
          type="button"
          aria-label="Delete split"
          onClick={() => onDelete(item.id)}
          style={{
            position: "absolute", right: 0, top: 0, bottom: 0, width: 88,
            border: "none", background: "#d96c5a", color: "#fff", fontWeight: 700,
            borderRadius: 18, cursor: "pointer"
          }}
        >
          Delete
        </button>
        <motion.article
          className="home-split"
          layout
          initial={{ opacity: 0, y: -16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1, x: dx }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
          style={{ position: "relative", zIndex: 1, touchAction: "pan-y", cursor: "pointer" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClick={() => { if (dx === 0) onOpen(item); }}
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
              {positive ? "+" : "-"}
              {inr(Math.abs(item.delta))}
            </span>
            <span className="home-split-note">
              {positive ? "you get back" : "you owe"}
            </span>
          </div>
        </motion.article>
      </div>
    );
  }

  const renderSplitRow = (item: Split) => <SwipeableSplitRow key={item.id} item={item} onDelete={deleteSplit} onOpen={setSelectedSplit} />;

  const SheetArt = sheetCard?.Art;

  return (
    <MotionConfig reducedMotion="never">
      <div className="home-screen">
        <div className="home-ambient" aria-hidden="true">
          <span className="home-orb home-orb--one" />
          <span className="home-orb home-orb--two" />
        </div>
        <div className="home-airplane" aria-hidden="true">
          <span className="home-airplane-emoji">✈️</span>
        </div>

        <div className="home-inner">
          <header className="home-header">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
              <span className="wordmark" style={{ fontSize: 28, lineHeight: 1 }}>evenly</span>
              <button
                type="button"
                aria-label="Alerts"
                onClick={() => { setActiveTab("alert"); markNotificationsRead(); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                style={{ position: "relative", width: 40, height: 40, borderRadius: 999, border: "1px solid rgba(26,18,8,0.12)", background: "#fff", color: "#1a1208", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0, flex: "0 0 auto" }}
              >
                <Icon>
                  <path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7" />
                  <path d="M10 19a2 2 0 0 0 4 0" />
                </Icon>
                {notifications.some((n) => !n.read) && <span style={{ position: "absolute", top: 6, right: 7, width: 8, height: 8, borderRadius: 999, background: "#D96C4A" }} />}
              </button>
            </div>

            <form
              className="home-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                if (query.trim()) setActiveTab("home");
              }}
              style={{ marginBottom: 14 }}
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
                placeholder="Search people, groups, splits..."
                aria-label="Search groups and splits"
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

            <div className="home-hero">
              <h1 className="home-greeting" style={{ margin: 0 }}>
                {greeting}
                {greetingName ? (
                  <>
                    , <span>{greetingName}.</span>
                  </>
                ) : (
                  "."
                )}
              </h1>
            </div>
          </header>

          <main className="home-main">
            {activeTab !== "alert" ? (
              <motion.div
                key="split-tab"
                className="home-tab"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT }}
              >
                {normalizedQuery && (
                  <section className="home-section" aria-label="Search results" style={{ marginBottom: 14 }}>
                    <div className="home-section-head">
                      <h2 className="home-section-title" style={{ margin: 0 }}>Search results</h2>
                      <span className="home-section-hint">
                        {searchCards.length + visibleGroups.length + visibleSplits.length} found
                      </span>
                    </div>
                    {searchCards.length > 0 && (
                      <div className="home-cards home-cards--wrap" style={{ marginTop: 10 }}>
                        {searchCards.map(({ key, label, Art, tint }, index) => (
                          <motion.button
                            key={key}
                            type="button"
                            className="home-card"
                            onClick={() => openSheet(CARD_BY_KEY[key])}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.03 }}
                            whileTap={{ scale: 0.94 }}
                            style={{ "--tint": tint } as React.CSSProperties}
                          >
                            <span className="home-card-art" style={{ background: tint }}>
                              <Art />
                            </span>
                            <span className="home-card-label">{label}</span>
                            <span className="home-card-plus" aria-hidden="true">+</span>
                          </motion.button>
                        ))}
                      </div>
                    )}
                    {searchCards.length + visibleGroups.length + visibleSplits.length === 0 && (
                      <p className="home-people-empty" style={{ marginTop: 10 }}>
                        No matches for “{query.trim()}”. Try a group name, person, or split like food or cab.
                      </p>
                    )}
                  </section>
                )}
<section aria-label="Balance summary" style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                  <div className="home-balance-grid">
                    <motion.button
                      type="button"
                      className={`home-balance-tile home-balance-tile--owed${showOwedDetails ? " is-open" : ""}`}
                      onClick={() => setShowOwedDetails((v) => !v)}
                      aria-expanded={showOwedDetails}
                      whileTap={{ scale: 0.97 }}
                    >
                      <span className="home-balance-tile-head">
                        <span className="home-balance-tile-icon" aria-hidden="true">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 7 7 17" />
                            <path d="M7 10v7h7" />
                          </svg>
                        </span>
                        <span className="home-balance-tile-count">
                          {splits.filter((s) => s.delta > 0).length} {splits.filter((s) => s.delta > 0).length === 1 ? "person" : "people"}
                        </span>
                      </span>
                      <span className="home-balance-tile-label">You&rsquo;re owed</span>
                      <span className="home-balance-tile-amount">{inr(totalOwed)}</span>
                      <span className="home-balance-tile-foot">
                        {showOwedDetails ? "Hide details" : "View details"}
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </span>
                    </motion.button>

                    <motion.button
                      type="button"
                      className={`home-balance-tile home-balance-tile--owe${showOwedDetails ? " is-open" : ""}`}
                      onClick={() => setShowOwedDetails((v) => !v)}
                      aria-expanded={showOwedDetails}
                      whileTap={{ scale: 0.97 }}
                    >
                      <span className="home-balance-tile-head">
                        <span className="home-balance-tile-icon" aria-hidden="true">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M7 17 17 7" />
                            <path d="M10 7h7v7" />
                          </svg>
                        </span>
                        <span className="home-balance-tile-count">
                          {splits.filter((s) => s.delta < 0).length} {splits.filter((s) => s.delta < 0).length === 1 ? "split" : "splits"}
                        </span>
                      </span>
                      <span className="home-balance-tile-label">You owe</span>
                      <span className="home-balance-tile-amount">{inr(totalIOwe)}</span>
                      <span className="home-balance-tile-foot">
                        {showOwedDetails ? "Hide details" : "View details"}
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </span>
                    </motion.button>
                  </div>

                  <AnimatePresence initial={false}>
                    {showOwedDetails && (
                      <motion.div
                        className="home-balance-details"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: EASE_OUT }}
                      >
                        <div className="home-balance-details-inner">
                          <div className="home-balance-panel">
                            <div className="home-balance-panel-head">
                              <span className="home-balance-dot home-balance-dot--owed" aria-hidden="true" />
                              <p>Owed to you</p>
                              <span className="home-balance-panel-total">{inr(totalOwed)}</span>
                            </div>
                            {splits.filter((s) => s.delta > 0).length === 0 ? (
                              <p className="home-balance-empty">No one owes you right now.</p>
                            ) : (
                              splits.filter((s) => s.delta > 0).map((s) => {
                                const who = (s.participants || []).filter((p) => p !== "You");
                                const name = who.length ? who.join(", ") : "Friends";
                                return (
                                  <div key={s.id} className="home-balance-row">
                                    <span className="home-balance-avatar home-balance-avatar--owed" aria-hidden="true">
                                      {name.trim().charAt(0).toUpperCase() || "F"}
                                    </span>
                                    <span className="home-balance-row-info">
                                      <strong>{name}</strong>
                                      <small>{s.title} · owes you</small>
                                    </span>
                                    <strong className="home-balance-row-amount home-balance-row-amount--owed">+{inr(s.delta)}</strong>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          <div className="home-balance-panel">
                            <div className="home-balance-panel-head">
                              <span className="home-balance-dot home-balance-dot--owe" aria-hidden="true" />
                              <p>You owe (to repay)</p>
                              <span className="home-balance-panel-total">{inr(totalIOwe)}</span>
                            </div>
                            {splits.filter((s) => s.delta < 0).length === 0 ? (
                              <p className="home-balance-empty">You don&apos;t owe anything right now.</p>
                            ) : (
                              splits.filter((s) => s.delta < 0).map((s) => {
                                const amt = Math.abs(s.delta);
                                return (
                                  <div key={s.id} className="home-balance-row">
                                    <span className="home-balance-avatar home-balance-avatar--owe" aria-hidden="true">
                                      {s.title.trim().charAt(0).toUpperCase() || "S"}
                                    </span>
                                    <span className="home-balance-row-info">
                                      <strong>{s.title}</strong>
                                      <small>To repay</small>
                                    </span>
                                    <span className="home-balance-row-right">
                                      <strong className="home-balance-row-amount home-balance-row-amount--owe">-{inr(amt)}</strong>
                                      <button
                                        type="button"
                                        className="home-balance-pay-btn"
                                        onClick={() => setUpiTarget({ title: s.title, amount: amt, note: `Evenly: ${s.title}`, splitId: s.id })}
                                      >
                                        Pay now
                                      </button>
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>


                <section className="home-section" aria-labelledby="home-groups-title" style={{ marginBottom: 14 }}>
                  <div className="home-section-head">
                    <h2 id="home-groups-title" className="home-section-title">Groups</h2>
                    <button type="button" className="home-filter-clear" onClick={() => setGroupModal("create")} style={{ padding: "8px 12px" }}>+ Create group</button>
                  </div>
                  {visibleGroups.length === 0 ? (
                    <p className="home-people-empty">
                      {normalizedQuery
                        ? `No groups match “${query.trim()}”.`
                        : "Create a group for flatmates or shared expenses and share the link."}
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {visibleGroups.map((g) => (
                        <div key={g.id} className="home-bill" style={{ alignItems: "center", cursor: "pointer" }} onClick={() => { window.location.href = `/group?id=${encodeURIComponent(g.id)}`; }}>
                          <div style={{ minWidth: 0 }}>
                            <div className="home-bill-label" style={{ fontWeight: 700 }}>{g.name}</div>
                            <div style={{ fontSize: 12, color: "#7a6a5a", marginTop: 4 }}>{g.type} · Code: {g.code} · {g.members.length} member(s)</div>
                          </div>
                          <button type="button" className="home-filter-clear" onClick={(e) => { e.stopPropagation(); void copyGroupLink(g.code); }} style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>Copy link</button>
                        </div>
                      ))}
                    </div>
                  )}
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
                      {visibleSplits.length} {normalizedQuery ? "matching" : "this group"}
                    </span>
                  </div>

                  <div className="home-list">
                    <AnimatePresence initial={false}>
                      {visibleSplits.map(renderSplitRow)}
                    </AnimatePresence>
                    {visibleSplits.length === 0 && (
                      <p className="home-people-empty">
                        {normalizedQuery ? `No splits match “${query.trim()}”.` : "No splits yet."}
                      </p>
                    )}
                  </div>
                </section>



              </motion.div>
            ) : (
              <motion.div key="alert-tab" className="home-tab" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
                <section className="home-section">
                  <div className="home-section-head" style={{ marginBottom: 14 }}>
                    <div>
                      <h2 className="home-section-title" style={{ margin: 0 }}>Alerts</h2>
                      <p style={{ margin: "6px 0 0", fontSize: 13, color: "#7a6a5a" }}>Your activity, splits, groups, and offers.</p>
                    </div>
                    <button type="button" onClick={() => setNotifications(() => { try { localStorage.setItem("evenly-notifications","[]"); } catch {} return []; })} style={{ border: "none", background: "transparent", color: "#9a6a52", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>Clear all</button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                    <div>
                      <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Activity</p>
                      {notifications.length === 0 ? (
                        <div style={{ padding: "14px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                          <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No activity yet. Actions you take in Evenly will appear here.</p>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {notifications.slice(0, 12).map((n) => (
                            <div key={n.id} style={{ padding: "12px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                              <p style={{ margin: 0, fontSize: 13, color: "#1a1208", fontWeight: 600 }}>{n.title}</p>
                              {n.detail && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a", lineHeight: 1.45 }}>{n.detail}</p>}
                              <p style={{ margin: "6px 0 0", fontSize: 11, color: "#9a8a7a" }}>{new Date(n.at).toLocaleString()}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Transactions & splits</p>
                      {splits.length === 0 ? (
                        <div style={{ padding: "14px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                          <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No transactions or splits yet.</p>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {splits.slice(0, 8).map((t) => (
                            <div key={t.id} style={{ padding: "12px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                              <div style={{ minWidth: 0 }}>
                                <p style={{ margin: 0, fontSize: 13, color: "#1a1208", fontWeight: 600 }}>{t.title}</p>
                                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a", lineHeight: 1.45 }}>{t.meta}</p>
                              </div>
                              <strong style={{ fontSize: 13, color: "#1a1208", whiteSpace: "nowrap" }}>₹{t.amount.toLocaleString("en-IN")}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Groups & requests</p>
                      {groups.length === 0 ? (
                        <div style={{ padding: "14px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                          <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No groups or join requests yet.</p>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {groups.slice(0, 8).map((g) => (
                            <div key={g.id} style={{ padding: "12px 14px", borderRadius: 14, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                              <p style={{ margin: 0, fontSize: 13, color: "#1a1208", fontWeight: 600 }}>{g.name}</p>
                              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a" }}>{g.type} · Code {g.code} · {g.members.length} member(s)</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Offers</p>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {ALERT_OFFERS.map((o) => (
                          <div key={o.id} style={{ padding: "12px 14px", borderRadius: 14, background: "#FFF8F1", border: "1px solid rgba(217,108,74,0.12)" }}>
                            <p style={{ margin: 0, fontSize: 13, color: "#1a1208", fontWeight: 600 }}>{o.title}</p>
                            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a", lineHeight: 1.45 }}>{o.detail}</p>
                          </div>
                        ))}
                      </div>
                    </div>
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
            </Icon>
            <span>Home</span>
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

                  <button
                    type="button"
                    className="home-fab-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setFabOpen(false);
                      setPayPhoneOpen(true);
                    }}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <Icon>
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.12 4.16 2 2 0 0 1 3.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" />
                      </Icon>
                    </span>
                    <span>
                      <strong>Pay with phone number</strong>
                      <small>Open UPI app to pay a number</small>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="home-fab-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setFabOpen(false);
                      setGroupModal("join");
                    }}
                  >
                    <span className="home-fab-menu-icon" aria-hidden="true">
                      <Icon>
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </Icon>
                    </span>
                    <span>
                      <strong>Join with a link</strong>
                      <small>Enter a group code or link</small>
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              className={`home-nav-fab${fabOpen ? " is-open" : ""}`}
              onClick={() => setFabOpen((v) => !v)}
              aria-label="Split money"
              aria-expanded={fabOpen}
              aria-haspopup="menu"
            >
              <span aria-hidden="true" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, fontFamily: "inherit" }}>$</span>
            </button>
            <span
              onClick={() => setFabOpen((v) => !v)}
              style={{ position: "absolute", top: "calc(50% + 16px)", left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", fontSize: 10, fontWeight: 600, lineHeight: 1, color: fabOpen ? "#0b1444" : "#97877b", cursor: "pointer" }}
            >
              Split money
            </span>
          </div>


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
                    <span className="home-sheet-eyebrow">Pay via UPI</span>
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
                      "Evenly does not move money. Open your UPI app to pay outside Evenly, then record it here.",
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
                    Pay via UPI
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
                  Choose a contact for {payeeService.toLowerCase()}.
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
                  <span className="home-sheet-art" style={{ background: sheetCard.tint }}>
                    <SheetArt />
                  </span>
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">Plan &amp; Split</span>
                    <h2 id="split-sheet-title" className="home-sheet-title">
                      {sheetCard.label}
                    </h2>
                  </div>
                  <button type="button" className="home-sheet-close" onClick={closeSheet} aria-label="Close">
                    <CloseIcon />
                  </button>
                </div>

                {splitStep === 1 && (() => {
                  const budget = Number(budgetInput) || 0;
                  const perPerson = splitPeople > 0 ? Math.ceil(budget / splitPeople) : 0;
                  return (
                    <div className="home-sheet-form">
                      <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                        <span>Set your budget and group size</span>
                        <strong>{budget > 0 ? `Estimated per person: ${inr(perPerson)}` : "Enter a budget to see per-person cost"}</strong>
                      </div>

                      <label className="home-field">
                        <span>What is your total budget? (₹)</span>
                        <div className="home-amount-wrap">
                          <span className="home-amount-prefix" aria-hidden="true">₹</span>
                          <input type="number" inputMode="numeric" min="1" step="1" value={budgetInput} onChange={(e) => setBudgetInput(e.target.value)} placeholder="10000" />
                        </div>
                      </label>

                      <label className="home-field">
                        <span>How many people are splitting?</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <button type="button" className="split-hub-stepper-btn" onClick={() => setSplitPeople((p) => Math.max(2, p - 1))} aria-label="Decrease">−</button>
                          <span className="split-hub-stepper-val" style={{ minWidth: 28, textAlign: "center" }}>{splitPeople}</span>
                          <button type="button" className="split-hub-stepper-btn is-plus" onClick={() => setSplitPeople((p) => Math.min(20, p + 1))} aria-label="Increase">+</button>
                          <span style={{ fontSize: 13, color: "#7a6a5a" }}>people</span>
                        </div>
                      </label>

                      <button type="button" className="home-sheet-submit" disabled={!(budget > 0)} onClick={() => setSplitStep(2)}>
                        Find options
                      </button>
                    </div>
                  );
                })()}

                {splitStep === 2 && (() => {
                  const budget = Number(budgetInput) || 0;
                  const group = getCategoryOptions(sheetCard.key);
                  const options = [...group.options]
                    .map((opt) => {
                      const total = getOptionTotal(opt, splitPeople);
                      const perPerson = getOptionPerPerson(opt, splitPeople);
                      const diff = Math.abs(total - budget);
                      const fits = total <= budget * 1.15;
                      return { opt, total, perPerson, diff, fits };
                    })
                    .sort((a, b) => (Number(b.fits) - Number(a.fits)) || (a.diff - b.diff) || (a.total - b.total));

                  return (
                    <div className="home-sheet-form" style={{ gap: 12 }}>
                      <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                        <span>{group.label} options for {inr(budget)} · {splitPeople} people</span>
                        <strong>Best matches shown first</strong>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 380, overflowY: "auto", paddingRight: 2 }}>
                        {options.map(({ opt, total, perPerson, fits }) => (
                          <button
                            key={opt.name + opt.subtitle}
                            type="button"
                            onClick={() => { setDetailOption(opt); setSplitStep(4); }}
                            className="split-hub-option"
                            style={{ borderColor: fits ? "rgba(217,108,74,0.45)" : "rgba(26,18,8,0.08)", background: fits ? "#fff7f3" : "#fffaf6", padding: 10 }}
                          >
                            <div style={{ display: "flex", gap: 12, alignItems: "stretch" }}>
                              {opt.imageUrl && (
                                <img src={opt.imageUrl} alt={opt.name} loading="lazy" style={{ width: 96, height: 96, borderRadius: 14, objectFit: "cover", flex: "0 0 96px", background: "#f2e8df" }} />
                              )}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                                  <strong style={{ lineHeight: 1.25, fontSize: 14, color: "#1a1208" }}>{opt.name}</strong>
                                  {opt.rating && <span style={{ fontSize: 11, color: "#7a5a2a", background: "#fff6df", padding: "4px 7px", borderRadius: 999, whiteSpace: "nowrap" }}>{opt.rating} {opt.ratingCount ? `(${opt.ratingCount})` : ""}</span>}
                                </div>
                                <p className="split-hub-option-sub" style={{ marginTop: 5 }}>{opt.subtitle}</p>
                                {opt.detail && <p className="split-hub-option-sub" style={{ marginTop: 2 }}>{opt.detail}</p>}
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", marginTop: 8, flexWrap: "wrap" }}>
                                  <span style={{ fontSize: 12, color: "#6b5a4a" }}>Total: <strong style={{ color: "#1a1208" }}>{inr(total)}</strong></span>
                                  <span style={{ fontSize: 12, fontWeight: 800, color: "#d96c4a", background: "#fff1eb", padding: "6px 10px", borderRadius: 999 }}>{inr(perPerson)} / person</span>
                                </div>
                              </div>
                            </div>
                            <div style={{ marginTop: 8, fontSize: 11, color: "#9a6a52", fontWeight: 600 }}>View details & reviews →</div>
                          </button>
                        ))}

                        <button
                          type="button"
                          className="split-hub-option"
                          onClick={() => {
                            const custom: CategoryOption = { name: "Custom amount", subtitle: "Your own place/vendor", detail: "Enter your own title and total", unitPrice: budget, pricingMode: "total", tier: "mid", badge: "Custom" };
                            setSelectedOption(custom);
                            setSplitTitle("");
                            setSplitAmount(String(budget));
                            setSplitStep(3);
                          }}
                        >
                          <div className="split-hub-option-provider"><strong>Custom amount</strong><span className="split-hub-badge">Custom</span></div>
                          <p className="split-hub-option-sub" style={{ marginTop: 6 }}>Enter your own price and title</p>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(26,18,8,0.06)" }}>
                            <span style={{ fontSize: 12, color: "#6b5a4a" }}>Total for {splitPeople} people: <strong style={{ color: "#1a1208" }}>{inr(budget)}</strong></span>
                            <span style={{ fontSize: 12, fontWeight: 800, color: "#d96c4a", background: "#fff1eb", padding: "6px 10px", borderRadius: 999 }}>{inr(Math.ceil(budget / Math.max(1, splitPeople)))} / person</span>
                          </div>
                        </button>
                      </div>

                      <button type="button" className="home-filter-clear" onClick={() => setSplitStep(1)}>← Back</button>
                    </div>
                  );
                })()}

                {splitStep === 4 && detailOption && (() => {
                  const total = getOptionTotal(detailOption, splitPeople);
                  const perPerson = getOptionPerPerson(detailOption, splitPeople);
                  return (
                    <div className="home-sheet-form" style={{ gap: 12 }}>
                      <button type="button" className="home-filter-clear" onClick={() => setSplitStep(2)} style={{ alignSelf: "flex-start" }}>← Back to options</button>

                      <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid rgba(26,18,8,0.08)", background: "#fffaf6" }}>
                        {detailOption.imageUrl && (
                          <div style={{ position: "relative" }}>
                            <img src={detailOption.imageUrl} alt={detailOption.name} style={{ width: "100%", height: 190, objectFit: "cover", display: "block" }} />
                            {detailOption.rating && (
                              <span style={{ position: "absolute", right: 12, bottom: 12, background: "rgba(26,18,8,0.72)", color: "#fff", padding: "6px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
                                {detailOption.rating} {detailOption.ratingCount ? `(${detailOption.ratingCount})` : ""}
                              </span>
                            )}
                          </div>
                        )}
                        <div style={{ padding: 14 }}>
                          <h3 style={{ margin: 0, fontSize: 20, color: "#1a1208", fontFamily: "var(--font-display, Georgia, serif)" }}>{detailOption.name}</h3>
                          <p style={{ margin: "6px 0 0", fontSize: 13, color: "#6b5a4a" }}>📍 {detailOption.address || detailOption.subtitle}</p>
                          {detailOption.detail && <p style={{ margin: "6px 0 0", fontSize: 13, color: "#6b5a4a" }}>🕒 {detailOption.detail}</p>}
                        </div>
                      </div>

                      {detailOption.amenities && detailOption.amenities.length > 0 && (
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {detailOption.amenities.map((a) => (
                            <span key={a} style={{ fontSize: 11, padding: "7px 10px", borderRadius: 999, background: "#fff1eb", color: "#8a4a32", border: "1px solid rgba(217,108,74,0.12)" }}>{a}</span>
                          ))}
                        </div>
                      )}

                      {detailOption.description && (
                        <div style={{ background: "#fffaf6", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 14, padding: 14 }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>About</p>
                          <p style={{ margin: "8px 0 0", fontSize: 14, color: "#4f4339", lineHeight: 1.6 }}>{detailOption.description}</p>
                        </div>
                      )}

                      {detailOption.reviews && detailOption.reviews.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Guest reviews</p>
                          {detailOption.reviews.map((r) => (
                            <div key={r.name + r.date} style={{ background: "#fffaf6", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 14, padding: 14 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                                <strong style={{ fontSize: 13, color: "#1a1208" }}>{r.name}</strong>
                                <span style={{ fontSize: 12, color: "#2f6a4f", fontWeight: 700 }}>{r.rating}</span>
                              </div>
                              <p style={{ margin: "4px 0 0", fontSize: 11, color: "#8a7a6a" }}>{r.date}</p>
                              <p style={{ margin: "8px 0 0", fontSize: 13, color: "#4f4339", lineHeight: 1.55 }}>&ldquo;{r.quote}&rdquo;</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div style={{ position: "sticky", bottom: 0, background: "linear-gradient(180deg, rgba(255,248,242,0.92), #fff8f2 30%)", paddingTop: 10, marginTop: 4 }}>
                        <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                          <span>Total for {splitPeople} people: {inr(total)}</span>
                          <strong>Your split: {inr(perPerson)} / person</strong>
                        </div>
                        <button
                          type="button"
                          className="home-sheet-submit"
                          onClick={() => {
                            setSelectedOption(detailOption);
                            setSplitTitle(formatOptionSummary(detailOption, splitPeople));
                            setSplitAmount(String(total));
                            setSplitStep(3);
                          }}
                        >
                          Select &amp; Split This
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {splitStep === 3 && (
                  <form className="home-sheet-form" onSubmit={handleAddSplit}>
                    <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                      <span>{selectedOption?.name || "Selected option"}</span>
                      <strong>{inr(Math.ceil((Number(splitAmount) || 0) / Math.max(1, splitPeople)))} / person for {splitPeople} people</strong>
                    </div>

                    <label className="home-field">
                      <span>What was it for?</span>
                      <input type="text" value={splitTitle} onChange={(event) => setSplitTitle(event.target.value)} placeholder="e.g. Taj Mahal tickets" maxLength={40} required />
                    </label>

                    <label className="home-field">
                      <span>Total amount</span>
                      <div className="home-amount-wrap">
                        <span className="home-amount-prefix" aria-hidden="true">₹</span>
                        <input type="number" inputMode="decimal" min="1" step="1" value={splitAmount} onChange={(event) => setSplitAmount(event.target.value)} placeholder="0" required />
                      </div>
                    </label>

                    <label className="home-field">
                      <span>Split between (people)</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button type="button" className="split-hub-stepper-btn" onClick={() => setSplitPeople((p) => Math.max(2, p - 1))} aria-label="Decrease">−</button>
                        <span className="split-hub-stepper-val" style={{ minWidth: 28, textAlign: "center" }}>{splitPeople}</span>
                        <button type="button" className="split-hub-stepper-btn is-plus" onClick={() => setSplitPeople((p) => Math.min(20, p + 1))} aria-label="Increase">+</button>
                        <span style={{ fontSize: 13, color: "#7a6a5a" }}>people</span>
                      </div>
                    </label>

                    <div className="home-sheet-preview">
                      <span>Split equally with you + {Math.max(0, splitPeople - 1)} others</span>
                      <strong>{(Number(splitAmount) || 0) > 0 ? `${inr(Math.ceil((Number(splitAmount) || 0) / Math.max(1, splitPeople)))} each` : "Each person pays an equal share"}</strong>
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button type="button" className="home-filter-clear" onClick={() => setSplitStep(2)} style={{ flex: 1 }}>Back</button>
                      <button type="submit" className="home-sheet-submit" disabled={!(Number(splitAmount) > 0)} style={{ flex: 2 }}>
                        Add split
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <UpiAppPicker
        open={!!upiTarget}
        target={upiTarget}
        onClose={() => setUpiTarget(null)}
        notify={pushNotification}
        showToast={showToast}
        onRecordPaid={(via, appName) => {
          const target = upiTarget;
          if (!target?.splitId) {
            showToast(via === "cash" ? "Recorded as paid in cash." : "Recorded as paid.");
            return;
          }
          const id = target.splitId;
          const label = via === "cash" ? "paid cash" : appName ? `paid via ${appName}` : "paid via UPI app";
          setSplits((prev) =>
            prev.map((x) =>
              x.id === id
                ? { ...x, delta: 0, meta: x.meta.includes(label) ? x.meta : `${x.meta} · ${label}` }
                : x,
            ),
          );
          pushNotification(
            "Recorded as paid",
            `${target.title} recorded as ${via === "cash" ? "paid in cash" : "paid via UPI"}.`,
          );
          showToast(via === "cash" ? "Recorded as paid in cash." : "Recorded as paid.");
        }}
      />

      <AnimatePresence>
        {selectedGroup && (() => {
          const membersCount = Math.max(1, selectedGroup.members.length);
          const amount = Number(groupAmount);
          const validAmount = Number.isFinite(amount) && amount > 0;
          const perPerson = validAmount ? Math.ceil(amount / membersCount) : 0;
          const groupSplits = splits.filter((sp) => sp.groupId === selectedGroup.id || sp.title === selectedGroup.name);
          const totalSpent = groupSplits.reduce((sum, sp) => sum + sp.amount, 0);
          const youSpent = groupSplits.reduce((sum, sp) => sum + sp.amount, 0); // you paid in this app flow
          const youAreOwed = groupSplits.reduce((sum, sp) => sum + (sp.delta > 0 ? sp.delta : 0), 0);
          const youOwe = groupSplits.reduce((sum, sp) => sum + (sp.delta < 0 ? Math.abs(sp.delta) : 0), 0);
          const owesYou = groupSplits.filter((sp) => sp.delta > 0);
          const youOweList = groupSplits.filter((sp) => sp.delta < 0);
          return (
            <motion.div className="home-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setSelectedGroup(null); }}>
              <motion.div className="home-sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} role="dialog" aria-modal="true" style={{ maxHeight: "88vh", overflowY: "auto" }}>
                <span className="home-sheet-grip" aria-hidden="true" />
                <div className="home-sheet-head">
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">{selectedGroup.type} group</span>
                    <h2 className="home-sheet-title">{selectedGroup.name}</h2>
                  </div>
                  <button type="button" className="home-sheet-close" onClick={() => setSelectedGroup(null)} aria-label="Close"><CloseIcon /></button>
                </div>

                <div className="home-sheet-form" style={{ gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <div className="home-sheet-preview" style={{ marginTop: 0 }}><span>Total money</span><strong>{inr(totalSpent)}</strong></div>
                    <div className="home-sheet-preview" style={{ marginTop: 0 }}><span>Split between</span><strong>{membersCount} people</strong></div>
                    <div className="home-sheet-preview" style={{ marginTop: 0 }}><span>You're owed</span><strong>{inr(youAreOwed)}</strong></div>
                    <div className="home-sheet-preview" style={{ marginTop: 0 }}><span>You owe</span><strong>{inr(youOwe)}</strong></div>
                  </div>

                  <div style={{ background: "#fffaf6", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 14, padding: 14 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#1a1208" }}>Split money</p>
                    <label className="home-field" style={{ marginTop: 10 }}>
                      <span>Total amount</span>
                      <input type="number" min="1" value={groupAmount} onChange={(e) => setGroupAmount(e.target.value)} placeholder="Enter amount" />
                    </label>
                    <p style={{ margin: "10px 0 0", fontSize: 12, color: "#6b5a4a" }}>Split between <strong>{membersCount} people</strong>{validAmount ? ` · ${inr(perPerson)} each` : ""}</p>
                    <p style={{ margin: "6px 0 0", fontSize: 12, color: "#7a6a5a" }}>Members: {selectedGroup.members.join(", ")}</p>
                    <button
                      type="button"
                      className="home-sheet-submit"
                      disabled={!validAmount}
                      style={{ marginTop: 12 }}
                      onClick={() => {
                        const amt = Math.round(Number(groupAmount));
                        const count = Math.max(1, selectedGroup.members.length);
                        const each = Math.ceil(amt / count);
                        const newId = Date.now();
                        const split: Split = {
                          id: newId,
                          title: selectedGroup.name,
                          categoryKey: "bills",
                          amount: amt,
                          meta: `You paid · split with ${count - 1} people`,
                          delta: amt - each,
                          peopleCount: count,
                          participants: selectedGroup.members.length ? selectedGroup.members : ["You"],
                          groupId: selectedGroup.id,
                          groupName: selectedGroup.name,
                        };
                        setSplits((prev) => [split, ...prev]);
                        pushNotification("Group split added", `${selectedGroup.name} · ${inr(amt)} split between ${count} people.`);
                        showToast("Split added.");
                        setGroupAmount("");
                        setUpiTarget({ title: selectedGroup.name, amount: each, note: `Evenly: ${selectedGroup.name}`, splitId: newId });
                      }}
                    >
                      Split money
                    </button>
                  </div>

                  <div>
                    <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Expenses</p>
                    {groupSplits.length === 0 ? <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No expenses yet.</p> : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {groupSplits.map((sp) => (
                          <div key={sp.id} style={{ padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid rgba(26,18,8,0.06)", display: "flex", justifyContent: "space-between", gap: 10 }}>
                            <div><p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#1a1208" }}>{sp.title}</p><p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a" }}>{sp.meta}</p></div>
                            <strong style={{ fontSize: 13, color: "#1a1208" }}>{inr(sp.amount)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Balances</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid rgba(26,18,8,0.06)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span style={{ color: "#6b5a4a" }}>You're owed</span><strong style={{ color: "#1a1208" }}>{inr(youAreOwed)}</strong></div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 6 }}><span style={{ color: "#6b5a4a" }}>You owe</span><strong style={{ color: "#1a1208" }}>{inr(youOwe)}</strong></div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>People who need to return</p>
                    {owesYou.length === 0 && youOweList.length === 0 ? (
                      <p style={{ margin: 0, fontSize: 13, color: "#7a6a5a" }}>No pending returns.</p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {owesYou.map((sp) => {
                          const who = (sp.participants || []).filter((p) => p !== "You");
                          return (
                            <div key={"owes-"+sp.id} style={{ padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid rgba(26,18,8,0.06)", display: "flex", justifyContent: "space-between", gap: 10 }}>
                              <span style={{ fontSize: 13, color: "#1a1208" }}>{who.length ? who.join(", ") : "Group members"} <span style={{ color: "#6b5a4a" }}>should return</span></span>
                              <strong style={{ fontSize: 13, color: "#1a1208" }}>{inr(sp.delta)}</strong>
                            </div>
                          );
                        })}
                        {youOweList.map((sp) => (
                          <div key={"youowe-"+sp.id} style={{ padding: "10px 12px", borderRadius: 12, background: "#fff", border: "1px solid rgba(26,18,8,0.06)", display: "flex", justifyContent: "space-between", gap: 10 }}>
                            <span style={{ fontSize: 13, color: "#1a1208" }}>You <span style={{ color: "#6b5a4a" }}>need to repay ({sp.title})</span></span>
                            <strong style={{ fontSize: 13, color: "#1a1208" }}>{inr(Math.abs(sp.delta))}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>People</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {selectedGroup.members.map((m) => (
                        <span key={m} style={{ padding: "8px 10px", borderRadius: 999, background: "#F6E7D8", color: "#6b4b3a", fontSize: 12, fontWeight: 600 }}>{m}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>
        {selectedSplit && (() => {
          const people = selectedSplit.peopleCount || Math.max(2, Math.round((selectedSplit.amount / Math.max(1, selectedSplit.amount - selectedSplit.delta)) || 4));
          const perPerson = Math.ceil(selectedSplit.amount / Math.max(1, people));
          const parts = (selectedSplit as Split).participants;
          const names: string[] = (parts && parts.length > 0) ? parts : ["You", ...Array.from({ length: Math.max(0, people - 1) }, (_, i) => `Friend ${i + 1}`)];
          const card = CARD_BY_KEY[selectedSplit.categoryKey] ?? CARD_BY_KEY.bills;
          return (
            <motion.div className="home-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setSelectedSplit(null); }}>
              <motion.div className="home-sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} role="dialog" aria-modal="true">
                <span className="home-sheet-grip" aria-hidden="true" />
                <div className="home-sheet-head">
                  <div className="home-sheet-heading">
                    <span className="home-sheet-eyebrow">Split details</span>
                    <h2 className="home-sheet-title">{selectedSplit.title}</h2>
                  </div>
                  <button type="button" className="home-sheet-close" onClick={() => setSelectedSplit(null)} aria-label="Close"><CloseIcon /></button>
                </div>
                <div className="home-sheet-form" style={{ gap: 12 }}>
                  <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                    <span>Where it was spent</span>
                    <strong>{card.label} · {selectedSplit.title}</strong>
                  </div>
                  <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                    <span>How it was split</span>
                    <strong>Total {inr(selectedSplit.amount)} · {people} people · {inr(perPerson)} each</strong>
                  </div>
                  <div style={{ background: "#fffaf6", border: "1px solid rgba(26,18,8,0.08)", borderRadius: 14, padding: 14 }}>
                    <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#7a6a5a", textTransform: "uppercase", letterSpacing: ".04em" }}>Who split it</p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                      {names.map((name: string, idx: number) => (
                        <div key={name + idx} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 14, color: "#1a1208" }}>
                          <span>{name}{idx === 0 ? " (paid)" : ""}</span>
                          <strong>{inr(perPerson)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="home-sheet-preview">
                    <span>Your share</span>
                    <strong>{inr(perPerson)} · you get back {inr(Math.max(0, selectedSplit.delta))}</strong>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>
        {payPhoneOpen && (
          <motion.div className="home-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setPayPhoneOpen(false); }}>
            <motion.div className="home-sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} role="dialog" aria-modal="true">
              <span className="home-sheet-grip" aria-hidden="true" />
              <div className="home-sheet-head">
                <div className="home-sheet-heading">
                  <span className="home-sheet-eyebrow">Pay</span>
                  <h2 className="home-sheet-title">Pay with phone number</h2>
                </div>
                <button type="button" className="home-sheet-close" onClick={() => setPayPhoneOpen(false)} aria-label="Close"><CloseIcon /></button>
              </div>
              <div className="home-sheet-form">
                <label className="home-field">
                  <span>Phone number / UPI ID</span>
                  <input type="text" value={payPhone} onChange={(e) => setPayPhone(e.target.value)} placeholder="e.g. 9876543210 or name@upi" />
                </label>
                <label className="home-field">
                  <span>Amount (₹)</span>
                  <input type="number" min="1" value={payPhoneAmount} onChange={(e) => setPayPhoneAmount(e.target.value)} placeholder="Enter amount" />
                </label>
                <label className="home-field">
                  <span>Note (optional)</span>
                  <input type="text" value={payPhoneNote} onChange={(e) => setPayPhoneNote(e.target.value)} placeholder="What’s this for?" />
                </label>
                <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a", lineHeight: 1.5 }}>Evenly won’t collect money. This opens your UPI app to pay.</p>
                <button
                  type="button"
                  className="home-sheet-submit"
                  disabled={!payPhone.trim() || !(Number(payPhoneAmount) > 0)}
                  onClick={() => {
                    const raw = payPhone.trim();
                    const pa = raw.includes("@") ? raw : raw.replace(/D/g, "").length >= 10 ? `${raw.replace(/D/g, "").slice(-10)}@upi` : raw;
                    const am = Number(payPhoneAmount);
                    const tn = payPhoneNote.trim() || "Evenly payment";
                    const link = `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent("Payment")}&am=${encodeURIComponent(am.toFixed(2))}&cu=INR&tn=${encodeURIComponent(tn)}`;
                    window.location.href = link;
                    pushNotification("UPI payment opened", `Opened UPI app for ${inr(am)} to ${raw}.`);
                  }}
                >
                  Open in UPI app (outside Evenly)
                </button>
                <button
                  type="button"
                  className="home-filter-clear"
                  style={{ padding: "10px 12px" }}
                  onClick={() => { setPayPhoneOpen(false); setPayPhone(""); setPayPhoneAmount(""); setPayPhoneNote(""); showToast("Saved. Recorded as paid outside Evenly."); pushNotification("Payment noted", "You marked a phone-number payment as done outside Evenly."); }}
                >
                  I paid in UPI app
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {groupModal && (
          <motion.div className="home-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) setGroupModal(null); }}>
            <motion.div className="home-sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} role="dialog" aria-modal="true">
              <span className="home-sheet-grip" aria-hidden="true" />
              <div className="home-sheet-head">
                <div className="home-sheet-heading">
                  <span className="home-sheet-eyebrow">Group</span>
                  <h2 className="home-sheet-title">{groupModal === "create" ? "Create a group" : "Join with a link"}</h2>
                </div>
                <button type="button" className="home-sheet-close" onClick={() => setGroupModal(null)} aria-label="Close"><CloseIcon /></button>
              </div>

              {groupModal === "create" ? (
                <div className="home-sheet-form">
                  <label className="home-field">
                    <span>Group name</span>
                    <input type="text" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. Flatmates, Friends" maxLength={40} />
                  </label>
                  <label className="home-field">
                    <span>Type</span>
                    <select value={groupType} onChange={(e) => setGroupType(e.target.value)} className="home-search-input" style={{ paddingLeft: 12 }}>
                      <option>Friends</option>
                      <option>Flatmates</option>
                      <option>Office</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a" }}>We&apos;ll create a shareable link/code so people can join.</p>
                  <button type="button" className="home-sheet-submit" disabled={!groupName.trim()} onClick={createGroup}>Create group</button>
                </div>
              ) : (
                <div className="home-sheet-form">
                  <label className="home-field">
                    <span>Group link or code</span>
                    <input type="text" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Paste link or enter code" />
                  </label>
                  <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a" }}>Paste the invite link or the group code shared with you.</p>
                  <button type="button" className="home-sheet-submit" disabled={!joinCode.trim()} onClick={joinGroup}>Join group</button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
