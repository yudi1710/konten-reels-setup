import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "diner retro & pop art". Footage layar penuh; caption = balon kata komik bergaris tebal (Cooper Black),
// tahun = ledakan bintang kuning, transisi = cipratan saus merah menutup layar lalu menetes turun,
// animasi bergaris hitam tebal di atas latar titik halftone.
const C = { red: "#D7261E", redD: "#A51C16", mustard: "#F5B800", cream: "#FFF4DC", ink: "#1B1B1B", teal: "#2BA6A0", tealD: "#14524F", white: "#FFFFFF", brown: "#5A3418", green: "#3C8D3A" };
const COOP = "COOP";
const GILL = "GILL";
const FONTCSS = `@font-face { font-family: "COOP"; src: url(${staticFile("fonts/cooper.ttf")}); font-weight: 400; }
@font-face { font-family: "GILL"; src: url(${staticFile("fonts/gillub.ttf")}); font-weight: 400; }`;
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
  throw new Error(`kata "${prefix}" tidak ada di ${id}`);
}
const abs = (id: string, prefix: string, occ = 1) => SEG[id].from + w(id, prefix, occ);

// ---------- media ----------
function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "contrast(1.04) saturate(1.08)", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#4A2A20" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.93) brightness(1.06)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number, sx = 540, sy = 960) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, sx - fx * W)), top = Math.min(0, Math.max(1920 - H, sy - fy * H));
  return { left, top, W, H };
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 200, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <AbsoluteFill style={{ overflow: "hidden", background: "#4A2A20" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}

// ---------- label ----------
function Tag({ text, at = 0 }: { text: string; at?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.85);
  const arsip = text.startsWith("ARSIP");
  return (
    <div style={{ position: "absolute", left: 60, top: 396, padding: "8px 18px 6px", borderRadius: 8, background: C.cream, border: `4px solid ${C.ink}`, boxShadow: `5px 5px 0 ${arsip ? C.red : C.teal}`, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -30}px) rotate(-2deg)` }}>
      <span style={{ fontFamily: COOP, fontSize: 28, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Sign({ text, sub, at, x = 60, y = 1150 }: { text: string; sub?: string; at: number; x?: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.62);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(s * 2), transform: `scale(${0.6 + 0.4 * s}) rotate(${(1 - s) * -8 - 2}deg)`, transformOrigin: "0% 50%" }}>
      <div style={{ padding: "12px 30px 10px", borderRadius: 18, background: C.tealD, border: `5px solid ${C.ink}`, boxShadow: `7px 7px 0 ${C.ink}` }}>
        <div style={{ fontFamily: COOP, fontSize: 50, color: C.cream, whiteSpace: "nowrap" }}>{text}</div>
        {sub && <div style={{ fontFamily: GILL, fontSize: 24, color: C.white, letterSpacing: 1, marginTop: 2, whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}
function burst(cx: number, cy: number, r1: number, r2: number, n = 14, rot = 0) {
  return Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 + rot, r = i % 2 ? r2 : r1; return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`; }).join(" ");
}

// ---------- tahun: ledakan bintang ----------
const YEARS: { at: () => number; v: string }[] = [
  { at: () => abs("s07", "1600-an") - 2, v: "1600-AN" },
  { at: () => abs("s09", "1812") - 2, v: "1812" },
  { at: () => abs("s11", "1800-an") - 2, v: "1850-AN" },
  { at: () => abs("s12", "1876") - 2, v: "1876" },
  { at: () => abs("s14", "1906") - 2, v: "1906" },
];
const ANIM = new Set(["s05", "s06", "s08", "s10", "s13"]);
function YearBurst() {
  const f = useCurrentFrame();
  const end = SEG.s15.from - 6;
  if (f < YEARS[0].at() || f >= end + 8) return null;
  const seg = SEGS.find((s) => f >= s.from && f < s.from + s.dur);
  let cur = 0;
  YEARS.forEach((c, i) => { if (f >= c.at()) cur = i; });
  const s = spr(f, YEARS[cur].at(), 0.35, 0.55);
  const o = (1 - ease(f, end, end + 8)) * (seg && ANIM.has(seg.id) ? 0 : 1);
  if (o <= 0) return null;
  const v = YEARS[cur].v;
  return (
    <div style={{ position: "absolute", left: 84, top: 244, width: 280, height: 130, opacity: o, transform: `scale(${0.5 + 0.5 * Math.min(s, 1)}) rotate(${-6 + 2 * Math.sin(f * 0.08)}deg)`, transformOrigin: "50% 60%" }}>
      <svg width={280} height={130} style={{ position: "absolute", left: 0, top: 0 }}><polygon points={burst(140, 65, 136, 98, 18)} fill={C.mustard} stroke={C.ink} strokeWidth={5} /></svg>
      <div style={{ position: "absolute", left: 0, top: 0, width: 280, height: 130, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: GILL, fontSize: v.length > 4 ? 30 : 42, color: C.ink, letterSpacing: 1 }}>{v}</div>
    </div>
  );
}

