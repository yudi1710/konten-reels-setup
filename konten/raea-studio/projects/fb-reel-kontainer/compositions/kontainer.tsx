import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "pelabuhan & stensil". Footage layar penuh; caption = pelat baja hitam bergaris peringatan dengan huruf stensil,
// tahun = panel kontainer berkarat bertulisan cat semprot, transisi = dinding kontainer diturunkan crane menutup layar lalu diangkat,
// animasi di atas dinding kontainer biru bergelombang.
const C = { rust: "#B9502E", rustD: "#8E3B21", blue: "#2C5F92", blueD: "#1F4670", yellow: "#F2C12E", ink: "#141414", paper: "#EFEBE2", steel: "#6B7780", red: "#C8362B", green: "#2E9B5F", white: "#FFFFFF" };
const STEN = "STEN";
const BAHN = "BAHN";
const FONTCSS = `@font-face { font-family: "STEN"; src: url(${staticFile("fonts/stencil.ttf")}); font-weight: 400; font-style: normal; }
@font-face { font-family: "BAHN"; src: url(${staticFile("fonts/bahn.ttf")}); font-weight: 400; font-style: normal; }`;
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
  for (const x of s.words) if (norm(x.text).startsWith(norm(prefix)) && ++n === occ) return x.from - s.from;
  throw new Error(`kata "${prefix}" tidak ada di ${id}`);
}
const abs = (id: string, prefix: string, occ = 1) => SEG[id].from + w(id, prefix, occ);

// ---------- media ----------
function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "contrast(1.04) saturate(1.05)", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#333" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.93) brightness(1.06)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number, sx = 540, sy = 960) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, sx - fx * W)), top = Math.min(0, Math.max(1920 - H, sy - fy * H));
  return { left, top, W, H, at: (px: number, py: number) => [left + px * W, top + py * H] as const };
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 200, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} />;
}

// ---------- dinding kontainer ----------
function ribs(base: string, dark: string, light: string, p = 54) {
  return `repeating-linear-gradient(90deg, ${base} 0px, ${base} ${p * 0.42}px, ${dark} ${p * 0.5}px, ${light} ${p * 0.62}px, ${base} ${p * 0.75}px, ${base} ${p}px)`;
}
function Corner({ x, y, s = 44 }: { x: number; y: number; s?: number }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: s, height: s, background: "#3A3F44", borderRadius: 4, boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.12)" }}>
      <div style={{ position: "absolute", left: s * 0.22, top: s * 0.32, width: s * 0.56, height: s * 0.36, borderRadius: s * 0.18, background: "#16191C" }} />
    </div>
  );
}
function Wall({ color = "rust", children }: { color?: "rust" | "blue"; children?: React.ReactNode }) {
  const [b, d, l] = color === "rust" ? [C.rust, C.rustD, "#CF6A47"] : [C.blue, C.blueD, "#3E75AA"];
  return (
    <AbsoluteFill style={{ background: ribs(b, d, l), overflow: "hidden" }}>
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.18, mixBlendMode: "multiply" }} />
      {children}
    </AbsoluteFill>
  );
}

