import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "kasir & struk". Footage layar penuh, caption = potongan kertas struk thermal dengan huruf OCR-A,
// tahun = stiker label harga, transisi = sinar laser scanner merah, animasi di atas kertas struk / pasir.
const C = { paper: "#F7F5EF", ink: "#151515", red: "#E8221B", laser: "#FF2B2B", orange: "#F26A1B", sand: "#E2CDA2", sandD: "#B99A68", gray: "#6E6A63", orangeT: "#B4470C", green: "#1F9D55", white: "#FFFFFF", blue: "#2B5FD9" };
const OCR = "OCRA";
const FONTCSS = `@font-face { font-family: "OCRA"; src: url(${staticFile("fonts/ocra.ttf")}); font-weight: 400; font-style: normal; }`;
const SANS = "Segoe UI";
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
function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "contrast(1.05) saturate(1.05)" }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#222" }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.93) brightness(1.06)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number, sx = 540, sy = 960) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, sx - fx * W)), top = Math.min(0, Math.max(1920 - H, sy - fy * H));
  return { left, top, W, H, at: (px: number, py: number) => [left + px * W, top + py * H] as const };
}

// ---------- label ----------
function MiniCode({ h = 22, color = C.ink }: { h?: number; color?: string }) {
  const ws = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1];
  let x = 0;
  return (
    <svg width={34} height={h} viewBox={`0 0 34 ${h}`}>
      {ws.map((b, i) => { const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={b * 1.6} height={h} fill={color} /> : null; x += b * 1.6 + 0.9; return r; })}
    </svg>
  );
}
function Tag({ text, at = 0 }: { text: string; at?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.85);
  const arsip = text.startsWith("ARSIP");
  return (
    <div style={{ position: "absolute", left: 60, top: 352, display: "flex", alignItems: "center", gap: 12, padding: "8px 18px 9px 14px", borderRadius: 6, background: "rgba(247,245,239,0.95)", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -30}px)`, boxShadow: "0 8px 20px rgba(0,0,0,0.3)", borderLeft: `8px solid ${arsip ? C.red : C.blue}` }}>
      <MiniCode />
      <span style={{ fontFamily: OCR, fontSize: 26, letterSpacing: 1, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// chip lokasi/nama: label rak harga
function Chip({ text, at, x = 60, y = 1160, sub }: { text: string; at: number; x?: number; y?: number; sub?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.78);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -40}px)` }}>
      <div style={{ padding: "12px 26px 14px", background: C.paper, borderRadius: 4, borderTop: `10px solid ${C.red}`, boxShadow: "0 14px 30px rgba(0,0,0,0.35)" }}>
        <div style={{ fontFamily: OCR, fontSize: 42, color: C.ink, whiteSpace: "nowrap" }}>{text}</div>
        {sub && <div style={{ fontFamily: OCR, fontSize: 24, color: C.gray, marginTop: 4, whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}

// ---------- stiker label harga (tahun) ----------
const YEARS: { at: () => number; v: string }[] = [
  { at: () => abs("s03", "1948") - 2, v: "1948" },
  { at: () => abs("s10", "1949") - 2, v: "1949" },
  { at: () => abs("s10", "1952") - 2, v: "1952" },
  { at: () => abs("s13", "1972") - 2, v: "1972" },
  { at: () => abs("s15", "1973") - 2, v: "1973" },
  { at: () => abs("s16", "26") - 2, v: "1974" },
];
const ANIM = new Set(["s07", "s08", "s11", "s14", "s18", "s19"]);
function YearSticker() {
  const f = useCurrentFrame();
  const end = SEG.s17.from - 6;
  if (f < YEARS[0].at() || f >= end + 8) return null;
  const seg = SEGS.find((s) => f >= s.from && f < s.from + s.dur);
  let cur = 0;
  YEARS.forEach((c, i) => { if (f >= c.at()) cur = i; });
  const at = YEARS[cur].at(), s = spr(f, at, 0.32, 0.62);
  const hide = seg && ANIM.has(seg.id) ? 0 : 1;
  const o = (1 - ease(f, end, end + 8)) * hide;
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 56, top: 218, opacity: o, transform: `rotate(-4deg) scale(${(1.6 - 0.6 * s) * 0.86})`, transformOrigin: "30% 50%" }}>
      <div style={{ position: "relative", padding: "6px 30px 8px 36px", background: C.white, borderRadius: 10, border: `5px solid ${C.orange}`, boxShadow: "0 10px 22px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "absolute", left: 10, top: "50%", width: 14, height: 14, marginTop: -7, borderRadius: 7, background: "rgba(0,0,0,0.18)" }} />
        <div style={{ fontFamily: OCR, fontSize: 22, color: C.orangeT, letterSpacing: 2 }}>TAHUN</div>
        <div style={{ fontFamily: OCR, fontSize: 64, lineHeight: 1, color: C.ink, letterSpacing: 4 }}>{YEARS[cur].v}</div>
      </div>
    </div>
  );
}

// ---------- caption: potongan struk thermal ----------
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
const ZIG = Array.from({ length: 41 }, (_, i) => `${i * 25},${i % 2 ? 0 : 14}`).join(" ");
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 12));
  if (i < 0) return null;
  const g = ALL[i], t0 = g[0].from - 2;
  const feed = ease(f, t0, t0 + 6);
  return (
    <div style={{ position: "absolute", left: 90, top: 1330, width: 900, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ position: "relative", width: 900, padding: "18px 26px 30px", background: C.paper, boxShadow: "0 16px 34px rgba(0,0,0,0.4)", clipPath: `inset(0 0 ${(1 - feed) * 70}% 0)` }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center" }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "2px 10px 4px", margin: "0 3px", background: now ? C.ink : "transparent" }}>
                <span style={{ fontFamily: OCR, fontSize: 50, lineHeight: 1.2, color: now ? C.paper : f >= x.from ? C.ink : "rgba(21,21,21,0.38)" }}>{x.text.replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
        <svg width={900} height={14} style={{ position: "absolute", left: 0, bottom: -13 }}><polygon points={`0,0 ${ZIG} 1000,0`} fill={C.paper} /></svg>
      </div>
    </div>
  );
}

// ---------- EAN-13 ----------
const LC = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const GC = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const RC = LC.map((c) => [...c].map((b) => (b === "1" ? "0" : "1")).join(""));
const PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
function ean(d12: string) {
  const ds = [...d12].map(Number);
  const sum = ds.reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0);
  const all = [...ds, (10 - (sum % 10)) % 10];
  let m = "101";
  for (let i = 1; i <= 6; i++) m += (PAR[all[0]][i - 1] === "L" ? LC : GC)[all[i]];
  m += "01010";
  for (let i = 7; i <= 12; i++) m += RC[all[i]];
  m += "101";
  return { digits: all.join(""), mods: m };
}
const CODE = ean("899123456789");
// batang (gabungan modul '1' berurutan): x modul, lebar, panjang (guard lebih panjang)
const BARS: { x: number; n: number; guard: boolean }[] = (() => {
  const out: { x: number; n: number; guard: boolean }[] = [];
  const isGuard = (i: number) => i < 3 || (i >= 45 && i < 50) || i >= 92;
  for (let i = 0; i < 95; ) { if (CODE.mods[i] === "1") { let j = i; while (j < 95 && CODE.mods[j] === "1") j++; out.push({ x: i, n: j - i, guard: isGuard(i) }); i = j; } else i++; }
  return out;
})();
function Barcode({ x, y, mw, h, reveal = 1, color = C.ink, digits = true, digitOp = 1, hi }: { x: number; y: number; mw: number; h: number; reveal?: number; color?: string; digits?: boolean; digitOp?: number; hi?: (i: number) => string | undefined }) {
  const W = 95 * mw, dg = CODE.digits;
  const pos = (i: number) => (i === 0 ? -9 * mw : i <= 6 ? 3 + (i - 1) * 7 + 3.5 : 50 + (i - 7) * 7 + 3.5);
  return (
    <svg width={W + 24 * mw} height={h + 60} style={{ position: "absolute", left: x - 12 * mw, top: y, overflow: "visible" }}>
      <g transform={`translate(${12 * mw} 0)`}>
        {BARS.map((b, i) => {
          const t = clamp01(reveal * BARS.length - i);
          if (t <= 0) return null;
          const bh = (b.guard ? h + 22 : h) * t;
          return <rect key={i} x={b.x * mw} y={0} width={b.n * mw} height={bh} fill={color} />;
        })}
        {digits && [...dg].map((d, i) => (
          <text key={i} x={i === 0 ? -6 * mw : pos(i) * mw} y={h + 44} textAnchor="middle" fontFamily={OCR} fontSize={mw * 6.4} fill={hi?.(i) ?? color} opacity={digitOp}>{d}</text>
        ))}
      </g>
    </svg>
  );
}

