"use client";

type Props = { name: string; size?: number; className?: string };

export default function AnimatedUtilityIcon({ name, size = 32, className = "" }: Props) {
  const n = name.toLowerCase();
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 32 32",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: `util-anim-icon ${className}`.trim(),
    "aria-hidden": true as const,
  };
  const stroke = "#5A4638";
  const terracotta = "#D96C4A";
  const warm = "#E8A44A";
  const blue = "#6BA7C8";

  // Mobile recharge
  if (n.includes("mobile recharge") || (n.includes("mobile") && n.includes("recharge"))) {
    return (
      <svg {...common}>
        <rect x="10" y="5" width="12" height="22" rx="3" stroke={stroke} strokeWidth="1.8" fill="#FFF8F2" />
        <line x1="14" y1="23" x2="18" y2="23" stroke={terracotta} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M23 12c1.2 1.2 1.2 3 0 4.2" stroke={terracotta} strokeWidth="1.5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.6s" repeatCount="indefinite" />
        </path>
        <path d="M25.5 9.5c2.5 2.5 2.5 6.5 0 9" stroke={terracotta} strokeWidth="1.4" strokeLinecap="round">
          <animate attributeName="opacity" values="0.15;0.9;0.15" dur="1.6s" begin="0.2s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // DTH / cable TV
  if (n.includes("dth") || n.includes("cable") || n.includes("tv")) {
    return (
      <svg {...common}>
        <rect x="5" y="7" width="22" height="14" rx="2.5" stroke={stroke} strokeWidth="1.8" fill="#FFF8F2" />
        <path d="M12 24h8" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M16 21v3" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="22.5" cy="11" r="1.2" fill={terracotta}>
          <animate attributeName="opacity" values="1;0.2;1" dur="1.4s" repeatCount="indefinite" />
        </circle>
        <path d="M9 13.5c1.5-2 4.5-2 6 0M7.5 11.5c2.5-3 7.5-3 10 0" stroke={terracotta} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  // FASTag recharge
  if (n.includes("fastag")) {
    return (
      <svg {...common}>
        <path d="M6 18h20v3a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-3Z" fill="#FBE9E2" stroke={stroke} strokeWidth="1.5" />
        <path d="M8 18l2-5h9l3 5" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" fill="#FFF8F2" />
        <circle cx="10.5" cy="22" r="1.5" fill="#fff" stroke={stroke} strokeWidth="1.2" />
        <circle cx="21.5" cy="22" r="1.5" fill="#fff" stroke={stroke} strokeWidth="1.2" />
        <path d="M21 9h5M21 11h4M21 13h3" stroke={terracotta} strokeWidth="1.3" strokeLinecap="round">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.5s" repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 0;1.5 0;0 0" dur="1.5s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // NCMC recharge
  if (n.includes("ncmc")) {
    return (
      <svg {...common}>
        <rect x="6" y="8" width="20" height="14" rx="2.5" stroke={stroke} strokeWidth="1.8" fill="#FFF8F2" />
        <rect x="9" y="12" width="5" height="3.5" rx="0.8" fill="#F7D9CF" stroke={terracotta} strokeWidth="1" />
        <path d="M18 13h4M18 16h3" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M24 6c1.5 1.2 1.5 2.8 0 4" stroke={terracotta} strokeWidth="1.3" strokeLinecap="round">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0" dur="1.8s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // EV charge
  if (n.includes("ev charge") || n.includes("ev")) {
    return (
      <svg {...common}>
        <rect x="7" y="8" width="12" height="16" rx="2" stroke={stroke} strokeWidth="1.8" fill="#FFF8F2" />
        <path d="M19 12h2a2 2 0 0 1 2 2v4a1.5 1.5 0 0 0 3 0v-6l-2-2" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M14 11l-3 4h3l-1 4 4-5h-3l0-3Z" fill={warm} stroke={terracotta} strokeWidth="1">
          <animate attributeName="opacity" values="0.5;1;0.5" dur="1.2s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // Broadband / Landline
  if (n.includes("broadband") || n.includes("landline") || n.includes("wifi")) {
    return (
      <svg {...common}>
        <rect x="8" y="18" width="16" height="6" rx="2" stroke={stroke} strokeWidth="1.7" fill="#FFF8F2" />
        <circle cx="12" cy="21" r="0.8" fill={terracotta}>
          <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" />
        </circle>
        <path d="M11 14c2.8-2.5 7.2-2.5 10 0" stroke={terracotta} strokeWidth="1.4" strokeLinecap="round">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />
        </path>
        <path d="M8.5 11.5c4.2-4 10.8-4 15 0" stroke={terracotta} strokeWidth="1.3" strokeLinecap="round">
          <animate attributeName="opacity" values="0.15;0.8;0.15" dur="1.8s" begin="0.25s" repeatCount="indefinite" />
        </path>
        <path d="M14 16.5c1.2-1 2.8-1 4 0" stroke={terracotta} strokeWidth="1.4" strokeLinecap="round">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" begin="0.1s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // Postpaid mobile
  if (n.includes("postpaid")) {
    return (
      <svg {...common}>
        <rect x="10" y="5" width="12" height="22" rx="3" stroke={stroke} strokeWidth="1.8" fill="#FFF8F2" />
        <line x1="14" y1="23" x2="18" y2="23" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        <g>
          <animateTransform attributeName="transform" type="rotate" values="0 23 9;10 23 9;0 23 9;-10 23 9;0 23 9" dur="2.4s" repeatCount="indefinite" />
          <circle cx="23" cy="9" r="4" fill="#FBE3D8" stroke={terracotta} strokeWidth="1.2" />
          <path d="M23 7.2v2l1.2 1" stroke={terracotta} strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // Water
  if (n.includes("water")) {
    return (
      <svg {...common}>
        <path d="M16 6s-7 7.2-7 11.2a7 7 0 0 0 14 0C23 13.2 16 6 16 6Z" stroke={stroke} strokeWidth="1.8" fill="#F3FAFD" />
        <ellipse cx="16" cy="18" rx="2.2" ry="1.4" stroke={blue} strokeWidth="1.1" fill="none">
          <animate attributeName="rx" values="1.2;3.2;1.2" dur="1.8s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1.8s" repeatCount="indefinite" />
        </ellipse>
        <circle cx="16" cy="18" r="0.8" fill={blue}>
          <animate attributeName="opacity" values="0.9;0.3;0.9" dur="1.8s" repeatCount="indefinite" />
        </circle>
      </svg>
    );
  }

  // Piped gas
  if (n.includes("piped gas") || (n.includes("gas") && n.includes("piped"))) {
    return (
      <svg {...common}>
        <path d="M7 22h8v-4h4v-4h5" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="14" r="1.5" stroke={stroke} strokeWidth="1.4" fill="#FFF8F2" />
        <path d="M24 10c0 1.8-2.3 2.8-2.3 4.6a2.3 2.3 0 1 0 4.6 0c0-1-.5-1.8-1-2.5 0 1-.6 1.5-1.1 1.5-.6 0-1.1-.5-1.1-1.5 0-.8.4-1.5.9-2.1Z" fill={warm} stroke={terracotta} strokeWidth="0.9">
          <animateTransform attributeName="transform" type="scale" values="1;1.12;0.95;1" dur="1s" repeatCount="indefinite" additive="sum" />
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -0.8;0 0" dur="1s" repeatCount="indefinite" additive="sum" />
        </path>
      </svg>
    );
  }

  // Gas cylinder booking
  if (n.includes("gas cylinder") || (n.includes("cylinder") && n.includes("gas")) || n.includes("lpg")) {
    return (
      <svg {...common}>
        <rect x="10" y="9" width="12" height="16" rx="3" fill="#F4D7CF" stroke={stroke} strokeWidth="1.7" />
        <path d="M13 6h6v3h-6z" fill="#FBEAE4" stroke={stroke} strokeWidth="1.4" />
        <path d="M14 13h4M14 17h4" stroke={terracotta} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16 2.8c0 1.4-1.8 2.2-1.8 3.7A1.8 1.8 0 0 0 16 8.3a1.8 1.8 0 0 0 1.8-1.8c0-.8-.4-1.4-.8-2 0 .8-.5 1.2-.9 1.2-.4 0-.9-.4-.9-1.2 0-.7.3-1.2.8-1.7Z" fill={warm} stroke={terracotta} strokeWidth="0.8">
          <animate attributeName="opacity" values="0.6;1;0.6" dur="1.1s" repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -0.7;0 0" dur="1.1s" repeatCount="indefinite" />
        </path>
      </svg>
    );
  }

  // Education
  if (n.includes("education") || n.includes("school") || n.includes("college") || n.includes("fee")) {
    return (
      <svg {...common}>
        <path d="M5 12l11-5 11 5-11 5-11-5Z" fill="#FFF3E8" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M10 14.2V18c0 2 2.7 3.5 6 3.5s6-1.5 6-3.5v-3.8" stroke={stroke} strokeWidth="1.5" />
        <path d="M24 13v5" stroke={terracotta} strokeWidth="1.4" strokeLinecap="round" />
        <circle cx="24" cy="19.5" r="1.2" fill={terracotta}>
          <animateTransform attributeName="transform" type="rotate" values="-10 24 16;10 24 16;-10 24 16" dur="2s" repeatCount="indefinite" />
        </circle>
      </svg>
    );
  }

  // Donation
  if (n.includes("donation") || n.includes("donate") || n.includes("charity")) {
    return (
      <svg {...common}>
        <path d="M7 18c1.5-1.8 3.2-2.7 5-2.7 1.2 0 2.1.3 3.2 1.1l2.1 1.5c.8.6.8 1.8-.1 2.3-.7.4-1.6.3-2.3-.2l-1.3-.9" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        <path d="M14.8 18.2l4.5-3.2c.9-.6 2.1-.4 2.7.5.5.8.4 1.9-.3 2.5l-4.8 4.2c-1 .9-2.4 1.2-3.7.8L8 21.2 5 23" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="#FFF8F2"/>
        <path d="M5 17l3 2 2.2-3.2L7.2 14 5 17Z" fill="#FBE9E2" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round"/>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.2;0 0" dur="1.6s" repeatCount="indefinite" />
          <path d="M16 6.2c-.9-1.1-2.5-1.1-3.4 0-.8 1-.7 2.4.2 3.3L16 12.7l3.2-3.2c.9-.9 1-2.3.2-3.3-.9-1.1-2.5-1.1-3.4 0Z" fill="#F4D2C8" stroke={terracotta} strokeWidth="1.4" strokeLinejoin="round"/>
        </g>
      </svg>
    );
  }

  // Clubs And association
  if (n.includes("club") || n.includes("association") || n.includes("community") || n.includes("society group")) {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="2.4" fill="#FBE9E2" stroke={stroke} strokeWidth="1.5"/>
        <path d="M6.5 22c0-2.8 2-4.8 4.5-4.8s4.5 2 4.5 4.8" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" fill="#FFF8F2"/>
        <circle cx="21" cy="12" r="2.1" fill="#FBE9E2" stroke={stroke} strokeWidth="1.4"/>
        <path d="M17.2 22c.1-2.2 1.6-3.8 3.8-3.8 1 0 1.9.3 2.5.9" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" fill="none"/>
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0" dur="1.8s" repeatCount="indefinite" />
          <circle cx="19.5" cy="6.5" r="2.8" fill="#F7DCCB" stroke={terracotta} strokeWidth="1.3"/>
          <path d="M18.4 6.5l.8.8 1.6-1.8" stroke={terracotta} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </g>
      </svg>
    );
  }

  // Fallback generic
  return (
    <svg {...common}>
      <circle cx="16" cy="16" r="9" stroke={stroke} strokeWidth="1.7" fill="#FFF8F2" />
      <path d="M16 11v5l3 2" stroke={terracotta} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
