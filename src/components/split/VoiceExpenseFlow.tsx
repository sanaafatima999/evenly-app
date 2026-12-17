"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { allocateEqual, allocateProportional } from "~/lib/split/allocate";
import {
  detectTranscriptScript,
  parseExpenseLocally,
} from "~/lib/ai/local-parse";

/**
 * AI Voice Expense Entry.
 *
 * - Speech is captured with the browser's real SpeechRecognition API (en-IN /
 *   en-US); there is no simulated transcript.
 * - Understanding happens on the server via /api/ai/expense/parse, which calls
 *   the configured AI model and validates its JSON before returning.
 * - Nothing is saved until the user confirms the preview. Identified people
 *   must be chosen deliberately; a spoken name never triggers a payment.
 */

type Step = "listen" | "people" | "preview" | "done";

interface MatchCandidate {
  id: string;
  name: string;
  avatarUrl: string | null;
  upiReady: boolean;
  score: number;
  source: "contact" | "directory";
}

interface Person {
  key: string;
  userId: string | null;
  name: string;
  isCreator: boolean;
  spokenName: string | null;
  amountMinor: number | null;
  candidates: MatchCandidate[];
  resolved: boolean;
}

interface Draft {
  totalMinor: number | null;
  description: string | null;
  merchant: string | null;
  category: string | null;
  date: string | null;
  splitMode: "equal" | "unequal" | "item" | null;
  participants: { name: string; amountMinor: number | null; isCreator: boolean }[];
  paidBy: string | null;
  paymentStatus: string | null;
  missing: string[];
  question: string | null;
}

interface CreatedBill {
  bill: {
    id: string;
    merchant_name: string | null;
    bill_total_minor: number;
    synced?: boolean;
  };
  participants: {
    id: string;
    user_id: string | null;
    display_name: string;
    share_minor: number;
  }[];
}

interface SpeechAlternative {
  transcript: string;
}
interface SpeechResult {
  isFinal: boolean;
  [index: number]: SpeechAlternative;
}
interface SpeechResultList {
  length: number;
  [index: number]: SpeechResult;
}
interface SpeechEvent {
  resultIndex: number;
  results: SpeechResultList;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  showToast: (message: string) => void;
  onCreated: (summary: {
    id: string;
    title: string;
    amount: number;
    participantCount: number;
    yourShareMinor: number;
    synced?: boolean;
  }) => void;
}

const CATEGORY_OPTIONS = [
  ["food", "Food"],
  ["cabs", "Cabs"],
  ["shopping", "Shopping"],
  ["bills", "Bills"],
  ["groceries", "Groceries"],
  ["hospital", "Hospital"],
  ["other", "Other"],
] as const;

const VOICE_HINT =
  "Try “1,800 on lunch with Ayesha and Sara” — in any language you speak.";

/** Spoken languages supported by the browser speech engine in India. */
const SUPPORTED_SPEECH_LANGS = [
  "en-IN",
  "hi-IN",
  "bn-IN",
  "mr-IN",
  "ta-IN",
  "te-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "pa-IN",
  "or-IN",
  "as-IN",
  "ur-IN",
];

const LANG_LABEL: Record<string, string> = {
  "en-IN": "English",
  "hi-IN": "हिन्दी",
  "bn-IN": "বাংলা",
  "mr-IN": "मराठी",
  "ta-IN": "தமிழ்",
  "te-IN": "తెలుగు",
  "gu-IN": "ગુજરાતી",
  "kn-IN": "ಕನ್ನಡ",
  "ml-IN": "മലയാളം",
  "pa-IN": "ਪੰਜਾਬੀ",
  "or-IN": "ଓଡ଼ିଆ",
  "as-IN": "অসমীয়া",
  "ur-IN": "اردو",
};

const SCRIPT_LANG: Array<[RegExp, string]> = [
  [/[\u0900-\u097f]/, "hi-IN"],
  [/[\u0980-\u09ff]/, "bn-IN"],
  [/[\u0a00-\u0a7f]/, "pa-IN"],
  [/[\u0a80-\u0aff]/, "gu-IN"],
  [/[\u0b00-\u0b7f]/, "or-IN"],
  [/[\u0b80-\u0bff]/, "ta-IN"],
  [/[\u0c00-\u0c7f]/, "te-IN"],
  [/[\u0c80-\u0cff]/, "kn-IN"],
  [/[\u0d00-\u0d7f]/, "ml-IN"],
  [/[\u0600-\u06ff]/, "ur-IN"],
];

function scriptToLang(text: string): string | null {
  for (const [pattern, code] of SCRIPT_LANG) {
    if (pattern.test(text)) return code;
  }
  return null;
}

/**
 * Languages that share a script (Hindi and Marathi both use Devanagari). If the
 * user is already speaking one of them we keep it instead of flip-flopping.
 */
const SHARED_SCRIPT_PEERS: Record<string, string[]> = {
  "hi-IN": ["mr-IN"],
  "mr-IN": ["hi-IN"],
};

function shouldSwitchToLang(detected: string, current: string): boolean {
  if (detected === current) return false;
  if (SHARED_SCRIPT_PEERS[current]?.includes(detected)) return false;
  return true;
}

/** Cap mid-session language switches so recognition can never loop. */
const MAX_LANG_RESTARTS = 4;

/**
 * Pick the starting recognition language from the device/browser languages.
 * Indian-language phones start in their own language; everything else starts
 * with Indian English which also handles Hinglish phrases.
 */
function detectBrowserSpeechLang(): string {
  if (typeof navigator === "undefined") return "en-IN";
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter(Boolean) as string[];
  for (const raw of candidates) {
    const locale = raw.replace("_", "-");
    const exact = SUPPORTED_SPEECH_LANGS.find(
      (code) => code.toLowerCase() === locale.toLowerCase(),
    );
    if (exact) return exact;
    const base = locale.split("-")[0]?.toLowerCase();
    const byBase = SUPPORTED_SPEECH_LANGS.find((code) =>
      code.toLowerCase().startsWith(`${base}-`),
    );
    if (byBase && base !== "en") return byBase;
  }
  return "en-IN";
}

