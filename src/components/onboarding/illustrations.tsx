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
          ₹1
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

/* ── Showcase cards: Hotels, Shopping, Bills, Buses, Trains, ─────── */
/* ── Taj Mahal, Cars, Movies ─────────────────────────────────────── */

/* Grand city hotel with a flag and striped awning */
export function HotelArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="127" rx="80" ry="7" fill={OUTLINE} opacity="0.1" />
      {/* side wings */}
      <rect x="36" y="62" width="24" height="60" fill="#FFD9A8" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      <rect x="140" y="62" width="24" height="60" fill="#FFD9A8" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      <g fill="#7FD8F5" stroke={OUTLINE} strokeWidth="2.4">
        <rect x="44" y="72" width="9" height="11" rx="2" />
        <rect x="44" y="92" width="9" height="11" rx="2" />
        <rect x="147" y="72" width="9" height="11" rx="2" />
        <rect x="147" y="92" width="9" height="11" rx="2" />
      </g>
      {/* main block */}
      <rect x="58" y="36" width="84" height="86" rx="4" fill="#FFF1DC" stroke={OUTLINE} strokeWidth="4.5" />
      {/* pediment roof */}
      <path
        d="M50 42 100 16l50 26c3 2 2 6-2 6H52c-4 0-5-4-2-6Z"
        fill="#1B7F8E"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <circle cx="100" cy="33" r="7" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
      {/* flag */}
      <path d="M100 16V5" stroke={OUTLINE} strokeWidth="3.6" strokeLinecap="round" />
      <path
        d="M100 6c7-3 13-3 19 0-6 3-12 4-19 2V6Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* windows */}
      <g fill="#7FD8F5" stroke={OUTLINE} strokeWidth="3">
        <rect x="69" y="54" width="15" height="12" rx="2.5" />
        <rect x="92.5" y="54" width="15" height="12" rx="2.5" />
        <rect x="116" y="54" width="15" height="12" rx="2.5" />
        <rect x="69" y="74" width="15" height="12" rx="2.5" />
        <rect x="116" y="74" width="15" height="12" rx="2.5" />
      </g>
      {/* door + awning */}
      <path
        d="M91 122V98c0-8 4-13 9-13s9 5 9 13v24H91Z"
        fill="#FF8C1A"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M86 84h28l5 10H81l5-10Z" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M82 126h36" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
    </SvgFrame>
  );
}

/* Paper shopping bags with a price star */
export function ShoppingArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="128" rx="74" ry="7" fill={OUTLINE} opacity="0.1" />
      {/* back bag */}
      <path d="M88 42c0-13 24-13 24 0" fill="none" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      <path d="M70 40h60l7 82H63l7-82Z" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M82 44l3 72M118 44l-3 72" stroke={OUTLINE} strokeWidth="2.6" opacity="0.22" />
      {/* front-left bag */}
      <path d="M48 72c0-12 22-12 22 0" fill="none" stroke={OUTLINE} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M34 70h50l6 54H28l6-54Z" fill="#FFD166" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
      <path
        d="m59 88 3.4 7 7.6 1.1-5.5 5.3 1.3 7.6L59 105.2 52.2 109l1.3-7.6L48 96.1l7.6-1.1L59 88Z"
        fill="#FFFFFF"
        stroke={OUTLINE}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* front-right bag */}
      <path d="M138 76c0-10 18-10 18 0" fill="none" stroke={OUTLINE} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M128 74h38l5 50h-48l5-50Z" fill="#2FA8E0" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M138 93h18M141 102h12" stroke="#D9F6FF" strokeWidth="4" strokeLinecap="round" />
      {/* accents */}
      <path
        d="m162 32 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
        fill="#FFD166"
        stroke={OUTLINE}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="34" cy="38" r="4.5" fill="#FF8C7A" stroke={OUTLINE} strokeWidth="2.4" />
    </SvgFrame>
  );
}

