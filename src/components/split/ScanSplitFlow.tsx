"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  allocateByItems,
  allocateEqual,
  type BillItemInput,
  type SplitMode,
} from "~/lib/split/allocate";

/**
 * Scan & Split — the real, end-to-end bill workflow:
 *   capture/upload → verify extracted bill → add people → choose split method
 *   → review → create expense → details.
 *
 * The component deliberately reuses Evenly's existing sheet, field, chip and
 * button classes so it inherits the app's branding instead of introducing a
 * second design language.
 */

type Step = "capture" | "review" | "people" | "split" | "review-split" | "done";

interface Participant {
  key: string;
  userId: string | null;
  name: string;
  avatarUrl?: string | null;
  isCreator?: boolean;
}

interface ItemRow {
  id: string;
  name: string;
  amount: string;
}

interface ExtractedBillResponse {
  merchant: string | null;
  items: { name: string; amountMinor: number }[];
  taxMinor: number;
  serviceMinor: number;
  tipMinor: number;
  otherMinor: number;
  totalMinor: number | null;
  imagePath: string | null;
  source: string;
}

interface CreatedBill {
  bill: { id: string; merchant_name: string | null; bill_total_minor: number };
  participants: {
    id: string;
    user_id: string | null;
    display_name: string;
    share_minor: number;
    settled_minor: number;
  }[];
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
  }) => void;
}

function toMinor(value: string | number): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round(numeric * 100);
}

function toRupees(minor: number): string {
  if (!minor) return "";
  return (minor / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
    useGrouping: false,
  });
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

const STEP_LABEL: Record<Step, string> = {
  capture: "Scan bill",
  review: "Verify bill",
  people: "Add people",
  split: "Split",
  "review-split": "Review",
  done: "Expense created",
};