function toMinor(value: string | number | null): number {
  const numeric =
    typeof value === "number"
      ? value
      : value === null || value === ""
        ? NaN
        : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100);
}

function inr(minor: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

function speechCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const scoped = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return scoped.SpeechRecognition ?? scoped.webkitSpeechRecognition ?? null;
}

function speakText(text: string, lang = "en-IN") {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 1;
    window.speechSynthesis.speak(u);
  } catch {}
}

export default function VoiceExpenseFlow({
  open,
  onClose,
  showToast,
  onCreated,
}: Props) {
  const [step, setStep] = useState<Step>("listen");
  const [supported, setSupported] = useState(true);
  const [lang, setLang] = useState("en-IN");
  const langRef = useRef("en-IN");
  const errorRef = useRef<string | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [transcript, setTranscript] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);

  const [profile, setProfile] = useState<{
    id: string;
    full_name: string | null;
  } | null>(null);
  const [people, setPeople] = useState<Person[]>([]);

  const [totalInput, setTotalInput] = useState("");
  const [description, setDescription] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState<string>("other");
  const [date, setDate] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [mode, setMode] = useState<"equal" | "unequal">("equal");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [includeCreator, setIncludeCreator] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MatchCandidate[]>([]);
  const [searching, setSearching] = useState(false);

  const [correctionText, setCorrectionText] = useState("");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<CreatedBill | null>(null);

  const recognitionRef = useRef<Recognition | null>(null);
  /** Text locked in from earlier recognition sessions (including restarts). */
  const committedRef = useRef("");
  const liveRef = useRef("");
  const restartingRef = useRef(false);
  const restartCountRef = useRef(0);
  const correctionRef = useRef(false);
  const openRef = useRef(false);
  const submitKeyRef = useRef<string | null>(null);
  const wantListeningRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const [usingRecorder, setUsingRecorder] = useState(false);

  const reset = useCallback(() => {
    committedRef.current = "";
    liveRef.current = "";
    restartingRef.current = false;
    restartCountRef.current = 0;
    wantListeningRef.current = false;
    try { mediaRecorderRef.current?.stop(); } catch {}
    mediaRecorderRef.current = null;
    mediaChunksRef.current = [];
    setUsingRecorder(false);
    setStep("listen");
    setListening(false);
    setInterim("");
    setTranscript("");
    setProcessing(false);
    setError(null);
    setQuestion(null);
    setPeople([]);
    setTotalInput("");
    setDescription("");
    setMerchant("");
    setCategory("other");
    setDate("");
    setPaymentStatus(null);
    setMode("equal");
    setCustom({});
    setIncludeCreator(true);
    setSearchQuery("");
    setSearchResults([]);
    setCorrectionText("");
    setCreating(false);
    setCreated(null);
    submitKeyRef.current = null;
  }, []);

  // Resolve the signed-in user so the payer is always a real profile.
  useEffect(() => {
    if (!open) {
      openRef.current = false;
      restartingRef.current = false;
      recognitionRef.current?.abort();
      return;
    }
    openRef.current = true;

    // Recognise the language the device is set to (English, Hindi, Bengali,
    // Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Odia,
    // Assamese or Urdu). Script detection can switch it mid-session.
    const detectedLang = detectBrowserSpeechLang();
    langRef.current = detectedLang;
    setLang(detectedLang);

    let cancelled = false;
    const supportsSpeech = Boolean(speechCtor());
    fetch("/api/users")
      .then(async (response) => {
        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(json?.error?.message ?? "Sign in to add an expense.");
        }
        return (json?.data ?? null) as {
          id: string;
          full_name: string | null;
        } | null;
      })
      .then((data) => {
        if (cancelled) return;
        setSupported(supportsSpeech);
        if (!data) return;
        setProfile(data);
        setPeople((previous) =>
          previous.some((person) => person.isCreator)
            ? previous
            : [
                {
                  key: data.id,
                  userId: data.id,
                  name: data.full_name ?? "You",
                  isCreator: true,
                  spokenName: null,
                  amountMinor: null,
                  candidates: [],
                  resolved: true,
                },
              ],
        );
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [open, reset]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
    },
    [],
  );

  const currentDraft = useCallback((): Draft => {
    let customSum = 0;
    for (const person of people) {
      if (person.isCreator) continue;
      customSum += toMinor(custom[person.key] ?? "");
    }
    const total = toMinor(totalInput);
    const creatorAmount =
      mode === "unequal"
        ? includeCreator
          ? Math.max(0, total - customSum)
          : 0
        : null;

    return {
      totalMinor: total || null,
      description: description || null,
      merchant: merchant || null,
      category: category as Draft["category"],
      date: date || null,
      splitMode: mode,
      participants: people.map((person) => ({
        name: person.isCreator ? "You" : person.name,
        amountMinor: person.isCreator
          ? creatorAmount
          : mode === "unequal"
            ? toMinor(custom[person.key] ?? "") || 0
            : null,
        isCreator: person.isCreator,
      })),
      paidBy: "You",
      paymentStatus,
      missing: [],
      question: null,
    };
  }, [
    totalInput,
    description,
    merchant,
    category,
    date,
    mode,
    people,
    custom,
    paymentStatus,
    includeCreator,
  ]);

  const applyDraft = useCallback(
    (draft: Draft, matches: Record<string, MatchCandidate[]>) => {
      setTotalInput(draft.totalMinor ? String(draft.totalMinor / 100) : "");
      setDescription(draft.description ?? draft.merchant ?? "");
      setMerchant(draft.merchant ?? "");
      setCategory(draft.category ?? "other");
      setDate(draft.date ?? "");
      setPaymentStatus(draft.paymentStatus ?? null);
      setQuestion(draft.question ?? null);

      const spokenMode =
        draft.splitMode === "unequal" || draft.splitMode === "item"
          ? "unequal"
          : "equal";
      setMode(spokenMode);

      setPeople((previous) => {
        const creator =
          previous.find((person) => person.isCreator) ??
          (profile
            ? {
                key: profile.id,
                userId: profile.id,
                name: profile.full_name ?? "You",
                isCreator: true,
                spokenName: null,
                amountMinor: null,
                candidates: [],
                resolved: true,
              }
            : null);

        const previousByName = new Map<string, Person>();
        previous.forEach((person) => {
          if (person.spokenName) {
            previousByName.set(normalizeName(person.spokenName), person);
          }
          previousByName.set(normalizeName(person.name), person);
        });

        const next: Person[] = [];
        if (creator) next.push(creator);

        for (const participant of draft.participants) {
          if (participant.isCreator) continue;
          const key = normalizeName(participant.name);
          const existing = previousByName.get(key);
          if (existing && !existing.isCreator) {
            next.push({
              ...existing,
              amountMinor: participant.amountMinor,
            });
            continue;
          }

          const candidates = matches[participant.name] ?? [];
          const best = candidates[0];
          const strongMatch = Boolean(
            candidates.length === 1 && best && best.score >= 0.8,
          );
          // If the spoken name has no matching Evenly/contact candidate, fill
          // it automatically as a guest so the preview opens ready to review.
          const autoResolved = strongMatch || candidates.length === 0;

          next.push({
            key: strongMatch ? best.id : `spoken-${key || Date.now()}`,
            userId: strongMatch ? best.id : null,
            name: strongMatch ? best.name : participant.name,
            isCreator: false,
            spokenName: participant.name,
            amountMinor: participant.amountMinor,
            candidates,
            resolved: autoResolved,
          });
        }

        return next;
      });

      const amounts: Record<string, string> = {};
      for (const participant of draft.participants) {
        if (participant.isCreator) continue;
        if (
          typeof participant.amountMinor === "number" &&
          participant.amountMinor > 0
        ) {
          const candidates = matches[participant.name] ?? [];
          const best = candidates[0];
          const key =
            candidates.length === 1 && best && best.score >= 0.8
              ? best.id
              : `spoken-${normalizeName(participant.name)}`;
          amounts[key] = String(participant.amountMinor / 100);
        }
      }

      // "Make my share 500" gives the payer an explicit amount. Re-scale the
      // other custom amounts so the payer's residual lands exactly there.
      const total = draft.totalMinor ?? 0;
      const desiredCreator =
        draft.participants.find((participant) => participant.isCreator)
          ?.amountMinor ?? null;
      if (
        draft.splitMode === "unequal" &&
        total > 0 &&
        desiredCreator !== null &&
        desiredCreator > 0
      ) {
        const entries = Object.entries(amounts)
          .map(([key, value]) => [key, toMinor(value)] as const)
          .filter(([, value]) => value > 0);
        const othersSum = entries.reduce((sum, [, value]) => sum + value, 0);
        const target = Math.max(0, total - desiredCreator);
        if (entries.length > 0 && othersSum > 0 && othersSum !== target) {
          const parts = allocateProportional(
            target,
            entries.map(([, value]) => value),
          );
          entries.forEach(([key], index) => {
            amounts[key] = String(parts[index] / 100);
          });
        }
      }

      setCustom(amounts);

      const needsPeople = draft.participants
        .filter((participant) => !participant.isCreator)
        .some((participant) => {
          const candidates = matches[participant.name] ?? [];
          return (
            candidates.length > 0 &&
            !(candidates.length === 1 && candidates[0].score >= 0.8)
          );
        });

      setStep(needsPeople ? "people" : "preview");
    },
    [profile],
  );

  const parseTranscript = useCallback(
    async (text: string, correcting: boolean) => {
      setProcessing(true);
      setError(null);
      try {
        const response = await fetch("/api/ai/expense/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: text,
            correcting,
            draft: correcting ? currentDraft() : null,
          }),
        });
        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            json?.error?.message ?? "Could not understand that expense.",
          );
        }
        const data = json?.data as {
          draft: Draft;
          matches: Record<string, MatchCandidate[]>;
        };
        if (!data?.draft) throw new Error("No draft was returned.");

        applyDraft(data.draft, data.matches ?? {});
        if (correcting) {
          showToast("Draft updated — review the new total");
        } else {
          speakText("Got it. Review the details before saving.", langRef.current);
        }
        setCorrectionText("");
      } catch (err) {
        if (!correcting && text.trim()) {
          // The browser parser is deterministic and works offline; use it as a
          // fallback so a network hiccup never loses what was spoken.
          const local = parseExpenseLocally(text);
          applyDraft(local.draft, {});
          speakText("Got it. Review the details before saving.", langRef.current);
          setCorrectionText("");
          setError(null);
          return;
        }
        setError(err instanceof Error ? err.message : "Something went wrong.");
        if (correcting) setStep("preview");
      } finally {
        setProcessing(false);
      }
    },
    [applyDraft, currentDraft, showToast],
  );

  /**
   * Fill the draft live from partial speech (interim + final words) so the
   * form updates as the user speaks, not only after they stop.
   */
  const applyLocalTranscript = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    const { draft } = parseExpenseLocally(t);

    setTotalInput(draft.totalMinor ? String(draft.totalMinor / 100) : "");
    if (draft.description && draft.description !== "Expense") {
      setDescription(draft.description);
    } else if (!description) {
      setDescription("");
    }
    if (draft.category) setCategory(draft.category);
    setMode(draft.splitMode === "unequal" ? "unequal" : "equal");

    const spokenNames = draft.participants
      .filter((participant) => !participant.isCreator)
      .map((participant) => participant.name);

    setPeople((prev) => {
      const creator: Person = prev.find((p) => p.isCreator) ?? {
        key: profile?.id ?? "me",
        userId: profile?.id ?? null,
        name: profile?.full_name ?? "You",
        isCreator: true,
        spokenName: null,
        amountMinor: null,
        candidates: [],
        resolved: true,
      };
      const existing = new Map(
        prev
          .filter((p) => !p.isCreator)
          .map((p) => [normalizeName(p.name), p] as const),
      );
      const next: Person[] = [creator];
      const seen = new Set<string>();
      for (const name of spokenNames) {
        const key = normalizeName(name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const previous = existing.get(key);
        next.push(
          previous ?? {
            key: `spoken-${key}`,
            userId: null,
            name,
            isCreator: false,
            spokenName: name,
            amountMinor: null,
            candidates: [],
            resolved: false,
          },
        );
      }
      return next;
    });
  }, [profile, description]);

  const startListening = useCallback(
    async (correcting: boolean) => {
      const Ctor = speechCtor();
      setError(null);
      correctionRef.current = correcting;

      if (typeof window !== "undefined" && !window.isSecureContext) {
        setError("Microphone needs a secure (HTTPS) connection. Open the Evenly site on HTTPS and try again.");
        return;
      }

      // Fallback for browsers without SpeechRecognition (notably iOS Safari): record audio and transcribe.
      if (!Ctor) {
        if (!navigator.mediaDevices?.getUserMedia) {
          setSupported(false);
          setError("Voice input is not supported in this browser. Please type the expense manually.");
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
            ? "audio/webm;codecs=opus"
            : (MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "");
          const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
          mediaChunksRef.current = [];
          recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) mediaChunksRef.current.push(e.data); };
          recorder.onerror = () => {
            setError("Could not record audio. Please type the expense manually.");
            setListening(false); setUsingRecorder(false);
            stream.getTracks().forEach((t) => t.stop());
          };
          recorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());
            setListening(false); setUsingRecorder(false);
            const blob = new Blob(mediaChunksRef.current, { type: recorder.mimeType || "audio/webm" });
            mediaChunksRef.current = [];
            if (blob.size < 1000) { setError("We didn't hear anything. Try again or type the expense manually."); return; }
            setProcessing(true);
            try {
              const fd = new FormData();
              fd.append("audio", blob, "speech.webm");
              const res = await fetch("/api/ai/transcribe", { method: "POST", body: fd });
              const json = await res.json().catch(() => null);
              const text = (json?.data?.text || "").trim();
              if (!res.ok || !text) {
                throw new Error(json?.error?.message || "Could not transcribe audio.");
              }
              liveRef.current = text;
              setTranscript(text);
              applyLocalTranscript(text);
              await parseTranscript(text, correctionRef.current);
            } catch (err) {
              const msg = err instanceof Error ? err.message : "Could not transcribe audio.";
              // If server transcription isn't configured, keep the mic UX but guide to typing.
              setError(msg.includes("OPENAI_API_KEY") || msg.includes("not configured")
                ? "Voice transcription isn't available on this server yet. Please type your expense below (it will auto-fill)."
                : msg);
            } finally {
              setProcessing(false);
            }
          };
          mediaRecorderRef.current = recorder;
          committedRef.current = "";
          liveRef.current = "";
          setTranscript("");
          setInterim("");
          wantListeningRef.current = true;
          setUsingRecorder(true);
          setListening(true);
          recorder.start(250);
          return;
        } catch (err) {
          const name = err && typeof err === "object" && "name" in err ? String((err as { name?: unknown }).name) : "";
          if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") {
            setError("Microphone permission was blocked. Allow microphone access in your browser settings, or enter the expense manually.");
          } else {
            setError("Could not access the microphone. Please type the expense manually.");
          }
          return;
        }
      }

      if (!openRef.current) return;

      committedRef.current = "";
      liveRef.current = "";
      errorRef.current = null;
      restartingRef.current = false;
      restartCountRef.current = 0;
      wantListeningRef.current = true;
      setInterim("");
      setTranscript("");
      setListening(true);

      const startInstance = (langCode: string) => {
        if (!wantListeningRef.current || !openRef.current) return;
        let recognition: Recognition;
        try {
          recognition = new Ctor();
        } catch {
          setError("Could not start listening. Please try again.");
          setListening(false);
          wantListeningRef.current = false;
          return;
        }
        recognitionRef.current = recognition;
        recognition.lang = langCode;
        // continuous false is more reliable on mobile Chrome; we auto-restart while listening.
        recognition.continuous = false;
        recognition.interimResults = true;
        try { (recognition as unknown as { maxAlternatives: number }).maxAlternatives = 1; } catch {}

        recognition.onresult = (event) => {
          if (recognitionRef.current !== recognition) return;
          let segmentFinal = "";
          let interimText = "";
          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            const text = result?.[0]?.transcript || "";
            if (result.isFinal) segmentFinal += text + " ";
            else interimText += text;
          }
          const heard = (committedRef.current + " " + segmentFinal).trim();
          const live = (heard + " " + interimText).trim();
          if (segmentFinal.trim()) {
            // lock finalized text so restarts keep it
            committedRef.current = heard;
          }
          liveRef.current = live;
          setTranscript(heard || live);
          setInterim(interimText);
          if (errorRef.current) { errorRef.current = null; setError(null); }

          if (!live) return;

          // If the words come back in another Indian script, restart the
          // recogniser in that language mid-session, keeping what was heard.
          const detected = scriptToLang(live);
          if (
            detected &&
            shouldSwitchToLang(detected, langRef.current) &&
            restartCountRef.current < MAX_LANG_RESTARTS
          ) {
            restartCountRef.current += 1;
            langRef.current = detected;
            setLang(detected);
            committedRef.current = live;
            liveRef.current = live;
            restartingRef.current = true;
            recognition.onresult = null;
            recognition.onerror = null;
            try { recognition.stop(); } catch {
              restartingRef.current = false;
              startInstance(detected);
            }
            return;
          }

          // Live auto-fill: fill the draft as the user speaks.
          applyLocalTranscript(live);
        };

        recognition.onerror = (event) => {
          if (recognitionRef.current !== recognition) return;
          if (restartingRef.current) return;

          if (
            (event.error === "language-not-supported" || event.error === "service-not-allowed") &&
            langRef.current !== "en-IN" &&
            restartCountRef.current < MAX_LANG_RESTARTS
          ) {
            restartCountRef.current += 1;
            langRef.current = "en-IN";
            setLang("en-IN");
            restartingRef.current = true;
            recognition.onresult = null;
            recognition.onerror = null;
            try { recognition.stop(); } catch {
              restartingRef.current = false;
              startInstance("en-IN");
            }
            return;
          }

          // "no-speech" / "aborted" are common on mobile; keep listening if user hasn't stopped.
          if ((event.error === "no-speech" || event.error === "aborted") && wantListeningRef.current) {
            errorRef.current = null;
            return;
          }

          const messages: Record<string, string> = {
            "not-allowed": "Microphone permission was blocked in this browser. Allow mic access and try again.",
            "service-not-allowed": "Microphone permission was blocked in this browser. Allow mic access and try again.",
            "no-speech": "We didn't hear anything. Try again a little closer.",
            "audio-capture": "No microphone was found on this device.",
            network: "Speech recognition needs an internet connection. Please check your connection and try again.",
            "language-not-supported": "This speech language isn't supported on this device. Try English or type the expense instead.",
            aborted: "",
          };
          const message = messages[event.error] ?? "Couldn't hear that clearly. You can try again or type the expense instead.";
          errorRef.current = message || null;
          if (message) setError(message);
          // fatal errors stop the session
          if (["not-allowed","service-not-allowed","audio-capture"].includes(event.error)) {
            wantListeningRef.current = false;
            setListening(false);
          }
        };

        recognition.onend = () => {
          if (recognitionRef.current !== recognition) return;
          if (restartingRef.current) {
            restartingRef.current = false;
            if (openRef.current && wantListeningRef.current) {
              startInstance(langRef.current);
            } else {
              setListening(false);
            }
            return;
          }
          // If user still wants to listen, restart (mobile ends after each utterance).
          if (wantListeningRef.current && openRef.current) {
            // keep committed text as-is; just restart
            try {
              startInstance(langRef.current);
              return;
            } catch {
              // fall through to finalize
            }
          }
          setListening(false);
          setInterim("");
          if (!openRef.current) return;
          const text = (liveRef.current || committedRef.current).trim();
          if (!text) return;
          if (errorRef.current) return;
          void parseTranscript(text, correctionRef.current);
        };

        try {
          recognition.start();
        } catch {
          restartingRef.current = false;
          // On mobile, start() can throw if called too soon; retry once.
          setTimeout(() => {
            if (!wantListeningRef.current || !openRef.current) return;
            try { recognition.start(); } catch {
              setError("Could not start listening. Tap the mic to try again.");
              setListening(false);
              wantListeningRef.current = false;
            }
          }, 250);
        }
      };

      startInstance(langRef.current);
    },
    [parseTranscript, applyLocalTranscript],
  );

  const stopListening = useCallback(() => {
    wantListeningRef.current = false;
    if (restartingRef.current) restartingRef.current = false;

    // MediaRecorder fallback (iOS / no SpeechRecognition)
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") {
      try { mr.stop(); } catch {}
      return; // onstop handler will process
    }

    const rec = recognitionRef.current;
    if (rec) {
      try { rec.stop(); } catch {}
    } else {
      setListening(false);
    }

    // If we already have text, parse it now (in case onend doesn't fire promptly).
    const text = (liveRef.current || committedRef.current).trim();
    if (text) {
      // give onend a moment; also parse as fallback
      setTimeout(() => {
        if (!openRef.current) return;
        // if still not processing and still on listen step, trigger parse
        setListening(false);
        setInterim("");
      }, 300);
    } else {
      setListening(false);
      setInterim("");
    }
  }, []);

  // Friend search for manual participant selection / adding people.
  useEffect(() => {
    const term = searchQuery.trim();
    let cancelled = false;

    const timer = setTimeout(
      () => {
        if (cancelled) return;
        if (term.length < 2) {
          setSearchResults([]);
          setSearching(false);
          return;
        }
        setSearching(true);
        fetch(`/api/users/search?q=${encodeURIComponent(term)}`)
          .then(async (response) => {
            const json = await response.json().catch(() => null);
            if (!response.ok) throw new Error("search failed");
            return (json?.data ?? []) as {
              id: string;
              full_name: string | null;
              avatar_url: string | null;
              upi_vpa: string | null;
            }[];
          })
          .then((rows) => {
            if (cancelled) return;
            setSearchResults(
              rows.map((row) => ({
                id: row.id,
                name: row.full_name ?? "Evenly user",
                avatarUrl: row.avatar_url,
                upiReady: Boolean(row.upi_vpa),
                score: 1,
                source: "directory" as const,
              })),
            );
          })
          .catch(() => {
            if (!cancelled) setSearchResults([]);
          })
          .finally(() => {
            if (!cancelled) setSearching(false);
          });
      },
      term.length < 2 ? 0 : 300,
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const creatorKey = useMemo(
    () => people.find((person) => person.isCreator)?.key ?? "",
    [people],
  );

  const keys = useMemo(() => people.map((person) => person.key), [people]);
  const splitKeys = useMemo(
    () =>
      includeCreator
        ? keys
        : keys.filter((key) => key !== creatorKey),
    [keys, includeCreator, creatorKey],
  );

  const totalMinor = toMinor(totalInput);

  const shares = useMemo<Record<string, number>>(() => {
    if (totalMinor <= 0 || splitKeys.length === 0) return {};
    if (mode === "equal") {
      const parts = allocateEqual(totalMinor, splitKeys.length);
      const result: Record<string, number> = {};
      keys.forEach((key) => {
        result[key] = 0;
      });
      splitKeys.forEach((key, index) => {
        result[key] = parts[index];
      });
      return result;
    }

    const result: Record<string, number> = {};
    keys.forEach((key) => {
      result[key] = 0;
    });
    let entered = 0;
    for (const key of splitKeys) {
      if (key === creatorKey) continue;
      const value = toMinor(custom[key] ?? "");
      result[key] = value;
      entered += value;
    }
    if (includeCreator) result[creatorKey] = Math.max(0, totalMinor - entered);
    return result;
  }, [
    totalMinor,
    mode,
    keys,
    splitKeys,
    custom,
    creatorKey,
    includeCreator,
  ]);

  const allocated = keys.reduce((sum, key) => sum + (shares[key] ?? 0), 0);
  const reconciles = totalMinor > 0 && allocated === totalMinor;

  const unresolvedCount = people.filter(
    (person) => !person.isCreator && !person.resolved,
  ).length;

  const resolvePerson = useCallback(
    (personKey: string, candidate: MatchCandidate) => {
      setPeople((previous) =>
        previous.map((person) =>
          person.key === personKey
            ? {
                ...person,
                key: candidate.id,
                userId: candidate.id,
                name: candidate.name,
                resolved: true,
                candidates: [candidate],
              }
            : person,
        ),
      );
      setCustom((previous) => {
        if (!(personKey in previous)) return previous;
        const next = { ...previous, [candidate.id]: previous[personKey] };
        delete next[personKey];
        return next;
      });
    },
    [],
  );

  const addPerson = useCallback((candidate: MatchCandidate) => {
    setPeople((previous) => {
      if (previous.some((person) => person.userId === candidate.id)) {
        return previous;
      }
      return [
        ...previous,
        {
          key: candidate.id,
          userId: candidate.id,
          name: candidate.name,
          isCreator: false,
          spokenName: null,
          amountMinor: null,
          candidates: [candidate],
          resolved: true,
        },
      ];
    });
    setSearchQuery("");
    setSearchResults([]);
  }, []);

  const removePerson = useCallback((personKey: string) => {
    setPeople((previous) =>
      previous.filter(
        (person) => person.isCreator || person.key !== personKey,
      ),
    );
  }, []);

  const startManual = useCallback(() => {
    setError(null);
    setQuestion(null);
    setStep("preview");
    showToast("Enter the amount and add people manually");
  }, [showToast]);

  const confirm = useCallback(async () => {
    if (!reconciles) {
      showToast(
        `Shares add up to ${inr(allocated)} but the total is ${inr(totalMinor)}`,
      );
      return;
    }
    if (unresolvedCount > 0) {
      showToast("Choose a person for every spoken name first");
      setStep("people");
      return;
    }
    if (people.filter((person) => !person.isCreator).length === 0) {
      showToast("Add at least one person to split with");
      setStep("people");
      return;
    }
    if (!profile) {
      showToast("Sign in to save this expense");
      return;
    }

    setCreating(true);
    if (!submitKeyRef.current) {
      submitKeyRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `voice-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
    try {
      const response = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantName: merchant || description || null,
          note: description || null,
          category,
          expenseDate: date || null,
          currency: "INR",
          splitMode: mode,
          totalMinor,
          includeCreator,
          shares,
          items: [],
          charges: { taxMinor: 0, serviceMinor: 0, tipMinor: 0, otherMinor: 0 },
          participants: people.map((person) => ({
            key: person.userId ?? person.key,
            userId: person.userId,
            displayName: person.name,
            isCreator: person.isCreator,
          })),
          idempotencyKey: submitKeyRef.current,
        }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(json?.error?.message ?? "Could not save this expense.");
      }
      const bill = json?.data as CreatedBill | null;
      if (!bill) throw new Error("Could not save this expense.");

      setCreated(bill);
      setStep("done");
      speakText("Expense saved.", langRef.current);

      const yourShare =
        bill.participants.find((person) => person.user_id === profile.id)
          ?.share_minor ?? 0;

      onCreated({
        id: bill.bill.id,
        title: bill.bill.merchant_name
          ? `Bill at ${bill.bill.merchant_name}`
          : description || "Voice expense",
        amount: Math.round(bill.bill.bill_total_minor / 100),
        participantCount: bill.participants.length,
        yourShareMinor: yourShare,
        synced: Boolean(bill.bill.synced),
      });
      showToast("Expense saved — participants notified");
    } catch (err) {
      submitKeyRef.current = null;
      showToast(
        err instanceof Error ? err.message : "Could not save this expense.",
      );
    } finally {
      setCreating(false);
    }
  }, [
    reconciles,
    allocated,
    totalMinor,
    unresolvedCount,
    profile,
    description,
    merchant,
    category,
    date,
    mode,
    includeCreator,
    shares,
    people,
    onCreated,
    showToast,
  ]);

  const close = useCallback(() => {
    openRef.current = false;
    restartingRef.current = false;
    recognitionRef.current?.abort();
    reset();
    onClose();
  }, [onClose, reset]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="home-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <motion.div
            className="home-sheet home-sheet--scanflow"
            role="dialog"
            aria-modal="true"
            aria-labelledby="voice-title"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
          >
            <span className="home-sheet-grip" aria-hidden="true" />

            <div className="home-sheet-head">
              {step !== "listen" && step !== "done" && (
                <button
                  type="button"
                  className="home-sheet-close"
                  onClick={() => setStep(step === "preview" ? "people" : "listen")}
                  aria-label="Back"
                >
                  ←
                </button>
              )}
              <div className="home-sheet-heading">
                <span className="home-sheet-eyebrow">
                  AI voice entry ·{" "}
                  {step === "listen"
                    ? "Speak"
                    : step === "people"
                      ? "Match people"
                      : step === "preview"
                        ? "Review"
                        : "Saved"}
                </span>
                <h2 id="voice-title" className="home-sheet-title">
                  {step === "listen"
                    ? "Add expense with voice"
                    : step === "people"
                      ? "Who did you mean?"
                      : step === "preview"
                        ? description || "Review expense"
                        : "Expense saved"}
                </h2>
              </div>
              <button
                type="button"
                className="home-sheet-close"
                onClick={close}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="home-scanflow-body">
              {/* ── Listen ─────────────────────────────────────────────── */}
              {step === "listen" && (
                <div className="home-scanflow-step">
                  {error && <p className="home-scan-error">{error}</p>}

                  <div className="voice-stage">
                    <button
                      type="button"
                      className={`voice-mic${listening ? " is-listening" : ""}`}
                      onClick={() =>
                        listening ? stopListening() : startListening(false)
                      }
                      aria-label={
                        listening ? "Stop listening" : "Start voice input"
                      }
                      disabled={processing}
                    >
                      <svg
                        width="30"
                        height="30"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="2" width="6" height="12" rx="3" />
                        <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
                        <path d="M12 18v3M9 21h6" />
                      </svg>
                      <span className="voice-mic-ring" aria-hidden="true" />
                    </button>

                    <p className="voice-stage-title">
                      {processing
                        ? "Understanding..."
                        : listening
                          ? (usingRecorder ? "Recording... tap to stop" : "Listening... tap to stop")
                          : "Speak your expense"}
                    </p>

                    {(transcript || interim) && (
                      <p className="voice-transcript">
                        {transcript}
                        {interim && <span className="voice-interim">{interim}</span>}
                      </p>
                    )}

                    {!transcript && !interim && !listening && (
                      <p className="home-scanflow-empty voice-hint">
                        {VOICE_HINT}
                      </p>
                    )}

                    {(totalInput || people.length > 1) && (
                      <div className="voice-draft" aria-live="polite">
                        {totalInput && (
                          <span className="voice-draft-chip">
                            {inr(toMinor(totalInput))}
                          </span>
                        )}
                        {description && description !== "Expense" && (
                          <span className="voice-draft-chip">{description}</span>
                        )}
                        {people.length > 1 && (
                          <span className="voice-draft-chip">
                            {people.length} people
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="voice-auto-lang" aria-live="polite">
                    Listening in {LANG_LABEL[lang] ?? "English"} · switches
                    automatically when you speak another language
                  </p>

                  <div className="voice-manual-row" style={{ display: "grid", gap: 10 }}>
                    <label className="home-field" style={{ margin: 0 }}>
                      <span>Or type what you spent</span>
                      <input
                        type="text"
                        value={correctionText}
                        onChange={(e) => {
                          const v = e.target.value;
                          setCorrectionText(v);
                          if (v.trim()) {
                            liveRef.current = v;
                            setTranscript(v);
                            applyLocalTranscript(v);
                          }
                        }}
                        placeholder="e.g. 1200 dinner with Ayesha and Rohan"
                      />
                    </label>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="home-sheet-submit"
                        style={{ flex: 1, minWidth: 140 }}
                        disabled={!correctionText.trim() || processing}
                        onClick={() => {
                          const t = correctionText.trim();
                          if (!t) return;
                          liveRef.current = t;
                          setTranscript(t);
                          void parseTranscript(t, false);
                        }}
                      >
                        {processing ? "Understanding..." : "Use this text"}
                      </button>
                      <button
                        type="button"
                        className="home-scanflow-link"
                        onClick={startManual}
                      >
                        Enter manually instead
                      </button>
                    </div>
                  </div>

                  {!supported && (
                    <p className="home-scanflow-empty">
                      Speech recognition is not supported in this browser. Use
                      Chrome or Edge, or enter the expense manually.
                    </p>
                  )}

                  <p className="home-scan-hint">
                    Only the text is sent for understanding. Names and amounts are
                    never acted on until you confirm the draft.
                  </p>
                </div>
              )}

              {/* ── People ─────────────────────────────────────────────── */}
              {step === "people" && (
                <div className="home-scanflow-step">
                  {question && (
                    <p className="voice-question">AI asks: {question}</p>
                  )}
                  {error && <p className="home-scan-error">{error}</p>}

                  <div className="home-scanflow-block">
                    <div className="home-scanflow-block-head">
                      <strong>People on this expense</strong>
                      <span className="home-section-hint">
                        {unresolvedCount > 0
                          ? `${unresolvedCount} need a choice`
                          : "All matched"}
                      </span>
                    </div>

                    {people.map((person) => (
                      <div key={person.key} className="voice-person">
                        <span className="home-person-avatar">
                          {initialsOf(person.name)}
                        </span>
                        <div className="home-person-info">
                          <strong>
                            {person.name}
                            {person.isCreator && (
                              <em className="home-person-you">payer</em>
                            )}
                          </strong>
                          <small>
                            {person.isCreator
                              ? "You paid this expense"
                              : person.resolved
                                ? "Matched on Evenly"
                                : person.spokenName
                                  ? `You said “${person.spokenName}” — choose the right person`
                                  : "Not matched yet"}
                          </small>
                        </div>
                        {!person.isCreator && (
                          <button
                            type="button"
                            className="home-item-remove"
                            aria-label={`Remove ${person.name}`}
                            onClick={() => removePerson(person.key)}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}

                    {people
                      .filter(
                        (person) => !person.isCreator && !person.resolved,
                      )
                      .map((person) => (
                        <div key={`choices-${person.key}`} className="voice-choices">
                          <strong>{person.spokenName ?? person.name}</strong>
                          {person.candidates.length === 0 && (
                            <p className="home-scanflow-empty">
                              No Evenly user matched. Search below to pick someone,
                              or keep them as a guest.
                            </p>
                          )}
                          {person.candidates.map((candidate) => (
                            <button
                              key={candidate.id}
                              type="button"
                              className="voice-choice"
                              onClick={() => resolvePerson(person.key, candidate)}
                            >
                              <span className="home-person-avatar">
                                {initialsOf(candidate.name)}
                              </span>
                              <span>
                                {candidate.name}
                                <small>
                                  {candidate.source === "contact"
                                    ? "In your contacts"
                                    : "On Evenly"}
                                  {candidate.upiReady ? " · UPI ready" : ""}
                                </small>
                              </span>
                              <em>{Math.round(candidate.score * 100)}%</em>
                            </button>
                          ))}
                          <button
                            type="button"
                            className="home-scanflow-link"
                            onClick={() =>
                              setPeople((previous) =>
                                previous.map((entry) =>
                                  entry.key === person.key
                                    ? {
                                        ...entry,
                                        resolved: true,
                                        userId: null,
                                        name: entry.spokenName ?? entry.name,
                                      }
                                    : entry,
                                ),
                              )
                            }
                          >
                            Keep as guest (no Evenly account)
                          </button>
                        </div>
                      ))}
                  </div>

                  <label className="home-field">
                    <span>Search to add someone</span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Name or 10-digit mobile number"
                    />
                  </label>

                  {searching && <p className="home-scanflow-empty">Searching…</p>}
                  {searchResults.length > 0 && (
                    <ul className="home-people-list">
                      {searchResults.map((candidate) => (
                        <li key={candidate.id}>
                          <button
                            type="button"
                            className="home-person"
                            onClick={() => addPerson(candidate)}
                          >
                            <span className="home-person-avatar">
                              {initialsOf(candidate.name)}
                            </span>
                            <span className="home-person-info">
                              <strong>{candidate.name}</strong>
                              <small>On Evenly</small>
                            </span>
                            <span className="home-person-action">Add</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={() => setStep("preview")}
                    disabled={unresolvedCount > 0}
                  >
                    Review expense
                  </button>
                </div>
              )}

              {/* ── Preview ────────────────────────────────────────────── */}
              {step === "preview" && (
                <div className="home-scanflow-step">
                  {question && (
                    <p className="voice-question">AI asks: {question}</p>
                  )}
                  {error && <p className="home-scan-error">{error}</p>}

                  <label className="home-field">
                    <span>Total amount</span>
                    <div className="home-amount-wrap">
                      <span className="home-amount-prefix" aria-hidden="true">
                        ₹
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={totalInput}
                        onChange={(event) => setTotalInput(event.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </label>

                  <label className="home-field">
                    <span>Description</span>
                    <input
                      type="text"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="Lunch with friends"
                    />
                  </label>

                  <div className="home-scanflow-grid">
                    <label className="home-field">
                      <span>Category</span>
                      <select
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                      >
                        {CATEGORY_OPTIONS.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="home-field">
                      <span>Date</span>
                      <input
                        type="date"
                        value={date}
                        onChange={(event) => setDate(event.target.value)}
                      />
                    </label>
                  </div>

                  <div className="home-split-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "equal"}
                      className={`home-split-tab${mode === "equal" ? " is-active" : ""}`}
                      onClick={() => setMode("equal")}
                    >
                      Equal
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === "unequal"}
                      className={`home-split-tab${mode === "unequal" ? " is-active" : ""}`}
                      onClick={() => setMode("unequal")}
                    >
                      Custom amounts
                    </button>
                  </div>

                  <label className="voice-toggle">
                    <input
                      type="checkbox"
                      checked={includeCreator}
                      onChange={(event) =>
                        setIncludeCreator(event.target.checked)
                      }
                    />
                    <span>
                      Include me in the split
                      <small>
                        Uncheck if you paid for others but aren&apos;t sharing the
                        cost.
                      </small>
                    </span>
                  </label>

                  <div className="home-scanflow-block">
                    <div className="home-scanflow-block-head">
                      <strong>Each person pays</strong>
                      <span
                        className={`home-scanflow-reconcile${
                          reconciles ? " is-ok" : " is-off"
                        }`}
                      >
                        {reconciles
                          ? "Adds up"
                          : `${inr(allocated)} / ${inr(totalMinor)}`}
                      </span>
                    </div>

                    {people.map((person) => (
                      <div key={person.key} className="home-share-row">
                        <span>
                          {person.name}
                          {person.isCreator && (
                            <em className="home-person-you">you</em>
                          )}
                        </span>
                        {mode === "unequal" &&
                        !person.isCreator &&
                        includeCreator ? (
                          <div className="home-amount-wrap">
                            <span
                              className="home-amount-prefix"
                              aria-hidden="true"
                            >
                              ₹
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              step="0.01"
                              value={custom[person.key] ?? ""}
                              onChange={(event) =>
                                setCustom((previous) => ({
                                  ...previous,
                                  [person.key]: event.target.value,
                                }))
                              }
                              placeholder="0.00"
                            />
                          </div>
                        ) : (
                          <strong>{inr(shares[person.key] ?? 0)}</strong>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      className="home-scanflow-link"
                      onClick={() => setStep("people")}
                    >
                      + Add or change people
                    </button>
                  </div>

                  {paymentStatus && (
                    <p className="home-scanflow-empty">
                      You mentioned payment status:{" "}
                      <strong>{paymentStatus}</strong>. Statuses still update only
                      after a verified settlement.
                    </p>
                  )}

                  <div className="voice-correct">
                    <div className="home-scanflow-block-head">
                      <strong>Correct with your voice</strong>
                    </div>
                    <p className="home-scanflow-empty">
                      “Change the total to 2,000”, “Remove Sara”, “Add Ahmed”, “Make
                      my share 500 rupees”.
                    </p>
                    <button
                      type="button"
                      className={`voice-correct-mic${listening ? " is-listening" : ""}`}
                      onClick={() =>
                        listening ? stopListening() : startListening(true)
                      }
                      disabled={processing}
                    >
                      {listening ? "Listening… tap to stop" : "Speak a correction"}
                    </button>
                    <div className="voice-correct-row">
                      <input
                        type="text"
                        value={correctionText}
                        onChange={(event) =>
                          setCorrectionText(event.target.value)
                        }
                        placeholder="Or type a correction"
                      />
                      <button
                        type="button"
                        disabled={!correctionText.trim() || processing}
                        onClick={() =>
                          void parseTranscript(correctionText.trim(), true)
                        }
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={confirm}
                    disabled={creating || !reconciles}
                  >
                    {creating ? "Saving expense…" : "Confirm & save expense"}
                  </button>
                </div>
              )}

              {/* ── Done ───────────────────────────────────────────────── */}
              {step === "done" && created && (
                <div className="home-scanflow-step">
                  <div className="home-scanflow-success">
                    <span className="home-scanflow-success-icon">✓</span>
                    <strong>Expense saved</strong>
                    <p>
                      {created.participants.length} people ·{" "}
                      {inr(created.bill.bill_total_minor)}
                    </p>
                  </div>

                  <div className="home-scanflow-block">
                    {created.participants.map((person) => (
                      <div key={person.id} className="home-share-row">
                        <span>{person.display_name}</span>
                        <strong>{inr(person.share_minor ?? 0)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="home-scanflow-actions">
                    <a
                      className="home-sheet-submit"
                      href={`/expenses/${created.bill.id}`}
                    >
                      View expense details
                    </a>
                    <button
                      type="button"
                      className="home-scan-secondary"
                      onClick={close}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
