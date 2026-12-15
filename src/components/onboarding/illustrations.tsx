/**
 * Flat vector cartoon illustrations for the Evenly onboarding carousel.
 * Shared style: chunky shapes, bold dark-navy outlines, hard-edged cel shading.
 */

const OUTLINE = "#1C2B4A";

type ArtProps = {
  className?: string;
};

function SvgFrame({
  viewBox,
  children,
  className,
}: {
  viewBox: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={viewBox}
      width="100%"
      height="100%"
      role="img"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      {children}
    </svg>
  );
}

/* ── Screen 1: Flights — chunky blue cartoon airplane ─────────────── */
export function PlaneArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      {/* sky puffs */}
      <path
        d="M20 112c-7 0-11-4-11-9s5-9 11-9c1-7 7-11 14-11 8 0 14 5 16 12 6 0 10 4 10 9s-5 8-11 8H20Z"
        fill="#FFFFFF"
        stroke="#B9E3F4"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M162 34c-5 0-8-3-8-7s3-6 8-6c1-5 5-8 10-8 6 0 10 4 11 9 4 0 7 3 7 6s-3 6-7 6h-21Z"
        fill="#FFFFFF"
        stroke="#B9E3F4"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g transform="rotate(-7 100 72)">
        {/* tail fin */}
        <path
          d="M47 60 26 25c-1-3 1-6 5-6h15c3 0 5 2 7 5l14 24"
          fill="#FF8C1A"
          stroke={OUTLINE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M35 29c5 0 9 3 11 7l6 11"
          fill="none"
          stroke="#FFD166"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* far wing */}
        <path
          d="M92 52 120 22c3-3 7-4 11-4h13c4 0 5 3 2 6L112 60"
          fill="#1B7F8E"
          stroke={OUTLINE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* fuselage */}
        <path
          d="M38 72c0-14 11-24 28-26l96-7c19-1 32 8 33 22 1 15-11 27-30 29l-92 8c-20 2-35-8-35-26Z"
          fill="#2FA8E0"
          stroke={OUTLINE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* top highlight */}
        <path
          d="M64 57c6-7 16-10 28-11l70-5c10-1 18 0 24 5-3-8-11-12-24-11l-96 7c-10 1-18 6-23 14l21 1Z"
          fill="#7FD8F5"
        />
        {/* belly shadow */}
        <path
          d="M44 82c5 12 18 18 34 17l92-8c13-1 24-7 29-17-4 15-17 24-34 26l-92 8c-16 1-30-6-35-19l6-7Z"
          fill="#1B7F8E"
          opacity="0.85"
        />
        {/* stripe */}
        <path
          d="M48 84c28 8 88 6 140-3"
          fill="none"
          stroke="#FFD166"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* cockpit */}
        <path
          d="M158 55c8-1 14 1 18 6 2 3 1 6-3 6l-17 2c-3 0-5-2-5-5v-5c1-2 3-4 7-4Z"
          fill="#E9F9FF"
          stroke={OUTLINE}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* windows */}
        <rect x="128" y="59" width="11" height="10" rx="4" fill="#E9F9FF" stroke={OUTLINE} strokeWidth="3" />
        <rect x="108" y="60" width="11" height="10" rx="4" fill="#E9F9FF" stroke={OUTLINE} strokeWidth="3" />
        <rect x="88" y="61" width="11" height="10" rx="4" fill="#E9F9FF" stroke={OUTLINE} strokeWidth="3" />
        <rect x="68" y="62" width="11" height="10" rx="4" fill="#E9F9FF" stroke={OUTLINE} strokeWidth="3" />
        {/* near wing */}
        <path
          d="M94 86 132 122c2 2 5 3 9 3h22c4 0 5-3 2-6l-46-40"
          fill="#2FA8E0"
          stroke={OUTLINE}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M114 104l14 14h15"
          fill="none"
          stroke="#7FD8F5"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* engine */}
        <rect
          x="118"
          y="92"
          width="30"
          height="14"
          rx="7"
          transform="rotate(16 118 92)"
          fill="#FF8C1A"
          stroke={OUTLINE}
          strokeWidth="3.5"
        />
      </g>
    </SvgFrame>
  );
}

