import type { ProjectSlug } from "@/content/projects";

// Shared visual tokens. Colors come from globals.css custom properties so the
// artwork follows the theme. Geometry is hand-authored / deterministic — no
// randomness, so SSR and hydration render identical output.
const C = {
  bg: "var(--color-bg)",
  surface: "var(--color-surface)",
  raised: "var(--color-surface-raised)",
  line: "var(--color-line)",
  accent: "var(--color-accent)",
  silver: "var(--color-silver)",
  blue: "var(--color-ambient-blue)",
  purple: "var(--color-ambient-purple)",
  muted: "var(--color-text-muted)",
};

function Fill({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
}

// Sparse dot grid used across all four motifs.
function Grid() {
  const dots: Array<[number, number]> = [];
  for (let y = 1; y < 10; y++) {
    for (let x = 1; x < 15; x++) {
      if ((x * 7 + y * 11) % 4 === 0) dots.push([x * 50, y * 46]);
    }
  }
  return (
    <g>
      {dots.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={1.25}
          fill={C.muted}
          opacity={0.35}
        />
      ))}
    </g>
  );
}

// Concentric framing rectangle, thin precise stroke. Shared frame for a cohesive
// series; each motif changes the inner artwork.
function Frame() {
  return (
    <g fill="none" stroke={C.line}>
      <rect x={24} y={24} width={752} height={452} />
      <rect x={32} y={32} width={736} height={436} strokeOpacity={0.5} />
    </g>
  );
}

// 1. Atlas Homeserver — topology graph. Nodes = storage / gateway / services,
// thin links between them, one cyan gateway node standing out.
function AtlasCover() {
  // deterministic layout
  const nodes: Array<{ x: number; y: number; r: number }> = [
    { x: 400, y: 250, r: 9 }, // gateway (accent)
    { x: 190, y: 150, r: 6 },
    { x: 610, y: 150, r: 6 },
    { x: 170, y: 350, r: 7 },
    { x: 630, y: 350, r: 7 },
    { x: 400, y: 360, r: 5 },
    { x: 260, y: 250, r: 4 },
    { x: 540, y: 250, r: 4 },
  ];
  const links: Array<[number, number]> = [
    [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 6], [2, 7], [6, 3], [7, 4],
  ];
  return (
    <g fill="none" stroke={C.silver}>
      {links.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          strokeWidth={1}
          stroke={C.muted}
          opacity={0.6}
        />
      ))}
      {nodes.map((n, i) => (
        <g key={i}>
          <circle
            cx={n.x}
            cy={n.y}
            r={i === 0 ? 0 : n.r}
            fill={C.raised}
            stroke={C.muted}
            strokeWidth={1}
          />
          <circle cx={n.x} cy={n.y} r={1.5} fill={C.muted} opacity={0.7} />
        </g>
      ))}
      <circle cx={nodes[0].x} cy={nodes[0].y} r={nodes[0].r} fill={C.accent} />
      <circle cx={nodes[0].x} cy={nodes[0].y} r={16} stroke={C.accent} strokeWidth={1} opacity={0.5} />
    </g>
  );
}

// 2. Heavydesk — industrial geometry: gear/beams silhouette + QR-like square + rising bar chart.
function HeavyDeskCover() {
  const bars: Array<{ x: number; h: number }> = [
    { x: 70, h: 70 }, { x: 130, h: 110 }, { x: 190, h: 60 },
    { x: 250, h: 130 }, { x: 310, h: 90 }, { x: 370, h: 150 },
    { x: 430, h: 120 },
  ];
  return (
    <g>
      {/* rising bars */}
      <g stroke={C.line} strokeWidth={1}>
        {bars.map((b) => (
          <line key={b.x} x1={b.x} y1={360} x2={b.x} y2={360 - b.h} />
        ))}
      </g>
      {/* trend line */}
      <polyline
        points="70,295 130,255 190,300 250,235 310,272 370,215 430,245"
        fill="none"
        stroke={C.accent}
        strokeWidth={2}
      />
      {/* gear / cog silhouette */}
      <g transform="translate(560,180)" fill="none" stroke={C.silver} strokeWidth={2}>
        <circle cx={0} cy={0} r={54} />
        <circle cx={0} cy={0} r={26} stroke={C.line} />
        <circle cx={0} cy={0} r={7} fill={C.silver} />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect
            key={i}
            x={-8}
            y={-66}
            width={16}
            height={22}
            rx={3}
            transform={`rotate(${(i * 360) / 8})`}
          />
        ))}
      </g>
      {/* QR-like square module */}
      <g transform="translate(640,320)" stroke={C.muted} strokeWidth={2}>
        <rect x={0} y={0} width={70} height={70} fill="none" />
        <path d="M8 8 h12 v12 h-12 z" fill="none" />
        <path d="M50 8 h12 v12 h-12 z" fill="none" />
        <path d="M8 50 h12 v12 h-12 z" fill="none" />
        <path d="M34 34 h8 v8 h-8 z" />
        <line x1={28} y1={20} x2={40} y2={20} />
        <line x1={28} y1={28} x2={34} y2={28} />
        <line x1={42} y1={28} x2={52} y2={28} />
        <line x1={20} y1={34} x2={26} y2={34} />
        <line x1={42} y1={34} x2={48} y2={34} />
        <line x1={28} y1={42} x2={34} y2={42} />
        <line x1={42} y1={42} x2={52} y2={42} />
        <line x1={20} y1={50} x2={26} y2={50} />
      </g>
    </g>
  );
}