/* Zig-zag receipt with a rupee coin — bills, split evenly */
export function BillsArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="127" rx="66" ry="7" fill={OUTLINE} opacity="0.1" />
      <path
        d="M56 22c0-5 3-8 8-8h72c5 0 8 3 8 8v98l-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8-11-8-11 8V22Z"
        fill="#FFFFFF"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M72 36h40" stroke={OUTLINE} strokeWidth="5.5" strokeLinecap="round" />
      <path
        d="M72 52h30M72 62h54M72 72h42M72 82h50"
        stroke={OUTLINE}
        strokeWidth="3.4"
        strokeLinecap="round"
        opacity="0.32"
      />
      <path d="M72 94h54" stroke={OUTLINE} strokeWidth="2.8" strokeDasharray="4 5" strokeLinecap="round" opacity="0.35" />
      <rect x="104" y="100" width="30" height="13" rx="6.5" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
      <path d="M74 106h18" stroke={OUTLINE} strokeWidth="4.5" strokeLinecap="round" />
      {/* paid badge */}
      <circle cx="140" cy="26" r="16" fill="#4CAF50" stroke={OUTLINE} strokeWidth="4" />
      <path d="m133 26 5 5 10-11" fill="none" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* rupee coin */}
      <circle cx="68" cy="104" r="20" fill="#FFD166" stroke={OUTLINE} strokeWidth="4" />
      <circle cx="68" cy="104" r="14" fill="none" stroke="#E0A400" strokeWidth="2.6" />
      <text
        x="68"
        y="111"
        textAnchor="middle"
        fontSize="19"
        fontWeight="800"
        fill={OUTLINE}
        fontFamily="Arial, Helvetica, sans-serif"
      >
        ₹1
      </text>
    </SvgFrame>
  );
}

/* Chunky teal intercity bus */
export function BusArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="126" rx="76" ry="8" fill={OUTLINE} opacity="0.1" />
      {/* roof route sign */}
      <rect x="72" y="24" width="56" height="16" rx="5" fill="#0B1444" stroke={OUTLINE} strokeWidth="3.2" />
      <path d="M84 32h32" stroke="#FFD166" strokeWidth="4" strokeLinecap="round" />
      {/* body */}
      <rect x="24" y="38" width="152" height="74" rx="18" fill="#1B7F8E" stroke={OUTLINE} strokeWidth="4.5" />
      <path d="M42 42h116c4 0 6 2 6 5-38-4-86-4-128 0 0-3 2-5 6-5Z" fill="#3DA3B3" />
      {/* gold stripe */}
      <rect x="26" y="80" width="148" height="9" fill="#FFD166" />
      {/* windows */}
      <g fill="#8FDCF5" stroke={OUTLINE} strokeWidth="3.5">
        <rect x="38" y="50" width="28" height="25" rx="6" />
        <rect x="74" y="50" width="28" height="25" rx="6" />
        <rect x="110" y="50" width="28" height="25" rx="6" />
      </g>
      <path d="M45 55c3-2 7-2 10-1" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.8" fill="none" />
      {/* door */}
      <rect x="144" y="50" width="20" height="44" rx="5" fill="#8FDCF5" stroke={OUTLINE} strokeWidth="3.5" />
      <path d="M154 50v44" stroke={OUTLINE} strokeWidth="2.6" />
      {/* lights */}
      <circle cx="170" cy="100" r="6" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" />
      <rect x="26" y="92" width="7" height="10" rx="3" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="2.6" />
      {/* wheels */}
      <circle cx="62" cy="112" r="17" fill={OUTLINE} />
      <circle cx="62" cy="112" r="8" fill="#D9EEF7" />
      <circle cx="142" cy="112" r="17" fill={OUTLINE} />
      <circle cx="142" cy="112" r="8" fill="#D9EEF7" />
      {/* puffs */}
      <circle cx="15" cy="102" r="5" fill="#FFFFFF" stroke="#B9E3F4" strokeWidth="3" />
      <circle cx="7" cy="94" r="3.5" fill="#FFFFFF" stroke="#B9E3F4" strokeWidth="2.5" />
    </SvgFrame>
  );
}

