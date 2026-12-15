"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
  type PanInfo,
  type Variants,
} from "framer-motion";
import InstallAppButton from "~/components/pwa/InstallAppButton";
import {
  BungalowMiniArt,
  CheckInMiniArt,
  ForexArt,
  HotelMiniArt,
  HotelRoomArt,
  PlaneArt,
  SeatMiniArt,
  TaxiArt,
  VillaArt,
  VisaArt,
} from "~/components/onboarding/illustrations";

const STEP_COUNT = 4;

const HEADLINES = [
  "Everything travel in one place.",
  "Member-only hotel rates the internet never sees.",
  "Travels with you every step of the trip.",
  "Claim a welcome gift on your next stay.",
] as const;

/* ── Motion variants ──────────────────────────────────────────────── */

const SHARED_TRANSITION = {
  type: "spring" as const,
  stiffness: 230,
  damping: 26,
  mass: 0.9,
};

const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 56 : -56,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      x: { type: "spring", stiffness: 280, damping: 30, mass: 0.9 },
      opacity: { duration: 0.22 },
    },
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -44 : 44,
    opacity: 0,
    transition: {
      x: { duration: 0.24, ease: [0.4, 0, 0.2, 1] },
      opacity: { duration: 0.18 },
    },
  }),
};

const listVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.075, delayChildren: 0.08 },
  },
};

const popVariants: Variants = {
  hidden: { opacity: 0, scale: 0.55, y: 20 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 19, mass: 0.7 },
  },
};

const backVariants: Variants = {
  hidden: { opacity: 0, y: 22, rotate: 0, scale: 0.78 },
  show: (card: { y: number; rotate: number; scale: number }) => ({
    opacity: 1,
    y: card.y,
    rotate: card.rotate,
    scale: card.scale,
    transition: { type: "spring", stiffness: 240, damping: 22 },
  }),
};

const peekVariants: Variants = {
  hidden: { opacity: 0, y: 34, scale: 0.78 },
  show: (rotate: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    rotate,
    transition: { type: "spring", stiffness: 280, damping: 17 },
  }),
};

const bubbleVariants: Variants = {
  hidden: { opacity: 0, y: 38, scale: 0.9 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 240,
      damping: 20,
      delay: 0.34,
    },
  },
};

const feedVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.16, delayChildren: 0.18 },
  },
};

const msgVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.94 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 22 },
  },
};

