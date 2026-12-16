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
import ContactPermissionScreen from "~/components/contact-permission";
import { SHOWCASE_CARDS } from "~/components/onboarding/cards";
import {
  FoodPlateArt,
  HotelRoomArt,
  VillaArt,
} from "~/components/onboarding/illustrations";

const STEP_COUNT = 5;

const HEADLINES = [
  "Trips, stays and splits - all in one place",
  "Affordable hotel rates the internet never sees.",
  "Split bills, not friendships.",
  "Plan, book and adjust your trip in one chat",
  "Find your friends on Evenly",
] as const;

/* â”€â”€ Motion vocabulary â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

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

const villaListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const chatListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const feedVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.2, delayChildren: 0.3 } },
};

const popVariants: Variants = {
  hidden: { opacity: 0, scale: 0.68, y: 32, rotate: -2 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    rotate: 0,
    transition: { type: "spring", stiffness: 190, damping: 19, mass: 0.9 },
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

const bubbleVariants: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.9 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 180, damping: 21, mass: 0.95, delay: 0.42 },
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
    rotateX: 0,
    transition: { type: "spring", stiffness: 170, damping: 22, mass: 0.95 },
  },
};

const receiptWave =
  "M0 0H300V5" + "q-9.375 11-18.75 0".repeat(16) + "Z";

/* â”€â”€ Ambient luxury layer: drifting orbs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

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

/* â”€â”€ Screen 1: endless image-only cards scrolling top to bottom â”€â”€â”€â”€ */

const FLOW_COLUMNS = [0, 1, 2].map((column) =>
  SHOWCASE_CARDS.filter((_, index) => index % 3 === column),
);

