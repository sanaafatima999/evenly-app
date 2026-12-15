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
  TaxiArt,
  ForexArt,
  PlaneArt,
  VisaArt,
  HotelMiniArt,
  HotelRoomArt,
  CheckInMiniArt,
  SeatMiniArt,
  VillaArt,
} from "~/components/onboarding/illustrations";

const STEP_COUNT = 4;

const HEADLINES = [
  "Everything travel in one place.",
  "Member-only hotel rates the internet never sees.",
  "Travels with you every step of the trip.",
  "Claim a welcome gift on your next stay.",
] as const;

/* ── Motion vocabulary ────────────────────────────────────────────── */

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

const SHARED_TRANSITION = {
  type: "spring" as const,
  stiffness: 170,
  damping: 24,
  mass: 1,
};

const slideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 88 : -88,
    opacity: 0,
    scale: 0.94,
    filter: "blur(8px)",
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      x: { type: "spring", stiffness: 170, damping: 24, mass: 1 },
      scale: { type: "spring", stiffness: 170, damping: 24, mass: 1 },
      opacity: { duration: 0.5, ease: EASE_OUT },
      filter: { duration: 0.5, ease: EASE_OUT },
    },
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -64 : 64,
    opacity: 0,
    scale: 0.95,
    filter: "blur(6px)",
    transition: {
      x: { duration: 0.42, ease: EASE_IN_OUT },
      scale: { duration: 0.42, ease: EASE_IN_OUT },
      opacity: { duration: 0.32, ease: EASE_IN_OUT },
      filter: { duration: 0.36, ease: EASE_IN_OUT },
    },
  }),
};

const fanListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.085, delayChildren: 0.16 } },
};

const villaListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const chatListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.12 } },
};

const feedVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.2, delayChildren: 0.3 } },
};

const popVariants: Variants = {
  hidden: { opacity: 0, scale: 0.68, y: 36, rotate: -3 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotate: 0,
    transition: { type: "spring", stiffness: 170, damping: 18, mass: 0.9 },
  },
};

const backVariants: Variants = {
  hidden: { opacity: 0, y: 46, rotate: 0, scale: 0.78 },
  show: (card: { y: number; rotate: number; scale: number }) => ({
    opacity: 1,
    y: card.y,
    rotate: card.rotate,
    scale: card.scale,
    transition: { type: "spring", stiffness: 150, damping: 21, mass: 0.9 },
  }),
};

const peekVariants: Variants = {
  hidden: { opacity: 0, y: 42, scale: 0.72 },
  show: (rotate: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    rotate,
    transition: { type: "spring", stiffness: 170, damping: 17, mass: 0.9 },
  }),
};

const bubbleVariants: Variants = {
  hidden: { opacity: 0, y: 48, scale: 0.86 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 180,
      damping: 20,
      mass: 0.95,
      delay: 0.5,
    },
  },
};

const msgVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.94 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 190, damping: 21, mass: 0.9 },
  },
};

const receiptVariants: Variants = {
  hidden: { opacity: 0, y: 44, scale: 0.93, rotateX: 16 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { type: "spring", stiffness: 170, damping: 22, mass: 0.95 },
  },
};

const wordContainerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.16 } },
};

const wordVariants: Variants = {
  hidden: { y: "118%", rotate: 2.5, opacity: 0 },
  show: {
    y: "0%",
    rotate: 0,
    opacity: 1,
    transition: { duration: 0.9, ease: EASE_OUT },
  },
};

const RECEIPT_WAVE =
  "M0 0H300V5" + "q-9.375 11-18.75 0".repeat(16) + "Z";

/* ── Ambient luxury layer: drifting orbs ──────────────────────────── */

const SPARKLES = [
  { left: "12%", top: "24%", size: 5, delay: "0s", duration: "4.6s" },
  { left: "86%", top: "20%", size: 4, delay: "1.4s", duration: "5.2s" },
  { left: "8%", top: "52%", size: 3.5, delay: "2.6s", duration: "4.2s" },
  { left: "90%", top: "47%", size: 5, delay: "0.9s", duration: "5.6s" },
  { left: "20%", top: "66%", size: 3, delay: "3.1s", duration: "4.8s" },
  { left: "79%", top: "63%", size: 4, delay: "2s", duration: "5s" },
  { left: "50%", top: "15%", size: 3.5, delay: "1.1s", duration: "4.4s" },
] as const;

