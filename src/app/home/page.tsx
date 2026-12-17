"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import SearchMicButton from "~/components/home/SearchMicButton";
import UpiAppPicker, { type UpiTarget } from "~/components/payments/UpiAppPicker";
import ScanSplitFlow from "~/components/split/ScanSplitFlow";
import VoiceExpenseFlow from "~/components/split/VoiceExpenseFlow";
import AnimatedUtilityIcon from "~/components/AnimatedUtilityIcon";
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
  /** Per-person amounts in paise when the split is custom or non-trivial. */
  shares?: { name: string; amountMinor: number }[];
  splitMode?: "equal" | "custom";
  /** Server id once synced across devices. */
  serverId?: string;
  groupId?: string;
  groupName?: string;
  /** True when the signed-in user paid this split. */
  isPayer?: boolean;
  /** Display name of whoever paid (resolved by the sync backend). */
  paidByName?: string;
  /** Payer's saved UPI ID - only exposed to people on this split. */
  paidByUpiVpa?: string | null;
  yourShareMinor?: number;
  yourShareSettled?: boolean;
};

/** Build the shares payload the sync API expects for a local split. */
function buildSharesPayload(
  split: Split,
  totalMinor: number,
): { name: string; amountMinor: number }[] {
  if (split.shares && split.shares.length > 0) {
    return split.shares.map((share) => ({
      name: share.name,
      amountMinor: share.amountMinor,
    }));
  }
  const people = Math.max(
    1,
    split.peopleCount ?? split.participants?.length ?? 2,
  );
  const names =
    split.participants && split.participants.length > 0
      ? split.participants
      : ["You", ...Array.from({ length: Math.max(0, people - 1) }, (_, i) => `Friend ${i + 1}`)];
  const base = Math.floor(totalMinor / people);
  const remainder = totalMinor % people;
  return Array.from({ length: people }, (_, index) => ({
    name: names[index] ?? (index === 0 ? "You" : `Friend ${index}`),
    amountMinor: base + (index < remainder ? 1 : 0),
  }));
}

/** Names for the other people in a split; blanks become "Friend N". */
function parseSplitNames(peopleCount: number, input: string): string[] {
  const othersCount = Math.max(0, Math.max(2, peopleCount) - 1);
  const typed = input
    .split(/[,\n]/)
    .map((name) => name.trim().slice(0, 24))
    .filter(Boolean);
  return Array.from(
    { length: othersCount },
    (_, index) => typed[index] ?? `Friend ${index + 1}`,
  );
}

/** Rupee text field to integer paise (0 for empty/invalid). */
function minorFromInput(value: string): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100);
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

// No demo splits: a new account starts empty until the user adds a real one.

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
  return "\u20B9" + Math.round(value).toLocaleString("en-IN");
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

/* Ã¢â€â‚¬Ã¢â€â‚¬ Small line icons Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */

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

/* Ã¢â€â‚¬Ã¢â€â‚¬ Page Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */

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
  { id: "o2", title: "UPI reminder", detail: "Use \"Open in UPI app (outside Evenly)\" to settle outside Evenly. No money is held in the app." },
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


  function decodeGroupPayload(raw: string | null): { name: string; type: string; code: string; members: string[]; splits: Array<Pick<Split, "id" | "title" | "categoryKey" | "amount" | "meta" | "delta" | "splitMode" | "participants">> } | null {
    if (!raw) return null;
    try {
      const b64 = raw.replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      const json = decodeURIComponent(escape(atob(b64 + pad)));
      const obj = JSON.parse(json) as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      const code = typeof obj.code === "string" ? obj.code.trim().toUpperCase() : "";
      const type = typeof obj.type === "string" ? obj.type.trim() : "Group";
      const members = Array.isArray(obj.members) ? obj.members.filter((m): m is string => typeof m === "string" && m.trim().length > 0) : [];
      const splits = Array.isArray(obj.splits) ? (obj.splits as Array<Record<string, unknown>>).slice(0, 8).map((sp) => ({
        id: typeof sp.id === "number" ? sp.id : Date.now() + Math.floor(Math.random() * 1000),
        title: typeof sp.title === "string" ? sp.title : "Split",
        categoryKey: typeof sp.categoryKey === "string" ? sp.categoryKey : "splitmoney",
        amount: typeof sp.amount === "number" ? sp.amount : 0,
        meta: typeof sp.meta === "string" ? sp.meta : "Shared split",
        delta: typeof sp.delta === "number" ? sp.delta : 0,
        splitMode: sp.splitMode === "custom" ? "custom" as const : "equal" as const,
        participants: Array.isArray(sp.participants) ? sp.participants.filter((n): n is string => typeof n === "string") : [],
      })) : [];
      if (!name || !code) return null;
      return { name, type: type || "Group", code, members: members.length ? members : ["You"], splits };
    } catch {
      return null;
    }
  }