/* Front-facing bullet train on rails */
export function TrainArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      {/* rails + sleepers */}
      <path d="M20 130h160M28 118h144" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
      <path d="M48 117v13M76 117v13M100 117v13M124 117v13M152 117v13" stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" />
      {/* speed lines */}
      <path d="M18 56h18M8 70h24M20 84h12" stroke={OUTLINE} strokeWidth="3.6" strokeLinecap="round" opacity="0.3" />
      <circle cx="174" cy="40" r="4" fill="#FFD166" stroke={OUTLINE} strokeWidth="2.4" />
      {/* dome body */}
      <path
        d="M48 114V66c0-24 22-42 52-42s52 18 52 42v48H48Z"
        fill="#FFFFFF"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* blue face panel */}
      <path
        d="M48 84V66c0-24 22-42 52-42s52 18 52 42v18H48Z"
        fill="#2FA8E0"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M48 84h104"
        stroke={OUTLINE}
        strokeWidth="3.4"
      />
      {/* nose band */}
      <rect x="48" y="84" width="104" height="13" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.6" />
      {/* windshield */}
      <path
        d="M66 64c0-16 13-27 34-27s34 11 34 27v4c0 4-3 6-7 6H73c-4 0-7-2-7-6v-4Z"
        fill="#8FDCF5"
        stroke={OUTLINE}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M78 55c4-8 11-13 21-14" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      {/* headlights */}
      <circle cx="68" cy="106" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="132" cy="106" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="66.5" cy="104.5" r="1.8" fill="#FFF4E2" />
      <circle cx="130.5" cy="104.5" r="1.8" fill="#FFF4E2" />
    </SvgFrame>
  );
}

/* Taj Mahal with dome, minarets and a reflecting pool */
export function TajMahalArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <circle cx="162" cy="28" r="13" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.5" />
      {/* trees */}
      <path d="M24 120c-5-10-3-21 4-27 7 6 9 17 4 27Z" fill="#4CAF50" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M176 120c-5-10-3-21 4-27 7 6 9 17 4 27Z" fill="#4CAF50" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      {/* ground */}
      <ellipse cx="100" cy="122" rx="86" ry="11" fill="#F4D9A6" stroke={OUTLINE} strokeWidth="4" />
      {/* minarets */}
      <g fill="#FFF7EA" stroke={OUTLINE} strokeWidth="3.8" strokeLinejoin="round">
        <rect x="34" y="44" width="12" height="74" rx="5" />
        <rect x="154" y="44" width="12" height="74" rx="5" />
      </g>
      <path d="M31 64h18M31 90h18M151 64h18M151 90h18" stroke={OUTLINE} strokeWidth="3.4" strokeLinecap="round" />
      <path
        d="M40 30c5 5 7 8 7 12 0 3-3 5-7 5s-7-2-7-5c0-4 2-7 7-12ZM160 30c5 5 7 8 7 12 0 3-3 5-7 5s-7-2-7-5c0-4 2-7 7-12Z"
        fill="#FFF7EA"
        stroke={OUTLINE}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      {/* side wings */}
      <rect x="50" y="80" width="22" height="42" fill="#FFEFD9" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      <rect x="128" y="80" width="22" height="42" fill="#FFEFD9" stroke={OUTLINE} strokeWidth="4" strokeLinejoin="round" />
      {/* main facade */}
      <rect x="70" y="66" width="60" height="56" fill="#FFF7EA" stroke={OUTLINE} strokeWidth="4.5" />
      {/* side arches */}
      <path d="M76 122V99c0-5 3-9 7-9s7 4 7 9v23H76Z" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      <path d="M110 122V99c0-5 3-9 7-9s7 4 7 9v23h-14Z" fill="#FFD166" stroke={OUTLINE} strokeWidth="3" strokeLinejoin="round" />
      {/* central arch */}
      <path d="M88 122V95c0-9 5-16 12-16s12 7 12 16v27H88Z" fill="#1B7F8E" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
      {/* onion dome */}
      <path
        d="M100 16c6 12 22 24 22 40 0 10-10 16-22 16s-22-6-22-16c0-16 16-28 22-40Z"
        fill="#FFF7EA"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M86 62c4 6 9 9 14 9s10-3 14-9" fill="none" stroke="#FFD9B0" strokeWidth="3" strokeLinecap="round" />
      <path d="M100 16V6" stroke={OUTLINE} strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="100" cy="5" r="3.4" fill="#FFD166" stroke={OUTLINE} strokeWidth="2.4" />
      {/* chhatri domes on wings */}
      <path
        d="M61 70c2 4 7 6 7 10 0 3-3 5-7 5s-7-2-7-5c0-4 5-6 7-10ZM139 70c2 4 7 6 7 10 0 3-3 5-7 5s-7-2-7-5c0-4 5-6 7-10Z"
        fill="#FFEFD9"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* reflecting pool */}
      <rect x="80" y="124" width="40" height="7" rx="3.5" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="3" />
      <path d="M88 127.5h10M104 127.5h8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </SvgFrame>
  );
}