/* ── Screen 1: Cabs — cute chunky white taxi ──────────────────────── */
export function TaxiArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="126" rx="72" ry="8" fill={OUTLINE} opacity="0.1" />
      {/* body */}
      <path
        d="M34 102c0-11 8-18 20-20l13-21c4-7 11-11 20-11h42c9 0 17 4 23 11l15 19c13 2 21 10 21 22v8c0 6-4 10-10 10H44c-6 0-10-4-10-10v-8Z"
        fill="#FFFFFF"
        stroke={OUTLINE}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* lower shading */}
      <path
        d="M37 110c0 4 2 6 7 6h135c4 0 7-2 8-6l1 6c0 6-4 10-10 10H44c-6 0-10-4-10-10l3-6Z"
        fill="#D9EEF7"
      />
      {/* windows */}
      <path
        d="M79 62c0-3 3-6 6-6h26c4 0 7 2 9 5l11 17H79V62Z"
        fill="#8FDCF5"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M126 60h17c5 0 9 2 12 6l10 12h-27l-12-18Z"
        fill="#8FDCF5"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M88 62l-4 12h12l2-14Z" fill="#E9F9FF" />
      <path d="M134 62l4 12h9l-9-12Z" fill="#E9F9FF" />
      {/* yellow checker stripe */}
      <path d="M45 91h110" stroke="#FFD166" strokeWidth="10" strokeLinecap="round" />
      <path
        d="M50 91h100"
        stroke={OUTLINE}
        strokeWidth="10"
        strokeDasharray="5 8"
        strokeLinecap="butt"
      />
      {/* roof sign */}
      <rect
        x="86"
        y="33"
        width="38"
        height="18"
        rx="6"
        fill="#FFD166"
        stroke={OUTLINE}
        strokeWidth="3.5"
      />
      <text
        x="105"
        y="46"
        textAnchor="middle"
        fontSize="10"
        fontWeight="800"
        fill={OUTLINE}
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="0.4"
      >
        TAXI
      </text>
      {/* wheels */}
      <circle cx="62" cy="112" r="17" fill={OUTLINE} />
      <circle cx="62" cy="112" r="8" fill="#D9EEF7" />
      <circle cx="148" cy="112" r="17" fill={OUTLINE} />
      <circle cx="148" cy="112" r="8" fill="#D9EEF7" />
      {/* headlight */}
      <circle cx="180" cy="92" r="6" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
      <path d="M176 108h12" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
      {/* door + handle */}
      <path d="M100 78v22" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
      <rect x="116" y="81" width="11" height="4" rx="2" fill={OUTLINE} />
      {/* exhaust puff */}
      <circle cx="26" cy="106" r="5" fill="#FFFFFF" stroke="#B9E3F4" strokeWidth="3" />
      <circle cx="17" cy="98" r="3.5" fill="#FFFFFF" stroke="#B9E3F4" strokeWidth="2.5" />
    </SvgFrame>
  );
}

