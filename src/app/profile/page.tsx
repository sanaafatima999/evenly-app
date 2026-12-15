"use client";

import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import InstallAppButton from "~/components/pwa/InstallAppButton";

type ProfileTab =
  | "account"
  | "payment"
  | "coupon"
  | "preference"
  | "security"
  | "about"
  | "help";

const DEFAULT_INITIALS = "AK";

// 2D animal avatar options
const ANIMAL_AVATARS = [
  { emoji: "🐱", name: "Cat" },
  { emoji: "🐶", name: "Dog" },
  { emoji: "🐼", name: "Panda" },
  { emoji: "🦊", name: "Fox" },
  { emoji: "🐧", name: "Penguin" },
  { emoji: "🦉", name: "Owl" },
];

function InitialsAvatar({ initials, animalIndex }: { initials: string; animalIndex: number }) {
  const animal = ANIMAL_AVATARS[animalIndex];
  return (
    <span
      className="home-avatar"
      aria-hidden="true"
      style={{
        width: 36,
        height: 36,
        borderRadius: 50,
        background: animalIndex >= 0 ? "#e8d5f0" : "#6c5ce7",
        color: animalIndex >= 0 ? "#6c5ce7" : "#ffffff",
        fontFamily: "var(--font-poppins), var(--font-inter), system-ui, sans-serif",
        fontSize: animalIndex >= 0 ? 11 : 11.5,
        fontWeight: 700,
        letterSpacing: 0.02,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "2px solid #ffffff",
        boxShadow: animalIndex >= 0 ? "0 8px 16px -8px rgba(232, 213, 240, 0.55)" : "0 8px 16px -8px rgba(11, 20, 68, 0.55)",
      }}
    >
      {animalIndex >= 0 ? (
        <span style={{ marginRight: 4 }}>{animal.emoji}</span>
      ) : null}
      {initials.split("").map((c, i) => (i < 2 ? <span key={i} style={{ marginRight: i === 0 ? 4 : 0 }}>{c}</span> : null))}
    </span>
  );
}

function ProfileIconUpload({ onUpload }: { onUpload: (file: File) => void }) {
  return (
    <div
      className="profile-icon-upload"
      role="button"
      aria-label="Upload profile photo"
      onClick={() => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (file) onUpload(file);
        };
        input.click();
      }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="9" cy="9" r="9" />
        <path d="M5 15l7-7 7 7" />
      </svg>
    </div>
  );
}

