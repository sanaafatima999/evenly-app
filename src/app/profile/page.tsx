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

function InitialsAvatar({ initials }: { initials: string }) {
  return (
    <span
      className="home-avatar"
      aria-hidden="true"
      style={{
        width: 36,
        height: 36,
        borderRadius: 50,
        background: "#0b1444",
        color: "#ffffff",
        fontFamily: "var(--font-poppins), var(--font-inter), system-ui, sans-serif",
        fontSize: 11.5,
        fontWeight: 700,
        letterSpacing: 0.02,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "2px solid #ffffff",
        boxShadow: "0 8px 16px -8px rgba(11, 20, 68, 0.55)",
      }}
    >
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("evenly-initials", initials);
      localStorage.setItem("evenly-name", name);
      localStorage.setItem("evenly-phone", phone);
    }
  }, [initials, name, phone]);

  const tabs: ProfileTab[] = ["account", "payment", "coupon", "preference", "security", "about", "help"];

  const tabNames: Record<ProfileTab, string> = {
    account: "Account",
    payment: "Payment method",
    coupon: "Coupon",
    preference: "Preference & security",
    security: "Security",
    about: "About",
    help: "Help & support",
  };

  const accountContent = (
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

      <ProfileIconUpload onUpload={(file) => {
        // TODO: upload profile photo
      }} />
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

      <div className="pre-pin-free">
        <p>Pay PIN-free under ₹1,000</p>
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
      <h2 className="profile-section-title">Preference &amp; security</h2>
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
      <h2 className="profile-section-title">Help &amp; support</h2>
      <p>Contact support or view help articles</p>
    </div>
  );

  const profileContents: Record<ProfileTab, React.ReactNode> = {
    account: accountContent,
    payment: paymentContent,
    coupon: couponContent,
    preference: preferenceContent,
    security: securityContent,
    about: aboutContent,
    help: helpContent,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="profile-screen">
        <header className="profile-header">
          <div className="profile-header-left">
            <InitialsAvatar initials={initials} />
            <button className="edit-initials-btn">Edit initials</button>
          </div>
          <div className="profile-header-right">
            <InstallAppButton />
          </div>
        </header>

        <nav className="profile-nav">
          {tabs.map((t) => (
            <button
              key={t}
              className={"profile-nav-item" + (tab === t ? " is-active" : "")}
              onClick={() => setTab(t)}
              role="tab"
              aria-controls={"profile-content-" + t}
            >
              {tabNames[t]}
            </button>
          ))}
        </nav>

        <main className="profile-main">
          {profileContents[tab]}

          {tab === "payment" && (
            <div className="profile-section">
              <h2 className="profile-section-title">QR scanner</h2>
              <p className="payment-method-desc">
                Scan to receive money from any UPI apps
              </p>
              <div className="home-scan-viewport profile-qr">
                <div className="profile-qr-frame" aria-hidden="true">
                  <span className="home-scan-corner tl" />
                  <span className="home-scan-corner tr" />
                  <span className="home-scan-corner bl" />
                  <span className="home-scan-corner br" />
                  <span className="home-scan-line" />
                </div>
              </div>
            </div>
          )}

          <div className="profile-section">
            <button className="get-rewards-btn">Refer and earn</button>
          </div>

          <div className="profile-section">
            <button className="profile-logout-btn">Logout</button>
            <button className="profile-delete-btn">Delete account</button>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