// ---------- caption: balon kata komik ----------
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
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.34, 0.7);
  return (
    <div style={{ position: "absolute", left: 70, top: 1330, width: 940, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "14px 26px 16px", borderRadius: 40, background: C.white, border: `5px solid ${C.ink}`, boxShadow: `6px 6px 0 ${C.ink}`, opacity: clamp01(s * 2.2), transform: `scale(${0.85 + 0.15 * s})` }}>
        <svg width={60} height={40} style={{ position: "absolute", left: 120, top: -36 }}><path d="M 6 38 L 30 2 L 46 38" fill={C.white} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" /><rect x={2} y={33} width={56} height={10} fill={C.white} /></svg>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          return (
            <div key={j} style={{ padding: "2px 10px 6px", margin: "0 2px", borderRadius: 12, background: now ? C.red : "transparent" }}>
              <span style={{ fontFamily: COOP, fontSize: 52, lineHeight: 1.15, color: now ? C.white : f >= x.from ? C.ink : "rgba(27,27,27,0.36)" }}>{x.text.replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- latar animasi: halftone ----------
function Dots({ children, color = C.cream, dot = "rgba(215,38,30,0.16)" }: { children?: React.ReactNode; color?: string; dot?: string }) {
  return (
    <AbsoluteFill style={{ background: color, overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${dot} 7px, transparent 8px)`, backgroundSize: "36px 36px" }} />
      {children}
    </AbsoluteFill>
  );
}
function Head({ text, at, sub }: { text: string; at: number; sub?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.6);
  return (
    <div style={{ position: "absolute", left: 0, top: 220, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s}) rotate(-2deg)` }}>
      <div style={{ padding: "8px 34px 12px", background: C.red, border: `5px solid ${C.ink}`, boxShadow: `7px 7px 0 ${C.ink}`, borderRadius: 14 }}>
        <span style={{ fontFamily: COOP, fontSize: 64, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
      </div>
      {sub && <div style={{ fontFamily: GILL, fontSize: 28, color: C.ink, marginTop: 14, whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
}
function Pop({ children, at, x, y, rot = 0 }: { children: React.ReactNode; at: number; x: number; y: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.38, 0.55);
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s}) rotate(${rot}deg)`, opacity: clamp01(s * 3) }}>{children}</div>;
}
function Bubble({ text, color = C.white, size = 48, ink = C.ink }: { text: string; color?: string; size?: number; ink?: string }) {
  return (
    <div style={{ padding: "12px 28px 14px", borderRadius: 28, background: color, border: `5px solid ${C.ink}`, boxShadow: `6px 6px 0 ${C.ink}` }}>
      <span style={{ fontFamily: COOP, fontSize: size, color: ink, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Stamp({ text, at, x, y, color = C.red, size = 64, rot = -8 }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${2 - s}) rotate(${rot}deg)`, opacity: clamp01(s * 3), padding: "6px 28px 10px", border: `7px solid ${color}`, borderRadius: 12, background: "rgba(255,244,220,0.92)" }}>
      <span style={{ fontFamily: GILL, fontSize: size, color, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}

// ---------- adegan ----------
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_3539.mp4" ss={0} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s01.dur} />
      <Tag text="ILUSTRASI" at={6} />
      <Pop at={w("s01", "kecap") - 2} x={540} y={820} rot={-5}><Bubble text="KECAP?!" size={110} color={C.mustard} ink={C.red} /></Pop>
    </AbsoluteFill>
  );
}
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_9457.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s02.dur} />
      <Tag text="ILUSTRASI" />
      <Stamp text="TANPA TOMAT" at={w("s02", "tidak") - 2} x={540} y={860} size={78} />
    </AbsoluteFill>
  );
}
const AMOY_AR = 1920 / 1121;
function S03() {
  return (
    <AbsoluteFill>
      <Pan src="amoy.jpg" ar={AMOY_AR} fx={0.62} fx1={0.45} fy={0.6} z0={1.0} z1={1.06} len={SEG.s03.dur} filter="contrast(1.03)" />
      <Tag text="ARSIP · PELABUHAN AMOY (XIAMEN)" />
      <Sign text="Pesisir Selatan Cina" sub="DAERAH HOKKIEN" at={w("s03", "pesisir") - 3} />
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Foot src="mk_32313.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s04.dur} />
      <Tag text="ILUSTRASI" />
      <Pop at={w("s04", "ke-ciap") - 2} x={540} y={860} rot={-4}><Bubble text="“ke-ciap”" size={96} color={C.mustard} /></Pop>
      {f >= w("s04", "ke-ciap") + 4 && <Pop at={w("s04", "ke-ciap") + 6} x={540} y={990}><div style={{ fontFamily: GILL, fontSize: 30, color: C.cream, background: C.ink, padding: "6px 18px" }}>AIR ASINAN IKAN / KERANG</div></Pop>}
    </AbsoluteFill>
  );
}
// s05: perjalanan kata
function S05() {
  const f = useCurrentFrame();
  const a = 4, b = w("s05", "kicap") - 4, c = w("s05", "inggris") - 4;
  const l1 = ease(f, b - 14, b), l2 = ease(f, c - 14, c);
  const P = [[540, 560], [540, 860], [540, 1160]];
  return (
    <Dots>
      <Head text="Perjalanan Kata" at={2} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={540} y1={620} x2={540} y2={620 + 180 * l1} stroke={C.ink} strokeWidth={10} strokeDasharray="18 12" />
        <line x1={540} y1={920} x2={540} y2={920 + 180 * l2} stroke={C.ink} strokeWidth={10} strokeDasharray="18 12" />
      </svg>
      <Pop at={a + 6} x={P[0][0]} y={P[0][1]}><Bubble text="ke-ciap · Hokkien" size={52} /></Pop>
      <Pop at={b} x={P[1][0]} y={P[1][1]} rot={2}><Bubble text="kicap / kecap · Melayu" size={52} color={C.mustard} /></Pop>
      <Pop at={c} x={P[2][0]} y={P[2][1]} rot={-2}><Bubble text="ketchup · Inggris" size={56} color={C.red} ink={C.white} /></Pop>
      {f >= w("s05", "diduga") - 3 && <div style={{ position: "absolute", left: 0, top: 1240, width: 1080, textAlign: "center", fontFamily: GILL, fontSize: 30, color: C.redD, opacity: clamp01((f - w("s05", "diduga") + 3) / 6) }}>TEORI PALING UMUM, BELUM PASTI</div>}
    </Dots>
  );
}
// s06: ejaan berganti
function S06() {
  const f = useCurrentFrame();
  const rows: [string, string, number][] = [["1682", "ketchup", w("s06", "1682") - 3], ["1690", "catchup", w("s06", "catchup") - 3], ["1730", "catsup", w("s06", "catsup") - 3]];
  return (
    <Dots>
      <Head text="Muncul di Buku Inggris" at={2} />
      <div style={{ position: "absolute", left: 140, top: 470, width: 800, height: 740, background: C.white, border: `5px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, transform: "rotate(1.5deg)" }} />
      {rows.map(([y, word, at], i) => {
        if (f < at - 1) return null;
        const s = spr(f, at, 0.4, 0.7), typed = Math.floor(clamp01((f - at) / 12) * word.length);
        return (
          <div key={i} style={{ position: "absolute", left: 200, top: 540 + i * 220, display: "flex", alignItems: "center", gap: 36, opacity: clamp01(s * 2) }}>
            <div style={{ width: 200, height: 120, display: "flex", alignItems: "center", justifyContent: "center", background: C.mustard, border: `5px solid ${C.ink}`, borderRadius: 14, fontFamily: GILL, fontSize: 52, color: C.ink }}>{y}</div>
            <div style={{ fontFamily: "Georgia", fontStyle: "italic", fontSize: 80, color: i === 0 ? C.red : C.ink }}>{word.slice(0, typed)}</div>
          </div>
        );
      })}
    </Dots>
  );
}
function S07() {
  const cut = w("s07", "sejak") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_48126.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_18315.mp4" ss={1} pos="50% 50%" z0={1.06} z1={1.14} len={120} /></Sequence>
      <Tag text="ILUSTRASI" />
      <Sign text="Ketchup Jamur" sub="INGGRIS, 1600-AN" at={w("s07", "jamur") - 3} />
    </AbsoluteFill>
  );
}
// s08: bahan ketchup zaman dulu
const ING: [string, string, string][] = [["tiram", "Tiram", "🦪"], ["kerang", "Kerang", "🐚"], ["kenari", "Kenari", "🌰"], ["anggur", "Anggur", "🍇"]];
function Icon({ k }: { k: string }) {
  const st = { stroke: C.ink, strokeWidth: 6 };
  if (k === "tiram") return <svg width={180} height={140}><path d="M 20 80 Q 90 10 160 80 Q 90 130 20 80 Z" fill="#D9D2C3" {...st} /><ellipse cx={90} cy={78} rx={30} ry={18} fill="#F3EFE6" {...st} /></svg>;
  if (k === "kerang") return <svg width={180} height={140}><path d="M 90 125 L 20 50 Q 90 -10 160 50 Z" fill="#F2A65A" {...st} />{[45, 70, 90, 110, 135].map((x, i) => <line key={i} x1={90} y1={122} x2={x} y2={30} stroke={C.ink} strokeWidth={4} />)}</svg>;
  if (k === "kenari") return <svg width={180} height={140}><ellipse cx={90} cy={72} rx={62} ry={55} fill="#B07A45" {...st} /><path d="M 90 18 L 90 126" {...st} /><path d="M 50 50 Q 70 70 50 95 M 130 50 Q 110 70 130 95" fill="none" {...st} /></svg>;
  return <svg width={180} height={140}>{[[70, 40], [110, 40], [50, 75], [90, 75], [130, 75], [70, 108], [110, 108]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={22} fill="#7B3F8C" {...st} />)}<path d="M 90 18 L 96 2" {...st} /></svg>;
}
function S08() {
  return (
    <Dots>
      <Head text="Semua Disebut Ketchup" at={2} />
      {ING.map(([k, name], i) => {
        const at = w("s08", k) - 3, x = 300 + (i % 2) * 480, y = 600 + Math.floor(i / 2) * 330;
        return (
          <Pop key={k} at={at} x={x} y={y} rot={i % 2 ? 3 : -3}>
            <div style={{ width: 360, height: 280, background: C.white, border: `5px solid ${C.ink}`, borderRadius: 24, boxShadow: `8px 8px 0 ${C.ink}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
              <Icon k={k} />
              <span style={{ fontFamily: COOP, fontSize: 48, color: C.red }}>{name}</span>
            </div>
          </Pop>
        );
      })}
    </Dots>
  );
}
function S09() {
  const cut = w("s09", "resep") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_40516.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_3804.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={160} /></Sequence>
      <Tag text="ILUSTRASI" />
      <Sign text="James Mease" sub="RESEP KETCHUP TOMAT PERTAMA, 1812" at={w("s09", "james") - 3} />
    </AbsoluteFill>
  );
}
// s10: resep 1817 masih pakai ikan teri
function S10() {
  const f = useCurrentFrame();
  const teri = w("s10", "teri") - 3;
  return (
    <Dots>
      <Head text="Resep Tahun 1817" at={2} />
      <div style={{ position: "absolute", left: 140, top: 470, width: 800, height: 700, background: "#FFFBEF", border: `5px solid ${C.ink}`, boxShadow: `10px 10px 0 ${C.ink}`, transform: "rotate(-1.5deg)" }}>
        {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ position: "absolute", left: 30, top: 80 + i * 52, width: 740, height: 2, background: "rgba(43,166,160,0.35)" }} />)}
      </div>
      <Pop at={6} x={330} y={760}><svg width={240} height={240}><circle cx={120} cy={130} r={92} fill={C.red} stroke={C.ink} strokeWidth={7} /><path d="M 120 40 L 100 18 M 120 40 L 145 20 M 120 40 L 120 12" stroke={C.green} strokeWidth={8} /><ellipse cx={90} cy={100} rx={18} ry={10} fill="rgba(255,255,255,0.5)" /></svg></Pop>
      <Pop at={6} x={330} y={930}><span style={{ fontFamily: COOP, fontSize: 52, color: C.ink }}>Tomat</span></Pop>
      <Pop at={teri - 8} x={540} y={760}><span style={{ fontFamily: GILL, fontSize: 110, color: C.ink }}>+</span></Pop>
      <Pop at={teri} x={760} y={760}><svg width={260} height={160}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(0 ${i * 44})`}><path d="M 20 40 Q 110 6 200 40 Q 110 70 20 40 Z" fill="#9FB3BF" stroke={C.ink} strokeWidth={5} /><path d="M 200 40 L 240 20 L 240 60 Z" fill="#9FB3BF" stroke={C.ink} strokeWidth={5} /><circle cx={45} cy={36} r={5} fill={C.ink} /></g>)}</svg></Pop>
      <Pop at={teri} x={760} y={930}><span style={{ fontFamily: COOP, fontSize: 52, color: C.ink }}>Ikan teri</span></Pop>
      <Stamp text="MASIH ADA IKANNYA!" at={teri + 12} x={540} y={1100} size={52} rot={-4} />
    </Dots>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Foot src="mk_3804.mp4" ss={6} pos="50% 50%" z0={1.06} z1={1.14} len={SEG.s11.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Foot src="mk_21075.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s12.dur} />
      <Tag text="ILUSTRASI" />
      <Sign text="Heinz" sub="MULAI JUAL KETCHUP TOMAT, 1876" at={w("s12", "heinz") - 3} />
    </AbsoluteFill>
  );
}
// s13: pengawet diperdebatkan
function S13() {
  const f = useCurrentFrame();
  const at = w("s13", "natrium") - 3, deb = w("s13", "diperdebatkan") - 4;
  const sw = f >= deb ? Math.sin((f - deb) * 0.25) * 6 : 0;
  return (
    <Dots>
      <Head text="Pengawet" at={2} sub="NATRIUM BENZOAT" />
      <div style={{ position: "absolute", left: 390, top: 520, width: 300, height: 640, transform: `rotate(${sw}deg)`, transformOrigin: "50% 100%" }}>
        <svg width={300} height={640}>
          <path d="M 115 20 L 185 20 L 185 120 Q 260 170 260 260 L 260 600 Q 260 630 230 630 L 70 630 Q 40 630 40 600 L 40 260 Q 40 170 115 120 Z" fill={C.red} stroke={C.ink} strokeWidth={8} />
          <rect x={105} y={0} width={90} height={34} rx={6} fill={C.cream} stroke={C.ink} strokeWidth={7} />
          <rect x={60} y={330} width={180} height={170} rx={14} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        </svg>
        {f >= at && <div style={{ position: "absolute", left: 66, top: 370, width: 168, textAlign: "center", fontFamily: GILL, fontSize: 26, color: C.red, lineHeight: 1.15 }}>NATRIUM BENZOAT</div>}
      </div>
      <Pop at={deb} x={230} y={720} rot={-6}><Bubble text="AMAN?" size={56} color={C.mustard} /></Pop>
      <Pop at={deb + 8} x={850} y={860} rot={6}><Bubble text="BAHAYA?" size={56} color={C.white} ink={C.red} /></Pop>
    </Dots>
  );
}
function S14() {
  return (
    <AbsoluteFill>
      <Foot src="mk_12069.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s14.dur} />
      <Tag text="ILUSTRASI" />
      <Pop at={w("s14", "gula") - 2} x={330} y={860} rot={-4}><Bubble text="+ GULA" size={64} color={C.mustard} /></Pop>
      <Pop at={w("s14", "cuka") - 2} x={760} y={980} rot={4}><Bubble text="+ CUKA" size={64} color={C.white} ink={C.red} /></Pop>
    </AbsoluteFill>
  );
}
function S15() {
  return (
    <AbsoluteFill>
      <Foot src="mk_3535.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s15.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S16() {
  return (
    <AbsoluteFill>
      <Foot src="mk_45949.mp4" ss={0} rate={0.85} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s16.dur} filter="brightness(1.08)" />
      <Tag text="ILUSTRASI" />
      <Pop at={w("s16", "manis") - 2} x={260} y={880} rot={-5}><Bubble text="kecap manis" size={44} color={C.brown} ink={C.cream} /></Pop>
      <Pop at={w("s16", "asin") - 2} x={760} y={800} rot={4}><Bubble text="kecap asin" size={44} color={C.ink} ink={C.cream} /></Pop>
      <Pop at={w("s16", "ikan") - 2} x={560} y={1040} rot={-2}><Bubble text="kecap ikan" size={44} color={C.teal} ink={C.cream} /></Pop>
    </AbsoluteFill>
  );
}
function S16b() {
  return (
    <AbsoluteFill>
      <Foot src="mk_11725.mp4" ss={1} pos="50% 50%" z0={1.35} z1={1.42} len={SEG.s16b.dur} filter="brightness(1.28) contrast(0.95)" />
      <Tag text="ILUSTRASI" />
      <Sign text="Kedelai + Gula Aren" sub="KECAP MANIS" at={w("s16b", "kedelai") - 3} />
    </AbsoluteFill>
  );
}
function S17() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22853.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s17.dur} />
      <Tag text="ILUSTRASI" />
      <Pop at={w("s17", "kecap") - 2} x={290} y={820} rot={-5}><Bubble text="KECAP" size={70} color={C.brown} ink={C.cream} /></Pop>
      <Pop at={w("s17", "ketchup") - 2} x={790} y={820} rot={5}><Bubble text="KETCHUP" size={70} color={C.red} ink={C.white} /></Pop>
      <Pop at={w("s17", "saudara") - 2} x={540} y={1010}><Bubble text="saudara jauh" size={48} color={C.mustard} /></Pop>
    </AbsoluteFill>
  );
}
function S18() {
  return (
    <AbsoluteFill>
      <Foot src="mk_11759.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s18.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S19() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22854.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s19.dur} />
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.6);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 34px 14px 26px", borderRadius: 30, background: C.mustard, border: `5px solid ${C.ink}`, boxShadow: `7px 7px 0 ${C.ink}`, transform: `scale(${0.6 + 0.4 * s}) rotate(${-3 + 2 * Math.sin((f - at) * 0.15)}deg)` }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.red} stroke={C.ink} strokeWidth={3} /><circle cx={16} cy={20} r={3.5} fill={C.white} /><circle cx={26} cy={20} r={3.5} fill={C.white} /><circle cx={36} cy={20} r={3.5} fill={C.white} /></svg>
        <span style={{ fontFamily: COOP, fontSize: 52, color: C.ink, whiteSpace: "nowrap" }}>Tulis di komentar</span>
      </div>
    </div>
  );
}
function S20() {
  return (
    <AbsoluteFill>
      <Foot src="mk_3539.mp4" ss={0} rate={0.7} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s20.dur} />
      <Tag text="ILUSTRASI" />
      <CommentPill at={w("s20", "tulis") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s16b: S16b, s17: S17, s18: S18, s19: S19, s20: S20 };
// transisi: cipratan saus menutup layar lalu meleleh turun
const SPLAT = ["s03", "s05", "s07", "s09", "s12", "s16", "s20"];
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = id === "s01" || SPLAT.includes(id) ? 1 : ease(f, 0, 7);
  return <AbsoluteFill style={{ transform: `scale(${1.05 - 0.05 * k})`, opacity: 0.8 + 0.2 * k }}><Comp /></AbsoluteFill>;
}
const BLOBS = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + 0.3, r: 0.75 + ((i * 37) % 10) / 25 }));
function Splat() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => SPLAT.includes(x.id) && f >= x.from - 8 && f < x.from + 16);
  if (!s) return null;
  const grow = 1 - Math.pow(1 - clamp01((f - s.from + 8) / 8), 3);
  const drop = ease(f, s.from + 2, s.from + 16);
  const R = 1400 * grow;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(0 ${drop * 2100})`}>
        <circle cx={540} cy={900} r={R} fill={C.red} />
        {BLOBS.map((b, i) => <circle key={i} cx={540 + Math.cos(b.a) * R * 0.95} cy={900 + Math.sin(b.a) * R * 0.95} r={R * 0.22 * b.r} fill={C.red} />)}
        {[200, 420, 650, 880].map((x, i) => <rect key={i} x={x} y={900 + R * 0.6} width={60} height={300 + i * 60} rx={30} fill={C.red} />)}
        <circle cx={430} cy={760} r={R * 0.06} fill="rgba(255,255,255,0.35)" />
      </g>
    </svg>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/splat.wav": 18, "sfx/shake.wav": 24, "sfx/cap.wav": 12, "sfx/sizzle.wav": 48, "sfx/bell.wav": 54, "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/whoosh.wav": 21, "sfx/stamp.wav": 12, "sfx/drip.wav": 15, "sfx/boing.wav": 18 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SPLAT.map((d) => ({ src: "sfx/splat.wav", at: () => SEG[d].from - 7, db: -15 })),
  ...SPLAT.map((d) => ({ src: "sfx/drip.wav", at: () => SEG[d].from + 6, db: -20 })),
  ...YEARS.map((c) => ({ src: "sfx/boing.wav", at: () => c.at(), db: -18 })),
  { src: "sfx/cap.wav", at: () => 2, db: -14 },
  { src: "sfx/shake.wav", at: () => 8, db: -18 },
  { src: "sfx/bell.wav", at: () => at("s01", "kecap", -2), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s02", "tidak", -2), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s03", "pesisir", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s04", "ke-ciap", -2), db: -13 },
  { src: "sfx/whoosh.wav", at: () => at("s05", "kicap", -10), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s05", "kicap", -4), db: -15 },
  { src: "sfx/whoosh.wav", at: () => at("s05", "inggris", -10), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s05", "inggris", -4), db: -14 },
  ...["1682", "catchup", "catsup"].map((k) => ({ src: "sfx/pop.wav", at: () => at("s06", k, -3), db: -15 })),
  { src: "sfx/pop.wav", at: () => at("s07", "jamur", -3), db: -16 },
  ...ING.map(([k]) => ({ src: "sfx/pop.wav", at: () => at("s08", k, -3), db: -15 })),
  { src: "sfx/sizzle.wav", at: () => at("s09", "resep", -3), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s09", "james", -3), db: -16 },
  { src: "sfx/boing.wav", at: () => at("s10", "teri", -3), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s10", "teri", 9), db: -13 },
  { src: "sfx/sizzle.wav", at: () => at("s11", undefined, 2), db: -21 },
  { src: "sfx/cap.wav", at: () => at("s12", "botol", -2), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s13", "diperdebatkan", -4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s13", "diperdebatkan", 4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s14", "gula", -2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s14", "cuka", -2), db: -15 },
  { src: "sfx/shake.wav", at: () => at("s15", undefined, 2), db: -19 },
  ...["manis", "asin", "ikan"].map((k) => ({ src: "sfx/pop.wav", at: () => at("s16", k, -2), db: -16 })),
  { src: "sfx/pop.wav", at: () => at("s16b", "kedelai", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s17", "kecap", -2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s17", "ketchup", -2), db: -15 },
  { src: "sfx/bell.wav", at: () => at("s17", "saudara", -2), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s20", "tulis", -2), db: -13 },
  { src: "sfx/bell.wav", at: () => at("s20", "komentar", 4), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#4A2A20" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>
      ))}
      <Splat />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <YearBurst />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="ketchup" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