export default function ProfilePage() {
  const storedInitials = typeof window !== "undefined" ? localStorage.getItem("evenly-initials") : null;
  const initialsValue = storedInitials ?? DEFAULT_INITIALS;
  const [initials, setInitials] = useState(initialsValue);

  const storedName = typeof window !== "undefined" ? localStorage.getItem("evenly-name") : null;
  const nameValue = storedName ?? "";
  const [name, setName] = useState(nameValue);

  const storedPhone = typeof window !== "undefined" ? localStorage.getItem("evenly-phone") : null;
  const phoneValue = storedPhone ?? "";
  const [phone, setPhone] = useState(phoneValue);

  const [tab, setTab] = useState<ProfileTab>("account");
  const [animalIdx, setAnimalIdx] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("evenly-initials", initials);
      localStorage.setItem("evenly-name", name);
      localStorage.setItem("evenly-phone", phone);
    }
  }, [initials, name, phone]);

  const tabs: ProfileTab[] = [
    "payment",
    "coupon",
    "preference",
    "security",
    "about",
    "help",
    "account",
  ];

  const tabNames: Record<ProfileTab, string> = {
    payment: "Payment method",
    coupon: "Coupon",
    preference: "Preference & security",
    security: "Security",
    about: "About",
    help: "Help & support",
    account: "Account",
  };

  // Personal info content - displayed at the top of profile page
  const personalInfoContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Personal info</h2>

      <div className="profile-field">
        <label className="profile-label">Name</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your full name"
          className="profile-input"
          aria-label="Full name"
        />
      </div>

      <div className="profile-field">
        <label className="profile-label">Phone</label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91 98765 43210"
          className="profile-input"
          aria-label="Phone number"
          inputMode="tel"
        />
      </div>
    </div>
  );

  const paymentMethodTabs = [
    { key: "bank", label: "Bank account" },
    { key: "rupay", label: "RuPay credit card on UPI" },
    { key: "credit", label: "Credit line" },
  ];

  const paymentContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Payment method</h2>

      <div className="payment-methods">
        {paymentMethodTabs.map((m, index) => {
          const isActive = index === 0;
          return (
            <div key={m.key} className={"payment-method-tab" + (isActive ? " active" : "")}>
              <div className="payment-method-header">
                <span>{m.label}</span>
              </div>
              {m.key === "bank" && <p className="payment-method-desc">Add your bank account details</p>}
              {m.key === "rupay" && <p className="payment-method-desc">Link your RuPay credit card with UPI</p>}
              {m.key === "credit" && <p className="payment-method-desc">Pre-sanctioned credit line</p>}
              <button className="payment-method-btn">
                {m.key === "bank" ? "Add bank account" : m.key === "rupay" ? "Add RuPay card" : "Add credit line"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const couponContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Coupon</h2>
      <p className="coupon-text">Get rewards</p>
      <button className="get-rewards-btn">Get rewards</button>
    </div>
  );

  const preferenceContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Preference & security</h2>
      <div className="preference-tabs">
        <button className="pref-tab active">Biometrics and screen lock</button>
        <button className="pref-tab">Change passcode</button>
        <button className="pref-tab">Blocked accounts</button>
        <button className="pref-tab">Languages</button>
        <button className="pref-tab">Bills and notifications</button>
        <button className="pref-tab">Permission</button>
        <button className="pref-tab">Reminders</button>
        <button className="pref-tab">Theme</button>
      </div>
    </div>
  );

  const securityContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Security</h2>
      <p>Security settings go here</p>
    </div>
  );

  const aboutContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">About</h2>
      <p>Evenly — Split expenses, keep friendships.</p>
    </div>
  );

  const helpContent = (
    <div className="profile-section">
      <h2 className="profile-section-title">Help & support</h2>
      <p>Contact support or view help articles</p>
    </div>
  );

  const profileContents: Record<ProfileTab, React.ReactNode> = {
    payment: paymentContent,
    coupon: couponContent,
    preference: preferenceContent,
    security: securityContent,
    about: aboutContent,
    help: helpContent,
    account: personalInfoContent,
  };

  // Compute active state for stacked nav
  const activeIndex = tabs.indexOf(tab);

  // Stacked nav items - one column, vertical layout
  const navItems = tabs.map((t, i) => ({
    key: t,
    name: tabNames[t],
    isActive: i === activeIndex,
  }));

  // Simple button styles - no problematic textAlign
  const navBtnStyle = {
    background: "none",
    border: "none",
    color: "#e8d5f0",
    padding: "8px 12px",
    borderRadius: 0,
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
    width: "100%",
    margin: "0 0 2px 0",
  };

  const activeBtnStyle = {
    ...navBtnStyle,
    color: "#6c5ce7",
    background: "rgba(108, 92, 231, 0.25)",
  };

  // Use a fixed animal index (or could use useEffect to set random on mount)
  const fixedAnimalIdx = 0;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="profile-screen"
        style={{
          backgroundColor: "#0b0e17",
          color: "#e8d5f0",
          minHeight: "100vh",
        }}
      >
        <header
          className="profile-header"
          style={{
            background: "rgba(108, 92, 231, 0.1)",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            padding: "12px 20px",
            position: "relative",
          }}
        >
          {/* Back button in top left corner */}
          <button
            type="button"
            className="back-btn"
            style={{
              position: "absolute",
              left: "16px",
              top: "16px",
              background: "none",
              border: "none",
              color: "#e8d5f0",
              fontSize: 20,
              cursor: "pointer",
              zIndex: 10,
            }}
            aria-label="Go back"
          >
            ←
          </button>

          {/* Avatar on the right side with animal options */}
          <div className="profile-header-right" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "12px" }}>
            <InitialsAvatar initials={initials} animalIndex={fixedAnimalIdx} />
            <button
              className="edit-initials-btn"
              style={{ color: "#6c5ce7", borderColor: "#6c5ce7", padding: "4px 8px" }}
            >
              Edit initials
            </button>
            <InstallAppButton />
          </div>
        </header>

        <nav className="profile-nav" style={{display: "flex", flexDirection: "column", gap: 2, padding: "8px 0", borderBottom: "1px solid rgba(255, 255, 255, 0.1)"}}>
          {navItems.map((item) => (
            <button
              key={item.key}
              className="profile-nav-item"
              style={item.isActive ? activeBtnStyle : navBtnStyle}
              onClick={() => setTab(item.key as ProfileTab)}
              role="tab"
            >
              {item.name}
            </button>
          ))}
        </nav>

        <main className="profile-main" style={{ padding: "20px" }}>
          {profileContents[tab]}

          {/* Refer and earn button */}
          {tab === "account" && (
            <div className="profile-section" style={{ marginTop: "16px", width: "100%" }}>
              <button className="get-rewards-btn">Refer and earn</button>
            </div>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}