/* Cute coral hatchback for road trips */
export function CarArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="126" rx="76" ry="8" fill={OUTLINE} opacity="0.1" />
      {/* motion lines */}
      <path d="M14 60h16M8 72h22" stroke={OUTLINE} strokeWidth="3.6" strokeLinecap="round" opacity="0.3" />
      {/* cabin */}
      <path
        d="M58 74c8-20 24-34 44-34h14c18 0 32 14 42 34H58Z"
        fill="#FF6B57"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M72 72c6-13 16-21 29-21h11c11 0 21 8 27 21H72Z"
        fill="#8FDCF5"
        stroke={OUTLINE}
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <path d="M118 52v20" stroke={OUTLINE} strokeWidth="3" />
      {/* body */}
      <path
        d="M26 100c0-14 10-24 26-26l10-2h76l10 2c16 2 26 12 26 26v10c0 6-4 10-10 10H36c-6 0-10-4-10-10v-10Z"
        fill="#FF6B57"
        stroke={OUTLINE}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M44 84c22-6 78-8 118 0" stroke="#FFB3A8" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
      {/* door + handle */}
      <path d="M108 76v38" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
      <rect x="118" y="86" width="14" height="5" rx="2.5" fill={OUTLINE} />
      {/* lights */}
      <circle cx="170" cy="92" r="7" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.2" />
      <rect x="27" y="86" width="8" height="7" rx="3" fill="#FFD166" stroke={OUTLINE} strokeWidth="2.6" />
      {/* bumpers */}
      <path d="M22 110h10M168 110h10" stroke={OUTLINE} strokeWidth="5" strokeLinecap="round" />
      {/* wheels */}
      <circle cx="64" cy="112" r="19" fill={OUTLINE} />
      <circle cx="64" cy="112" r="8" fill="#D9EEF7" />
      <circle cx="146" cy="112" r="19" fill={OUTLINE} />
      <circle cx="146" cy="112" r="8" fill="#D9EEF7" />
    </SvgFrame>
  );
}

/* Clapperboard with a striped popcorn tub */
export function MovieArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="128" rx="72" ry="7" fill={OUTLINE} opacity="0.1" />
      {/* slate board */}
      <rect x="42" y="60" width="104" height="62" rx="10" fill="#12205E" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="54" y="96" width="50" height="6" rx="3" fill="#7FD8F5" />
      <rect x="54" y="107" width="34" height="6" rx="3" fill="#FFD166" />
      <path d="M54 78h42" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.92" />
      {/* hinged clapper top */}
      <g transform="rotate(-9 100 46)">
        <rect x="36" y="34" width="116" height="22" rx="6" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" />
        <path
          d="M50 34 40 56h16l10-22H50ZM82 34 72 56h16l10-22H82ZM114 34l-10 22h16l10-22h-16Z"
          fill={OUTLINE}
        />
      </g>
      <circle cx="44" cy="59" r="6" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="3.4" />
      {/* popcorn tub */}
      <circle cx="140" cy="75" r="9" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.2" />
      <circle cx="156" cy="71" r="9" fill="#FFF2BF" stroke={OUTLINE} strokeWidth="3.2" />
      <circle cx="170" cy="77" r="8" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.2" />
      <circle cx="148" cy="81" r="8" fill="#FFF2BF" stroke={OUTLINE} strokeWidth="3.2" />
      <path d="M128 85h48l-7 39h-34l-7-39Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M139 86l3 37M153 86l3 37M146 86v37" stroke="#FF8C1A" strokeWidth="7" />
      <path d="M128 85h48l-7 39h-34l-7-39Z" fill="none" stroke={OUTLINE} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M132 93h40" stroke={OUTLINE} strokeWidth="3" opacity="0.2" />
    </SvgFrame>
  );
}