// ---------- laser scanner ----------
function LaserH({ y, x0 = 0, x1 = 1080, o = 1, thick = 6 }: { y: number; x0?: number; x1?: number; o?: number; thick?: number }) {
  return (
    <div style={{ position: "absolute", left: x0, top: y - 40, width: x1 - x0, height: 80, opacity: o }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: x1 - x0, height: 80, background: "linear-gradient(180deg, rgba(255,43,43,0) 0%, rgba(255,43,43,0.28) 50%, rgba(255,43,43,0) 100%)" }} />
      <div style={{ position: "absolute", left: 0, top: 40 - thick / 2, width: x1 - x0, height: thick, borderRadius: thick, background: "#FF5A4E", boxShadow: "0 0 18px 6px rgba(255,43,43,0.75)" }} />
    </div>
  );
}

// ---------- latar animasi ----------
function Paper({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
      {Array.from({ length: 48 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, top: i * 40, width: 1080, height: 1, background: "rgba(0,0,0,0.035)" }} />)}
      {children}
    </AbsoluteFill>
  );
}
function Sand({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: "linear-gradient(170deg, #EBD9B4 0%, #E0C89C 55%, #D6BC8D 100%)", overflow: "hidden" }}>
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.32, mixBlendMode: "multiply" }} />
      {Array.from({ length: 160 }, (_, i) => { const x = (i * 397) % 1080, y = (i * 733) % 1920, r = 2 + (i % 3); return <div key={i} style={{ position: "absolute", left: x, top: y, width: r, height: r, borderRadius: r, background: i % 2 ? "rgba(120,90,50,0.25)" : "rgba(255,255,255,0.35)" }} />; })}
      {children}
    </AbsoluteFill>
  );
}
function Head({ text, at, color = C.ink, sub }: { text: string; at: number; color?: string; sub?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = ease(f, at, at + 10);
  return (
    <div style={{ position: "absolute", left: 70, top: 210, width: 940, clipPath: `inset(0 ${(1 - s) * 99.5}% 0 0)` }}>
      <div style={{ fontFamily: OCR, fontSize: 64, color, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</div>
      {sub && <div style={{ fontFamily: OCR, fontSize: 30, color: color === C.ink ? C.gray : color, marginTop: 6, whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
}
function Label({ text, at, x, y, color = C.ink, bg = C.paper, size = 40, border }: { text: string; at: number; x: number; y: number; color?: string; bg?: string; size?: number; border?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.75);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * s})`, opacity: clamp01(s * 2), padding: "8px 20px 10px", background: bg, border: border ? `4px solid ${border}` : undefined, boxShadow: "0 8px 18px rgba(0,0,0,0.18)" }}>
      <span style={{ fontFamily: OCR, fontSize: size, color, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Stamp({ text, at, x, y, color = C.red, size = 64, rot = -8 }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${2 - s}) rotate(${rot}deg)`, opacity: clamp01(s * 3), padding: "4px 24px 8px", border: `7px solid ${color}`, borderRadius: 10, background: "rgba(247,245,239,0.9)" }}>
      <span style={{ fontFamily: OCR, fontSize: size, color, letterSpacing: 3, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Check({ at, x, y, ok = true }: { at: number; x: number; y: number; ok?: boolean }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.4, 0.6);
  return (
    <svg width={110} height={110} style={{ position: "absolute", left: x - 55, top: y - 55, transform: `scale(${s})` }}>
      <circle cx={55} cy={55} r={50} fill={ok ? C.green : C.red} />
      {ok ? <path d="M 30 57 L 48 75 L 82 38" stroke={C.white} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M 35 35 L 75 75 M 75 35 L 35 75" stroke={C.white} strokeWidth={12} strokeLinecap="round" />}
    </svg>
  );
}

// ---------- barcode digores di pasir (hook & penutup) ----------
function SandCode({ drawAt, scanAt, digitsAt }: { drawAt: number; scanAt: number; digitsAt: number }) {
  const f = useCurrentFrame();
  const mw = 7.2, x = 540 - (95 * mw) / 2, y = 600, h = 460;
  const rev = ease(f, drawAt, drawAt + 34);
  const sc = f >= scanAt ? (f - scanAt) / 26 : -1;
  const ly = sc >= 0 && sc <= 1 ? y + 40 + (h - 80) * (0.5 - 0.5 * Math.cos(sc * Math.PI * 2)) : -1;
  const dop = clamp01((f - digitsAt) / 8);
  const k = clamp01(rev * BARS.length);
  // ujung jari: mengikuti batang terakhir yang sedang digambar
  const cur = BARS[Math.min(BARS.length - 1, Math.floor(rev * BARS.length))];
  const fy = y + h * clamp01(rev * BARS.length - Math.floor(rev * BARS.length));
  return (
    <AbsoluteFill>
      {/* alur di pasir: sisi terang tipis + isi cokelat sedang (bukan hitam, supaya encoder tidak kehabisan bit) */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.45 }}>
        <Barcode x={x - 2} y={y - 2} mw={mw} h={h} reveal={rev} color="#FFF4DE" digits={false} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.9 }}>
        <Barcode x={x} y={y} mw={mw} h={h} reveal={rev} color="#6A4C2C" digits={false} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: dop }}>
        <Barcode x={x} y={y} mw={mw} h={h} reveal={0} color="#5A3F22" digitOp={0.9} />
      </div>
      {rev > 0 && rev < 1 && k > 0 && (
        <div style={{ position: "absolute", left: x + cur.x * mw + (cur.n * mw) / 2 - 26, top: fy - 26, width: 52, height: 52, borderRadius: 26, background: "radial-gradient(circle, rgba(255,240,215,0.55), rgba(255,240,215,0) 70%)" }} />
      )}
      {ly > 0 && <LaserH y={ly} x0={x - 70} x1={x + 95 * mw + 70} />}
    </AbsoluteFill>
  );
}

// ---------- adegan ----------
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_1929.mp4" ss={1} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s01.dur} filter="brightness(1.14) contrast(0.96) saturate(1.0)" />
      <SandCode drawAt={w("s01", "barcode") - 6} scanAt={w("s01", "pasir") - 4} digitsAt={w("s01", "jari") - 2} />
      <Tag text="ILUSTRASI" at={6} />
    </AbsoluteFill>
  );
}
function S02() {
  const f = useCurrentFrame();
  const at = w("s02", "899") - 3;
  const s = spr(f, at, 0.4, 0.68);
  return (
    <AbsoluteFill>
      <Foot src="mk_6102.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s02.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 820, transform: `translate(-50%, -50%) rotate(-4deg) scale(${1.8 - 0.8 * s})`, opacity: clamp01(s * 3) }}>
          <div style={{ padding: "18px 50px 22px", background: C.white, borderRadius: 16, border: `8px solid ${C.orange}`, boxShadow: "0 24px 50px rgba(0,0,0,0.45)", textAlign: "center" }}>
            <div style={{ fontFamily: OCR, fontSize: 170, lineHeight: 1, color: C.ink, letterSpacing: 10 }}>899</div>
            <div style={{ fontFamily: OCR, fontSize: 40, color: C.orangeT, marginTop: 6 }}>= ?</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4503.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s03.dur} filter="sepia(0.35) saturate(0.85) contrast(1.05)" />
      <Tag text="ILUSTRASI" />
      <Chip text="DREXEL" sub="PHILADELPHIA, AS" at={w("s03", "drexel") - 3} />
    </AbsoluteFill>
  );
}
function S04() {
  const cut = w("s04", "antreannya") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_5407.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} filter="sepia(0.3) saturate(0.85)" /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_20847.mp4" ss={1} pos="50% 50%" z0={1.06} z1={1.14} len={120} filter="sepia(0.3) saturate(0.85)" /></Sequence>
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4560.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s05.dur} filter="sepia(0.35) saturate(0.85) contrast(1.05)" />
      <Tag text="ILUSTRASI" />
      <Chip text="BERNARD SILVER" at={w("s05", "bernard") - 3} y={1000} />
      <Chip text="JOSEPH WOODLAND" at={w("s05", "joseph") - 3} y={1130} />
    </AbsoluteFill>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Foot src="mk_44364.mp4" ss={1} pos="50% 50%" z0={1.02} z1={1.1} len={SEG.s06.dur} />
      <Tag text="ILUSTRASI" />
      <Chip text="FLORIDA" sub="RUMAH KAKEK WOODLAND" at={w("s06", "florida") - 3} />
    </AbsoluteFill>
  );
}
// s07: kode Morse digores di pasir
const MORSE: { t: "d" | "h"; x: number; y: number }[] = (() => {
  const rows = ["d h d d h", "h d h h d d", "d d h d h"];
  const out: { t: "d" | "h"; x: number; y: number }[] = [];
  rows.forEach((r, ri) => { let x = 150; r.split(" ").forEach((t) => { out.push({ t: t as "d" | "h", x, y: 560 + ri * 170 }); x += t === "d" ? 90 : 170; }); });
  return out;
})();
function Groove({ x, y, wd, ht, r }: { x: number; y: number; wd: number; ht: number; r: number }) {
  return (
    <>
      <div style={{ position: "absolute", left: x + 3, top: y + 5, width: wd, height: ht, borderRadius: r, background: "rgba(255,248,230,0.65)" }} />
      <div style={{ position: "absolute", left: x, top: y, width: wd, height: ht, borderRadius: r, background: "linear-gradient(180deg, #8A6B42, #A88656)", boxShadow: "inset 0 6px 8px rgba(60,40,15,0.55)" }} />
    </>
  );
}
function S07() {
  const f = useCurrentFrame();
  const at = w("s07", "morse") - 6;
  return (
    <Sand>
      <Head text="KODE MORSE" at={w("s07", "morse") - 3} color="#5A4126" sub="PELAJARAN PRAMUKA" />
      {MORSE.map((m, i) => {
        const s = ease(f, at + i * 3, at + i * 3 + 8);
        if (s <= 0) return null;
        const wd = m.t === "d" ? 44 : 124;
        return <div key={i} style={{ opacity: s, transform: `scale(${0.6 + 0.4 * s})`, transformOrigin: `${m.x + wd / 2}px ${m.y + 22}px`, position: "absolute", left: 0, top: 0 }}><Groove x={m.x} y={m.y} wd={wd * s} ht={44} r={22} /></div>;
      })}
      <Label text="• TITIK" at={w("s07", "titik") - 3} x={330} y={1150} color="#5A4126" bg="rgba(247,240,225,0.92)" size={46} />
      <Label text="━ GARIS" at={w("s07", "garis") - 3} x={750} y={1150} color="#5A4126" bg="rgba(247,240,225,0.92)" size={46} />
    </Sand>
  );
}
// s08: titik & garis ditarik ke bawah -> batang tipis & tebal
const PULL: ("d" | "h")[] = ["d", "h", "d", "d", "h", "h", "d", "h", "d"];
function S08() {
  const f = useCurrentFrame();
  const drag = ease(f, w("s08", "bawah") - 14, w("s08", "bawah") + 18);
  const thin = w("s08", "tipis") - 3, thick = w("s08", "tebal") - 3;
  let x = 130;
  const items = PULL.map((t) => { const wd = t === "d" ? 34 : 96; const it = { t, x, wd }; x += wd + 38; return it; });
  const off = (1080 - x + 38) / 2 - 130;
  return (
    <Sand>
      <Head text="DITARIK KE BAWAH" at={4} color="#5A4126" />
      {items.map((it, i) => {
        const d = clamp01(drag * 1.4 - i * 0.05);
        const ht = 44 + 520 * d, wd = it.t === "d" ? lerp(44, it.wd, d) : lerp(124, it.wd, d);
        const glow = (it.t === "d" && f >= thin && f < thin + 40) || (it.t === "h" && f >= thick && f < thick + 40);
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0, filter: glow ? "drop-shadow(0 0 10px rgba(232,34,27,0.8))" : undefined }}>
            <Groove x={it.x + off + (it.wd - wd) / 2} y={480} wd={wd} ht={ht} r={Math.min(22, wd / 2)} />
          </div>
        );
      })}
      {drag > 0.1 && drag < 1 && <div style={{ position: "absolute", left: 120, top: 480 + 520 * drag - 30, width: 840, height: 60, background: "radial-gradient(ellipse, rgba(255,240,215,0.5), rgba(255,240,215,0) 70%)" }} />}
      <Label text="TITIK → GARIS TIPIS" at={thin} x={540} y={1150} color={C.white} bg="#5A4126" size={42} />
      <Label text="GARIS → GARIS TEBAL" at={thick} x={540} y={1240} color={C.white} bg={C.red} size={42} />
    </Sand>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_34157.mp4" ss={0} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s09.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