const receiptVariants: Variants = {
  hidden: { opacity: 0, y: 26, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

const RECEIPT_WAVE =
  "M0 0H300V5" +
  "q-9.375 11-18.75 0".repeat(16) +
  "Z";

/* ── Screen 1: fan of five overlapping travel cards ───────────────── */

type ArtComponent = React.ComponentType<{ className?: string }>;

const FAN_CARDS: {
  key: string;
  label: string;
  Art: ArtComponent;
  tint: string;
}[] = [
  { key: "stays", label: "Stays", Art: BungalowMiniArt, tint: "#C9F1FC" },
  { key: "cabs", label: "Cabs", Art: TaxiArt, tint: "#FFF3D6" },
  { key: "forex", label: "Forex", Art: ForexArt, tint: "#E6F7EC" },
  { key: "flights", label: "Flights", Art: PlaneArt, tint: "#E1F4FD" },
  { key: "visa", label: "Visa", Art: VisaArt, tint: "#E4F5F7" },
];

function TravelFan() {
  return (
    <motion.div
      className="ob-fan"
      variants={listVariants}
      initial="hidden"
      animate="show"
    >
      {FAN_CARDS.map(({ key, label, Art, tint }) => (
        <motion.div
          key={key}
          className={`ob-fan-slot ob-slot--${key}`}
          variants={popVariants}
        >
          {key === "stays" ? (
            <motion.div
              layoutId="ob-stays-card"
              className="ob-fan-card"
              transition={SHARED_TRANSITION}
            >
              <div className="ob-fan-art" style={{ background: tint }}>
                <Art />
              </div>
              <span className="ob-fan-label">{label}</span>
            </motion.div>
          ) : (
            <div className="ob-fan-card">
              <div className="ob-fan-art" style={{ background: tint }}>
                <Art />
              </div>
              <span className="ob-fan-label">{label}</span>
            </div>
          )}
        </motion.div>
      ))}
    </motion.div>
  );
}

/* ── Screen 2: depth stack with overwater villa & crew price ──────── */

const VILLA_BACK_CARDS = [
  {
    key: "far",
    className: "ob-villa-back--far",
    custom: { y: -50, rotate: -8, scale: 0.92 },
  },
  {
    key: "mid",
    className: "ob-villa-back--mid",
    custom: { y: -32, rotate: 6, scale: 0.96 },
  },
] as const;

function VillaStack() {
  return (
    <motion.div
      className="ob-villa-stack"
      variants={listVariants}
      initial="hidden"
      animate="show"
    >
      {VILLA_BACK_CARDS.map((card) => (
        <motion.div
          key={card.key}
          className={`ob-villa-back ${card.className}`}
          custom={card.custom}
          variants={backVariants}
        >
          <span className="ob-villa-back-sun" />
          <span className="ob-villa-back-wave" />
        </motion.div>
      ))}

      <motion.div
        layoutId="ob-stays-card"
        className="ob-villa-card"
        transition={SHARED_TRANSITION}
      >
        <div className="ob-villa-art">
          <VillaArt />
        </div>
        <div className="ob-price-pill">
          <div className="ob-price-col">
            <span className="ob-price-label">Others</span>
            <span className="ob-price-old">₹16,500</span>
          </div>
          <div className="ob-price-col ob-price-col--crew">
            <span className="ob-price-tag">Crew</span>
            <span className="ob-price-new">₹12,500</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Screen 3: peeking cards + concierge chat bubble ──────────────── */

const PEEK_CARDS: {
  key: string;
  Art: ArtComponent;
  rotate: number;
  className: string;
}[] = [
  { key: "hotel", Art: HotelMiniArt, rotate: -11, className: "ob-peek-card--left" },
  { key: "checkin", Art: CheckInMiniArt, rotate: 0, className: "ob-peek-card--mid" },
  { key: "seat", Art: SeatMiniArt, rotate: 11, className: "ob-peek-card--right" },
];

function ConciergeChat() {
  return (
    <motion.div
      className="ob-chat-stage"
      variants={listVariants}
      initial="hidden"
      animate="show"
    >
      <div className="ob-peek-row">
        {PEEK_CARDS.map(({ key, Art, rotate, className }) => (
          <motion.div
            key={key}
            className={`ob-peek-card ${className}`}
            custom={rotate}
            variants={peekVariants}
          >
            <Art />
          </motion.div>
        ))}
      </div>

      <motion.div className="ob-bubble" variants={bubbleVariants}>
        Can you please do my web check-in? I prefer an aisle seat.
      </motion.div>
    </motion.div>
  );
}

/* ── Screen 4: chat feed with receipt-style hotel card ────────────── */

function StayGiftFeed() {
  return (
    <motion.div
      className="ob-feed"
      variants={feedVariants}
      initial="hidden"
      animate="show"
    >
      <motion.div
        className="ob-msg ob-msg--in"
        variants={msgVariants}
        style={{ transformOrigin: "0% 100%" }}
      >
        Boarding for your flight starts at 9:15 pm at Gate B12.
        <span className="ob-msg-time">7:31 pm</span>
      </motion.div>

      <motion.div
        className="ob-msg ob-msg--out"
        variants={msgVariants}
        style={{ transformOrigin: "100% 100%" }}
      >
        Can you book me a room at the transit hotel?
      </motion.div>

      <motion.div
        className="ob-msg ob-msg--in"
        variants={msgVariants}
        style={{ transformOrigin: "0% 100%" }}
      >
        Here is a great option for you:
      </motion.div>

      <motion.div
        className="ob-receipt"
        variants={receiptVariants}
        style={{ transformOrigin: "0% 0%" }}
      >
        <div className="ob-receipt-card">
          <div className="ob-receipt-art">
            <HotelRoomArt />
          </div>
          <div className="ob-receipt-body">
            <div className="ob-receipt-row">
              <span className="ob-receipt-label">Crew exclusive rate</span>
              <span className="ob-receipt-rate">₹6,000</span>
            </div>
            <div className="ob-receipt-row ob-receipt-total">
              <span>Total</span>
              <span>₹6,000</span>
            </div>
          </div>
        </div>
        <svg
          className="ob-receipt-wave"
          viewBox="0 0 300 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={RECEIPT_WAVE} fill="#ffffff" />
        </svg>
      </motion.div>
    </motion.div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────── */

export default function OnboardingPage() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [[index, direction], setStepState] = useState<[number, number]>([0, 0]);

  const step = useCallback((delta: number) => {
    setStepState(([current]) => {
      const nextIndex = Math.max(0, Math.min(STEP_COUNT - 1, current + delta));
      if (nextIndex === current) return [current, 0];
      return [nextIndex, delta > 0 ? 1 : -1];
    });
  }, []);

  const goTo = useCallback((target: number) => {
    setStepState(([current]) => {
      if (target === current) return [current, 0];
      return [target, target > current ? 1 : -1];
    });
  }, []);

  const skip = useCallback(() => {
    router.push("/signin");
  }, [router]);

  const finish = useCallback(() => {
    router.push("/signin");
  }, [router]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [step]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const power = info.offset.x + info.velocity.x * 0.18;
      if (power < -70) step(1);
      else if (power > 70) step(-1);
    },
    [step],
  );

  const isLast = index === STEP_COUNT - 1;

  return (
    <MotionConfig reducedMotion="user">
      <div className="ob-screen">
        <div className="ob-glow" aria-hidden="true" />

        <div className="ob-inner">
          <header className="ob-header">
            <span className="wordmark ob-brand">evenly</span>
            <div className="ob-header-actions">
              <InstallAppButton />
              <button type="button" className="ob-skip" onClick={skip}>
                Skip
              </button>
            </div>
          </header>

          <div className="ob-body">
            <motion.div
              className="ob-stage"
              drag={reduceMotion ? false : "x"}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.12}
              dragMomentum={false}
              onDragEnd={handleDragEnd}
            >
              <AnimatePresence
                initial={false}
                custom={direction}
                mode="popLayout"
              >
                <motion.div
                  key={index}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="ob-slide"
                >
                  {index === 0 && <TravelFan />}
                  {index === 1 && <VillaStack />}
                  {index === 2 && <ConciergeChat />}
                  {index === 3 && <StayGiftFeed />}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <div className="ob-copy">
              <div className="ob-copy-inner">
                <motion.h1
                  key={index}
                  className="ob-headline"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 24,
                    delay: 0.06,
                  }}
                >
                  {HEADLINES[index]}
                </motion.h1>
              </div>
            </div>
          </div>

          <footer className="ob-footer">
            <LayoutGroup id="ob-dots">
              <div className="ob-dots" aria-label="Onboarding progress">
                {Array.from({ length: STEP_COUNT }).map((_, dotIndex) => {
                  const active = dotIndex === index;
                  return (
                    <button
                      key={dotIndex}
                      type="button"
                      className="ob-dot"
                      onClick={() => goTo(dotIndex)}
                      aria-label={`Go to step ${dotIndex + 1} of ${STEP_COUNT}`}
                      aria-current={active ? "step" : undefined}
                    >
                      {active ? (
                        <motion.span
                          layoutId="ob-active-dot"
                          className="ob-dot-active"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 32,
                          }}
                        />
                      ) : (
                        <span className="ob-dot-core" />
                      )}
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            <div className="ob-controls">
              {index > 0 && (
                <motion.button
                  type="button"
                  className="ob-back"
                  onClick={() => step(-1)}
                  aria-label="Previous step"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M15 18l-6-6 6-6" />
                  </svg>
                </motion.button>
              )}

              {isLast ? (
                <button
                  type="button"
                  className="ob-next ob-final"
                  onClick={finish}
                >
                  Sign in
                </button>
              ) : (
                <button
                  type="button"
                  className="ob-next"
                  onClick={() => step(1)}
                >
                  Next
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