/* Top-down dinner plate with rice, curry, lemon, fork and spoon */
export function FoodPlateArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="127" rx="74" ry="8" fill={OUTLINE} opacity="0.1" />

      {/* steam */}
      <path
        d="M82 24c-5-5 5-9 0-15M100 20c-5-5 5-9 0-15M118 24c-5-5 5-9 0-15"
        stroke="#E7B295"
        strokeWidth="3.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* fork */}
      <path
        d="M21 32v15M28 32v15M35 32v15"
        stroke={OUTLINE}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="25.2" y="56" width="5.6" height="54" rx="2.8" fill="#E3ECF5" stroke={OUTLINE} strokeWidth="3.4" />
      <path
        d="M19 45c0-4 3-6.5 9-6.5s9 2.5 9 6.5v5c0 4.5-3.4 7.5-7.4 7.5h-3.2c-4 0-7.4-3-7.4-7.5v-5Z"
        fill="#E3ECF5"
        stroke={OUTLINE}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />

      {/* spoon */}
      <ellipse cx="172" cy="45" rx="9.5" ry="12.5" fill="#E3ECF5" stroke={OUTLINE} strokeWidth="3.6" />
      <rect x="169.2" y="56" width="5.6" height="54" rx="2.8" fill="#E3ECF5" stroke={OUTLINE} strokeWidth="3.4" />
      <ellipse cx="172" cy="45" rx="4.4" ry="7" fill="#FFFFFF" opacity="0.55" />

      {/* plate */}
      <circle cx="100" cy="80" r="48" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" />
      <circle cx="100" cy="80" r="38.5" fill="#FFF8EE" stroke="#EAD7C2" strokeWidth="2.6" />

      {/* rice */}
      <path
        d="M63 88c-2.5-13 7.5-23 20-23 11.5 0 20 8.5 20 19.5 0 8-5.5 13.5-13 13.5H75.5c-6.5 0-11.5-4-12.5-10Z"
        fill="#FFFEFB"
        stroke={OUTLINE}
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path
        d="M73 78c2-2 4.5-1.5 6.5 0M84 74c2-2 4.5-1.5 6.5 0M78 88c2-2 4.5-1.5 6.5 0M90 85c2-2 4.5-1.5 6.5 0"
        stroke="#E4D4C2"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />

      {/* curry bowl */}
      <circle cx="121" cy="83" r="19.5" fill="#FF8C1A" stroke={OUTLINE} strokeWidth="4" />
      <circle cx="121" cy="83" r="12.8" fill="#FFB347" />
      <path
        d="M114 82c3-3 7-3 10-1M118 90c3 1 6 .5 8-1.5"
        stroke="#FFF3D6"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="118" cy="78" r="1.9" fill="#4CAF50" />
      <circle cx="126" cy="86" r="1.9" fill="#4CAF50" />

      {/* lemon wedge */}
      <circle cx="67" cy="54" r="11.5" fill="#FFE066" stroke={OUTLINE} strokeWidth="3.4" />
      <circle cx="67" cy="54" r="6.6" fill="#FFF6C9" />
      <path d="M67 43.5v21M56.5 54h21" stroke="#F0BE3A" strokeWidth="2.2" />

      {/* coriander on rice */}
      <ellipse cx="96" cy="72" rx="5" ry="3.2" fill="#4CAF50" stroke={OUTLINE} strokeWidth="2.2" transform="rotate(-24 96 72)" />
      <ellipse cx="88" cy="67" rx="4.4" ry="2.8" fill="#6CC56F" stroke={OUTLINE} strokeWidth="2.2" transform="rotate(18 88 67)" />
    </SvgFrame>
  );
}