/* ── Screen 1: Stays — mini overwater bungalow ────────────────────── */
export function BungalowMiniArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <rect x="0" y="0" width="200" height="140" fill="#C9F1FC" />
      <circle cx="164" cy="30" r="15" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
      {/* sea */}
      <rect x="0" y="96" width="200" height="44" fill="#7FD8F5" />
      <path
        d="M0 96h200v12c-20 4-35-4-55 0s-35 8-55 4-30-8-50-4-25 0-40-4V96Z"
        fill="#2FA8E0"
      />
      {/* palm */}
      <path
        d="M36 98c2-16 4-26 9-38"
        stroke={OUTLINE}
        strokeWidth="10"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M36 98c2-16 4-26 9-38"
        stroke="#C98B4A"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <g stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" fill="#4CAF50">
        <path d="M45 60C34 50 21 50 12 57c10-1 20 1 29 8" />
        <path d="M45 60c-8-13-21-18-32-17 10 4 19 10 27 20" fill="#2E9E4F" />
        <path d="M45 60c5-14 19-22 32-22-10 6-19 13-25 24" />
        <path d="M45 60c13-7 28-4 38 4-11-2-22-1-34 4" fill="#2E9E4F" />
        <path d="M45 60c-1-10 5-18 14-23-3 8-4 14-5 22" fill="#2E9E4F" />
      </g>
      <circle cx="42" cy="67" r="4" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="2.2" />
      <circle cx="49" cy="69" r="4" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="2.2" />
      {/* stilts */}
      <path
        d="M84 92v24M105 92v24M128 92v24M147 92v24"
        stroke={OUTLINE}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M84 92v24M105 92v24M128 92v24M147 92v24"
        stroke="#C98B4A"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* deck */}
      <path
        d="M72 92h90l-6 8H78l-6-8Z"
        fill="#F4D9A6"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* walls */}
      <rect
        x="86"
        y="62"
        width="62"
        height="30"
        rx="3"
        fill="#FFF4E2"
        stroke={OUTLINE}
        strokeWidth="3.5"
      />
      <rect
        x="95"
        y="70"
        width="19"
        height="16"
        rx="2"
        fill="#7FD8F5"
        stroke={OUTLINE}
        strokeWidth="2.8"
      />
      <rect
        x="124"
        y="70"
        width="14"
        height="22"
        rx="2"
        fill="#2FA8E0"
        stroke={OUTLINE}
        strokeWidth="2.8"
      />
      {/* thatched roof */}
      <path
        d="M74 64 112 38h10l42 26c3 2 2 5-2 5H78c-4 0-6-3-4-5Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M92 52c10-9 28-11 42-9l16 11c-18-2-38-3-58-2Z"
        fill="#FFD166"
        opacity="0.9"
      />
      <path
        d="M86 62c1 4 3 6 6 7M102 58c1 5 2 8 4 11M124 56c0 6 0 10 2 13M144 58c-1 5-2 8-4 11"
        stroke={OUTLINE}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      {/* ladder */}
      <path
        d="M116 100 108 126M122 100l-8 26M105 110h15M101 119h15"
        stroke={OUTLINE}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M116 100 108 126M122 100l-8 26M105 110h15M101 119h15"
        stroke="#F4D9A6"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* wave lines */}
      <path
        d="M16 116c8-4 16-4 24 0M146 122c8-4 16-4 24 0M58 130c8-4 16-4 24 0"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.75"
      />
    </SvgFrame>
  );
}

/* ── Screen 1: Forex — cash notes & coins ─────────────────────────── */
export function ForexArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="124" rx="66" ry="8" fill={OUTLINE} opacity="0.1" />
      {/* back note */}
      <g transform="rotate(-10 98 70)">
        <rect x="30" y="32" width="134" height="70" rx="12" fill="#35B36B" stroke={OUTLINE} strokeWidth="4" />
        <rect
          x="40"
          y="42"
          width="114"
          height="50"
          rx="7"
          fill="none"
          stroke="#A6F0C2"
          strokeWidth="3"
          strokeDasharray="7 6"
        />
        <circle cx="97" cy="67" r="18" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
        <text
          x="97"
          y="74"
          textAnchor="middle"
          fontSize="22"
          fontWeight="800"
          fill={OUTLINE}
          fontFamily="Arial, Helvetica, sans-serif"
        >
          ₹
        </text>
        <circle cx="53" cy="57" r="5" fill="#8FE9AE" />
        <circle cx="141" cy="77" r="5" fill="#8FE9AE" />
      </g>
      {/* front note */}
      <g transform="rotate(7 100 84)">
        <rect x="46" y="60" width="110" height="56" rx="10" fill="#7BD99A" stroke={OUTLINE} strokeWidth="4" />
        <rect x="55" y="69" width="92" height="38" rx="6" fill="none" stroke="#1F8F55" strokeWidth="2.8" />
        <circle cx="122" cy="88" r="12" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
        <path
          d="M69 80h22M69 88h16M69 96h20"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
      {/* coins */}
      <g>
        <ellipse cx="160" cy="114" rx="22" ry="9" fill="#E0A400" stroke={OUTLINE} strokeWidth="3.5" />
        <ellipse cx="160" cy="106" rx="22" ry="9" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
        <ellipse cx="160" cy="106" rx="13" ry="5" fill="none" stroke="#E0A400" strokeWidth="2.5" />
        <ellipse cx="136" cy="124" rx="18" ry="7" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
      </g>
      {/* sparkle */}
      <path
        d="m42 24 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
        fill="#FFD166"
        stroke={OUTLINE}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </SvgFrame>
  );
}

