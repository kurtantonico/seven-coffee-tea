/**
 * The profile header: the shop's logo (lid, straw and 7) as a slowly moving graphic on brand teal.
 * Pure SVG + CSS (transform/opacity only), so it costs nothing on the main thread; reduced motion
 * leaves the still composition.
 */
const LID_TOP = "M500 280 L1080 330 Q1094 332 1093 345 L1089 387 L478 387 L485 296 Q487 279 500 280 Z";
const LID = "M440 387 H1124 Q1134 387 1134 397 V540 Q1134 550 1124 550 H440 Q429 550 429 540 V397 Q429 387 440 387 Z";
const STRAW = "M894 114 L952 126 L911 316 L852 311 Z";
const SEVEN = "M471 646 H1084 V761 L800 1411 H608 L882 790 H628 V914 H471 Z";

// One small mark per 120px tile (scaled from the logo's 720×1320 box), tilted, very faint.
export const TILE = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><g fill='white' opacity='0.07' transform='rotate(-14 60 60) translate(49 38) scale(0.0303) translate(-420 -100)'>` +
  `<path d='${LID_TOP}'/><path d='${LID}'/><path d='${STRAW}'/><path d='${SEVEN}'/></g></svg>`)}")`;

const PEARLS = [
  { left: "8%", size: 10, t: "9s", d: "0s", x: "10px", o: 0.35 },
  { left: "22%", size: 6, t: "11s", d: "-4s", x: "-8px", o: 0.25 },
  { left: "38%", size: 14, t: "13s", d: "-7s", x: "6px", o: 0.2 },
  { left: "52%", size: 8, t: "10s", d: "-2s", x: "-12px", o: 0.3 },
  { left: "64%", size: 5, t: "8s", d: "-5s", x: "4px", o: 0.4 },
  { left: "88%", size: 9, t: "12s", d: "-9s", x: "-6px", o: 0.3 },
];

export function ProfileArt({ children }: { children: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[32px] bg-pine px-5 pb-6 pt-24 text-mist">
      {/* Far layer: the mark as a faint wallpaper drifting diagonally. */}
      <div aria-hidden className="art-drift absolute -inset-[120px] -z-10" style={{ backgroundImage: TILE, backgroundSize: "120px 120px" }} />
      {/* A giant outlined 7 leaning off the edge. */}
      <svg aria-hidden viewBox="420 600 720 860" className="art-seven absolute -right-16 -top-10 -z-10 h-[150%] text-mist/10">
        <path d={SEVEN} fill="none" stroke="currentColor" strokeWidth="14" />
      </svg>
      {/* Pearls rising like boba. */}
      {PEARLS.map((p, i) => (
        <span key={i} aria-hidden className="art-pearl absolute bottom-0 -z-10 rounded-full bg-mist"
          style={{ left: p.left, width: p.size, height: p.size, "--t": p.t, "--d": p.d, "--x": p.x, "--o": p.o } as React.CSSProperties} />
      ))}
      {/* The mark itself, floating, its straw swaying. */}
      <svg aria-hidden viewBox="420 100 720 1320" className="art-float absolute right-6 top-5 -z-10 h-36 drop-shadow-[0_8px_16px_rgb(0_0_0/0.18)]">
        <g fill="currentColor">
          <path className="art-straw" d={STRAW} />
          <path d={LID_TOP} />
          <path d={LID} />
          <path d={SEVEN} />
        </g>
      </svg>
      {children}
    </section>
  );
}

/** The small version for the Home header: teal circle, faint drifting mark, white initial. */
export function ProfileBadge({ initial }: { initial: string }) {
  return (
    <span className="relative isolate flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-pine text-xl font-bold text-mist">
      <span aria-hidden className="art-drift absolute -inset-[120px] -z-10" style={{ backgroundImage: TILE, backgroundSize: "60px 60px" }} />
      {initial}
    </span>
  );
}