// s10: gambar paten asli (domain publik)
const PAT_AR = 2320 / 3408;
function S10() {
  const f = useCurrentFrame();
  const fig1 = w("s10", "garis") - 10;
  const t = ease(f, fig1 - 20, fig1 + 16);
  const z = lerp(1.25, 1.55, t);
  const fx = lerp(0.5, 0.52, t), fy = lerp(0.12, 0.3, t);
  const g = panGeom(PAT_AR, fx, fy, z, 540, 820);
  const s = spr(f, fig1 + 8, 0.45, 0.75);
  const [bx0, by0] = g.at(0.335, 0.248), [bx1, by1] = g.at(0.575, 0.352);
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <Img src={staticFile("patent1.png")} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter: "contrast(1.1)" }} />
      <AbsoluteFill style={{ background: "rgba(240,232,215,0.18)", mixBlendMode: "multiply" }} />
      {f >= fig1 + 8 && (
        <div style={{ position: "absolute", left: bx0, top: by0, width: bx1 - bx0, height: by1 - by0, border: `8px solid ${C.red}`, borderRadius: 10, opacity: clamp01(s * 2), transform: `scale(${1.15 - 0.15 * s})` }} />
      )}
      <Tag text="ARSIP · PATEN AS 2.612.994" />
    </AbsoluteFill>
  );
}
// s11: versi lingkaran, terbaca dari segala arah
function Rings({ cx, cy, R, smear = 0, blur = 0 }: { cx: number; cy: number; R: number; smear?: number; blur?: number }) {
  const rs = [1, 0.84, 0.7, 0.52, 0.34, 0.16];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, filter: blur ? `blur(${blur}px)` : undefined }}>
      {[0, 1, 2, 3, 4, 5].map((k) => smear > 0 && k > 0 ? (
        <g key={k} opacity={0.22}>
          {rs.map((r, i) => <ellipse key={i} cx={cx} cy={cy + k * smear * 9} rx={R * r} ry={R * r} fill="none" stroke={C.ink} strokeWidth={R * (i % 2 ? 0.07 : 0.1)} />)}
        </g>
      ) : null)}
      {rs.map((r, i) => <circle key={i} cx={cx} cy={cy} r={R * r} fill="none" stroke={C.ink} strokeWidth={R * (i % 2 ? 0.07 : 0.1)} />)}
      <circle cx={cx} cy={cy} r={R * 0.06} fill={C.ink} />
    </svg>
  );
}
function S11() {
  const f = useCurrentFrame();
  const draw = ease(f, 0, 16);
  const scan0 = w("s11", "bentuk") - 4;
  const angs = [0, 60, 120, 30, 150, 90];
  return (
    <Paper>
      <Head text="VERSI LINGKARAN" at={2} sub="SEPERTI PAPAN PANAH" />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: draw, transform: `scale(${0.8 + 0.2 * draw})`, transformOrigin: "540px 760px" }}>
        <Rings cx={540} cy={760} R={330} />
      </div>
      {angs.map((a, i) => {
        const t0 = scan0 + i * 9;
        if (f < t0 || f > t0 + 12) return null;
        const p = (f - t0) / 12;
        return (
          <div key={i} style={{ position: "absolute", left: 540 - 460, top: 760, width: 920, height: 0, transform: `rotate(${a}deg)`, transformOrigin: "460px 0px" }}>
            <div style={{ position: "absolute", left: 0, top: -4, width: 920, height: 8, borderRadius: 4, background: "#FF5A4E", boxShadow: "0 0 18px 6px rgba(255,43,43,0.7)", opacity: Math.sin(p * Math.PI) }} />
          </div>
        );
      })}
      {angs.map((a, i) => <Check key={i} at={scan0 + i * 9 + 8} x={540 + 400 * Math.cos(((a + 90) * Math.PI) / 180) * (i % 2 ? 1 : -1)} y={760 + 400 * Math.sin(((a + 90) * Math.PI) / 180) * (i % 2 ? 1 : -1)} />)}
      <Label text="DARI ARAH MANA SAJA" at={w("s11", "arah") - 3} x={540} y={1230} color={C.white} bg={C.ink} size={44} />
    </Paper>
  );
}
function S12() {
  const cut = w("s12", "patennya") - 3, f = useCurrentFrame();
  const at = w("s12", "lima") - 3, s = spr(f, at, 0.32, 0.62);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_11820.mp4" ss={1} pos="50% 50%" z0={1.06} z1={1.14} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_1142.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={160} filter="saturate(0.7) contrast(1.05)" /></Sequence>
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 800, transform: `translate(-50%, -50%) rotate(-6deg) scale(${1.7 - 0.7 * s})`, opacity: clamp01(s * 3) }}>
          <div style={{ padding: "14px 40px 18px", background: C.white, borderRadius: 14, border: `7px solid ${C.orange}`, boxShadow: "0 20px 44px rgba(0,0,0,0.5)", textAlign: "center" }}>
            <div style={{ fontFamily: OCR, fontSize: 26, color: C.orangeT, letterSpacing: 2 }}>HAK PATEN DIJUAL</div>
            <div style={{ fontFamily: OCR, fontSize: 104, lineHeight: 1.05, color: C.ink }}>$15.000</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S13() {
  return (
    <AbsoluteFill>
      <Foot src="mk_25438.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s13.dur} filter="sepia(0.3) saturate(0.85) contrast(1.04)" />
      <Tag text="ILUSTRASI" />
      <Chip text="CINCINNATI" sub="OHIO, AS" at={w("s13", "cincinnati") - 3} />
    </AbsoluteFill>
  );
}
// s14: tinta meleber -> lingkaran gagal, garis tetap terbaca
function S14() {
  const f = useCurrentFrame();
  const sm = ease(f, w("s14", "meleber") - 4, w("s14", "meleber") + 18);
  const fail = w("s14", "gagal") - 2;
  const lurus = w("s14", "lurus") - 4;
  const panjang = w("s14", "panjang") - 4;
  const sm2 = ease(f, panjang - 6, panjang + 14);
  const roll = f < w("s14", "meleber") + 18 ? -200 + 1500 * ease(f, w("s14", "meleber") - 10, w("s14", "meleber") + 18) : -999;
  const scanA = f >= fail - 12 && f < fail ? Math.sin(((f - fail + 12) / 12) * Math.PI) : 0;
  const scanB = f >= panjang + 10 && f < panjang + 24 ? Math.sin(((f - panjang - 10) / 14) * Math.PI) : 0;
  const mw = 5.4;
  return (
    <Paper>
      <Head text="TINTA MELEBER" at={2} color={C.red} />
      <div style={{ position: "absolute", left: 70, top: 330, fontFamily: OCR, fontSize: 32, color: C.gray }}>A. LINGKARAN</div>
      <Rings cx={320} cy={620} R={200} smear={sm} blur={sm * 2.5} />
      {roll > -999 && <div style={{ position: "absolute", left: 0, top: roll, width: 1080, height: 70, background: "linear-gradient(180deg, rgba(80,80,80,0), rgba(60,60,60,0.35), rgba(80,80,80,0))" }} />}
      {scanA > 0 && <LaserH y={620} x0={90} x1={560} o={scanA} />}
      <Stamp text="GAGAL" at={fail} x={760} y={600} />
      {f >= lurus && (
        <>
          <div style={{ position: "absolute", left: 70, top: 900, fontFamily: OCR, fontSize: 32, color: C.gray, opacity: clamp01((f - lurus) / 6) }}>B. GARIS LURUS</div>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: clamp01((f - lurus) / 6) }}>
            <Barcode x={540 - (95 * mw) / 2} y={970 - sm2 * 10} mw={mw} h={210 + sm2 * 40} digits={false} />
            {sm2 > 0 && <div style={{ position: "absolute", left: 540 - (95 * mw) / 2, top: 960, width: 95 * mw, height: 280, filter: "blur(3px)", opacity: 0.25 * sm2 }}><Barcode x={0} y={0} mw={mw} h={270} digits={false} /></div>}
          </div>
          {scanB > 0 && <LaserH y={1080} x0={200} x1={880} o={scanB} />}
          <Check at={panjang + 22} x={930} y={1080} />
        </>
      )}
    </Paper>
  );
}
function S15() {
  const cut = w("s15", "woodland") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_4705.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} filter="sepia(0.25) saturate(0.9)" /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_45848.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={100} filter="sepia(0.25) saturate(0.9)" /></Sequence>
      <Tag text="ILUSTRASI" />
      <Chip text="DESAIN IBM" sub="JADI STANDAR UPC" at={w("s15", "ibm") - 3} />
    </AbsoluteFill>
  );
}
function S16() {
  return (
    <AbsoluteFill>
      <Foot src="mk_12379.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s16.dur} />
      <Tag text="ILUSTRASI" />
      <Chip text="26 JUNI 1974" sub="TROY, OHIO, AS" at={w("s16", "26") - 3} y={1100} />
    </AbsoluteFill>
  );
}
function S17() {
  const f = useCurrentFrame();
  const at = w("s17", "sepuluh") - 4;
  const n = Math.round(10 * ease(f, at, at + 22));
  const s = spr(f, at, 0.42, 0.75);
  return (
    <AbsoluteFill>
      <Foot src="mk_15914.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s17.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 820, transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * s})`, opacity: clamp01(s * 2), padding: "20px 44px 26px", background: "rgba(10,10,10,0.88)", borderRadius: 14, border: `4px solid ${C.laser}`, textAlign: "center" }}>
          <div style={{ fontFamily: OCR, fontSize: 30, color: "#FF8A80", letterSpacing: 3 }}>DIPERKIRAKAN</div>
          <div style={{ fontFamily: OCR, fontSize: 120, lineHeight: 1.05, color: "#FFFFFF" }}>{n} MILIAR+</div>
          <div style={{ fontFamily: OCR, fontSize: 36, color: "#FF8A80", letterSpacing: 3 }}>SCAN PER HARI</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
// s18-s19: arti angka
const MW = 8.6, BX = 540 - (95 * MW) / 2, BY = 560, BH = 360;
function digitX(i: number) { return i === 0 ? BX - 6 * MW : BX + (i <= 6 ? 3 + (i - 1) * 7 + 3.5 : 50 + (i - 7) * 7 + 3.5) * MW; }
function Bracket({ i0, i1, at, text, color, y = BY + BH + 80, up = false }: { i0: number; i1: number; at: number; text: string; color: string; y?: number; up?: boolean }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = ease(f, at, at + 10);
  const x0 = digitX(i0) - 3.5 * MW + 2, x1 = digitX(i1) + 3.5 * MW - 2;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={up ? `M ${x0} ${y} L ${x0} ${y - 18} L ${x1} ${y - 18} L ${x1} ${y}` : `M ${x0} ${y} L ${x0} ${y + 18} L ${x1} ${y + 18} L ${x1} ${y}`} stroke={color} strokeWidth={6} fill="none" opacity={s} />
      </svg>
      <div style={{ position: "absolute", left: (x0 + x1) / 2, top: up ? y - 60 : y + 54, transform: "translate(-50%, 0)", opacity: s, fontFamily: OCR, fontSize: 30, color, whiteSpace: "nowrap", textAlign: "center" }}>{text}</div>
    </>
  );
}
function BigCode({ hi }: { hi?: (i: number) => string | undefined }) {
  return (
    <>
      <div style={{ position: "absolute", left: BX - 90, top: BY - 50, width: 95 * MW + 180, height: BH + 160, background: C.white, borderRadius: 18, boxShadow: "0 14px 34px rgba(0,0,0,0.12)" }} />
      <Barcode x={BX} y={BY} mw={MW} h={BH} hi={hi} />
    </>
  );
}
function S18() {
  const f = useCurrentFrame();
  const at = w("s18", "899") - 3, gs = w("s18", "gs1") - 3;
  const scan = f >= 4 && f < 22 ? Math.sin(((f - 4) / 18) * Math.PI) : 0;
  return (
    <Paper>
      <Head text="ARTI ANGKANYA" at={2} />
      <BigCode hi={(i) => (f >= at && i < 3 ? C.red : undefined)} />
      {scan > 0 && <LaserH y={BY + BH / 2} x0={BX - 60} x1={BX + 95 * MW + 60} o={scan} />}
      <Bracket i0={0} i1={2} at={at} text="899" color={C.red} y={BY + BH + 80} />
      <Label text="GS1 INDONESIA" at={gs} x={540} y={1180} color={C.white} bg={C.red} size={52} />
    </Paper>
  );
}
function S19() {
  const f = useCurrentFrame();
  const bukan = w("s19", "bukan") - 3, daftar = w("s19", "mendaftar") - 3, neg = w("s19", "negara") - 3;
  return (
    <Paper>
      <Head text="ARTI ANGKANYA" at={-30} />
      <BigCode hi={(i) => (i < 3 ? C.red : undefined)} />
      <Bracket i0={0} i1={2} at={-30} text="899" color={C.red} />
      <div style={{ position: "absolute", left: 540, top: 1170, transform: "translate(-50%, -50%)", fontFamily: OCR, fontSize: 46, color: C.ink, whiteSpace: "nowrap", opacity: clamp01((f - bukan) / 6) }}>
        <span style={{ position: "relative" }}>BUATAN INDONESIA
          {f >= bukan + 6 && <span style={{ position: "absolute", left: -10, top: "52%", height: 7, width: `${104 * ease(f, bukan + 6, bukan + 14)}%`, background: C.red }} />}
        </span>
      </div>
      <Label text="DAFTAR DI SINI" at={daftar} x={300} y={1290} color={C.white} bg={C.red} size={36} />
      <Label text="PABRIK DI NEGARA LAIN" at={neg} x={700} y={1290} color={C.white} bg={C.ink} size={36} />
    </Paper>
  );
}
function S20() {
  const f = useCurrentFrame();
  const at = w("s20", "ujung") - 3, s = spr(f, at, 0.45, 0.78);
  const mw = 6;
  return (
    <AbsoluteFill>
      <Foot src="mk_31969.mp4" ss={0} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s20.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 820, width: 95 * mw + 150, height: 380, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * s})`, opacity: clamp01(s * 2), background: C.paper, borderRadius: 16, boxShadow: "0 24px 50px rgba(0,0,0,0.45)" }}>
          <Barcode x={75} y={40} mw={mw} h={210} hi={(i) => (i === 12 ? C.red : undefined)} />
          <div style={{ position: "absolute", left: 75 + 95 * mw - 3 * mw - 40, top: 236, width: 80, height: 80, borderRadius: 40, border: `6px solid ${C.red}`, opacity: clamp01((f - at - 6) / 6) }} />
          <div style={{ position: "absolute", left: 0, top: 322, width: 95 * mw + 150, textAlign: "center", fontFamily: OCR, fontSize: 30, color: C.red, opacity: clamp01((f - w("s20", "dihitung") + 3) / 6) }}>ANGKA PEMERIKSA</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S21() {
  return (
    <AbsoluteFill>
      <Foot src="mk_44507.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s21.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S22() {
  return (
    <AbsoluteFill>
      <Foot src="mk_49137.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s22.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
// penutup: kembali ke shot hook (loop) + ajakan komentar
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  const pulse = 1 + 0.03 * Math.sin((f - at) * 0.18);
  return (
    <div style={{ position: "absolute", left: 0, top: 1170, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 34px 18px 26px", background: C.ink, borderRadius: 8, border: `5px solid ${C.laser}`, boxShadow: "0 16px 36px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) scale(${(0.8 + 0.2 * s) * pulse})` }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.paper} /><circle cx={16} cy={20} r={3.5} fill={C.ink} /><circle cx={26} cy={20} r={3.5} fill={C.ink} /><circle cx={36} cy={20} r={3.5} fill={C.ink} /></svg>
        <span style={{ fontFamily: OCR, fontSize: 48, letterSpacing: 2, color: C.paper, whiteSpace: "nowrap" }}>TULIS DI KOMENTAR</span>
      </div>
    </div>
  );
}
function S23() {
  return (
    <AbsoluteFill>
      <Foot src="mk_1929.mp4" ss={1} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s23.dur} filter="brightness(1.14) contrast(0.96) saturate(1.0)" />
      <SandCode drawAt={6} scanAt={w("s23", "ide") - 4} digitsAt={30} />
      <Tag text="ILUSTRASI" />
      <CommentPill at={w("s23", "tulis") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s17: S17, s18: S18, s19: S19, s20: S20, s21: S21, s22: S22, s23: S23 };
// transisi laser: adegan baru terbuka dari atas mengikuti sinar laser yang turun
const LASER = ["s03", "s07", "s10", "s13", "s16", "s18", "s21", "s23"];
const LT = 12;
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  if (LASER.includes(id)) {
    const p = ease(f, 0, LT);
    return <AbsoluteFill style={{ clipPath: p < 1 ? `inset(0 0 ${Math.min(99.5, (1 - p) * 100)}% 0)` : undefined }}><Comp /></AbsoluteFill>;
  }
  const k = id === "s01" ? 1 : ease(f, 0, 7);
  return <AbsoluteFill style={{ transform: `scale(${1.05 - 0.05 * k})`, opacity: 0.8 + 0.2 * k }}><Comp /></AbsoluteFill>;
}
function LaserWipe() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => LASER.includes(x.id) && f >= x.from && f < x.from + LT + 2);
  if (!s) return null;
  const p = ease(f, s.from, s.from + LT);
  return <LaserH y={1920 * p} thick={8} o={1 - clamp01((f - s.from - LT) / 2)} />;
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/beep.wav": 7, "sfx/printer.wav": 30, "sfx/register.wav": 42, "sfx/sand.wav": 24, "sfx/wave.wav": 90, "sfx/splat.wav": 18, "sfx/sticker.wav": 11, "sfx/laser.wav": 18, "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/ding.wav": 42 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...LASER.map((d) => ({ src: "sfx/laser.wav", at: () => SEG[d].from - 2, db: -22 })),
  ...LASER.map((d) => ({ src: "sfx/beep.wav", at: () => SEG[d].from + LT - 2, db: -21 })),
  ...YEARS.map((c) => ({ src: "sfx/sticker.wav", at: () => c.at(), db: -15 })),
  { src: "sfx/wave.wav", at: () => 0, db: -22 },
  { src: "sfx/sand.wav", at: () => at("s01", "barcode", -6), db: -15 },
  { src: "sfx/beep.wav", at: () => at("s01", "pasir", 6), db: -13 },
  { src: "sfx/sticker.wav", at: () => at("s02", "899", -3), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s03", "drexel", -3), db: -17 },
  { src: "sfx/printer.wav", at: () => at("s04", "antreannya", -3), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s05", "bernard", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s05", "joseph", -3), db: -17 },
  { src: "sfx/wave.wav", at: () => at("s06", undefined, -6), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s06", "florida", -3), db: -17 },
  ...MORSE.map((_, i) => ({ src: "sfx/tick.wav", at: () => at("s07", "morse", -6 + i * 3), db: -22 })),
  { src: "sfx/pop.wav", at: () => at("s07", "titik", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s07", "garis", -3), db: -16 },
  { src: "sfx/sand.wav", at: () => at("s08", "bawah", -14), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s08", "tipis", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s08", "tebal", -3), db: -16 },
  { src: "sfx/wave.wav", at: () => at("s09", undefined, -4), db: -21 },
  { src: "sfx/pop.wav", at: () => at("s10", "garis", -2), db: -15 },
  ...[0, 1, 2, 3, 4, 5].map((i) => ({ src: "sfx/beep.wav", at: () => at("s11", "bentuk", -4 + i * 9 + 8), db: -22 })),
  { src: "sfx/register.wav", at: () => at("s12", "lima", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s13", "cincinnati", -3), db: -17 },
  { src: "sfx/splat.wav", at: () => at("s14", "meleber", -4), db: -14 },
  { src: "sfx/tick.wav", at: () => at("s14", "gagal", -10), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s14", "gagal", -2), db: -14 },
  { src: "sfx/beep.wav", at: () => at("s14", "panjang", 20), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s15", "ibm", -3), db: -17 },
  { src: "sfx/register.wav", at: () => at("s16", "pertama", -2), db: -16 },
  ...Array.from({ length: 8 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s17", "sepuluh", -4 + i * 3), db: -21 })),
  { src: "sfx/beep.wav", at: () => at("s18", undefined, 6), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s18", "899", -3), db: -15 },
  { src: "sfx/ding.wav", at: () => at("s18", "gs1", -3), db: -19 },
  { src: "sfx/splat.wav", at: () => at("s19", "bukan", 3), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s19", "mendaftar", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s19", "negara", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s20", "ujung", -3), db: -16 },
  { src: "sfx/beep.wav", at: () => at("s21", "bip", -1), db: -12 },
  { src: "sfx/sand.wav", at: () => at("s23", undefined, 6), db: -16 },
  { src: "sfx/beep.wav", at: () => at("s23", "ide", 2), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s23", "tulis", -2), db: -13 },
  { src: "sfx/ding.wav", at: () => at("s23", "komentar", 4), db: -19 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#222" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 && LASER.includes(SEGS[i + 1].id) ? LT + 1 : 0)} name={s.id}><Scene id={s.id} /></Sequence>
      ))}
      <LaserWipe />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <YearSticker />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="barcode" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