export default function ScanSplitFlow({
  open,
  onClose,
  showToast,
  onCreated,
}: Props) {
  const [step, setStep] = useState<Step>("capture");
  const [profile, setProfile] = useState<{
    id: string;
    full_name: string | null;
    upi_vpa: string | null;
  } | null>(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [merchant, setMerchant] = useState("");
  const [items, setItems] = useState<ItemRow[]>([]);
  const [tax, setTax] = useState("");
  const [service, setService] = useState("");
  const [tip, setTip] = useState("");
  const [other, setOther] = useState("");
  const [total, setTotal] = useState("");

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [contactState, setContactState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [contacts, setContacts] = useState<Participant[]>([]);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Participant[]>([]);
  const [searching, setSearching] = useState(false);
  const [guestName, setGuestName] = useState("");

  const [mode, setMode] = useState<SplitMode>("equal");
  const [unequal, setUnequal] = useState<Record<string, string>>({});
  const [assignments, setAssignments] = useState<Record<string, string[]>>({});

  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<CreatedBill | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const openRef = useRef(false);
  const submitKeyRef = useRef<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  const resetAll = useCallback(() => {
    setStep("capture");
    setCameraOn(false);
    setCameraError(null);
    setScanning(false);
    setScanError(null);
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setImagePreview(null);
    setImagePath(null);
    setMerchant("");
    setItems([]);
    setTax("");
    setService("");
    setTip("");
    setOther("");
    setTotal("");
    setParticipants([]);
    setQuery("");
    setSearchResults([]);
    setGuestName("");
    setMode("equal");
    setUnequal({});
    setAssignments({});
    setCreating(false);
    setCreated(null);
    submitKeyRef.current = null;
  }, []);

  // On open: reset the flow and resolve the signed-in profile (its id is used
  // as the creator participant key so the server can match assignments).
  useEffect(() => {
    if (!open) {
      openRef.current = false;
      return;
    }
    openRef.current = true;

    let cancelled = false;
    fetch("/api/users")
      .then(async (response) => {
        const json = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            json?.error?.message ?? "Sign in to split a bill.",
          );
        }
        return (json?.data ?? null) as {
          id: string;
          full_name: string | null;
          upi_vpa: string | null;
        } | null;
      })
      .then((data) => {
        if (cancelled || !data) return;
        setProfile(data);
        setParticipants([
          {
            key: data.id,
            userId: data.id,
            name: data.full_name ?? "You",
            isCreator: true,
          },
        ]);
      })
      .catch((error: Error) => {
        if (!cancelled) setScanError(error.message);
      });

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, stopCamera]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Clear the preview URL when it changes / unmounts.
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (!openRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraOn(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch {
      setCameraError(
        "Camera access is unavailable. Upload a bill photo from your gallery instead.",
      );
      setCameraOn(false);
    }
  }, []);

  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => undefined);
    }
  }, [cameraOn]);

  const runScan = useCallback(
    async (file: File) => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      const url = URL.createObjectURL(file);
      previewUrlRef.current = url;
      setImagePreview(url);
      setScanning(true);
      setScanError(null);

      try {
        const form = new FormData();
        form.append("image", file);
        const response = await fetch("/api/bills/scan", {
          method: "POST",
          body: form,
        });
        const json = await response.json().catch(() => null);

        if (!response.ok) {
          const code = json?.error?.code;
          const message =
            json?.error?.message ?? "Could not read that bill.";
          if (code === "ocr_not_configured") {
            setScanError(
              "Automatic bill reading isn't enabled yet. Enter the bill details below — nothing is guessed.",
            );
            setStep("review");
            return;
          }
          throw new Error(message);
        }

        const data = (json?.data ?? {}) as ExtractedBillResponse;
        setMerchant(data.merchant ?? "");
        setItems(
          (data.items ?? []).map((item, index) => ({
            id: `item-${index}`,
            name: item.name,
            amount: toRupees(item.amountMinor),
          })),
        );
        setTax(toRupees(data.taxMinor));
        setService(toRupees(data.serviceMinor));
        setTip(toRupees(data.tipMinor));
        setOther(toRupees(data.otherMinor));
        setTotal(
          data.totalMinor
            ? toRupees(data.totalMinor)
            : toRupees(
                data.items.reduce((sum, item) => sum + item.amountMinor, 0) +
                  (data.taxMinor ?? 0) +
                  (data.serviceMinor ?? 0) +
                  (data.tipMinor ?? 0) +
                  (data.otherMinor ?? 0),
              ),
        );
        setImagePath(data.imagePath);
        setStep("review");
      } catch (error) {
        setScanError(
          error instanceof Error
            ? error.message
            : "Could not read that bill. You can enter it manually.",
        );
      } finally {
        setScanning(false);
      }
    },
    [],
  );

  const handleFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        setScanError("Please choose an image of the bill.");
        return;
      }
      stopCamera();
      void runScan(file);
    },
    [runScan, stopCamera],
  );

  const capturePhoto = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setCameraError("Camera is still starting. Try again in a second.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], "bill.jpg", { type: "image/jpeg" });
        stopCamera();
        void runScan(file);
      },
      "image/jpeg",
      0.92,
    );
  }, [runScan, stopCamera]);

  // Fetch synced contacts when the "Add people" step opens.
  useEffect(() => {
    if (step !== "people" || contactState !== "idle") return;
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      setContactState("loading");
      fetch("/api/contacts")
      .then(async (response) => {
        const json = await response.json().catch(() => null);
        if (!response.ok) throw new Error("contacts unavailable");
        return (json?.data ?? []) as {
          matched_user_id: string | null;
          name: string | null;
          phone_last4: string | null;
          matched?: { id: string; full_name: string | null; avatar_url: string | null } | null;
        }[];
      })
      .then((rows) => {
        if (cancelled) return;
        const registered = rows
          .filter((row) => row.matched_user_id && row.matched)
          .map<Participant>((row) => ({
            key: row.matched_user_id as string,
            userId: row.matched_user_id as string,
            name:
              row.matched?.full_name ?? row.name ?? "Evenly user",
            avatarUrl: row.matched?.avatar_url ?? null,
          }));
        const unique = Array.from(
          new Map(registered.map((person) => [person.key, person])).values(),
        );
        setContacts(unique);
        setContactState("ready");
      })
      .catch(() => {
        if (!cancelled) setContactState("error");
      });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, contactState]);

  // Debounced friend search by name or phone.
  useEffect(() => {
    const term = query.trim();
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
            }[];
          })
          .then((rows) => {
            if (cancelled) return;
            setSearchResults(
              rows.map((row) => ({
                key: row.id,
                userId: row.id,
                name: row.full_name ?? "Evenly user",
                avatarUrl: row.avatar_url,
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
  }, [query]);

  const selectedKeys = useMemo(
    () => new Set(participants.map((person) => person.key)),
    [participants],
  );

  const togglePerson = useCallback((person: Participant) => {
    setParticipants((previous) => {
      if (previous.some((entry) => entry.key === person.key)) {
        return previous.filter((entry) => entry.key !== person.key);
      }
      return [...previous, person];
    });
  }, []);

  const addGuest = useCallback(() => {
    const name = guestName.trim();
    if (!name) return;
    const key = `guest-${Date.now()}`;
    setParticipants((previous) => [
      ...previous,
      { key, userId: null, name },
    ]);
    setGuestName("");
  }, [guestName]);

  const totalMinor = useMemo(() => {
    const explicit = toMinor(total);
    if (explicit > 0) return explicit;
    return (
      items.reduce((sum, item) => sum + toMinor(item.amount), 0) +
      toMinor(tax) +
      toMinor(service) +
      toMinor(tip) +
      toMinor(other)
    );
  }, [total, items, tax, service, tip, other]);

  const charges = useMemo(
    () => ({
      taxMinor: toMinor(tax),
      serviceMinor: toMinor(service),
      tipMinor: toMinor(tip),
      otherMinor: toMinor(other),
    }),
    [tax, service, tip, other],
  );

  const itemsMinor = useMemo(
    () => items.reduce((sum, item) => sum + toMinor(item.amount), 0),
    [items],
  );

  // Items with no explicit assignment belong to everyone. Deriving this instead
  // of syncing it in an effect keeps the first render of the split step correct.
  const effectiveAssignments = useMemo<Record<string, string[]>>(() => {
    const all = participants.map((person) => person.key);
    const next: Record<string, string[]> = {};
    for (const item of items) {
      const current = assignments[item.id];
      next[item.id] = current && current.length > 0 ? current : all;
    }
    return next;
  }, [assignments, items, participants]);

  const keys = useMemo(
    () => participants.map((person) => person.key),
    [participants],
  );

  const creatorKey = useMemo(
    () => participants.find((person) => person.isCreator)?.key ?? keys[0] ?? "",
    [participants, keys],
  );

  const shares = useMemo<Record<string, number>>(() => {
    if (keys.length === 0 || totalMinor <= 0) return {};

    if (mode === "equal") {
      const parts = allocateEqual(totalMinor, keys.length);
      const result: Record<string, number> = {};
      keys.forEach((key, index) => {
        result[key] = parts[index];
      });
      return result;
    }

    if (mode === "item") {
      const itemInputs: BillItemInput[] = items.map((item) => ({
        id: item.id,
        name: item.name,
        amountMinor: toMinor(item.amount),
        assignedTo: effectiveAssignments[item.id] ?? [],
      }));
      return allocateByItems(keys, itemInputs, charges, totalMinor);
    }

    const result: Record<string, number> = {};
    let entered = 0;
    for (const key of keys) {
      if (key === creatorKey) continue;
      const value = toMinor(unequal[key] ?? "");
      result[key] = value;
      entered += value;
    }
    result[creatorKey] = Math.max(0, totalMinor - entered);
    return result;
  }, [
    keys,
    totalMinor,
    mode,
    items,
    effectiveAssignments,
    charges,
    unequal,
    creatorKey,
  ]);

  const allocatedTotal = keys.reduce((sum, key) => sum + (shares[key] ?? 0), 0);
  const reconciles = allocatedTotal === totalMinor;
  const othersTotal = keys
    .filter((key) => key !== creatorKey)
    .reduce((sum, key) => sum + (shares[key] ?? 0), 0);

  const goNext = useCallback(() => {
    if (step === "review") {
      if (totalMinor <= 0) {
        showToast("Enter the bill total first");
        return;
      }
      setStep("people");
      return;
    }
    if (step === "people") {
      if (participants.length < 2) {
        showToast("Add at least one friend to split with");
        return;
      }
      setStep("split");
      return;
    }
    if (step === "split") {
      if (!reconciles) {
        showToast(
          `Shares add up to ${inr(allocatedTotal)} but the bill is ${inr(totalMinor)}`,
        );
        return;
      }
      setStep("review-split");
    }
  }, [step, totalMinor, participants.length, reconciles, allocatedTotal, showToast]);

  const goBack = useCallback(() => {
    if (step === "review") setStep("capture");
    else if (step === "people") setStep("review");
    else if (step === "split") setStep("people");
    else if (step === "review-split") setStep("split");
  }, [step]);

  const confirmSplit = useCallback(async () => {
    if (!reconciles || totalMinor <= 0) {
      showToast("Split does not reconcile yet");
      return;
    }
    setCreating(true);
    if (!submitKeyRef.current) {
      submitKeyRef.current =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `scan-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }
    try {
      const body = {
        merchantName: merchant.trim() || null,
        imagePath,
        currency: "INR",
        splitMode: mode,
        totalMinor,
        items: items.map((item) => ({
          name: item.name,
          amountMinor: toMinor(item.amount),
          assignedTo: mode === "item" ? effectiveAssignments[item.id] ?? [] : [],
        })),
        charges,
        shares,
        participants: participants.map((person) => ({
          key: person.key,
          userId: person.userId,
          displayName: person.name,
          isCreator: Boolean(person.isCreator),
        })),
        idempotencyKey:
          submitKeyRef.current ??
          `scan-${profile?.id ?? "anon"}-${Date.now()}`,
      };

      const response = await fetch("/api/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(json?.error?.message ?? "Could not create the split.");
      }

      const bill = (json?.data ?? null) as CreatedBill | null;
      if (!bill) throw new Error("Could not create the split.");

      setCreated(bill);
      setStep("done");

      const yourShare =
        bill.participants.find((person) => person.user_id === profile?.id)
          ?.share_minor ?? 0;

      onCreated({
        id: bill.bill.id,
        title: bill.bill.merchant_name
          ? `Bill at ${bill.bill.merchant_name}`
          : "Scanned bill",
        amount: Math.round(bill.bill.bill_total_minor / 100),
        participantCount: bill.participants.length,
        yourShareMinor: yourShare,
      });
      showToast("Split created — everyone has been notified");
    } catch (error) {
      submitKeyRef.current = null;
      showToast(
        error instanceof Error ? error.message : "Could not create the split.",
      );
    } finally {
      setCreating(false);
    }
  }, [
    reconciles,
    totalMinor,
    merchant,
    imagePath,
    mode,
    items,
    effectiveAssignments,
    charges,
    shares,
    participants,
    profile,
    onCreated,
    showToast,
  ]);

  const remindEveryone = useCallback(async () => {
    if (!created) return;
    try {
      const response = await fetch(`/api/bills/${created.bill.id}/remind`, {
        method: "POST",
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(json?.error?.message ?? "Could not send reminders.");
      }
      showToast(
        `Reminder sent to ${json?.data?.reminded ?? 0} ${
          json?.data?.reminded === 1 ? "person" : "people"
        }`,
      );
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Could not send reminders.",
      );
    }
  }, [created, showToast]);

  const close = useCallback(() => {
    stopCamera();
    resetAll();
    onClose();
  }, [onClose, resetAll, stopCamera]);

  const stepIndex: Record<Step, number> = {
    capture: 0,
    review: 1,
    people: 2,
    split: 3,
    "review-split": 4,
    done: 5,
  };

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
            aria-labelledby="scanflow-title"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
          >
            <span className="home-sheet-grip" aria-hidden="true" />

            <div className="home-sheet-head">
              {step !== "capture" && step !== "done" && (
                <button
                  type="button"
                  className="home-sheet-close"
                  onClick={goBack}
                  aria-label="Back"
                >
                  ←
                </button>
              )}
              <div className="home-sheet-heading">
                <span className="home-sheet-eyebrow">
                  Scan &amp; split · {STEP_LABEL[step]}
                </span>
                <h2 id="scanflow-title" className="home-sheet-title">
                  {step === "capture"
                    ? "Scan a bill"
                    : step === "review"
                      ? merchant || "Verify the bill"
                      : step === "people"
                        ? "Add people"
                        : step === "split"
                          ? "How should we split?"
                          : step === "review-split"
                            ? "Review split"
                            : "All set"}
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

            <div className="home-scanflow-progress" aria-hidden="true">
              {Object.values(stepIndex)
                .filter((value) => value < 5)
                .map((value) => (
                  <span
                    key={value}
                    className={`home-scanflow-dot${
                      value <= stepIndex[step] ? " is-on" : ""
                    }`}
                  />
                ))}
            </div>

            <div className="home-scanflow-body">
              {/* ── 1. Capture ─────────────────────────────────────────── */}
              {step === "capture" && (
                <div className="home-scanflow-step">
                  {scanError && <p className="home-scan-error">{scanError}</p>}

                  <div className="home-scan-viewport">
                    {cameraOn ? (
                      <video
                        ref={videoRef}
                        className="home-scan-video"
                        playsInline
                        muted
                        autoPlay
                      />
                    ) : imagePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imagePreview}
                        alt="Selected bill"
                        className="home-scan-video"
                      />
                    ) : (
                      <div className="home-scan-placeholder">
                        <span className="home-scan-placeholder-icon">▣</span>
                        <p>Point the camera at the bill, or upload a photo.</p>
                      </div>
                    )}
                    <div className="home-scan-frame" aria-hidden="true">
                      <span className="home-scan-corner tl" />
                      <span className="home-scan-corner tr" />
                      <span className="home-scan-corner bl" />
                      <span className="home-scan-corner br" />
                      {cameraOn && <span className="home-scan-line" />}
                    </div>
                    {scanning && (
                      <div className="home-scan-loading">
                        <span className="home-scan-spinner" />
                        Reading your bill…
                      </div>
                    )}
                  </div>

                  {cameraError && <p className="home-scan-error">{cameraError}</p>}

                  <div className="home-scan-actions">
                    {cameraOn ? (
                      <button
                        type="button"
                        className="home-sheet-submit"
                        onClick={capturePhoto}
                        disabled={scanning}
                      >
                        Capture &amp; read bill
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="home-sheet-submit"
                        onClick={startCamera}
                        disabled={scanning}
                      >
                        Open camera
                      </button>
                    )}

                    <button
                      type="button"
                      className="home-scan-secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={scanning}
                    >
                      Upload from gallery
                    </button>

                    <button
                      type="button"
                      className="home-scan-secondary"
                      onClick={() => {
                        stopCamera();
                        setScanError(null);
                        setStep("review");
                      }}
                    >
                      Enter bill manually
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="home-scan-file"
                    onChange={(event) => {
                      handleFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />

                  <p className="home-scan-hint">
                    Bills are read on our servers and only used to prepare your
                    split. You can correct every line before anything is saved.
                  </p>
                </div>
              )}

              {/* ── 2. Verify extracted bill ────────────────────────────── */}
              {step === "review" && (
                <div className="home-scanflow-step">
                  {imagePreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imagePreview}
                      alt="Scanned bill"
                      className="home-scan-thumb"
                    />
                  )}
                  {scanError && <p className="home-scan-error">{scanError}</p>}

                  <label className="home-field">
                    <span>Merchant</span>
                    <input
                      type="text"
                      value={merchant}
                      onChange={(event) => setMerchant(event.target.value)}
                      placeholder="e.g. Vinayak"
                    />
                  </label>

                  <div className="home-scanflow-block">
                    <div className="home-scanflow-block-head">
                      <strong>Items</strong>
                      <button
                        type="button"
                        className="home-scanflow-link"
                        onClick={() =>
                          setItems((previous) => [
                            ...previous,
                            {
                              id: `item-${Date.now()}`,
                              name: "",
                              amount: "",
                            },
                          ])
                        }
                      >
                        + Add item
                      </button>
                    </div>

                    {items.length === 0 && (
                      <p className="home-scanflow-empty">
                        No items detected. Add them manually or set just the
                        total below.
                      </p>
                    )}

                    {items.map((item) => (
                      <div key={item.id} className="home-item-row">
                        <input
                          type="text"
                          value={item.name}
                          placeholder="Item name"
                          onChange={(event) =>
                            setItems((previous) =>
                              previous.map((entry) =>
                                entry.id === item.id
                                  ? { ...entry, name: event.target.value }
                                  : entry,
                              ),
                            )
                          }
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          value={item.amount}
                          placeholder="0.00"
                          onChange={(event) =>
                            setItems((previous) =>
                              previous.map((entry) =>
                                entry.id === item.id
                                  ? { ...entry, amount: event.target.value }
                                  : entry,
                              ),
                            )
                          }
                        />
                        <button
                          type="button"
                          className="home-item-remove"
                          aria-label={`Remove ${item.name || "item"}`}
                          onClick={() =>
                            setItems((previous) =>
                              previous.filter((entry) => entry.id !== item.id),
                            )
                          }
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="home-scanflow-grid">
                    <label className="home-field">
                      <span>Tax / GST</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={tax}
                        onChange={(event) => setTax(event.target.value)}
                        placeholder="0.00"
                      />
                    </label>
                    <label className="home-field">
                      <span>Service charge</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={service}
                        onChange={(event) => setService(event.target.value)}
                        placeholder="0.00"
                      />
                    </label>
                    <label className="home-field">
                      <span>Tip</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={tip}
                        onChange={(event) => setTip(event.target.value)}
                        placeholder="0.00"
                      />
                    </label>
                    <label className="home-field">
                      <span>Other charges</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={other}
                        onChange={(event) => setOther(event.target.value)}
                        placeholder="0.00"
                      />
                    </label>
                  </div>

                  <label className="home-field">
                    <span>Total bill amount</span>
                    <div className="home-amount-wrap">
                      <span className="home-amount-prefix" aria-hidden="true">
                        ₹
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        value={total}
                        onChange={(event) => setTotal(event.target.value)}
                        placeholder="0.00"
                        required
                      />
                    </div>
                  </label>

                  <div className="home-sheet-preview">
                    <span>
                      Items {inr(itemsMinor)} + charges{" "}
                      {inr(
                        charges.taxMinor +
                          charges.serviceMinor +
                          charges.tipMinor +
                          charges.otherMinor,
                      )}
                    </span>
                    <strong>
                      {totalMinor > 0
                        ? `Bill total ${inr(totalMinor)}`
                        : "Enter the total to continue"}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={goNext}
                    disabled={totalMinor <= 0}
                  >
                    Continue to people
                  </button>
                </div>
              )}

              {/* ── 3. Add people ───────────────────────────────────────── */}
              {step === "people" && (
                <div className="home-scanflow-step">
                  <div className="home-scanflow-selected">
                    {participants.map((person) => (
                      <span
                        key={person.key}
                        className="home-person-chip is-selected"
                      >
                        <span className="home-person-avatar">
                          {initialsOf(person.name)}
                        </span>
                        {person.name}
                        {person.isCreator && (
                          <em className="home-person-you">you</em>
                        )}
                        {!person.isCreator && (
                          <button
                            type="button"
                            aria-label={`Remove ${person.name}`}
                            onClick={() => togglePerson(person)}
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    ))}
                  </div>

                  <label className="home-field">
                    <span>Search friends by name or mobile</span>
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Name or 10-digit mobile number"
                    />
                  </label>

                  {searching && (
                    <p className="home-scanflow-empty">Searching…</p>
                  )}

                  {searchResults.length > 0 && (
                    <ul className="home-people-list">
                      {searchResults.map((person) => (
                        <li key={person.key}>
                          <button
                            type="button"
                            className={`home-person${
                              selectedKeys.has(person.key) ? " is-added" : ""
                            }`}
                            onClick={() => togglePerson(person)}
                          >
                            <span className="home-person-avatar">
                              {initialsOf(person.name)}
                            </span>
                            <span className="home-person-info">
                              <strong>{person.name}</strong>
                              <small>On Evenly</small>
                            </span>
                            <span className="home-person-action">
                              {selectedKeys.has(person.key) ? "Added" : "Add"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="home-scanflow-block">
                    <div className="home-scanflow-block-head">
                      <strong>From your contacts</strong>
                      <span className="home-section-hint">
                        {contactState === "ready"
                          ? `${contacts.length} on Evenly`
                          : ""}
                      </span>
                    </div>

                    {contactState === "loading" && (
                      <p className="home-scanflow-empty">Loading contacts…</p>
                    )}
                    {contactState === "error" && (
                      <p className="home-scanflow-empty">
                        Contacts aren&apos;t available. Allow contact access, or
                        search by name or mobile above.
                      </p>
                    )}
                    {contactState === "ready" && contacts.length === 0 && (
                      <p className="home-scanflow-empty">
                        None of your synced contacts are on Evenly yet. Search
                        by mobile or add them as a guest.
                      </p>
                    )}

                    <ul className="home-people-list">
                      {contacts.map((person) => (
                        <li key={person.key}>
                          <button
                            type="button"
                            className={`home-person${
                              selectedKeys.has(person.key) ? " is-added" : ""
                            }`}
                            onClick={() => togglePerson(person)}
                          >
                            <span className="home-person-avatar">
                              {initialsOf(person.name)}
                            </span>
                            <span className="home-person-info">
                              <strong>{person.name}</strong>
                              <small>Synced contact</small>
                            </span>
                            <span className="home-person-action">
                              {selectedKeys.has(person.key) ? "Added" : "Add"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="home-guest-add">
                    <input
                      type="text"
                      value={guestName}
                      onChange={(event) => setGuestName(event.target.value)}
                      placeholder="Not on Evenly? Add by name"
                    />
                    <button type="button" onClick={addGuest}>
                      Add guest
                    </button>
                  </div>

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={goNext}
                    disabled={participants.length < 2}
                  >
                    Continue · {participants.length} people
                  </button>
                </div>
              )}

              {/* ── 4. Split method ─────────────────────────────────────── */}
              {step === "split" && (
                <div className="home-scanflow-step">
                  <div className="home-split-tabs" role="tablist">
                    {(
                      [
                        ["equal", "Equal"],
                        ["unequal", "Unequal"],
                        ["item", "By item"],
                      ] as [SplitMode, string][]
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={mode === value}
                        className={`home-split-tab${mode === value ? " is-active" : ""}`}
                        onClick={() => setMode(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {mode === "equal" && (
                    <p className="home-scanflow-empty">
                      {inr(totalMinor)} split equally between {keys.length}{" "}
                      {keys.length === 1 ? "person" : "people"}.
                    </p>
                  )}

                  {mode === "unequal" && (
                    <div className="home-scanflow-block">
                      {participants
                        .filter((person) => person.key !== creatorKey)
                        .map((person) => (
                          <label key={person.key} className="home-share-row">
                            <span>{person.name}</span>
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
                                value={unequal[person.key] ?? ""}
                                onChange={(event) =>
                                  setUnequal((previous) => ({
                                    ...previous,
                                    [person.key]: event.target.value,
                                  }))
                                }
                                placeholder="0.00"
                              />
                            </div>
                          </label>
                        ))}
                      <p className="home-scanflow-empty">
                        Your share (covered by you):{" "}
                        <strong>{inr(shares[creatorKey] ?? 0)}</strong>
                      </p>
                    </div>
                  )}

                  {mode === "item" && (
                    <div className="home-scanflow-block">
                      {items.length === 0 && (
                        <p className="home-scanflow-empty">
                          No items were scanned. Add items in the previous step
                          to split by item.
                        </p>
                      )}
                      {items.map((item) => (
                        <div key={item.id} className="home-item-assign">
                          <div className="home-item-assign-head">
                            <strong>{item.name || "Item"}</strong>
                            <span>{inr(toMinor(item.amount))}</span>
                          </div>
                          <div className="home-person-chips">
                            {participants.map((person) => {
                              const assigned = (
                                effectiveAssignments[item.id] ?? []
                              ).includes(person.key);
                              return (
                                <button
                                  key={person.key}
                                  type="button"
                                  className={`home-person-chip${
                                    assigned ? " is-selected" : ""
                                  }`}
                                  onClick={() =>
                                    setAssignments((previous) => {
                                      const current =
                                        effectiveAssignments[item.id] ?? [];
                                      const next = assigned
                                        ? current.filter(
                                            (key) => key !== person.key,
                                          )
                                        : [...current, person.key];
                                      return {
                                        ...previous,
                                        [item.id]:
                                          next.length > 0
                                            ? next
                                            : current,
                                      };
                                    })
                                  }
                                >
                                  {initialsOf(person.name)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <p className="home-scanflow-empty">
                        Tax, service charge and tip are shared in proportion to
                        what each person ordered.
                      </p>
                    </div>
                  )}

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
                          : `${inr(allocatedTotal)} / ${inr(totalMinor)}`}
                      </span>
                    </div>
                    {participants.map((person) => (
                      <div key={person.key} className="home-share-row is-readonly">
                        <span>
                          {person.name}
                          {person.isCreator && (
                            <em className="home-person-you">you paid</em>
                          )}
                        </span>
                        <strong>{inr(shares[person.key] ?? 0)}</strong>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={goNext}
                    disabled={!reconciles}
                  >
                    Review split
                  </button>
                </div>
              )}

              {/* ── 5. Review & confirm ─────────────────────────────────── */}
              {step === "review-split" && (
                <div className="home-scanflow-step">
                  <div className="home-scanflow-summary">
                    <span>Total bill</span>
                    <strong>{inr(totalMinor)}</strong>
                  </div>
                  <div className="home-scanflow-summary">
                    <span>Participants</span>
                    <strong>{participants.length}</strong>
                  </div>
                  <div className="home-scanflow-summary">
                    <span>Paid by</span>
                    <strong>
                      {participants.find((person) => person.isCreator)?.name ??
                        "You"}
                    </strong>
                  </div>

                  <div className="home-scanflow-block">
                    <div className="home-scanflow-block-head">
                      <strong>Who owes what</strong>
                    </div>
                    {participants.map((person) => (
                      <div key={person.key} className="home-share-row is-readonly">
                        <span>
                          {person.name}
                          {person.isCreator && (
                            <em className="home-person-you">you paid</em>
                          )}
                        </span>
                        <strong>
                          {person.isCreator
                            ? `${inr(shares[person.key] ?? 0)} covered`
                            : `owes you ${inr(shares[person.key] ?? 0)}`}
                        </strong>
                      </div>
                    ))}
                    <p className="home-scanflow-empty">
                      {inr(othersTotal)} will be added to the balances of the{" "}
                      {participants.length - 1} other{" "}
                      {participants.length - 1 === 1 ? "person" : "people"}.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="home-sheet-submit"
                    onClick={confirmSplit}
                    disabled={creating}
                  >
                    {creating ? "Creating split…" : "Confirm & create expense"}
                  </button>
                </div>
              )}

              {/* ── 6. Done ─────────────────────────────────────────────── */}
              {step === "done" && created && (
                <div className="home-scanflow-step">
                  <div className="home-scanflow-success">
                    <span className="home-scanflow-success-icon">✓</span>
                    <strong>Split created</strong>
                    <p>
                      {created.participants.length} people ·{" "}
                      {inr(created.bill.bill_total_minor)}
                    </p>
                  </div>

                  <div className="home-scanflow-block">
                    {created.participants.map((person) => (
                      <div key={person.id} className="home-share-row is-readonly">
                        <span>{person.display_name}</span>
                        <strong>
                          {inr(person.share_minor)}
                          {person.user_id ? "" : " · invited"}
                        </strong>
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
                      onClick={remindEveryone}
                    >
                      Send payment reminders
                    </button>
                    <button type="button" className="home-scan-secondary" onClick={close}>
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