export default function HomePage() {
  const router = useRouter();
  const { displayName, initials: defaultInitials } = deriveProfile();
  const [initials, setInitials] = useState(defaultInitials);

  const [splits, setSplits] = useState<Split[]>([]);
  const splitsRef = useRef<Split[]>([]);
  splitsRef.current = splits;
  const syncReadyRef = useRef(false);
  const splitsHydratedRef = useRef(false);
  const [sheetCard, setSheetCard] = useState<CategoryCard | null>(null);
  const [splitTitle, setSplitTitle] = useState("");
  const [splitAmount, setSplitAmount] = useState("");
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [splitPeople, setSplitPeople] = useState(4);
  const [splitNames, setSplitNames] = useState("");
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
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
  const groupsRef = useRef<SplitGroup[]>([]);
  groupsRef.current = groups;
  const [groupModal, setGroupModal] = useState<"create" | "join" | null>(null);
  const [createdGroup, setCreatedGroup] = useState<{ name: string; code: string } | null>(null);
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
    // Preserve invite links across sign-in.
    try {
      const url = new URL(window.location.href);
      const join = url.searchParams.get("join");
      const g = url.searchParams.get("g");
      if (join) localStorage.setItem("evenly-pending-join", JSON.stringify({ code: join.toUpperCase(), g: g || "" }));
    } catch {}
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
        if (Array.isArray(parsed)) setSplits(parsed);
      } else {
        const seed: Split[] = [
          { id: Date.now() - 300000, title: "Dinner at Spice Garden", categoryKey: "food", amount: 1200, meta: "You paid \u00B7 split with 2 friends", delta: 800, splitMode: "equal", participants: ["Ayesha", "Rohan"] },
          { id: Date.now() - 200000, title: "Cab to airport", categoryKey: "cabs", amount: 600, meta: "Rohan paid \u00B7 your share", delta: -200, splitMode: "equal", participants: ["Rohan"] },
          { id: Date.now() - 100000, title: "Movie tickets", categoryKey: "movie", amount: 900, meta: "You paid \u00B7 split with 2 friends", delta: 600, splitMode: "equal", participants: ["Ayesha", "Rohan"] },
        ];
        setSplits(seed);
      }
    } catch {}
    splitsHydratedRef.current = true;
    try {
      const url = new URL(window.location.href);
      const join = url.searchParams.get("join");
      const g = url.searchParams.get("g");
      if (join) {
        const pending = { code: join.toUpperCase(), g: g || "" };
        try { localStorage.setItem("evenly-pending-join", JSON.stringify(pending)); } catch {}
        setJoinCode(join.toUpperCase());
        setActiveTab("home");
      } else {
        const rawPending = localStorage.getItem("evenly-pending-join");
        if (rawPending) {
          const pending = JSON.parse(rawPending) as { code?: string; g?: string };
          if (pending?.code) {
            setJoinCode(String(pending.code).toUpperCase());
            setActiveTab("home");
          }
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!splitsHydratedRef.current) return;
    try { localStorage.setItem(SPLITS_KEY, JSON.stringify(splits.slice(0, 100))); } catch {}
  }, [splits]);

  const pushNotification = useCallback((title: string, detail?: string) => {
    const entry: AppNotification = {
      id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title,
      detail,
      at: new Date().toISOString(),
      read: false,
    };
    setNotifications((prev) => {
      const next: AppNotification[] = [entry, ...prev].slice(0, 50);
      saveNotifications(next);
      return next;
    });
    if (syncReadyRef.current) {
      void fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      }).catch(() => undefined);
    }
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

  /** Upload a local split to the sync backend (no-op in local-only mode). */
  const pushSplit = useCallback(async (split: Split): Promise<Split | null> => {
    if (!syncReadyRef.current) return null;
    try {
      const response = await fetch("/api/splits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: String(split.id),
          title: split.title,
          categoryKey: split.categoryKey,
          amount: split.amount,
          splitMode: split.splitMode ?? "equal",
          groupId: split.groupId,
          shares: buildSharesPayload(split, Math.round(split.amount * 100)),
        }),
      });
      const json = await response.json().catch(() => null);
      const serverId = json?.data?.split?.serverId as string | undefined;
      if (!response.ok || !serverId) return null;
      setSplits((previous) =>
        previous.map((entry) =>
          entry.id === split.id ? { ...entry, serverId } : entry,
        ),
      );
      return { ...split, serverId };
    } catch {
      return null;
    }
  }, []);

  /** Record a manual settlement on the sync backend. */
  const settleSplitOnServer = useCallback(
    async (serverId: string, via: "upi" | "cash", appName?: string) => {
      if (!syncReadyRef.current) return;
      try {
        await fetch(`/api/splits/${encodeURIComponent(serverId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "settle", via, appName }),
        });
      } catch {}
    },
    [],
  );

  const deleteSplitOnServer = useCallback(async (serverId: string) => {
    if (!syncReadyRef.current) return;
    try {
      await fetch(`/api/splits/${encodeURIComponent(serverId)}`, {
        method: "DELETE",
      });
    } catch {}
  }, []);

  // Cross-device sync: when the backend is configured and the user has a
  // synced session cookie, upload anything local-only and pull the canonical
  // groups/splits. Otherwise the app stays localStorage-only.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const healthResponse = await fetch("/api/health", { cache: "no-store" });
        const health = await healthResponse.json().catch(() => null);
        if (health?.data?.mode !== "sync") return;

        const first = await fetch("/api/sync", { cache: "no-store" });
        if (!first.ok) return; // not signed in to a synced account yet
        const firstJson = await first.json().catch(() => null);
        const firstData = firstJson?.data as
          | {
              groups?: SplitGroup[];
              splits?: Split[];
              notifications?: AppNotification[];
            }
          | undefined;
        if (!firstData || cancelled) return;

        syncReadyRef.current = true;

        // 0. Alerts that only exist on this device.
        const serverNotifIds = new Set(
          (firstData.notifications ?? []).map((notification) => notification.id),
        );
        for (const notification of loadNotifications()) {
          if (!notification?.id || serverNotifIds.has(notification.id)) continue;
          try {
            const response = await fetch("/api/notifications", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: notification.id,
                title: notification.title,
                detail: notification.detail,
                at: notification.at,
                read: notification.read,
              }),
            });
            if (response.ok) serverNotifIds.add(notification.id);
          } catch {}
        }

        // 1. Groups that only exist on this device.
        const serverGroupIds = new Set(
          (firstData.groups ?? []).map((group) => group.id),
        );
        const groupIdMap = new Map<string, string>();
        for (const group of groupsRef.current) {
          if (serverGroupIds.has(group.id)) continue;
          try {
            const response = await fetch("/api/groups", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: group.name, type: group.type }),
            });
            const json = await response.json().catch(() => null);
            const created = json?.data as SplitGroup | undefined;
            if (response.ok && created?.id) {
              groupIdMap.set(group.id, created.id);
              serverGroupIds.add(created.id);
            }
          } catch {}
        }

        // 2. Splits that only exist on this device.
        for (const split of splitsRef.current) {
          if (split.serverId || typeof split.id !== "number") continue;
          try {
            const mappedGroupId = split.groupId
              ? groupIdMap.get(split.groupId) ??
                (serverGroupIds.has(split.groupId) ? split.groupId : undefined)
              : undefined;
            await fetch("/api/splits", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                clientId: String(split.id),
                title: split.title,
                categoryKey: split.categoryKey,
                amount: split.amount,
                splitMode: split.splitMode ?? "equal",
                groupId: mappedGroupId,
                shares: buildSharesPayload(split, Math.round(split.amount * 100)),
              }),
            });
          } catch {}
        }

        if (cancelled) return;

        // 3. Pull the canonical state (only this user's own splits).
        const after = await fetch("/api/sync", { cache: "no-store" });
        const afterJson = await after.json().catch(() => null);
        const data = afterJson?.data as
          | {
              groups?: SplitGroup[];
              splits?: Split[];
              notifications?: AppNotification[];
            }
          | undefined;
        if (!data || cancelled) return;
        if (Array.isArray(data.groups)) {
          setGroups(data.groups);
          try {
            localStorage.setItem(GROUPS_KEY, JSON.stringify(data.groups.slice(0, 30)));
          } catch {}
        }
        if (Array.isArray(data.splits)) {
          setSplits(data.splits);
        }
        if (Array.isArray(data.notifications)) {
          const sorted = [...data.notifications].sort((a, b) =>
            a.at < b.at ? 1 : -1,
          );
          setNotifications(sorted);
          saveNotifications(sorted);
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const createGroup = useCallback(async () => {
    const name = groupName.trim();
    if (!name) return;
    if (syncReadyRef.current) {
      try {
        const response = await fetch("/api/groups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, type: groupType }),
        });
        const json = await response.json().catch(() => null);
        const created = json?.data as SplitGroup | undefined;
        if (response.ok && created) {
          saveGroups([created, ...groupsRef.current.filter((g) => g.id !== created.id)]);
          setGroupName("");
          setCreatedGroup({ name: created.name, code: created.code });
          showToast(`Group created. Code: ${created.code}`);
          pushNotification("Group created", `${created.name} (${groupType}) Â· code ${created.code}`);
          return;
        }
      } catch {}
    }
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const g: SplitGroup = { id: Date.now().toString(), name, type: groupType, code, members: ["You"], createdAt: new Date().toISOString() };
    const next = [g, ...groupsRef.current];
    saveGroups(next);
    setGroupName("");
    setCreatedGroup({ name, code });
    showToast(`Group created. Code: ${code}`);
    pushNotification("Group created", `${name} (${groupType}) Â· code ${code}`);
  }, [groupName, groupType, saveGroups, showToast, pushNotification]);

  const joinGroupWithPayload = useCallback(async (rawCode: string, payload?: { name: string; type: string; code: string; members: string[]; splits?: Array<Pick<Split, "id" | "title" | "categoryKey" | "amount" | "meta" | "delta" | "splitMode" | "participants">> } | null) => {
    const raw = rawCode.trim();
    if (!raw) return;
    const m = raw.match(/[?&]join=([^&]+)/i) || raw.match(/\/join\/([^/?#]+)/i);
    const code = (m?.[1] ? decodeURIComponent(m[1]) : raw).trim().toUpperCase();
    if (!code) return;
    if (syncReadyRef.current) {
      try {
        const response = await fetch("/api/groups/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: raw }),
        });
        const json = await response.json().catch(() => null);
        const joined = json?.data as SplitGroup | undefined;
        if (response.ok && joined) {
          saveGroups([
            joined,
            ...groupsRef.current.filter((g) => g.id !== joined.id),
          ]);
          try { localStorage.removeItem("evenly-pending-join"); } catch {}
          setGroupModal(null);
          setJoinCode("");
          showToast(`Joined ${joined.name}.`);
          pushNotification("Joined group", `Joined ${joined.name} using its invite link`);
          return;
        }
        if (response.status !== 404) {
          // For other errors, fall back to local join below.
        } else if (!payload) {
          showToast("No group found with that code.");
          return;
        }
      } catch {}
    }
    const existing = groupsRef.current.find((g) => g.code.toUpperCase() === code);
    if (existing) {
      try { localStorage.removeItem("evenly-pending-join"); } catch {}
      showToast(`You already joined ${existing.name}.`);
      setGroupModal(null);
      return;
    }
    const g: SplitGroup = {
      id: Date.now().toString(),
      name: payload?.name || `Joined group ${code}`,
      type: payload?.type || "Group",
      code,
      members: Array.from(new Set([...(payload?.members || []), "You"])),
      createdAt: new Date().toISOString(),
    };
    const next = [g, ...groupsRef.current];
    saveGroups(next);

    // Import shared splits from the invite so the joined member sees the same data.
    if (payload?.splits?.length) {
      const existingIds = new Set(splitsRef.current.map((sp) => String(sp.id)));
      const imported: Split[] = payload.splits
        .filter((sp) => !existingIds.has(String(sp.id)))
        .map((sp) => ({
          id: typeof sp.id === "number" ? sp.id : Date.now() + Math.floor(Math.random() * 1000),
          title: sp.title,
          categoryKey: sp.categoryKey || "splitmoney",
          amount: sp.amount,
          meta: sp.meta || "Shared split",
          delta: 0,
          groupId: g.id,
          groupName: g.name,
          splitMode: sp.splitMode || "equal",
          participants: sp.participants?.length ? sp.participants : g.members.filter((m) => m !== "You"),
        }));
      if (imported.length) {
        setSplits((prev) => {
          const merged = [...imported, ...prev].slice(0, 100);
          try { localStorage.setItem(SPLITS_KEY, JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
    }

    try { localStorage.removeItem("evenly-pending-join"); } catch {}
    setGroupModal(null);
    setJoinCode("");
    showToast(`Joined ${g.name}.`);
    pushNotification("Joined group", `Joined ${g.name}. Shared splits are now visible.`);
  }, [saveGroups, showToast, pushNotification]);


  const autoJoinRanRef = useRef(false);
  useEffect(() => {
    if (autoJoinRanRef.current) return;
    let rawPending: string | null = null;
    try { rawPending = localStorage.getItem("evenly-pending-join"); } catch {}
    if (!rawPending) return;
    autoJoinRanRef.current = true;
    try {
      const pending = JSON.parse(rawPending) as { code?: string; g?: string };
      const payload = decodeGroupPayload(pending?.g || null);
      if (pending?.code) {
        setJoinCode(String(pending.code).toUpperCase());
        void joinGroupWithPayload(pending.code, payload);
      }
    } catch {}
  }, [joinGroupWithPayload]);
  const joinGroup = useCallback(async () => {
    const raw = joinCode.trim();
    if (!raw) return;
    const m = raw.match(/[?&]join=([^&]+)/i) || raw.match(/\/join\/([^/?#]+)/i);
    const code = (m?.[1] ? decodeURIComponent(m[1]) : raw).trim().toUpperCase();
    const gParam = (() => { try { return new URL(raw, window.location.origin).searchParams.get("g"); } catch { return null; } })();
    await joinGroupWithPayload(code || raw, decodeGroupPayload(gParam));
  }, [joinCode, joinGroupWithPayload]);

  const copyGroupLink = useCallback(async (code: string) => {
    const g = groups.find((x) => x.code.toUpperCase() === code.toUpperCase());
    const groupSplits = g
      ? splits.filter((sp) => sp.groupId === g.id).slice(0, 8).map((sp) => ({
          id: sp.id,
          title: sp.title,
          categoryKey: sp.categoryKey,
          amount: sp.amount,
          meta: sp.meta,
          delta: sp.delta,
          splitMode: sp.splitMode || "equal",
          participants: sp.participants || [],
        }))
      : [];
    const payload = g ? btoa(unescape(encodeURIComponent(JSON.stringify({ name: g.name, type: g.type, code: g.code, members: g.members, splits: groupSplits })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "") : "";
    const link = `${window.location.origin}/home?join=${encodeURIComponent(code)}${payload ? `&g=${payload}` : ""}`;
    try { await navigator.clipboard.writeText(link); showToast("Group link copied."); }
    catch {
      try {
        const area = document.createElement("textarea");
        area.value = link;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand("copy");
        document.body.removeChild(area);
        showToast(
          copied
            ? "Group link copied."
            : "Couldn't copy automatically. Share the group code instead.",
        );
      } catch {
        showToast("Couldn't copy automatically. Share the group code instead.");
      }
    }
  }, [groups, showToast]);



  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(next);
      return next;
    });
    if (syncReadyRef.current) {
      void fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      }).catch(() => undefined);
    }
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications(() => {
      try { localStorage.setItem(NOTIF_KEY, "[]"); } catch {}
      return [];
    });
    if (syncReadyRef.current) {
      void fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      }).catch(() => undefined);
    }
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
    pickerDenied: contactsPickerDenied,
    consentGiven: contactsConsentGiven,
    grantAndSync: grantAndSyncContacts,
    syncDevice: syncDeviceContacts,
    importContacts,
  } = usePayContacts();
  const contactFileRef = useRef<HTMLInputElement | null>(null);
  const contactsPickerReady = canUseContactPicker && !contactsPickerDenied;
  const [contactConsentOpen, setContactConsentOpen] = useState(false);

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
    const target = splitsRef.current.find((item) => item.id === id);
    setSplits((prev) => prev.filter((item) => item.id !== id));
    if (target?.serverId) void deleteSplitOnServer(target.serverId);
    showToast("Split deleted");
    pushNotification("Split deleted", "A split was removed from your list.");
  }, [showToast, pushNotification, deleteSplitOnServer]);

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
    setSplitMode("equal");
    setSplitPeople(2);
    setSplitNames("");
    setCustomShares({});
    setFabOpen(false);
  }, []);

  const closeSheet = useCallback(() => {
    setSheetCard(null);
    setCustomShares({});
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
    if (!contactsPickerReady) {
      contactFileRef.current?.click();
      return;
    }
    // Ask for permission inside Evenly first; only the "Allow & sync" tap
    // opens the phone's contact picker.
    if (!contactsConsentGiven) {
      setContactConsentOpen(true);
      return;
    }
    const saved = await syncDeviceContacts();
    if (saved) showToast("Contacts synced.");
  }, [contactsPickerReady, contactsConsentGiven, syncDeviceContacts, showToast]);

  const handleAllowContacts = useCallback(async () => {
    setContactConsentOpen(false);
    const saved = await grantAndSyncContacts();
    if (saved) showToast("Contacts synced.");
  }, [grantAndSyncContacts, showToast]);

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
        ? "Bill scanned - enter the amount to split"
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

      const totalMinor = minorFromInput(splitAmount);
      if (totalMinor <= 0) {
        showToast("Enter an amount greater than zero");
        return;
      }

      const people = Math.max(2, splitPeople);
      const others = parseSplitNames(people, splitNames);
      const othersMinor = others.map((_, index) =>
        minorFromInput(customShares[String(index)] ?? ""),
      );
      const othersSum = othersMinor.reduce((sum, value) => sum + value, 0);

      let yourShareMinor: number;
      let shares: { name: string; amountMinor: number }[];

      if (splitMode === "custom") {
        if (othersSum >= totalMinor) {
          showToast("Other people's shares must be less than the total");
          return;
        }
        yourShareMinor = totalMinor - othersSum;
        shares = [
          { name: "You", amountMinor: yourShareMinor },
          ...others.map((name, index) => ({
            name,
            amountMinor: othersMinor[index],
          })),
        ];
      } else {
        // Equal split in paise; any leftover paise go to the first people so
        // the shares always add up to the exact total.
        const base = Math.floor(totalMinor / people);
        const remainder = totalMinor % people;
        const shareFor = (index: number) => base + (index < remainder ? 1 : 0);
        yourShareMinor = shareFor(0);
        shares = [
          { name: "You", amountMinor: yourShareMinor },
          ...others.map((name, index) => ({
            name,
            amountMinor: shareFor(index + 1),
          })),
        ];
      }

      const delta = Math.round((totalMinor - yourShareMinor) / 100);
      const perPersonMinor = shares.length > 1 ? Math.max(...shares.map((s) => s.amountMinor)) : totalMinor;
      const title =
        splitTitle.trim() || DEFAULT_TITLES[sheetCard.key] || sheetCard.label;

      const newId = Date.now();
      const newSplit: Split = {
        id: newId,
        title,
        categoryKey: sheetCard.key,
        amount: Math.round(totalMinor / 100),
        meta:
          splitMode === "custom"
            ? `You paid Ã‚Â· custom split with ${people - 1} ${people - 1 === 1 ? "person" : "people"}`
            : `You paid Ã‚Â· split with ${people - 1} ${people - 1 === 1 ? "person" : "people"}`,
        delta,
        peopleCount: people,
        participants: ["You", ...others],
        shares,
        splitMode,
      };
      setSplits((previous) => [newSplit, ...previous]);
      void pushSplit(newSplit);
      setSheetCard(null);
      setCustomShares({});
      showToast(
        splitMode === "custom"
          ? `Split added - your share ${inr(Math.round(yourShareMinor / 100))}`
          : `Split added - ${inr(Math.round(perPersonMinor / 100))} per person`,
      );
      pushNotification(
        "Split added",
        `${title} Ã‚Â· ${inr(Math.round(totalMinor / 100))} total Ã‚Â· your share ${inr(Math.round(yourShareMinor / 100))}`,
      );
      setUpiTarget({
        title,
        amount: Math.max(1, Math.round((splitMode === "custom" ? yourShareMinor : perPersonMinor) / 100)),
        note: `Evenly: ${title}`,
        splitId: newId,
      });
    },
    [sheetCard, splitAmount, splitTitle, splitPeople, splitNames, customShares, splitMode, showToast, pushNotification, pushSplit],
  );

  const handleScanSplitCreated = useCallback(
    (summary: {
      id: string;
      title: string;
      amount: number;
      participantCount: number;
      yourShareMinor: number;
      synced?: boolean;
    }) => {
      const friends = Math.max(0, summary.participantCount - 1);
      const newId = Date.now();
      const yourShare = Math.max(
        1,
        Math.round(summary.yourShareMinor > 0 ? summary.yourShareMinor / 100 : summary.amount / Math.max(1, summary.participantCount)),
      );
      const serverId =
        summary.synced || summary.id.startsWith("spl_")
          ? summary.id
          : undefined;
      const newSplit: Split = {
        id: newId,
        serverId,
        title: summary.title,
        categoryKey: "bills",
        amount: summary.amount,
        meta: `You paid Ã‚Â· split with ${friends} ${
          friends === 1 ? "friend" : "friends"
        }`,
        delta: Math.max(
          0,
          Math.round(summary.amount - summary.yourShareMinor / 100),
        ),
        peopleCount: Math.max(1, summary.participantCount),
      };
      setSplits((previous) => [newSplit, ...previous]);
      if (!serverId) void pushSplit(newSplit);
      setUpiTarget({ title: summary.title, amount: yourShare, note: `Evenly: ${summary.title}`, splitId: newId });
    },
    [pushSplit],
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

  const contactSyncControls = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {contactsPickerReady ? (
          <button
            type="button"
            className="home-filter-clear"
            style={{ padding: "8px 12px" }}
            onClick={() => void handleSyncContacts()}
            disabled={contactsSyncing}
            aria-expanded={!contactsConsentGiven ? contactConsentOpen : undefined}
          >
            {contactsSyncing
              ? "Syncing..."
              : contactsConsentGiven
                ? "Sync phone contacts"
                : "Sync contacts"}
          </button>
        ) : (
          <button
            type="button"
            className="home-filter-clear"
            style={{ padding: "8px 12px" }}
            onClick={() => contactFileRef.current?.click()}
            disabled={contactsSyncing}
          >
            {contactsSyncing
              ? "Importing..."
              : canUseContactPicker
                ? "Import .vcf file"
                : "Sync contacts (.vcf)"}
          </button>
        )}
        {contactsPickerReady && (
          <button
            type="button"
            className="home-filter-clear"
            style={{ padding: "8px 12px" }}
            onClick={() => contactFileRef.current?.click()}
            disabled={contactsSyncing}
          >
            Import .vcf
          </button>
        )}
      </div>
      {contactsPickerReady && !contactsConsentGiven && contactConsentOpen && (
        <div
          role="region"
          aria-label="Contacts permission"
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            background: "#fff8ef",
            border: "1px solid rgba(138,90,26,0.18)",
            fontSize: 12,
            color: "#4a3728",
            lineHeight: 1.5,
          }}
        >
          <p style={{ margin: "0 0 4px", fontWeight: 700 }}>
            Allow Evenly to access your contacts?
          </p>
          <p style={{ margin: "0 0 8px" }}>
            We open your phone&apos;s contact picker so you choose what to share,
            then find friends already on Evenly. Phone numbers are hashed before
            they are stored and never kept raw.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="home-filter-clear"
              style={{ padding: "8px 12px" }}
              onClick={() => void handleAllowContacts()}
              disabled={contactsSyncing}
            >
              {contactsSyncing ? "Syncing..." : "Allow & sync contacts"}
            </button>
            <button
              type="button"
              className="home-filter-clear"
              style={{ padding: "8px 12px" }}
              onClick={() => setContactConsentOpen(false)}
              disabled={contactsSyncing}
            >
              Not now
            </button>
          </div>
        </div>
      )}
      {!canUseContactPicker && (
        <p style={{ margin: 0, fontSize: 11, color: "#7a6a5a", lineHeight: 1.45 }}>
          This browser can&apos;t open your phone&apos;s contact list directly. Import a .vcf file exported from your Contacts app.
        </p>
      )}
      {contactsPickerDenied && (
        <p style={{ margin: 0, fontSize: 11, color: "#9a6a52", lineHeight: 1.45 }}>
          Contacts access is blocked in this browser. Import a .vcf file, or allow contacts in your browser&apos;s site settings.
        </p>
      )}
      {contactsMessage && (
        <p style={{ margin: 0, fontSize: 11, color: "#4a7a5a" }}>{contactsMessage}</p>
      )}
      {contactsError && (
        <p style={{ margin: 0, fontSize: 11, color: "#b04a3a" }}>{contactsError}</p>
      )}
      <input
        ref={contactFileRef}
        type="file"
        accept=".vcf,text/vcard"
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          event.target.value = "";
          void handleContactFile(file);
        }}
      />
    </div>
  );

  return (
    <MotionConfig reducedMotion="never">
      <div className="home-screen">
        <div className="home-ambient" aria-hidden="true">
          <span className="home-orb home-orb--one" />
          <span className="home-orb home-orb--two" />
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
                        No matches for "{query.trim()}". Try a group name, person, or split like food or cab.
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
                                      <small>{s.title} Ã‚Â· owes you</small>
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
                                      <small>
                                        {s.paidByName && s.paidByName !== "You" && s.paidByName !== "Someone else"
                                          ? `To repay ${s.paidByName}`
                                          : "To repay"}
                                      </small>
                                    </span>
                                    <span className="home-balance-row-right">
                                      <strong className="home-balance-row-amount home-balance-row-amount--owe">-{inr(amt)}</strong>
                                      <button
                                        type="button"
                                        className="home-balance-pay-btn"
                                        onClick={() =>
                                          setUpiTarget({
                                            title: s.title,
                                            amount: amt,
                                            note: `Evenly: ${s.title}`,
                                            splitId: s.id,
                                            payeeVpa: s.paidByUpiVpa ?? undefined,
                                            payeeName:
                                              s.paidByName && s.paidByName !== "You" && s.paidByName !== "Someone else"
                                                ? s.paidByName
                                                : undefined,
                                          })
                                        }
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
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="home-filter-clear" onClick={() => setGroupModal("join")} style={{ padding: "8px 12px" }}>Join with link/code</button>
                      <button type="button" className="home-filter-clear" onClick={() => setGroupModal("create")} style={{ padding: "8px 12px" }}>+ Create group</button>
                    </div>
                  </div>
                  {visibleGroups.length === 0 ? (
                    <p className="home-people-empty">
                      {normalizedQuery
                        ? `No groups match Ã¢â‚¬Å“${query.trim()}Ã¢â‚¬Â.`
                        : "Create a group for flatmates or shared expenses and share the link."}
                    </p>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                            {visibleGroups.map((g) => (
                        <div key={g.id} className="home-bill" style={{ alignItems: "center", cursor: "pointer" }} role="button" tabIndex={0} onClick={() => { window.location.href = `/group?id=${encodeURIComponent(g.id)}`; }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); window.location.href = `/group?id=${encodeURIComponent(g.id)}`; } }}>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="home-bill-label" style={{ fontWeight: 700 }}>{g.name}</div>
                            <div style={{ fontSize: 12, color: "#7a6a5a", marginTop: 4 }}>{g.type} · Code: {g.code} · {g.members.length} member(s)</div>
                          </div>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                            <span style={{ fontSize: 12, color: "#9a6a52", fontWeight: 700 }}>Open</span>
                            <button type="button" className="home-filter-clear" onClick={(e) => { e.stopPropagation(); void copyGroupLink(g.code); }} style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>Copy link</button>
                          </div>
                        </div>
                      ))}                    </div>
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
                        {normalizedQuery ? `No splits match "${query.trim()}".` : "No splits yet. Tap $ to add your first one."}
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
                    <button type="button" onClick={clearNotifications} style={{ border: "none", background: "transparent", color: "#9a6a52", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>Clear all</button>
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
                              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6b5a4a" }}>{g.type} Ã‚Â· Code {g.code} Ã‚Â· {g.members.length} member(s)</p>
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
              <span aria-hidden="true" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, fontFamily: "inherit" }}>{"\u20B9"}</span>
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
                      : "Starting camera..."}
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
                        No contacts yet. Sync your phone contacts from
                        Profile Ã¢â€ â€™ Friends &amp; contacts, or import a .vcf file.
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

                {contactSyncControls}

                {contacts.length > 0 ? (
                  <div className="home-payee-list">
                    {contacts.map((person) => (
                      <button
                        key={person.key}
                        type="button"
                        className="home-payee"
                        disabled={!person.registered}
                        onClick={() => {
                          closePayeePicker();
                          setUpiTarget({
                            title: `Pay ${person.name}`,
                            amount: 0,
                            note: "Evenly payment",
                            payeeVpa: person.upiVpa ?? undefined,
                            payeeName: person.name,
                          });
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
                          Ã¢â€ â€™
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
                    <span className="home-sheet-eyebrow">Add a split</span>
                    <h2 id="split-sheet-title" className="home-sheet-title">
                      {sheetCard.label}
                    </h2>
                  </div>
                  <button type="button" className="home-sheet-close" onClick={closeSheet} aria-label="Close">
                    <CloseIcon />
                  </button>
                </div>

                {sheetCard && (() => {
                  const people = Math.max(2, splitPeople);
                  const others = parseSplitNames(people, splitNames);
                  const totalMinor = minorFromInput(splitAmount);
                  const othersMinor = others.map((_, index) =>
                    minorFromInput(customShares[String(index)] ?? ""),
                  );
                  const othersSum = othersMinor.reduce((sum, value) => sum + value, 0);
                  const equalBase = people > 0 ? Math.floor(totalMinor / people) : 0;
                  const equalRemainder = people > 0 ? totalMinor % people : 0;
                  const equalEach = Math.ceil(totalMinor / people);
                  const equalYourShare = equalBase + (equalRemainder > 0 ? 1 : 0);
                  const yourShareMinor =
                    splitMode === "custom"
                      ? Math.max(0, totalMinor - othersSum)
                      : equalYourShare;
                  const customValid =
                    splitMode !== "custom" || (totalMinor > 0 && othersSum < totalMinor);
                  const equalPreview = splitMode === "custom" ? yourShareMinor : equalEach;
                  return (
                    <form className="home-sheet-form" onSubmit={handleAddSplit}>
                      <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                        <span>
                          {people} {people === 1 ? "person" : "people"} · {" "}
                          {splitMode === "custom" ? "Custom split" : "Equal split"}
                        </span>
                        <strong>
                          {totalMinor > 0
                            ? `Your share ${inr(Math.round(equalPreview / 100))}`
                            : "Enter the total amount to split"}
                        </strong>
                      </div>

                      <label className="home-field">
                        <span>What was it for?</span>
                        <input
                          type="text"
                          value={splitTitle}
                          onChange={(event) => setSplitTitle(event.target.value)}
                          placeholder="e.g. Dinner, cab, groceries"
                          maxLength={48}
                          required
                        />
                      </label>

                      <label className="home-field">
                        <span>Total amount</span>
                        <div className="home-amount-wrap">
                          <span className="home-amount-prefix" aria-hidden="true">₹</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="1"
                            step="0.01"
                            value={splitAmount}
                            onChange={(event) => setSplitAmount(event.target.value)}
                            placeholder="0"
                            required
                          />
                        </div>
                      </label>

                      <div className="home-field">
                        <span>How many people are splitting? (including you)</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <button
                            type="button"
                            className="split-hub-stepper-btn"
                            onClick={() => setSplitPeople((p) => Math.max(2, p - 1))}
                            aria-label="Decrease people"
                          >
                            −
                          </button>
                          <span className="split-hub-stepper-val" style={{ minWidth: 28, textAlign: "center" }}>
                            {people}
                          </span>
                          <button
                            type="button"
                            className="split-hub-stepper-btn is-plus"
                            onClick={() => setSplitPeople((p) => Math.min(20, p + 1))}
                            aria-label="Increase people"
                          >
                            +
                          </button>
                          <span style={{ fontSize: 13, color: "#7a6a5a" }}>people</span>
                        </div>
                      </div>

                      <label className="home-field">
                        <span>Names of the others (optional)</span>
                        <input
                          type="text"
                          value={splitNames}
                          onChange={(event) => setSplitNames(event.target.value)}
                          placeholder="e.g. Ayesha, Sara, Rohan"
                          maxLength={140}
                        />
                      </label>

                      <div>
                        <p className="home-field" style={{ margin: "0 0 8px" }}>
                          <span>How should it be split?</span>
                        </p>
                        <div className="home-split-tabs" role="tablist" aria-label="Split type">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={splitMode === "equal"}
                            className={`home-split-tab${splitMode === "equal" ? " is-active" : ""}`}
                            onClick={() => setSplitMode("equal")}
                          >
                            Equal
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={splitMode === "custom"}
                            className={`home-split-tab${splitMode === "custom" ? " is-active" : ""}`}
                            onClick={() => setSplitMode("custom")}
                          >
                            Custom amounts
                          </button>
                        </div>
                      </div>

                      {splitMode === "custom" ? (
                        <div className="home-scanflow-block">
                          <div className="home-scanflow-block-head">
                            <strong>Each person&apos;s share</strong>
                            <span
                              className={`home-scanflow-reconcile${
                                totalMinor > 0 && othersSum < totalMinor ? " is-ok" : " is-off"
                              }`}
                            >
                              {totalMinor > 0
                                ? othersSum < totalMinor
                                  ? `Your share ${inr(Math.round((totalMinor - othersSum) / 100))}`
                                  : "Shares exceed the total"
                                : "Enter a total first"}
                            </span>
                          </div>
                          <div className="home-share-row">
                            <span>
                              You
                              <em className="home-person-you">you</em>
                            </span>
                            <strong>{inr(Math.round(yourShareMinor / 100))}</strong>
                          </div>
                          {others.map((name, index) => (
                            <div key={`${name}-${index}`} className="home-share-row">
                              <span>{name}</span>
                              <div className="home-amount-wrap">
                                <span className="home-amount-prefix" aria-hidden="true">₹</span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min="0"
                                  step="0.01"
                                  value={customShares[String(index)] ?? ""}
                                  onChange={(event) =>
                                    setCustomShares((previous) => ({
                                      ...previous,
                                      [String(index)]: event.target.value,
                                    }))
                                  }
                                  placeholder="0.00"
                                  aria-label={`${name}'s share`}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="home-sheet-preview">
                          <span>
                            Split equally between you and {others.length}{" "}
                            {others.length === 1 ? "other" : "others"}
                          </span>
                          <strong>
                            {totalMinor > 0
                              ? `${inr(Math.round(equalEach / 100))} each`
                              : "Each person pays an equal share"}
                          </strong>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="home-sheet-submit"
                        disabled={totalMinor <= 0 || !customValid}
                      >
                        Add split
                      </button>
                    </form>
                  );
                })()}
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
          const synced = splitsRef.current.find((x) => x.id === id);
          setSplits((prev) =>
            prev.map((x) =>
              x.id === id
                ? { ...x, delta: 0, meta: x.meta.includes(label) ? x.meta : `${x.meta} Ã‚Â· ${label}` }
                : x,
            ),
          );
          if (synced?.serverId) {
            void settleSplitOnServer(synced.serverId, via, appName);
          }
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
                    <p style={{ margin: "10px 0 0", fontSize: 12, color: "#6b5a4a" }}>Split between <strong>{membersCount} people</strong>{validAmount ? ` Ã‚Â· ${inr(perPerson)} each` : ""}</p>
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
                          meta: `You paid Ã‚Â· split with ${count - 1} people`,
                          delta: amt - each,
                          peopleCount: count,
                          participants: selectedGroup.members.length ? selectedGroup.members : ["You"],
                          groupId: selectedGroup.id,
                          groupName: selectedGroup.name,
                        };
                        setSplits((prev) => [split, ...prev]);
                        void pushSplit(split);
                        pushNotification("Group split added", `${selectedGroup.name} Ã‚Â· ${inr(amt)} split between ${count} people.`);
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
                    <strong>{card.label} Ã‚Â· {selectedSplit.title}</strong>
                  </div>
                  <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                    <span>How it was split</span>
                    <strong>Total {inr(selectedSplit.amount)} Ã‚Â· {people} people Ã‚Â· {inr(perPerson)} each</strong>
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
                    <strong>
                      {inr(perPerson)} Ã‚Â·{" "}
                      {selectedSplit.delta < 0
                        ? `you owe ${inr(Math.abs(selectedSplit.delta))}`
                        : `you get back ${inr(Math.max(0, selectedSplit.delta))}`}
                    </strong>
                  </div>
                  {selectedSplit.delta < 0 && (
                    <>
                      <div className="home-sheet-preview" style={{ marginTop: 0 }}>
                        <span>Paid by</span>
                        <strong>
                          {selectedSplit.paidByName && selectedSplit.paidByName !== "You" && selectedSplit.paidByName !== "Someone else"
                            ? selectedSplit.paidByName
                            : "Someone else"}
                        </strong>
                      </div>
                      <button
                        type="button"
                        className="home-sheet-submit"
                        onClick={() => {
                          const target = selectedSplit;
                          setSelectedSplit(null);
                          setUpiTarget({
                            title: target.title,
                            amount: Math.abs(target.delta),
                            note: `Evenly: ${target.title}`,
                            splitId: target.id,
                            payeeVpa: target.paidByUpiVpa ?? undefined,
                            payeeName:
                              target.paidByName && target.paidByName !== "You" && target.paidByName !== "Someone else"
                                ? target.paidByName
                                : undefined,
                          });
                        }}
                      >
                        Pay now
                      </button>
                    </>
                  )}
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
                  <input type="text" value={payPhoneNote} onChange={(e) => setPayPhoneNote(e.target.value)} placeholder="What's this for?" />
                </label>
                <p style={{ margin: 0, fontSize: 12, color: "#7a6a5a", lineHeight: 1.5 }}>Evenly won't collect money. This opens your UPI app to pay.</p>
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
          <motion.div className="home-sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => { if (e.target === e.currentTarget) { setGroupModal(null); setCreatedGroup(null); } }}>
            <motion.div className="home-sheet" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} role="dialog" aria-modal="true">
              <span className="home-sheet-grip" aria-hidden="true" />
              <div className="home-sheet-head">
                <div className="home-sheet-heading">
                  <span className="home-sheet-eyebrow">Group</span>
                  <h2 className="home-sheet-title">{groupModal === "create" ? (createdGroup ? "Group created" : "Create a group") : "Join with a link"}</h2>
                </div>
                <button type="button" className="home-sheet-close" onClick={() => { setGroupModal(null); setCreatedGroup(null); }} aria-label="Close"><CloseIcon /></button>
              </div>

              {groupModal === "create" ? (
                createdGroup ? (
                  <div className="home-sheet-form">
                    <p style={{ margin: 0, fontSize: 14, color: "#1a1208", fontWeight: 600 }}>{createdGroup.name}</p>
                    <p style={{ margin: 0, fontSize: 13, color: "#6b5a4a", lineHeight: 1.5 }}>
                      Share this link or code so people can join this group.
                    </p>
                    <label className="home-field">
                      <span>Group code</span>
                      <input type="text" value={createdGroup.code} readOnly />
                    </label>
                    <label className="home-field">
                      <span>Shareable link</span>
                      <input
                        type="text"
                        readOnly
                        value={typeof window !== "undefined" ? `${window.location.origin}/home?join=${encodeURIComponent(createdGroup.code)}` : `/home?join=${encodeURIComponent(createdGroup.code)}`}
                      />
                    </label>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button type="button" className="home-sheet-submit" onClick={() => void copyGroupLink(createdGroup.code)}>Copy link</button>
                      <button
                        type="button"
                        className="home-filter-clear"
                        style={{ padding: "12px 14px" }}
                        onClick={async () => {
                          const link = `${window.location.origin}/home?join=${encodeURIComponent(createdGroup.code)}`;
                          if (navigator.share) {
                            try { await navigator.share({ title: createdGroup.name, text: `Join my Evenly group: ${createdGroup.name}`, url: link }); return; } catch {}
                          }
                          await copyGroupLink(createdGroup.code);
                        }}
                      >
                        Share
                      </button>
                    </div>
                    <button type="button" className="home-filter-clear" style={{ padding: "10px 12px", alignSelf: "flex-start" }} onClick={() => { setGroupModal(null); setCreatedGroup(null); }}>Done</button>
                  </div>
                ) : (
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
                )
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

