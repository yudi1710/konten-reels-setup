import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Style: "cockpit HUD". Full-screen footage under thin white instrument lines, corner brackets, lock-on rings;
// captions as a dark HUD readout in Agency FB; animations as a cross-section on a dark-slate panel with cyan lines.
const C = { slate: "#1E2A36", slateL: "#2E3F50", cyan: "#4FE3F0", green: "#7CFFB2", amber: "#FFC24A", white: "#FFFFFF", ink: "#0E151C", red: "#FF6B5E" };
const AG = "AG";
const FONTCSS = `@font-face { font-family: "AG"; src: url(${staticFile("fonts/agency.ttf")}); font-weight: 400; }`;
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function spr(f: number, at: number, response = 0.55, damping = 0.82): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
function ease(f: number, a: number, b: number) {
  const x = clamp01((f - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
type Seg = (typeof SEGS)[number];
const SEG: Record<string, Seg> = Object.fromEntries(SEGS.map((s) => [s.id, s]));
const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, "");
function w(id: string, prefix: string, occ = 1): number {
  const s = SEG[id];
  let n = 0;
  for (const x of s.words) if (x.text.split(/\s+/).some((p) => norm(p).startsWith(norm(prefix))) && ++n === occ) return x.from - s.from;
  throw new Error(`word "${prefix}" not in ${id}`);
}

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.slate }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.94) brightness(1.08)` }} />
    </AbsoluteFill>
  );
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "6px 16px 4px", background: "rgba(14,21,28,0.78)", border: `2px solid ${C.cyan}` }}>
      <span style={{ fontFamily: AG, fontSize: 30, letterSpacing: 3, color: C.cyan, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// HUD frame: corner brackets + ticking readout
function Hud() {
  const f = useCurrentFrame();
  const L = 90, m = 40;
  const corners: [number, number, number, number][] = [[m, 240, 1, 1], [1080 - m, 240, -1, 1], [m, 1680, 1, -1], [1080 - m, 1680, -1, -1]];
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {corners.map(([x, y, dx, dy], i) => <path key={i} d={`M ${x} ${y + dy * L} L ${x} ${y} L ${x + dx * L} ${y}`} stroke="rgba(255,255,255,0.85)" strokeWidth={4} fill="none" />)}
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={1080 - m - 4} y1={700 + i * 40} x2={1080 - m - (i % 5 === 0 ? 34 : 18)} y2={700 + i * 40} stroke="rgba(255,255,255,0.6)" strokeWidth={3} />)}
      </svg>
      <div style={{ position: "absolute", right: 90, top: 250, fontFamily: AG, fontSize: 30, color: "rgba(255,255,255,0.9)", letterSpacing: 2, textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>ALT {(35000 + Math.round(Math.sin(f * 0.05) * 40)).toLocaleString("en-US")} FT</div>
    </>
  );
}
function Lock({ at, x, y, r = 110, label, color = C.green }: { at: number; x: number; y: number; r?: number; label?: string; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = ease(f, at, at + 10), rr = r * (1.8 - 0.8 * s), rot = (1 - s) * 90;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: s }}>
        <g transform={`rotate(${rot} ${x} ${y})`}>
          {[0, 90, 180, 270].map((a) => <path key={a} d={`M ${x + rr * Math.cos(((a - 30) * Math.PI) / 180)} ${y + rr * Math.sin(((a - 30) * Math.PI) / 180)} A ${rr} ${rr} 0 0 1 ${x + rr * Math.cos(((a + 30) * Math.PI) / 180)} ${y + rr * Math.sin(((a + 30) * Math.PI) / 180)}`} stroke={color} strokeWidth={8} fill="none" />)}
        </g>
        <circle cx={x} cy={y} r={7} fill={color} />
      </svg>
      {label && <div style={{ position: "absolute", left: x + r + 24, top: y - 26, padding: "4px 14px 2px", background: "rgba(14,21,28,0.82)", borderLeft: `5px solid ${color}`, opacity: s, fontFamily: AG, fontSize: 40, letterSpacing: 2, color: C.white, whiteSpace: "nowrap" }}>{label}</div>}
    </>
  );
}

// captions: HUD readout
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 3 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = ease(f, g[0].from - 2, g[0].from + 3);
  return (
    <div style={{ position: "absolute", left: 80, top: 1320, width: 920, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", padding: "10px 26px 6px", background: "rgba(14,21,28,0.86)", borderTop: `4px solid ${C.cyan}`, borderBottom: `4px solid ${C.cyan}`, opacity: s, clipPath: `inset(0 ${(1 - s) * 49}% 0 ${(1 - s) * 49}%)` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          return <span key={j} style={{ fontFamily: AG, fontSize: 72, lineHeight: 1.15, letterSpacing: 2, margin: "0 10px", color: now ? C.green : C.white, textShadow: now ? "0 0 18px rgba(124,255,178,0.6)" : undefined }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>;
        })}
      </div>
    </div>
  );
}

// ---------- animation panel ----------
function Panel({ children, title }: { children?: React.ReactNode; title: string }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${C.slateL} 0%, ${C.slate} 75%)` }}>
      {Array.from({ length: 28 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, top: i * 70, width: 1080, height: 1, background: "rgba(79,227,240,0.07)" }} />)}
      {Array.from({ length: 16 }, (_, i) => <div key={i} style={{ position: "absolute", left: i * 70, top: 0, width: 1, height: 1920, background: "rgba(79,227,240,0.07)" }} />)}
      <div style={{ position: "absolute", left: 0, top: 330, width: 1080, textAlign: "center", fontFamily: AG, fontSize: 64, letterSpacing: 6, color: C.cyan, opacity: ease(f, 0, 8) }}>{title}</div>
      {children}
    </AbsoluteFill>
  );
}
const PX = [300, 540, 780];
function Pane({ i, at, hole = false, glow = 0 }: { i: number; at: number; hole?: boolean; glow?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  const x = PX[i];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * 120}px)` }}>
      <rect x={x - 70} y={560} width={140} height={620} rx={70} fill={`rgba(79,227,240,${0.12 + glow * 0.25})`} stroke={glow > 0 ? C.green : C.cyan} strokeWidth={glow > 0 ? 10 : 6} transform={`skewY(-8) translate(0 ${x * 0.14})`} />
      {hole && <circle cx={x} cy={1020 + x * 0.14 - x * 0.14} r={12} fill={C.amber} transform={`skewY(-8) translate(0 ${x * 0.14})`} />}
    </svg>
  );
}
function S02() {
  const f = useCurrentFrame();
  const t = w("s02", "three") - 4;
  return (
    <Panel title="WINDOW CROSS-SECTION">
      <Pane i={0} at={t - 10} />
      <Pane i={1} at={t - 5} />
      <Pane i={2} at={t} />
      {["1", "2", "3"].map((n, i) => {
        return f >= t + i * 3 ? <div key={i} style={{ position: "absolute", left: PX[i] - 30, top: 470, width: 60, textAlign: "center", fontFamily: AG, fontSize: 56, color: C.white }}>{n}</div> : null;
      })}
      <div style={{ position: "absolute", left: 120, top: 1240, fontFamily: AG, fontSize: 40, color: C.cyan, letterSpacing: 3 }}>CABIN ←</div>
      <div style={{ position: "absolute", right: 120, top: 1240, fontFamily: AG, fontSize: 40, color: C.cyan, letterSpacing: 3 }}>→ OUTSIDE</div>
    </Panel>
  );
}
function S03() {
  const f = useCurrentFrame();
  const outer = w("s03", "outer") - 3, mid = w("s03", "middle") - 3;
  const push = ease(f, outer, outer + 16);
  return (
    <Panel title="WINDOW CROSS-SECTION">
      <Pane i={0} at={-30} />
      <Pane i={1} at={-30} glow={f >= mid ? 0.6 : 0} />
      <Pane i={2} at={-30} glow={f >= outer && f < mid ? 1 : 0} />
      {push > 0 && [700, 820, 940].map((y, k) => (
        <svg key={k} width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: push }}>
          <path d={`M ${120 + 0} ${y + 60} L ${120 + 520 * push} ${y + 60}`} stroke={C.amber} strokeWidth={10} />
          <path d={`M ${640 * push + 120 - 20} ${y + 40} L ${640 * push + 120 + 10} ${y + 60} L ${640 * push + 120 - 20} ${y + 80}`} stroke={C.amber} strokeWidth={10} fill="none" />
        </svg>
      ))}
      {f >= outer + 4 && <div style={{ position: "absolute", left: PX[2] - 150, top: 1300 - 60, width: 300, textAlign: "center", fontFamily: AG, fontSize: 40, color: C.green, opacity: ease(f, outer + 4, outer + 12) }}>HOLDS PRESSURE</div>}
      {f >= mid && <div style={{ position: "absolute", left: PX[1] - 150, top: 470 - 90, width: 300, textAlign: "center", fontFamily: AG, fontSize: 44, color: C.amber, opacity: ease(f, mid, mid + 8) }}>BACKUP</div>}
    </Panel>
  );
}
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_40101.mp4" ss={3} pos="100% 50%" z0={1.14} z1={1.04} len={SEG.s01.dur} filter="brightness(1.12)" />
      <Tag text="ILLUSTRATION" />
      <Lock at={w("s01", "tiny") - 2} x={540} y={960} r={120} label="?" color={C.amber} />
    </AbsoluteFill>
  );
}
function S04() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4368.mp4" ss={2} pos="96% 50%" z0={1.06} z1={1.14} len={SEG.s04.dur} />
      <Tag text="ILLUSTRATION" />
      <Lock at={w("s04", "hole") - 3} x={560} y={1000} r={90} label="BREATHER HOLE" />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Foot src="mk_6909.mp4" ss={1} pos="55% 50%" z0={1.04} z1={1.1} len={SEG.s05.dur} />
      <Tag text="ILLUSTRATION" />
      <Lock at={w("s05", "middle") - 3} x={420} y={980} r={100} label="BACKUP READY" />
    </AbsoluteFill>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Foot src="mk_18308.mp4" ss={0} pos="96% 50%" z0={1.05} z1={1.12} len={SEG.s06.dur} />
      <Tag text="ILLUSTRATION" />
      <Lock at={w("s06", "fog") - 3} x={540} y={960} r={110} label="NO FOG" color={C.cyan} />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1170, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 6px 22px", background: "rgba(14,21,28,0.9)", border: `4px solid ${C.green}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 0 24px rgba(124,255,178,0.45)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.green} /></svg>
        <span style={{ fontFamily: AG, fontSize: 58, letterSpacing: 3, color: C.white, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Foot src="mk_40101.mp4" ss={3} rate={0.8} pos="100% 50%" z0={1.14} z1={1.04} len={SEG.s07.dur} filter="brightness(1.12)" />
      <Tag text="ILLUSTRATION" />
      <CommentPill at={w("s07", "explain") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07 };
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = id === "s01" ? 1 : ease(f, 0, 6);
  return <AbsoluteFill style={{ transform: `scale(${1.06 - 0.06 * k})`, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined }}><Comp /></AbsoluteFill>;
}
// scan line sweeps at each cut
function Scan() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => x.id !== "s01" && f >= x.from && f < x.from + 8);
  if (!s) return null;
  const p = (f - s.from) / 8;
  return <div style={{ position: "absolute", left: 0, top: 1920 * p - 3, width: 1080, height: 6, background: C.cyan, boxShadow: "0 0 26px 8px rgba(79,227,240,0.6)", opacity: 1 - p }} />;
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/whoosh.wav": 18, "sfx/ding.wav": 36, "sfx/beep.wav": 8, "sfx/air.wav": 36 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SEGS.slice(1).map((s) => ({ src: "sfx/whoosh.wav", at: () => s.from - 4, db: -20 })),
  { src: "sfx/beep.wav", at: () => at("s01", "tiny", -2), db: -14 },
  ...[0, 1, 2].map((i) => ({ src: "sfx/pop.wav", at: () => at("s02", "three", -14 + i * 5), db: -15 })),
  { src: "sfx/air.wav", at: () => at("s03", "outer", -2), db: -17 },
  { src: "sfx/beep.wav", at: () => at("s03", "middle", -3), db: -16 },
  { src: "sfx/beep.wav", at: () => at("s04", "hole", -3), db: -14 },
  { src: "sfx/air.wav", at: () => at("s04", "air", -2), db: -18 },
  { src: "sfx/beep.wav", at: () => at("s05", "middle", -3), db: -15 },
  { src: "sfx/beep.wav", at: () => at("s06", "fog", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "explain", -2), db: -13 },
  { src: "sfx/ding.wav", at: () => at("s07", "explain", 6), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.slate }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>)}
      <Hud />
      <Scan />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="planehole" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