/* ── Screen 1: Visa — passport with globe & palm ──────────────────── */
export function VisaArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="126" rx="56" ry="8" fill={OUTLINE} opacity="0.1" />
      {/* boarding pass peeking */}
      <g transform="rotate(-13 100 70)">
        <rect x="112" y="28" width="58" height="84" rx="10" fill="#FFF4E2" stroke={OUTLINE} strokeWidth="4" />
        <rect x="120" y="38" width="42" height="26" rx="5" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
        <circle cx="141" cy="51" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="2.4" />
        <path
          d="M128 78h26M128 86h18M128 94h22"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>
      {/* passport */}
      <g transform="rotate(6 98 72)">
        <rect x="52" y="22" width="90" height="102" rx="12" fill="#1B7F8E" stroke={OUTLINE} strokeWidth="4" />
        <rect
          x="60"
          y="30"
          width="74"
          height="86"
          rx="7"
          fill="none"
          stroke="#7FD8F5"
          strokeWidth="2.6"
          opacity="0.65"
        />
        <path
          d="M52 108c15-4 30-4 45 0s30 4 45 0v4c0 7-5 12-12 12H64c-7 0-12-5-12-12v-4Z"
          fill="#145F6B"
        />
        <circle cx="98" cy="63" r="23" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
        <path
          d="M98 41c-7 7-10 14-10 22s3 15 10 22M98 41c7 7 10 14 10 22s-3 15-10 22M76 63h44M80 52h36M80 74h36"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="2.2"
          opacity="0.45"
        />
        <path
          d="M99 78c0-9 0-14 2-20"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M101 58c-6-7-13-8-18-4 6 0 11 2 16 6M101 58c1-8 7-13 13-13-4 4-7 8-9 13M101 58c7-4 14-2 18 3-6-1-11 0-16 2"
          fill="#2E9E4F"
          stroke={OUTLINE}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="86" cy="89" r="3" fill={OUTLINE} opacity="0.65" />
        <path
          d="M92 92h12M86 98h24M90 104h16"
          stroke="#FFD166"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>
      {/* tiny plane accent */}
      <path
        d="M34 42c8-3 16-2 22 3l9-1-5 7 4 5-10-1c-5 4-12 5-19 3l8-6-9-10Z"
        fill="#2FA8E0"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </SvgFrame>
  );
}

