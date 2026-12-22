export type BirdState = "idle" | "listening" | "speaking";

/** The companion: a small bird in a woven nest. Original artwork, drawn for SafeNest. */
export function Bird({ state = "idle", className = "" }: { state?: BirdState; className?: string }) {
  return (
    <svg viewBox="0 0 240 210" className={`bird ${className}`} data-state={state} aria-hidden="true" focusable="false">
      {/* back rim of the nest */}
      <ellipse cx="120" cy="150" rx="88" ry="20" fill="#5a2a4d" />
      <g className="bird-body">
        <path d="M66 152c-6-46 18-84 55-84s60 36 54 84c-3 22-26 32-55 32s-51-10-54-32Z" fill="#b39ddf" />
        <path d="M86 156c-2-30 12-52 35-52s36 22 34 52c-1 16-15 24-34 24s-34-8-35-24Z" fill="#fff9f1" />
        <path d="M75 116c-17 8-25 28-19 50 1 4 5 5 8 3 14-9 21-26 19-46-1-6-4-9-8-7Z" fill="#9479c8" />
        <path d="M166 116c17 8 25 28 19 50-1 4-5 5-8 3-14-9-21-26-19-46 1-6 4-9 8-7Z" fill="#9479c8" />
        <g className="bird-head">
          <path d="M110 36C100 24 101 12 107 5c2 9 6 13 11 16 0-8 4-14 11-18-1 8 1 12 5 17 4 6 1 13-4 17Z" fill="#d6457c" />
          <circle cx="120" cy="72" r="42" fill="#c4b1ea" />
          <path d="M86 80c2-18 16-28 34-28s32 10 34 28c1 18-14 31-34 31S85 98 86 80Z" fill="#fff9f1" />
          <g>
            <circle cx="104" cy="75" r="6.5" fill="#3a1131" />
            <circle cx="106.3" cy="72.6" r="2.1" fill="#fff" />
            <circle cx="137" cy="75" r="6.5" fill="#3a1131" />
            <circle cx="139.3" cy="72.6" r="2.1" fill="#fff" />
            <rect className="bird-lid" x="96" y="67" width="16" height="15" rx="6" fill="#fff9f1" />
            <rect className="bird-lid" x="129" y="67" width="16" height="15" rx="6" fill="#fff9f1" />
          </g>
          <ellipse cx="94" cy="89" rx="6.5" ry="4" fill="#f2a3c0" />
          <ellipse cx="147" cy="89" rx="6.5" ry="4" fill="#f2a3c0" />
          <path className="bird-beak" d="M112.5 85.5h16L120.500 95Z" fill="#d6457c" stroke="#d6457c" strokeWidth="2.5" strokeLinejoin="round" />
        </g>
      </g>
      {/* woven front of the nest */}
      <path d="M30 150c8 34 42 52 90 52s82-18 90-52c-22 14-54 20-90 20s-68-6-90-20Z" fill="#6b3a5c" />
      <g fill="none" strokeLinecap="round" strokeWidth="4.500">
        <path d="M24 148c30 26 78 34 118 28s62-16 74-30" stroke="#d6457c" />
        <path d="M34 164c26 20 66 28 104 24s56-14 68-26" stroke="#ece2f8" />
        <path d="M44 154c18 30 50 42 88 40" stroke="#b39ddf" />
        <path d="M196 154c-16 28-48 42-86 42" stroke="#f2a3c0" />
        <path d="M62 188c34 14 80 14 114 0" stroke="#d6457c" />
        <path d="M18 158l20-8M222 152l-22 4M42 182l-14 5M198 180l16 6" stroke="#b39ddf" strokeWidth="3.500" />
      </g>
    </svg>
  );
}