function CardFlow() {
  return (
    <div
      className="ob-vflow"
      role="img"
      aria-label="Visa, flights, hotels, shopping, bills, buses, trains, Taj Mahal, food, hospital, cars, movie tickets, stays, forex and cabs"
    >
      <span className="ob-vflow-glow" aria-hidden="true" />

      <div className="ob-vflow-cols" aria-hidden="true">
        {FLOW_COLUMNS.map((cards, columnIndex) => (
          <div
            key={columnIndex}
            className={`ob-vflow-col ob-vflow-col--${columnIndex + 1}`}
          >
            <div className="ob-vflow-track">
              {[0, 1].map((copy) => (
                <div key={copy} className="ob-vflow-group">
                  {cards.map((card) => {
                    const Art = card.Art;
                    return (
                      <div key={card.key} className="ob-vcard">
                        <div
                          className="ob-vcard-art"
                          style={{ background: card.tint }}
                        >
                          <Art />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* â”€â”€ Screen 2: depth stack with affordable hotel & member price â”€â”€â”€â”€â”€ */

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

      <motion.div className="ob-villa-card" variants={popVariants}>
        <div className="ob-villa-art">
          <VillaArt />
        </div>
        <div className="ob-price-pill">
          <div className="ob-price-col">
            <span className="ob-price-label">Others</span>
            <span className="ob-price-old">â‚¹16,500</span>
          </div>
          <div className="ob-price-col ob-price-col--crew">
            <span className="ob-price-tag">Evenly</span>
            <span className="ob-price-new">â‚¹12,500</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* â”€â”€ Screen 3: food with friends + splitting the bill â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

const FOOD_FRIENDS = [
  { id: "you", label: "You", tone: "#FFD7C2" },
  { id: "r", label: "R", tone: "#CDEFFA" },
  { id: "m", label: "M", tone: "#FFE6A8" },
  { id: "s", label: "S", tone: "#D9F2DF" },
] as const;

function FoodFriendsStage() {
  return (
    <motion.div
      className="ob-food-stage"
      variants={chatListVariants}
      initial="hidden"
      animate="show"
    >
      <div className="ob-food-row">
        <motion.div
          className="ob-food-card ob-food-card--plate"
          variants={popVariants}
        >
          <div className="ob-food-art">
            <FoodPlateArt />
          </div>
          <div className="ob-food-meta">
            <span className="ob-food-name">Dinner at Vinayak</span>
            <span className="ob-food-price">â‚¹1,200</span>
          </div>
        </motion.div>

        <motion.div
          className="ob-food-card ob-food-card--friends"
          variants={popVariants}
        >
          <div className="ob-friend-stack" aria-hidden="true">
            {FOOD_FRIENDS.map((friend) => (
              <span key={friend.id} style={{ background: friend.tone }}>
                {friend.label}
              </span>
            ))}
          </div>
          <span className="ob-friends-title">You + 3 friends</span>
          <span className="ob-friends-sub">Out for dinner</span>
        </motion.div>
      </div>

      <motion.div className="ob-split-card" variants={bubbleVariants}>
        <div className="ob-split-top">
          <div className="ob-split-heading">
            <span className="ob-split-eyebrow">Bill split</span>
            <span className="ob-split-title">4 people Â· â‚¹1,200</span>
          </div>
          <span className="ob-split-badge">1 tap</span>
        </div>

        <div className="ob-split-bar" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="ob-split-foot">
          <div className="ob-split-col">
            <span>Each share</span>
            <strong>â‚¹300</strong>
          </div>
          <div className="ob-split-col ob-split-col--back">
            <span>Back to you</span>
            <strong>+â‚¹900</strong>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* â”€â”€ Screen 4: chat feed with receipt-style hotel card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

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
              <span className="ob-receipt-label">Evenly exclusive rate</span>
              <span className="ob-receipt-rate">â‚¹6,000</span>
            </div>
            <div className="ob-receipt-row ob-receipt-total">
              <span>Total</span>
              <span>â‚¹6,000</span>
            </div>
          </div>
        </div>
        <svg
          className="ob-receipt-wave"
          viewBox="0 0 300 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d={receiptWave} fill="#ffffff" />
        </svg>
      </motion.div>
    </motion.div>
  );
}

/* â”€â”€ Screen 5: contact permission â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

function ContactPermissionStep({
  onAllow,
  onMaybeLater,
}: {
  onAllow: () => void;
  onMaybeLater: () => void;
}) {
  return (
    <ContactPermissionScreen onAllow={onAllow} onMaybeLater={onMaybeLater} />
  );
}

/* â”€â”€ Page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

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
    <MotionConfig reducedMotion="never">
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
                  {index === 0 && <CardFlow />}
                  {index === 1 && <VillaStack />}
                  {index === 2 && <FoodFriendsStage />}
                  {index === 3 && <StayGiftFeed />}
                  {index === 4 && <ContactPermissionStep onAllow={finish} onMaybeLater={skip} />}
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <div className="ob-copy">
              <div className="ob-copy-inner">
                <LuxuryHeadline
                  key={index}
                  text={HEADLINES[index]}
                  delay={index === 0 ? 0.85 : 0.16}
                />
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

/* â”€â”€ Headline: word-by-word mask reveal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */

/* ── Headline: word-by-word mask reveal ───────────────────────────── */

const wordContainerVariants: Variants = {
  hidden: {},
  show: (delay: number) => ({
    transition: { staggerChildren: 0.06, delayChildren: delay },
  }),
};

/* Each word sweeps in from the right, sharpening from light to deep navy. */
const wordVariants: Variants = {
  hidden: { x: 60, opacity: 0, color: "#d8c3b4", filter: "blur(4px)" },
  show: {
    x: 0,
    opacity: 1,
    color: "#0b1444",
    filter: "blur(0px)",
    transition: {
      x: { duration: 0.85, ease: EASE_OUT },
      opacity: { duration: 0.4, ease: EASE_OUT },
      color: { duration: 1.05, ease: EASE_OUT },
      filter: { duration: 0.55, ease: EASE_OUT },
    },
  },
};

function LuxuryHeadline({ text, delay = 0.16 }: { text: string; delay?: number }) {
  const words = text.split(" ");
  return (
    <motion.h1
      className="ob-headline"
      aria-label={text}
      custom={delay}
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