/* ── Screen 2: tropical overwater villa ───────────────────────────── */
export function VillaArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 320 220" className={className}>
      <rect width="320" height="220" fill="#BDEBFA" />
      <circle cx="262" cy="42" r="22" fill="#FFD166" stroke={OUTLINE} strokeWidth="4" />
      {/* clouds */}
      <g fill="#FFFFFF" stroke="#8FD9F2" strokeWidth="3.5" strokeLinejoin="round">
        <path d="M30 48c-8 0-13-5-13-11s6-11 14-11c2-8 9-13 18-13 10 0 17 6 20 15 7 0 12 4 12 10s-6 10-13 10H30Z" />
        <path
          d="M196 28c-6 0-10-4-10-8s4-8 10-8c2-5 6-8 12-8 7 0 12 4 14 10 5 0 8 3 8 7s-4 7-9 7h-25Z"
          fill="#E9F9FF"
        />
      </g>
      {/* birds */}
      <path
        d="M108 44c4-4 8-4 12 0M122 38c4-4 8-4 12 0"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.55"
      />
      {/* sea */}
      <rect y="132" width="320" height="88" fill="#2FA8E0" />
      <path
        d="M0 132h320v14c-28 6-46-4-74 2s-52 8-80 2-44-8-72-2-52 2-70-4-16-6-24-6v-6Z"
        fill="#1B7F8E"
      />
      <path
        d="M0 196c30-6 50 4 82 0s52-10 84-4 48 10 80 4 52-6 74 0v24H0v-24Z"
        fill="#238FBE"
      />
      <path
        d="M18 154c10-4 20-4 30 0M246 160c10-4 20-4 30 0M36 184c10-4 20-4 30 0M226 190c10-4 20-4 30 0M132 206c10-4 20-4 30 0"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
        opacity="0.6"
      />
      {/* small palm island */}
      <ellipse cx="46" cy="170" rx="42" ry="12" fill="#F4D9A6" stroke={OUTLINE} strokeWidth="4" />
      <path
        d="M48 168c-2-26 2-44 10-62"
        stroke={OUTLINE}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M48 168c-2-26 2-44 10-62"
        stroke="#C98B4A"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <g fill="#4CAF50" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round">
        <path d="M58 106C44 90 26 86 12 94c16-1 30 4 43 16Z" />
        <path d="M58 106C48 86 30 78 14 82c14 4 27 12 38 26Z" fill="#2E9E4F" />
        <path d="M58 106c10-20 30-28 48-24-16 4-31 12-42 28Z" />
        <path d="M58 106c16-8 36-4 48 8-14-4-28-4-44 0Z" fill="#2E9E4F" />
        <path d="M58 106c-2-14 6-28 20-34-6 10-9 20-10 32Z" fill="#2E9E4F" />
      </g>
      <circle cx="53" cy="112" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="63" cy="114" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="3" />
      {/* stilts */}
      <path
        d="M118 170v34M146 170v36M208 170v36M278 170v32M296 170v28"
        stroke={OUTLINE}
        strokeWidth="10"
        strokeLinecap="round"
      />
      <path
        d="M118 170v34M146 170v36M208 170v36M278 170v32M296 170v28"
        stroke="#C98B4A"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* jetty */}
      <path d="M78 166h194" stroke={OUTLINE} strokeWidth="14" strokeLinecap="round" />
      <path d="M78 166h194" stroke="#F4D9A6" strokeWidth="7" strokeLinecap="round" />
      <path
        d="M88 162v8M106 162v8M124 162v8M142 162v8M160 162v8M178 162v8M196 162v8M214 162v8M232 162v8M250 162v8M268 162v8"
        stroke={OUTLINE}
        strokeWidth="1.8"
        opacity="0.3"
      />
      {/* bungalow walls */}
      <rect x="146" y="104" width="132" height="62" rx="4" fill="#FFF4E2" stroke={OUTLINE} strokeWidth="4.5" />
      <path d="M260 108h14v54h-14z" fill="#F2DDBC" opacity="0.8" />
      {/* window */}
      <rect x="160" y="116" width="40" height="36" rx="4" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="3.5" />
      <path d="M180 116v36M160 134h40" stroke={OUTLINE} strokeWidth="3" />
      <path d="M164 120h12l-10 16h-2Z" fill="#D9F6FF" />
      {/* door + side window */}
      <rect x="218" y="116" width="22" height="50" rx="4" fill="#2FA8E0" stroke={OUTLINE} strokeWidth="3.5" />
      <circle cx="233" cy="143" r="2.6" fill="#FFD166" stroke={OUTLINE} strokeWidth="1.6" />
      <rect x="248" y="120" width="20" height="22" rx="3" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="3.2" />
      {/* thatched roof */}
      <path
        d="M136 106 198 62c4-3 10-3 14 0l66 44c5 3 3 9-3 9H139c-6 0-8-6-3-9Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M162 92c16-18 44-24 70-18l30 20c-30-6-62-7-100-2Z"
        fill="#FFD166"
        opacity="0.92"
      />
      <path
        d="M154 96c2 6 5 9 9 10M174 88c2 8 4 13 7 17M196 78c1 10 2 18 4 25M220 78c0 10 0 19 2 26M244 82c-1 8-3 15-6 21M264 90c-2 5-5 10-9 14"
        stroke={OUTLINE}
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.4"
      />
      {/* ladder */}
      <path
        d="M272 166v34M286 166v34M272 176h14M272 188h14"
        stroke={OUTLINE}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M272 166v34M286 166v34M272 176h14M272 188h14"
        stroke="#F4D9A6"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </SvgFrame>
  );
}