function AmbientLayer() {
  return (
    <div className="ob-ambient" aria-hidden="true">
      <motion.span
        className="ob-orb ob-orb--one"
        animate={{ x: [0, 26, -12, 0], y: [0, -20, 14, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className="ob-orb ob-orb--two"
        animate={{ x: [0, -22, 10, 0], y: [0, 18, -16, 0], scale: [1, 0.94, 1.07, 1] }}
        transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        className="ob-orb ob-orb--three"
        animate={{ x: [0, 16, -18, 0], y: [0, -14, 8, 0], scale: [1, 1.05, 0.95, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      {SPARKLES.map((sparkle, index) => (
        <span
          key={index}
          className="ob-spark"
          style={{
            left: sparkle.left,
            top: sparkle.top,
            width: sparkle.size,
            height: sparkle.size,
            animationDelay: sparkle.delay,
            animationDuration: sparkle.duration,
          }}
        />
      ))}
    </div>
  );
}

/* ── Headline: word-by-word mask reveal ───────────────────────────── */

function LuxuryHeadline({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <motion.h1
      className="ob-headline"
      aria-label={text}
      variants={wordContainerVariants}
      initial="hidden"
      animate="show"
    >
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <span className="ob-word-mask" aria-hidden="true">
            <motion.span className="ob-word" variants={wordVariants}>
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </motion.h1>
  );
}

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
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="ob-fan"
      variants={fanListVariants}
      initial="hidden"
      animate="show"
    >
      {FAN_CARDS.map(({ key, label, Art, tint }, index) => (
        <motion.div
          key={key}
          className={`ob-fan-slot ob-slot--${key}`}
          variants={popVariants}
        >
          <motion.div
            className="ob-float"
            animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
            transition={{
              duration: 4.8 + index * 0.4,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1 + index * 0.16,
            }}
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
    custom: { y: -16, rotate: -7, scale: 0.9 },
  },
  {
    key: "mid",
    className: "ob-villa-back--mid",
    custom: { y: -8, rotate: 5, scale: 0.96 },
  },
] as const;

function VillaStack() {
  return (
    <motion.div
      className="ob-villa-stack"
      variants={villaListVariants}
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
      variants={chatListVariants}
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
        style={{
          transformPerspective: 900,
          transformOrigin: "50% 0%",
        }}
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
    router.push("/home");
  }, [router]);

  const finish = useCallback(() => {
    router.push("/home");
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
        <AmbientLayer />

        <div className="ob-inner">
          <motion.header
            className="ob-header"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.05 }}
          >
            <span className="wordmark ob-brand">evenly</span>
            <div className="ob-header-actions">
              <InstallAppButton />
              <button type="button" className="ob-skip" onClick={skip}>
                Skip
              </button>
            </div>
          </motion.header>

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
                <LuxuryHeadline key={index} text={HEADLINES[index]} />
              </div>
            </div>
          </div>

          <motion.footer
            className="ob-footer"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.18 }}
          >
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
                            stiffness: 320,
                            damping: 30,
                            mass: 0.9,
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
              <AnimatePresence initial={false}>
                {index > 0 && (
                  <motion.button
                    key="back"
                    type="button"
                    className="ob-back"
                    onClick={() => step(-1)}
                    aria-label="Previous step"
                    initial={{ opacity: 0, scale: 0.6, width: 0 }}
                    animate={{ opacity: 1, scale: 1, width: 54 }}
                    exit={{ opacity: 0, scale: 0.6, width: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 260,
                      damping: 24,
                      mass: 0.9,
                    }}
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
              </AnimatePresence>

              {isLast ? (
                <button
                  type="button"
                  className="ob-next ob-final"
                  onClick={finish}
                >
                  Go to home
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
          </motion.footer>
        </div>
      </div>
    </MotionConfig>
  );
}