/* Cartoon hospital with a red cross sign for medical bills */
export function HospitalArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <ellipse cx="100" cy="128" rx="78" ry="8" fill={OUTLINE} opacity="0.1" />

      {/* side wings */}
      <rect x="24" y="74" width="32" height="50" rx="8" fill="#DDF2FB" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="144" y="74" width="32" height="50" rx="8" fill="#DDF2FB" stroke={OUTLINE} strokeWidth="4.5" />
      <g fill="#8FDCF5" stroke={OUTLINE} strokeWidth="3">
        <rect x="32" y="84" width="14" height="12" rx="3" />
        <rect x="32" y="102" width="14" height="12" rx="3" />
        <rect x="154" y="84" width="14" height="12" rx="3" />
        <rect x="154" y="102" width="14" height="12" rx="3" />
      </g>

      {/* main building */}
      <rect x="50" y="52" width="100" height="72" rx="10" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" />
      <rect x="46" y="52" width="108" height="13" rx="6.5" fill="#7FD8F5" stroke={OUTLINE} strokeWidth="4" />

      {/* windows */}
      <g fill="#8FDCF5" stroke={OUTLINE} strokeWidth="3.2">
        <rect x="62" y="76" width="16" height="14" rx="3" />
        <rect x="122" y="76" width="16" height="14" rx="3" />
        <rect x="62" y="98" width="16" height="14" rx="3" />
        <rect x="122" y="98" width="16" height="14" rx="3" />
      </g>
      <path d="M64 80l4 4M126 80l4 4" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />

      {/* entrance */}
      <rect x="84" y="96" width="32" height="28" rx="5" fill="#D6F0FA" stroke={OUTLINE} strokeWidth="4" />
      <path d="M100 98v25" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="94" cy="111" r="1.8" fill={OUTLINE} />
      <circle cx="106" cy="111" r="1.8" fill={OUTLINE} />
      <rect x="78" y="92" width="44" height="8" rx="4" fill="#FFD166" stroke={OUTLINE} strokeWidth="3.2" />

      {/* cross sign */}
      <circle cx="100" cy="36" r="20" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="4.5" />
      <path
        d="M95.5 24h9v5.5H110v9h-5.5V44h-9v-5.5H90v-9h5.5V24Z"
        fill="#FF5A4E"
        stroke={OUTLINE}
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* tiny pulse line accent */}
      <path
        d="M14 60h14l4-8 6 16 4-8h12"
        fill="none"
        stroke="#FF6B57"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </SvgFrame>
  );
}
export function SplitMoneyArt({ className }: ArtProps) {
  return (
    <SvgFrame viewBox="0 0 200 140" className={className}>
      <g stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="100" cy="70" rx="44" ry="44" fill="#E8F7EE" />
        <ellipse cx="100" cy="70" rx="34" ry="34" fill="#D7F0E0" />
        <path d="M100 40v60" stroke="#1F8F5F" strokeWidth="3.4" />
        <path d="M114 52c0-6.5-6.2-10-14-10s-14 3.8-14 10 6.2 8.8 14 10 14 3.5 14 10-6.2 10-14 10-14-3.5-14-10" fill="none" stroke="#1F8F5F" strokeWidth="3.4" />
        <path d="M34 98l18-18" />
        <path d="M30 82l8-2-2 8" fill="#FFD7C8" />
        <path d="M166 42l-18 18" />
        <path d="M170 58l-8 2 2-8" fill="#FFD7C8" />
        <circle cx="42" cy="42" r="12" fill="#FFF3D6" />
        <path d="M38 42h8M42 38v8" stroke="#D39A1E" />
        <circle cx="158" cy="98" r="12" fill="#FFE6DF" />
        <path d="M154 98h8" stroke="#D96A52" />
      </g>
    </SvgFrame>
  );
}