// ---------- label ----------
const HAZ = "repeating-linear-gradient(135deg, #F2C12E 0px, #F2C12E 14px, #141414 14px, #141414 28px)";
function Tag({ text, at = 0 }: { text: string; at?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.85);
  const arsip = text.startsWith("ARSIP");
  return (
    <div style={{ position: "absolute", left: 60, top: 356, display: "flex", alignItems: "stretch", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -30}px)`, boxShadow: "0 8px 20px rgba(0,0,0,0.35)" }}>
      <div style={{ width: 18, background: arsip ? C.red : C.blue }} />
      <div style={{ padding: "8px 18px 6px", background: "rgba(239,235,226,0.95)" }}>
        <span style={{ fontFamily: STEN, fontSize: 28, letterSpacing: 2, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
function Plate({ text, sub, at, x = 60, y = 1150 }: { text: string; sub?: string; at: number; x?: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.78);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -50}px)` }}>
      <div style={{ position: "relative", padding: "14px 30px 12px", background: C.blueD, border: "4px solid #4F7FB0", boxShadow: "0 14px 30px rgba(0,0,0,0.4)" }}>
        {[[8, 8], [8, -14], [-14, 8], [-14, -14]].map(([a, b2], i) => <div key={i} style={{ position: "absolute", [a > 0 ? "left" : "right"]: Math.abs(a) - 2, [b2 > 0 ? "top" : "bottom"]: Math.abs(b2) - 2, width: 8, height: 8, borderRadius: 4, background: "#9DB6CF" } as React.CSSProperties} />)}
        <div style={{ fontFamily: STEN, fontSize: 46, color: C.white, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</div>
        {sub && <div style={{ fontFamily: BAHN, fontSize: 28, color: "#C9D8E8", letterSpacing: 2, marginTop: 2, whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}

// ---------- tahun: panel kontainer dicat semprot ----------
const YEARS: { at: () => number; v: string }[] = [
  { at: () => abs("s03", "1937") - 2, v: "1937" },
  { at: () => abs("s08", "1954") - 2, v: "1954" },
  { at: () => abs("s09", "26") - 2, v: "1956" },
  { at: () => abs("s14", "1960-an") - 2, v: "1960-AN" },
];
const ANIM = new Set(["s06", "s10", "s11", "s14", "s15", "s19"]);
function YearPanel() {
  const f = useCurrentFrame();
  const end = SEG.s16.from - 6;
  if (f < YEARS[0].at() || f >= end + 8) return null;
  const seg = SEGS.find((s) => f >= s.from && f < s.from + s.dur);
  let cur = 0;
  YEARS.forEach((c, i) => { if (f >= c.at()) cur = i; });
  const at = YEARS[cur].at();
  const reveal = ease(f, at, at + 10);
  const o = (1 - ease(f, end, end + 8)) * (seg && ANIM.has(seg.id) ? 0 : 1);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 60, top: 222, opacity: o, boxShadow: "0 10px 24px rgba(0,0,0,0.4)" }}>
      <div style={{ position: "relative", padding: "6px 26px 4px 22px", background: ribs(C.rust, C.rustD, "#CF6A47", 26), border: "3px solid #7A321C" }}>
        <div style={{ fontFamily: BAHN, fontSize: 20, color: "#F5E3D6", letterSpacing: 4 }}>TAHUN</div>
        <div style={{ fontFamily: STEN, fontSize: 62, lineHeight: 1, color: C.white, letterSpacing: 4, clipPath: `inset(0 ${(1 - reveal) * 99.5}% 0 0)` }}>{YEARS[cur].v}</div>
      </div>
    </div>
  );
}

// ---------- caption: pelat baja bergaris peringatan ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 4 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 12));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.38, 0.86);
  return (
    <div style={{ position: "absolute", left: 70, top: 1336, width: 940, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ display: "flex", alignItems: "stretch", background: "rgba(20,20,20,0.94)", boxShadow: "0 14px 30px rgba(0,0,0,0.45)", opacity: clamp01(s * 2.2), transform: `translateY(${(1 - s) * 18}px)` }}>
        <div style={{ width: 22, background: HAZ, flexShrink: 0 }} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 880, padding: "12px 18px 10px" }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "4px 10px 0px", margin: "0 2px", background: now ? C.yellow : "transparent" }}>
                <span style={{ fontFamily: STEN, fontSize: 52, lineHeight: 1.15, letterSpacing: 1, color: now ? C.ink : f >= x.from ? C.paper : "rgba(239,235,226,0.42)" }}>{x.text.replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- elemen gambar ----------
function Box({ x, y, wd = 260, ht = 112, color = C.rust, label }: { x: number; y: number; wd?: number; ht?: number; color?: string; label?: string }) {
  const dark = color === C.rust ? C.rustD : C.blueD;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: wd, height: ht, background: ribs(color, dark, color === C.rust ? "#CF6A47" : "#3E75AA", Math.max(12, wd / 14)), border: `3px solid ${dark}`, boxShadow: "0 6px 12px rgba(0,0,0,0.3)" }}>
      {[[0, 0], [wd - 18, 0], [0, ht - 18], [wd - 18, ht - 18]].map(([a, b2], i) => <div key={i} style={{ position: "absolute", left: a - 3, top: b2 - 3, width: 18, height: 18, background: "#3A3F44" }} />)}
      {label && <div style={{ position: "absolute", left: 0, top: ht / 2 - 18, width: wd, textAlign: "center", fontFamily: STEN, fontSize: 30, color: C.white }}>{label}</div>}
    </div>
  );
}
function Truck({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 330, height: 110, transform: flip ? "scaleX(-1)" : undefined }}>
      <div style={{ position: "absolute", left: 0, top: 30, width: 270, height: 16, background: "#2B2F33" }} />
      <div style={{ position: "absolute", left: 262, top: -40, width: 68, height: 86, background: C.paper, borderRadius: "10px 16px 4px 4px", border: "3px solid #2B2F33" }}>
        <div style={{ position: "absolute", left: 26, top: 10, width: 32, height: 26, background: "#9CC3E0", borderRadius: 4 }} />
      </div>
      {[30, 90, 290].map((wx, i) => <div key={i} style={{ position: "absolute", left: wx - 22, top: 40, width: 44, height: 44, borderRadius: 22, background: "#1A1C1E", border: "6px solid #555" }} />)}
    </div>
  );
}
function Head({ text, at, sub, color = C.white }: { text: string; at: number; sub?: string; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = ease(f, at, at + 10);
  return (
    <div style={{ position: "absolute", left: 70, top: 230, width: 940, clipPath: `inset(0 ${(1 - s) * 99.5}% 0 0)` }}>
      <div style={{ fontFamily: STEN, fontSize: 70, color, letterSpacing: 3, whiteSpace: "nowrap", textShadow: "0 3px 0 rgba(0,0,0,0.25)" }}>{text}</div>
      {sub && <div style={{ fontFamily: BAHN, fontSize: 32, color: "#DCE6F0", letterSpacing: 3, marginTop: 4, whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
}
function Label({ text, at, x, y, color = C.ink, bg = C.yellow, size = 40 }: { text: string; at: number; x: number; y: number; color?: string; bg?: string; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.75);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * s})`, opacity: clamp01(s * 2), padding: "8px 20px 4px", background: bg, boxShadow: "0 8px 18px rgba(0,0,0,0.3)" }}>
      <span style={{ fontFamily: STEN, fontSize: size, color, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Stamp({ text, at, x, y, color = C.yellow, size = 72, rot = -7, bg = "rgba(20,20,20,0.85)" }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number; bg?: string }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${2 - s}) rotate(${rot}deg)`, opacity: clamp01(s * 3), padding: "8px 30px 2px", border: `7px solid ${color}`, background: bg }}>
      <span style={{ fontFamily: STEN, fontSize: size, color, letterSpacing: 3, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Check({ at, x, y, ok = true }: { at: number; x: number; y: number; ok?: boolean }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.4, 0.6);
  return (
    <svg width={110} height={110} style={{ position: "absolute", left: x - 55, top: y - 55, transform: `scale(${s})` }}>
      <circle cx={55} cy={55} r={50} fill={ok ? C.green : C.red} stroke={C.white} strokeWidth={5} />
      {ok ? <path d="M 30 57 L 48 75 L 82 38" stroke={C.white} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M 35 35 L 75 75 M 75 35 L 35 75" stroke={C.white} strokeWidth={12} strokeLinecap="round" />}
    </svg>
  );
}

// ---------- adegan ----------
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_49206.mp4" ss={2.5} rate={0.9} pos="55% 50%" z0={1.14} z1={1.04} len={SEG.s01.dur} />
      <Tag text="ILUSTRASI" at={6} />
    </AbsoluteFill>
  );
}
function S02() {
  const f = useCurrentFrame();
  const at = w("s02", "bergelombang") - 4;
  const sweep = ease(f, at, at + 26);
  return (
    <AbsoluteFill>
      <Foot src="mk_26950.mp4" ss={2} pos="45% 80%" z0={1.2} z1={1.3} len={SEG.s02.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs><clipPath id="zz"><rect x={0} y={0} width={1080 * sweep} height={1920} /></clipPath></defs>
          <polyline clipPath="url(#zz)" points={Array.from({ length: 23 }, (_, i) => `${40 + i * 45},${i % 2 ? 900 : 780}`).join(" ")} fill="none" stroke={C.yellow} strokeWidth={14} strokeLinejoin="round" style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.5))" }} />
        </svg>
      )}
      <Stamp text="KENAPA?" at={w("s02", "alasannya") - 2} x={540} y={1060} />
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22776.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s03.dur} filter="sepia(0.55) saturate(0.7) contrast(1.05)" />
      <Tag text="ILUSTRASI" />
      <Plate text="MALCOM McLEAN" sub="SOPIR TRUK" at={w("s03", "malcom") - 3} y={1000} />
      <Plate text="NEW JERSEY" sub="AMERIKA SERIKAT" at={w("s03", "new") - 3} y={1150} />
    </AbsoluteFill>
  );
}
const NARA_AR = 3000 / 2138;
function S04() {
  const cut = w("s04", "karung") - 3;
  return (
    <AbsoluteFill style={{ background: "#555" }}>
      <Sequence from={0} durationInFrames={cut} layout="none"><Pan src="nara1.jpg" ar={NARA_AR} fx={0.22} fx1={0.4} fy={0.45} z0={1.0} z1={1.08} len={cut} filter="brightness(1.22) contrast(0.95)" /></Sequence>
      <Sequence from={cut} layout="none"><Pan src="nara2.jpg" ar={NARA_AR} fx={0.62} fx1={0.5} fy={0.4} z0={1.02} z1={1.1} len={110} filter="brightness(1.1) contrast(0.95)" /></Sequence>
      <Tag text="ARSIP · BURUH PELABUHAN NEW YORK 1937" />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Foot src="mk_49682.mp4" ss={0} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s05.dur} filter="sepia(0.45) saturate(0.8) contrast(1.02)" />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
// s06: kotak dipindah utuh truk -> kapal -> truk
function S06() {
  const f = useCurrentFrame();
  const drive = ease(f, 0, 18);
  const toShip = ease(f, w("s06", "dipindah") - 6, w("s06", "dipindah") + 16);
  const toTruck = ease(f, w("s06", "truk", 2) - 8, w("s06", "truk", 2) + 14);
  const P0 = [60, 868], P1 = [410, 902], P2 = [770, 868];
  const arc = (a: number[], b: number[], t: number) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 300];
  const pos = toTruck > 0 ? arc(P1, P2, toTruck) : arc(P0, P1, toShip);
  const truck1x = lerp(-420, 20, drive);
  const truck2x = lerp(1100, 730, ease(f, w("s06", "lalu") - 10, w("s06", "lalu") + 8));
  const hookX = pos[0] + 130, hookY = pos[1];
  const moving = (toShip > 0 && toShip < 1) || (toTruck > 0 && toTruck < 1);
  return (
    <Wall color="blue">
      <Head text="TANPA DIBONGKAR" at={4} />
      <div style={{ position: "absolute", left: 0, top: 1000, width: 1080, height: 16, background: "rgba(0,0,0,0.25)" }} />
      {/* kapal */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 390 1015 L 690 1015 L 660 1110 L 420 1110 Z" fill="#20262C" stroke="#0E1114" strokeWidth={4} />
        <rect x={640} y={940} width={44} height={75} fill={C.paper} stroke="#20262C" strokeWidth={4} />
        <path d="M 300 1130 Q 380 1115 460 1130 T 620 1130 T 780 1130" stroke="#A9C6E0" strokeWidth={6} fill="none" opacity={0.6} />
      </svg>
      <Truck x={truck1x} y={940} />
      <Truck x={truck2x} y={940} flip />
      {moving && <div style={{ position: "absolute", left: hookX - 3, top: 0, width: 6, height: hookY, background: "#1A1C1E" }} />}
      <Box x={toShip === 0 ? truck1x + 40 : pos[0]} y={toShip === 0 ? 868 : pos[1]} wd={230} />
      <Label text="TRUK" at={10} x={190} y={1190} />
      <Label text="KAPAL" at={w("s06", "kapal") - 3} x={540} y={1190} />
      <Label text="TRUK" at={w("s06", "truk", 2) - 3} x={895} y={1190} />
    </Wall>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Foot src="mk_28787.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s07.dur} filter="sepia(0.35) saturate(0.8)" />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
const PAT_AR = 2320 / 3408;
function S08() {
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Pan src="kpat1.png" ar={PAT_AR} fx={0.5} fy={0.12} fx1={0.6} fy1={0.42} z0={1.25} z1={1.6} len={SEG.s08.dur} filter="contrast(1.1)" />
      <AbsoluteFill style={{ background: "rgba(235,225,205,0.2)", mixBlendMode: "multiply" }} />
      <Tag text="ARSIP · PATEN AS 2.853.968" />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_35454.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s09.dur} filter="sepia(0.4) saturate(0.8) contrast(1.04)" />
      <Tag text="ILUSTRASI" />
      <Plate text="IDEAL X" sub="BEKAS KAPAL TANKER" at={w("s09", "ideal") - 3} y={980} />
      <Plate text="NEWARK → HOUSTON" sub="26 APRIL 1956" at={w("s09", "newark") - 3} y={1150} />
    </AbsoluteFill>
  );
}
// s10: 58 peti kemas di geladak
function S10() {
  const f = useCurrentFrame();
  const t0 = w("s10", "58") - 6;
  const n = Math.min(58, Math.max(0, Math.floor((f - t0) * 1.6)));
  const trucks = w("s10", "58", 2) - 3;
  return (
    <Wall color="blue">
      <Head text="DI ATAS GELADAK" at={4} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 60 820 L 1020 820 L 960 960 L 120 960 Z" fill="#20262C" stroke="#0E1114" strokeWidth={4} />
        <rect x={890} y={690} width={80} height={130} fill={C.paper} stroke="#20262C" strokeWidth={4} />
      </svg>
      {Array.from({ length: n }, (_, i) => {
        const col = i % 29, row = Math.floor(i / 29);
        const d = clamp01((f - t0 - i / 1.6) / 4);
        return <div key={i} style={{ position: "absolute", left: 100 + col * 27, top: 780 - row * 40 - (1 - d) * 60, width: 24, height: 38, background: i % 3 === 0 ? C.rust : i % 3 === 1 ? "#D9A23A" : "#5E8F5A", border: "2px solid rgba(0,0,0,0.35)" }} />;
      })}
      <div style={{ position: "absolute", left: 0, top: 470, width: 1080, textAlign: "center", fontFamily: STEN, fontSize: 200, color: C.yellow, lineHeight: 1, textShadow: "0 6px 0 rgba(0,0,0,0.3)" }}>{n}</div>
      <div style={{ position: "absolute", left: 0, top: 660, width: 1080, textAlign: "center", fontFamily: STEN, fontSize: 44, color: C.white, letterSpacing: 4 }}>PETI KEMAS</div>
      {f >= trucks && Array.from({ length: 58 }, (_, i) => {
        const d = clamp01((f - trucks - i * 0.45) / 5);
        if (d <= 0) return null;
        const col = i % 10, row = Math.floor(i / 10);
        return <div key={i} style={{ position: "absolute", left: 105 + col * 88, top: 1010 + row * 46, opacity: d, transform: `translateY(${(1 - d) * 16}px)` }}><svg width={70} height={36}><rect x={0} y={6} width={48} height={20} fill={C.rust} /><rect x={50} y={0} width={18} height={26} rx={3} fill={C.paper} /><circle cx={12} cy={30} r={5} fill="#111" /><circle cx={56} cy={30} r={5} fill="#111" /></svg></div>;
      })}
      <Label text="58 TRUK MENUNGGU DI HOUSTON" at={trucks + 10} x={540} y={1300} size={38} bg={C.paper} />
    </Wall>
  );
}
// s11: ongkos muat per ton
function S11() {
  const f = useCurrentFrame();
  const a = w("s11", "5,86") - 4, b = w("s11", "16") - 4;
  const ha = 520 * ease(f, a, a + 16), hb = 520 * (0.16 / 5.86) * ease(f, b, b + 10);
  return (
    <Wall color="blue">
      <Head text="ONGKOS MUAT" at={4} sub="PER TON MUATAN" />
      <div style={{ position: "absolute", left: 120, top: 1160, width: 840, height: 6, background: C.white }} />
      <div style={{ position: "absolute", left: 190, top: 1160 - ha, width: 260, height: ha, background: ribs(C.rust, C.rustD, "#CF6A47", 30) }} />
      <div style={{ position: "absolute", left: 630, top: 1160 - hb, width: 260, height: Math.max(hb, f >= b ? 6 : 0), background: C.yellow }} />
      {f >= a && <div style={{ position: "absolute", left: 140, top: 1160 - ha - 100, width: 360, textAlign: "center", fontFamily: STEN, fontSize: 76, color: C.white, opacity: clamp01((f - a) / 8) }}>$5,86</div>}
      {f >= b && <div style={{ position: "absolute", left: 580, top: 1160 - hb - 100, width: 360, textAlign: "center", fontFamily: STEN, fontSize: 76, color: C.yellow, opacity: clamp01((f - b) / 8) }}>$0,16</div>}
      <div style={{ position: "absolute", left: 140, top: 1180, width: 360, textAlign: "center", fontFamily: STEN, fontSize: 36, color: C.white }}>DENGAN TANGAN</div>
      {f >= b - 4 && <div style={{ position: "absolute", left: 580, top: 1180, width: 360, textAlign: "center", fontFamily: STEN, fontSize: 36, color: C.yellow }}>PETI KEMAS</div>}
    </Wall>
  );
}
function S12() {
  const f = useCurrentFrame();
  const at = w("s12", "tiga") - 4, s = spr(f, at, 0.35, 0.65);
  return (
    <AbsoluteFill>
      <Foot src="mk_31019.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s12.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 840, transform: `translate(-50%, -50%) rotate(-5deg) scale(${1.8 - 0.8 * s})`, opacity: clamp01(s * 3), textAlign: "center", padding: "16px 50px 8px", background: "rgba(20,20,20,0.88)", border: `8px solid ${C.yellow}` }}>
          <div style={{ fontFamily: STEN, fontSize: 190, lineHeight: 1, color: C.yellow }}>±36×</div>
          <div style={{ fontFamily: STEN, fontSize: 54, color: C.white, letterSpacing: 3 }}>LEBIH MURAH</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S13() {
  return (
    <AbsoluteFill>
      <Foot src="mk_30467.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s13.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
// s14: ukuran baku 20 & 40 kaki
function Dim({ x0, x1, y, text, at }: { x0: number; x1: number; y: number; text: string; at: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = ease(f, at, at + 12), mid = (x0 + x1) / 2, hw = ((x1 - x0) / 2) * s;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={mid - hw} y1={y} x2={mid + hw} y2={y} stroke={C.yellow} strokeWidth={5} />
        <path d={`M ${mid - hw} ${y - 14} L ${mid - hw} ${y + 14} M ${mid + hw} ${y - 14} L ${mid + hw} ${y + 14}`} stroke={C.yellow} strokeWidth={5} />
      </svg>
      <div style={{ position: "absolute", left: mid - 200, top: y + 18, width: 400, textAlign: "center", fontFamily: STEN, fontSize: 40, color: C.yellow, opacity: s }}>{text}</div>
    </>
  );
}
function S14() {
  const f = useCurrentFrame();
  const a20 = w("s14", "dibakukan") - 4, a40 = w("s14", "empat") - 4, d20 = w("s14", "dua") - 4;
  const s1 = spr(f, a20, 0.45, 0.8), s2 = spr(f, a40, 0.45, 0.8);
  return (
    <Wall color="blue">
      <Head text="UKURAN BAKU" at={4} sub="STANDAR INTERNASIONAL" />
      {f >= a20 - 1 && <div style={{ opacity: clamp01(s1 * 2), transform: `translateY(${(1 - s1) * -60}px)` }}><Box x={150} y={560} wd={390} ht={200} label="20 KAKI" /></div>}
      <Dim x0={150} x1={540} y={790} text="± 6 METER" at={d20} />
      {f >= a40 - 1 && <div style={{ opacity: clamp01(s2 * 2), transform: `translateY(${(1 - s2) * -60}px)` }}><Box x={150} y={920} wd={780} ht={200} label="40 KAKI" /></div>}
      <Dim x0={150} x1={930} y={1150} text="± 12 METER" at={a40 + 6} />
    </Wall>
  );
}
// s15: lubang sudut + kunci putar (twistlock)
function S15() {
  const f = useCurrentFrame();
  const sudut = w("s15", "sudutnya") - 4;
  const crane = w("s15", "crane") - 4, kunci = w("s15", "mengunci") - 4;
  const down = ease(f, crane, crane + 16);
  const rot = ease(f, kunci, kunci + 10) * 90;
  const s0 = spr(f, sudut, 0.5, 0.8);
  return (
    <Wall color="blue">
      <Head text="LUBANG SUDUT" at={4} sub="SAMA DI SELURUH DUNIA" />
      {/* sudut kontainer diperbesar */}
      <div style={{ position: "absolute", left: 140, top: 760, width: 800, height: 520, background: ribs(C.rust, C.rustD, "#CF6A47", 60), border: `5px solid ${C.rustD}`, opacity: clamp01(s0 * 2), transform: `scale(${0.9 + 0.1 * s0})` }} />
      <div style={{ position: "absolute", left: 380, top: 700, width: 320, height: 200, background: "#3A3F44", border: "5px solid #23272A", opacity: clamp01(s0 * 2), boxShadow: "inset 0 0 0 4px rgba(255,255,255,0.1)" }}>
        <div style={{ position: "absolute", left: 80, top: 58, width: 160, height: 84, borderRadius: 42, background: "#121416", boxShadow: f >= sudut + 6 && f < crane ? `0 0 0 ${6 + 4 * Math.sin(f * 0.4)}px ${C.yellow}` : undefined }} />
      </div>
      {/* kunci putar dari spreader crane */}
      {f >= crane - 2 && (
        <>
          <div style={{ position: "absolute", left: 300, top: -40 + 580 * down, width: 480, height: 90, background: "#E2B12A", border: "5px solid #9C7A16" }} />
          <div style={{ position: "absolute", left: 530, top: 40 + 580 * down, width: 20, height: 120, background: "#555" }} />
          <div style={{ position: "absolute", left: 470, top: 150 + 580 * down, width: 140, height: 60, borderRadius: 30, background: "#C9CED2", border: "4px solid #6E767C", transform: `rotate(${rot}deg)` }} />
        </>
      )}
      <Stamp text="TERKUNCI" at={kunci + 10} x={540} y={1360 - 160} color={C.yellow} size={60} />
      <Label text="CORNER CASTING" at={sudut + 4} x={540} y={1200} color={C.ink} bg={C.paper} size={34} />
    </Wall>
  );
}
function S16() {
  const cut = w("s16", "truk") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_31024.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_28787.mp4" ss={6} pos="50% 50%" z0={1.04} z1={1.1} len={90} /></Sequence>
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S17() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4012.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s17.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S18() {
  return (
    <AbsoluteFill>
      <Foot src="mk_36309.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s18.dur} />
      <Tag text="ILUSTRASI" />
      <Plate text="PULUHAN JUTA" sub="PETI KEMAS DI DUNIA (PERKIRAAN)" at={w("s18", "puluhan") - 3} y={1120} />
    </AbsoluteFill>
  );
}
// s19: lembaran datar vs bergelombang
function S19() {
  const f = useCurrentFrame();
  const load = w("s19", "lembaran") - 2;
  const fall = ease(f, load, load + 12);
  const sag = ease(f, load + 10, load + 24);
  const kaku = w("s19", "kaku") - 4, datar = w("s19", "datar") - 4;
  const zig = Array.from({ length: 13 }, (_, i) => `${590 + i * 32},${i % 2 ? 1060 : 1020}`).join(" ");
  return (
    <Wall color="blue">
      <Head text="KENAPA BERGELOMBANG?" at={4} />
      {/* datar */}
      <div style={{ position: "absolute", left: 90, top: 470, width: 400, fontFamily: STEN, fontSize: 40, color: C.white, textAlign: "center" }}>DATAR</div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x={100} y={1040} width={30} height={200} fill="#20262C" />
        <rect x={450} y={1040} width={30} height={200} fill="#20262C" />
        <path d={`M 100 1040 Q 290 ${1040 + 140 * sag} 480 1040`} stroke={C.paper} strokeWidth={14} fill="none" />
        <rect x={610} y={1040} width={30} height={200} fill="#20262C" />
        <rect x={960} y={1040} width={30} height={200} fill="#20262C" />
        <polyline points={zig} stroke={C.yellow} strokeWidth={10} fill="none" strokeLinejoin="round" />
      </svg>
      <div style={{ position: "absolute", left: 590, top: 470, width: 400, fontFamily: STEN, fontSize: 40, color: C.yellow, textAlign: "center" }}>BERGELOMBANG</div>
      {/* beban */}
      {f >= load - 1 && [[230, 1040 + 70 * sag], [730, 1020]].map(([x, y], i) => (
        <div key={i} style={{ position: "absolute", left: x, top: lerp(560, y - 130, fall), width: 120, height: 130, background: "#3A3F44", border: "4px solid #23272A", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontFamily: STEN, fontSize: 40, color: C.white }}>BEBAN</span></div>
      ))}
      <Check at={datar} x={290} y={1330} ok={false} />
      <Check at={kaku} x={790} y={1330} />
      <Label text="LEBIH KAKU" at={kaku + 6} x={790} y={1430} size={36} />
    </Wall>
  );
}
function S20() {
  return (
    <AbsoluteFill>
      <Foot src="mk_31024.mp4" ss={3} pos="40% 50%" z0={1.06} z1={1.14} len={SEG.s20.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S21() {
  return (
    <AbsoluteFill>
      <Foot src="mk_25274.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s21.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S22() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22776.mp4" ss={2} pos="60% 50%" z0={1.06} z1={1.12} len={SEG.s22.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  const pulse = 1 + 0.03 * Math.sin((f - at) * 0.18);
  return (
    <div style={{ position: "absolute", left: 0, top: 1170, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "stretch", boxShadow: "0 16px 36px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) scale(${(0.8 + 0.2 * s) * pulse})` }}>
        <div style={{ width: 24, background: HAZ }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 34px 10px 24px", background: C.yellow }}>
          <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.ink} /><circle cx={16} cy={20} r={3.5} fill={C.yellow} /><circle cx={26} cy={20} r={3.5} fill={C.yellow} /><circle cx={36} cy={20} r={3.5} fill={C.yellow} /></svg>
          <span style={{ fontFamily: STEN, fontSize: 52, letterSpacing: 2, color: C.ink, whiteSpace: "nowrap" }}>TULIS DI KOMENTAR</span>
        </div>
      </div>
    </div>
  );
}
function S23() {
  return (
    <AbsoluteFill>
      <Foot src="mk_49206.mp4" ss={2.5} rate={0.62} pos="55% 50%" z0={1.14} z1={1.04} len={SEG.s23.dur} />
      <Tag text="ILUSTRASI" />
      <CommentPill at={w("s23", "tulis") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s17: S17, s18: S18, s19: S19, s20: S20, s21: S21, s22: S22, s23: S23 };
// transisi: dinding kontainer diturunkan crane menutup layar, lalu diangkat
const DROP = ["s03", "s06", "s09", "s13", "s16", "s19", "s21", "s23"];
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = id === "s01" || DROP.includes(id) ? 1 : ease(f, 0, 7);
  return <AbsoluteFill style={{ transform: `scale(${1.05 - 0.05 * k})`, opacity: 0.8 + 0.2 * k }}><Comp /></AbsoluteFill>;
}
function DropWall() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => DROP.includes(x.id) && f >= x.from - 9 && f < x.from + 16);
  if (!s) return null;
  const dn = f < s.from ? 1 - Math.pow(1 - clamp01((f - s.from + 9) / 9), 2) : 1;
  const bounce = f >= s.from && f < s.from + 5 ? Math.sin(((f - s.from) / 5) * Math.PI) * 18 : 0;
  const up = ease(f, s.from + 4, s.from + 15);
  const y = -1920 + 1920 * dn - 1920 * up + bounce;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, height: 1920, boxShadow: "0 30px 60px rgba(0,0,0,0.55)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: ribs(C.rust, C.rustD, "#CF6A47", 72) }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 60, background: "#7A321C" }} />
      <div style={{ position: "absolute", left: 0, top: 1860, width: 1080, height: 60, background: "#7A321C" }} />
      <Corner x={10} y={8} /><Corner x={1026} y={8} /><Corner x={10} y={1868} /><Corner x={1026} y={1868} />
      {[240, 840].map((x) => <div key={x} style={{ position: "absolute", left: x - 3, top: -1000, width: 6, height: 1010, background: "#1A1C1E" }} />)}
    </div>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/thud.wav": 36, "sfx/clank.wav": 27, "sfx/chain.wav": 30, "sfx/horn.wav": 78, "sfx/backup.wav": 39, "sfx/hydraulic.wav": 36, "sfx/lock.wav": 12, "sfx/stamp.wav": 12, "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/whoosh.wav": 21, "sfx/creak.wav": 42 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...DROP.map((d) => ({ src: "sfx/chain.wav", at: () => SEG[d].from - 12, db: -22 })),
  ...DROP.map((d) => ({ src: "sfx/thud.wav", at: () => SEG[d].from - 1, db: -15 })),
  ...DROP.map((d) => ({ src: "sfx/hydraulic.wav", at: () => SEG[d].from + 4, db: -24 })),
  ...YEARS.map((c) => ({ src: "sfx/stamp.wav", at: () => c.at(), db: -16 })),
  { src: "sfx/horn.wav", at: () => 4, db: -20 },
  { src: "sfx/clank.wav", at: () => 30, db: -18 },
  { src: "sfx/whoosh.wav", at: () => at("s02", "bergelombang", -6), db: -18 },
  { src: "sfx/stamp.wav", at: () => at("s02", "alasannya", -2), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s03", "malcom", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s03", "new", -3), db: -17 },
  { src: "sfx/creak.wav", at: () => at("s04", "buruh", -4), db: -18 },
  { src: "sfx/clank.wav", at: () => at("s04", "karung", -2), db: -18 },
  { src: "sfx/backup.wav", at: () => at("s06", undefined, 2), db: -21 },
  { src: "sfx/hydraulic.wav", at: () => at("s06", "dipindah", -6), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s06", "dipindah", 16), db: -16 },
  { src: "sfx/hydraulic.wav", at: () => at("s06", "truk", -8, 2), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s06", "truk", 14, 2), db: -16 },
  { src: "sfx/horn.wav", at: () => at("s09", "ideal", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s09", "newark", -3), db: -17 },
  ...Array.from({ length: 12 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s10", "58", -6 + i * 3), db: -20 })),
  { src: "sfx/backup.wav", at: () => at("s10", "58", -3, 2), db: -21 },
  { src: "sfx/clank.wav", at: () => at("s11", "5,86", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s11", "16", -4), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s12", "tiga", -4), db: -12 },
  { src: "sfx/thud.wav", at: () => at("s14", "dibakukan", -2), db: -18 },
  { src: "sfx/thud.wav", at: () => at("s14", "empat", -2), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s15", "sudutnya", -4), db: -16 },
  { src: "sfx/hydraulic.wav", at: () => at("s15", "crane", -4), db: -16 },
  { src: "sfx/lock.wav", at: () => at("s15", "mengunci", -4), db: -11 },
  { src: "sfx/stamp.wav", at: () => at("s15", "mengunci", 10), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s18", "puluhan", -3), db: -16 },
  { src: "sfx/clank.wav", at: () => at("s19", "lembaran", 10), db: -16 },
  { src: "sfx/creak.wav", at: () => at("s19", "lembaran", 10), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s19", "datar", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s19", "kaku", -4), db: -14 },
  { src: "sfx/horn.wav", at: () => at("s21", "kotak", -4), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s23", "tulis", -2), db: -13 },
  { src: "sfx/clank.wav", at: () => at("s23", "komentar", 4), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#333" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>
      ))}
      <DropWall />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <YearPanel />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="kontainer" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