// 3. Labkeu-pentest — shield outline with packet/flow lines passing through,
// dashed "isolated lab" boundary. No text, no IPs.
function LabkeuCover() {
  const flows: Array<[number, number, number, number]> = [
    [60, 120, 300, 240],
    [740, 380, 500, 260],
    [70, 360, 320, 300],
    [730, 140, 480, 220],
  ];
  return (
    <g>
      {/* isolated lab boundary */}
      <rect
        x={120}
        y={110}
        width={560}
        height={280}
        fill="var(--color-surface-raised)"
        opacity={0.18}
        stroke={C.blue}
        strokeWidth={1}
        strokeDasharray="6 6"
      />
      {/* shield outline */}
      <path
        d="M400 120 L500 165 V255 C500 330 450 385 400 395 C350 385 300 330 300 255 V165 Z"
        fill="none"
        stroke={C.silver}
        strokeWidth={2}
      />
      <path
        d="M400 150 L468 182 V252 C468 312 432 360 400 368 C368 360 332 312 332 252 V182 Z"
        fill="none"
        stroke={C.line}
        strokeWidth={1}
      />
      {/* packet flow lines passing through shield */}
      <g strokeWidth={2} strokeLinecap="round">
        {flows.map(([x1, y1, x2, y2], i) => (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={i % 2 === 0 ? C.accent : C.muted}
            opacity={i % 2 === 0 ? 0.9 : 0.5}
          />
        ))}
      </g>
      {/* flow direction arrows (packets) */}
      {flows.slice(0, 2).map(([x1, y1, x2, y2], i) => {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        return (
          <circle key={i} cx={cx} cy={cy} r={3} fill={C.accent} />
        );
      })}
      <circle cx={400} cy={250} r={3} fill={C.accent} />
    </g>
  );
}

// 4. Cybercode — one upstream trunk splits into a branch (graph fork), with node
// graph and terminal cursor blocks. Shows a fork, not a claim of upstream origin.
function CybercodeCover() {
  return (
    <g>
      {/* upstream trunk (muted) then split */}
      <polyline
        points="180,120 200,120 260,180 320,240"
        fill="none"
        stroke={C.muted}
        strokeWidth={2}
      />
      {/* main branch */}
      <polyline
        points="320,240 400,300 480,300 600,300"
        fill="none"
        stroke={C.silver}
        strokeWidth={2}
      />
      {/* feature branch */}
      <polyline
        points="320,240 400,180 480,180 600,180"
        fill="none"
        stroke={C.accent}
        strokeWidth={2}
        strokeDasharray="1 0"
      />
      {/* nodes on the graph */}
      {[
        [180, 120], [260, 180], [320, 240], [400, 300], [480, 300],
        [400, 180], [480, 180], [560, 300], [560, 180],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill={C.raised} stroke={C.silver} strokeWidth={1} />
      ))}
      {/* split node */}
      <circle cx={320} cy={240} r={5} fill={C.accent} />
      {/* terminal-like cursor blocks */}
      <g fill={C.muted}>
        <rect x={600} y={286} width={10} height={16} />
        <rect x={640} y={286} width={10} height={16} />
      </g>
      <rect x={600} y={172} width={10} height={16} fill={C.accent} />
      {/* small connecting "commit" ticks */}
      <g stroke={C.line} strokeWidth={1.5}>
        <line x1={360} y1={186} x2={360} y2={294} />
        <line x1={360} y1={200} x2={372} y2={200} />
        <line x1={360} y1={280} x2={372} y2={280} />
      </g>
    </g>
  );
}

// Exhaustive by construction: adding a slug to ProjectSlug without a cover is a type error.
const covers: Record<ProjectSlug, typeof AtlasCover> = {
  "atlas-homeserver": AtlasCover,
  heavydesk: HeavyDeskCover,
  "labkeu-pentest": LabkeuCover,
  cybercode: CybercodeCover,
};

export function ProjectCover({
  slug,
  className,
  idPrefix,
  preserveAspectRatio = "xMidYMid meet",
}: {
  slug: ProjectSlug;
  className?: string;
  // Optional prefix for the gradient id. The same cover can now appear twice on one page -
  // once inline in its row and once in the cursor-following preview - and a shared id would be
  // a duplicate-id violation. Deterministic (not useId) so the SSR markup is stable.
  idPrefix?: string;
  // "meet" (default) fits the whole artwork inside the box; "slice" fills the box and crops.
  // The case-study plate is a fixed-height band, so it passes "slice" to fill it edge to edge.
  preserveAspectRatio?: string;
}) {
  const Cover = covers[slug];
  // The gradient id is slug-scoped: the homepage renders four covers at once, and a shared
  // id would be a duplicate-id violation.
  const background = `${idPrefix ? `${idPrefix}-` : ""}pc-bg-${slug}`;
  return (
    <svg
      viewBox="0 0 800 500"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio={preserveAspectRatio}
      className={className ?? "h-auto w-full"}
    >
      <defs>
        <Fill id={background} from="var(--color-surface)" to="var(--color-bg)" />
      </defs>
      <rect x={0} y={0} width={800} height={500} fill={`url(#${background})`} />
      <Grid />
      <Frame />
      <Cover />
    </svg>
  );
}