/* ── Screen 4: cozy hotel room ────────────────────────────────────── */
export function HotelRoomArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 320 160" className={className}>
      {/* wall */}
      <rect width="320" height="160" fill="#FFF1E2" />
      <rect y="124" width="320" height="36" fill="#F4D9A6" />
      <path d="M0 124h320" stroke={OUTLINE} strokeWidth="3.5" opacity="0.25" />
      {/* window */}
      <rect x="24" y="26" width="82" height="72" rx="9" fill="#8FDCF5" stroke={OUTLINE} strokeWidth="4" />
      <circle cx="85" cy="45" r="10" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
      <path
        d="M27 78c10-7 20-7 30 0s20 7 30 0 12-5 19-2v17c0 3-2 5-5 5H29c-3 0-5-2-5-5V78Z"
        fill="#2FA8E0"
        opacity="0.9"
      />
      <path d="M65 28v68M26 61h78" stroke={OUTLINE} strokeWidth="3.5" />
      {/* curtains */}
      <path
        d="M20 30c8 0 13 5 13 14v56c-8 2-16 0-20-4V34c0-2 3-4 7-4Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M110 30c-8 0-13 5-13 14v56c8 2 16 0 20-4V34c0-2-3-4-7-4Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M14 26h102" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      {/* rug */}
      <ellipse cx="180" cy="152" rx="128" ry="10" fill="#FFD166" opacity="0.6" />
      <ellipse cx="180" cy="152" rx="104" ry="6" fill="#FF8C1A" opacity="0.35" />
      {/* headboard */}
      <rect x="146" y="42" width="146" height="84" rx="14" fill="#1B7F8E" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="158" y="54" width="122" height="58" rx="9" fill="none" stroke="#7FD8F5" strokeWidth="2.8" opacity="0.55" />
      {/* bed base */}
      <rect x="124" y="100" width="182" height="40" rx="12" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="132" y="130" width="10" height="18" rx="3" fill="#9A5F2E" stroke={OUTLINE} strokeWidth="3" />
      <rect x="288" y="130" width="10" height="18" rx="3" fill="#9A5F2E" stroke={OUTLINE} strokeWidth="3" />
      {/* pillows */}
      <rect x="146" y="85" width="48" height="30" rx="12" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="3.5" />
      <rect x="196" y="83" width="48" height="30" rx="12" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="3.5" />
      <path d="M158 94c8 3 16 3 24 0M208 92c8 3 16 3 24 0" stroke="#C9D9E5" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* blanket */}
      <path
        d="M196 103h102c4 0 8 3 8 8v20c0 5-4 9-9 9h-93c-5 0-8-4-8-9v-28Z"
        fill="#FF6B57"
        stroke={OUTLINE}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M208 103c10 8 12 22 6 37" stroke="#FFD166" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path
        d="M230 114c8 4 18 4 26 0M260 126c8 4 18 4 26 0"
        stroke="#D94A3A"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* nightstand + lamp */}
      <rect x="46" y="108" width="52" height="32" rx="8" fill="#C98B4A" stroke={OUTLINE} strokeWidth="4" />
      <path d="M58 120h28M58 128h28" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      <path d="M72 108V86" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      <path
        d="M54 86h36l-6-22H60l-6 22Z"
        fill="#FFD166"
        stroke={OUTLINE}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M62 86c0-8 3-14 8-18" stroke="#FFF2BF" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* picture frame */}
      <rect x="242" y="14" width="42" height="26" rx="5" fill="#FFF4E2" stroke={OUTLINE} strokeWidth="3.5" />
      <path
        d="M248 34c6-10 12-14 18-10 4-5 8-5 12-2v6c0 2-1 3-3 3h-27Z"
        fill="#4CAF50"
      />
      <circle cx="271" cy="23" r="4" fill="#FF8C1A" />
    </SvgFrame>
  );
}

/* ── Screen 3: peek-card mini illustrations ───────────────────────── */
export function CheckInMiniArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 100 70" className={className}>
      <rect x="10" y="10" width="80" height="50" rx="10" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4" />
      <path d="M56 10v50" stroke={OUTLINE} strokeWidth="3" strokeDasharray="4 4" opacity="0.4" />
      <path
        d="M20 42c7-2 14-2 20 2l8-2-4 6 4 5-9-2c-5 4-11 4-17 2l7-5-9-6Z"
        fill="#2FA8E0"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M64 24h16M64 33h12M64 42h14" stroke={OUTLINE} strokeWidth="3.4" strokeLinecap="round" opacity="0.55" />
    </SvgFrame>
  );
}

export function HotelMiniArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 100 70" className={className}>
      <rect x="18" y="12" width="64" height="48" rx="8" fill="#FFF4E2" stroke={OUTLINE} strokeWidth="4" />
      <rect x="30" y="24" width="12" height="12" rx="2" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="2.6" />
      <rect x="58" y="24" width="12" height="12" rx="2" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="2.6" />
      <rect x="42" y="42" width="16" height="18" rx="2" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="2.6" />
      <path d="M14 14 50 6l36 8" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50 6v6" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
    </SvgFrame>
  );
}

export function SeatMiniArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 100 70" className={className}>
      <rect x="28" y="10" width="30" height="34" rx="9" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="4" />
      <path d="M32 42h34c6 0 10 4 10 10v8H36c-4 0-7-3-7-8l3-10Z" fill="#FFD166" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      <path d="M22 50h12M64 26h10M64 34h10" stroke={OUTLINE} strokeWidth="3.4" strokeLinecap="round" />
      <rect x="40" y="42" width="20" height="8" rx="4" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="3" />
    </SvgFrame>
  );
}
