import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "air & kaca". Laut biru dalam, pantulan cahaya air (kaustik) yang bergerak pelan, gelembung naik,
// kartu kaca bening berujung bulat, judul Bahnschrift yang naik dari bawah seperti gelembung,
// kata aktif di teks layar "terisi air" dari bawah, transisi gelombang menyapu ke atas.
const W = { deep: "#03202E", mid: "#06384E", sea: "#0B5674", aqua: "#5FD4E8", aqua2: "#9BE7F2", foam: "#EAFBFF", coral: "#FF7A59", ink: "#03202E", glass: "rgba(255,255,255,0.09)", line: "rgba(255,255,255,0.28)", dim: "rgba(234,251,255,0.72)" };
const SANS = "Bahnschrift";
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function spr(f: number, at: number, response = 0.6, damping = 0.86): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
function ease(f: number, a: number, b: number) {
  const x = clamp01((f - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
// muncul seperti gelembung: naik dari bawah, blur hilang
function rise(f: number, at: number, dy = 40, resp = 0.62) {
  const s = spr(f, at, resp);
  return { opacity: clamp01(s * 1.6), transform: `translateY(${(1 - s) * dy}px)`, filter: s < 0.99 ? `blur(${((1 - s) * 10).toFixed(2)}px)` : undefined } as const;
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

// ---------- latar laut: gradasi + kaustik + berkas cahaya + gelembung ----------
const BUB = Array.from({ length: 26 }, (_, i) => ({ x: (i * 397) % 1080, r: 4 + ((i * 7) % 11), sp: 0.7 + ((i * 13) % 10) / 8, ph: (i * 173) % 1920, wob: 8 + (i % 5) * 4 }));
function Sea() {
  const f = useCurrentFrame();
  const blobs = [
    { x: 200, y: 520, r: 520, sx: 0.011, sy: 0.007, a: 0.16 },
    { x: 820, y: 380, r: 460, sx: 0.008, sy: 0.012, a: 0.13 },
    { x: 560, y: 1150, r: 600, sx: 0.006, sy: 0.009, a: 0.1 },
    { x: 140, y: 1500, r: 420, sx: 0.013, sy: 0.006, a: 0.08 },
  ];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0F5F7E 0%, #0C4762 40%, #0A3448 100%)", overflow: "hidden" }}>
      {blobs.map((b, i) => {
        const x = b.x + Math.sin(f * b.sx + i) * 90, y = b.y + Math.cos(f * b.sy + i * 2) * 70;
        return <div key={i} style={{ position: "absolute", left: x - b.r, top: y - b.r, width: b.r * 2, height: b.r * 2, borderRadius: b.r, background: `radial-gradient(circle, rgba(95,212,232,${b.a}) 0%, rgba(95,212,232,0) 70%)` }} />;
      })}
      {[0, 1, 2, 3].map((i) => {
        const a = 0.05 + 0.03 * Math.sin(f * 0.02 + i * 1.7);
        return <div key={"r" + i} style={{ position: "absolute", left: 80 + i * 250 + Math.sin(f * 0.01 + i) * 40, top: -300, width: 90 + i * 20, height: 1500, transform: `rotate(${12 - i * 5}deg)`, transformOrigin: "top center", background: `linear-gradient(180deg, rgba(234,251,255,${a}) 0%, rgba(234,251,255,0) 100%)` }} />;
      })}
      {BUB.map((b, i) => {
        const y = 1960 - ((f * b.sp * 2 + b.ph) % 2100);
        const x = b.x + Math.sin((f + i * 30) * 0.05) * b.wob;
        return <div key={"b" + i} style={{ position: "absolute", left: x, top: y, width: b.r * 2, height: b.r * 2, borderRadius: b.r, border: "2px solid rgba(234,251,255,0.22)", background: "rgba(234,251,255,0.05)" }} />;
      })}
    </AbsoluteFill>
  );
}

// ---------- chip tahun di atas: angka naik seperti gelembung ----------
const CHIP: { at: () => number; v: string }[] = [
  { at: () => -99, v: "SEJARAH AIR KEMASAN" },
  { at: () => abs("s01", "1970-an"), v: "1970-AN" },
  { at: () => abs("s04", "awal"), v: "AWAL 1970-AN" },
  { at: () => abs("s06", "1973"), v: "1973" },
  { at: () => abs("s08", "1974"), v: "1974" },
  { at: () => abs("s09", "lima"), v: "5 TAHUN PERTAMA" },
  { at: () => abs("s10", "1982"), v: "1982" },
  { at: () => abs("s11", "1985"), v: "1985" },
  { at: () => abs("s12", "1994"), v: "1994" },
  { at: () => abs("s12", "empat"), v: "1998" },
  { at: () => SEG.s13.from, v: "SEKARANG" },
  { at: () => abs("s14", "dulu"), v: "1970-AN" },
];
function Chip() {
  const f = useCurrentFrame();
  let cur = 0;
  CHIP.forEach((c, i) => { if (f >= c.at() - 3) cur = i; });
  const t = CHIP[cur].at() - 3;
  const s = cur === 0 ? 1 : spr(f, t, 0.5, 0.82);
  const prev = cur > 0 ? CHIP[cur - 1].v : "";
  return (
    <div style={{ position: "absolute", left: 90, top: 236, height: 74, padding: "0 30px 0 24px", borderRadius: 37, background: "rgba(3,32,46,0.55)", border: `2px solid ${W.line}`, display: "flex", alignItems: "center", gap: 16, overflow: "hidden" }}>
      <svg width={30} height={40} viewBox="0 0 30 40"><path d="M15 2 C 15 2 3 18 3 26 A 12 12 0 0 0 27 26 C 27 18 15 2 15 2 Z" fill={W.aqua} /></svg>
      <div style={{ position: "relative", height: 74, minWidth: 140 }}>
        {s < 0.99 && prev && <div style={{ position: "absolute", left: 0, top: 18 - s * 50, opacity: 1 - s, fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: W.foam, whiteSpace: "nowrap" }}>{prev}</div>}
        <div style={{ position: "relative", top: 18 + (1 - s) * 50, opacity: clamp01(s * 1.5), fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: W.foam, whiteSpace: "nowrap" }}>{CHIP[cur].v}</div>
      </div>
    </div>
  );
}

// ---------- kartu kaca berisi foto/video ----------
interface CardP { src: string; box: [number, number, number, number]; at?: number; tag?: string; pos?: string; ss?: number; out?: number; gray?: boolean; fit?: "cover" | "contain" }
function Card({ src, box: [x, y, Wd, H], at = 0, tag, pos, ss = 1, out, gray, fit = "cover" }: CardP) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.75, 0.84);
  const o = out === undefined ? 0 : ease(f, out, out + 12);
  if (o >= 1) return null;
  const z = 1.04 + 0.07 * clamp01((f - at) / 320);
  const vid = /\.mp4$/i.test(src);
  const media = { position: "absolute", left: 0, top: 0, width: Wd - 20, height: H - 20, objectFit: fit, objectPosition: pos ?? "50% 50%", transform: `scale(${z})`, filter: gray ? "grayscale(1) contrast(1.08) brightness(1.05)" : "saturate(0.9) contrast(1.04)" } as const;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: Wd, height: H, borderRadius: 48, padding: 10, background: W.glass, border: `2px solid ${W.line}`,
      opacity: clamp01(s * 2) * (1 - o), transform: `translateY(${(1 - s) * 120 + o * 80}px) scale(${0.94 + 0.06 * s})`, filter: s < 0.98 || o > 0 ? `blur(${((1 - s) * 12 + o * 10).toFixed(2)}px)` : undefined,
      boxShadow: "0 30px 70px rgba(0,10,20,0.45)" }}>
      <div style={{ position: "relative", width: Wd - 20, height: H - 20, borderRadius: 38, overflow: "hidden", background: W.deep }}>
        {fit === "contain" && <Img src={staticFile(src)} style={{ ...media, objectFit: "cover", transform: "scale(1.3)", filter: "blur(30px) brightness(0.5)" }} />}
        {vid ? <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={media} /> : <Img src={staticFile(src)} style={media} />}
        <div style={{ position: "absolute", left: 0, top: 0, width: Wd - 20, height: (H - 20) * 0.45, background: "linear-gradient(180deg, rgba(234,251,255,0.10), rgba(234,251,255,0))" }} />
      </div>
      {tag && <div style={{ position: "absolute", left: 30, top: 30, padding: "8px 18px", borderRadius: 22, background: "rgba(3,32,46,0.86)" }}><span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 25, letterSpacing: 1, color: "#FFFFFF" }}>{tag}</span></div>}
    </div>
  );
}

// judul: tiap kata naik dari bawah seperti gelembung. [kata] = aksen aqua, {kata} = coral
function Title({ text, at, x = 90, y, size = 96, width = 900, align = "left", gap = 2, weight = 700 }: { text: string; at: number; x?: number; y: number; size?: number; width?: number; align?: "left" | "center"; gap?: number; weight?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const lines = text.split("|");
  let k = 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width, textAlign: align }}>
      {lines.map((ln, li) => (
        <div key={li} style={{ whiteSpace: "nowrap", lineHeight: 1.06 }}>
          {ln.split(" ").map((raw, j) => {
            const s = spr(f, at + (k++) * gap, 0.55, 0.8);
            const acc = /^\[.*\]$/.test(raw) ? W.aqua : /^\{.*\}$/.test(raw) ? W.coral : W.foam;
            const t = raw.replace(/^[[{]|[\]}]$/g, "");
            return <span key={j} style={{ display: "inline-block", marginRight: size * 0.24, fontFamily: SANS, fontWeight: weight, fontSize: size, color: acc, opacity: clamp01(s * 1.6), transform: `translateY(${(1 - s) * size * 0.6}px) scale(${0.9 + 0.1 * s})`, filter: s < 0.98 ? `blur(${((1 - s) * 8).toFixed(2)}px)` : undefined }}>{t}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
function Label({ text, at, x = 90, y, color = W.aqua, size = 32 }: { text: string; at: number; x?: number; y: number; color?: string; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const p = ease(f, at, at + 14);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 14, ...rise(f, at, 18) }}>
      <div style={{ width: 14, height: 14, borderRadius: 7, background: color, transform: `scale(${p})` }} />
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: size, letterSpacing: 3, color }}>{text}</div>
    </div>
  );
}
// angka/tahun besar yang "terisi air" dari bawah
function FillText({ text, at, x = 90, y, size = 230, fillDur = 26, color = W.aqua, align = "left", width }: { text: string; at: number; x?: number; y: number; size?: number; fillDur?: number; color?: string; align?: "left" | "center"; width?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at - 2, 0.55, 0.85);
  if (s <= 0.001) return null;
  const fl = ease(f, at, at + fillDur);
  const H = size * 1.02;
  const wave = Array.from({ length: 13 }, (_, i) => `${i === 0 ? "M" : "L"} ${i * 100} ${10 + Math.sin(i * 1.1 + f * 0.25) * 8}`).join(" ");
  const st = { fontFamily: SANS, fontWeight: 700, fontSize: size, lineHeight: `${H}px`, whiteSpace: "nowrap", letterSpacing: 2 } as const;
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: H, textAlign: align, opacity: clamp01(s * 1.6), transform: `translateY(${(1 - s) * 50}px)`, filter: s < 0.98 ? `blur(${((1 - s) * 12).toFixed(2)}px)` : undefined }}>
      <div style={{ ...st, color: "rgba(234,251,255,0.22)" }}>{text}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * fl, overflow: "hidden" }}>
        <div style={{ ...st, position: "absolute", left: 0, right: 0, bottom: 0, color }}>{text}</div>
      </div>
      {fl > 0.02 && fl < 0.98 && <svg width={1200} height={24} style={{ position: "absolute", left: 0, top: H * (1 - fl) - 12, opacity: 0.6 }}><path d={wave} stroke={W.foam} strokeWidth={3} fill="none" /></svg>}
    </div>
  );
}

// ---------- teks layar: kapsul gelap, kata aktif terisi air ----------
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
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.45, 0.9);
  return (
    <div style={{ position: "absolute", left: 90, top: 1350, width: 900, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ padding: "16px 30px 18px", borderRadius: 40, background: "rgba(3,32,46,0.78)", border: `2px solid ${W.line}`, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 16}px) scale(${0.96 + 0.04 * s})`, textAlign: "center" }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const done = f >= Math.max(x.to, x.from + 5);
          const u = now ? ease(f, x.from - 1, x.from + 5) : 0;
          return (
            <div key={j} style={{ display: "inline-block", marginRight: j < g.length - 1 ? 22 : 0, padding: "0 8px", borderRadius: 14, background: u > 0 ? `linear-gradient(0deg, ${W.aqua} ${(u * 100).toFixed(1)}%, rgba(95,212,232,0) ${(u * 100).toFixed(1)}%)` : undefined }}>
              <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 56, lineHeight: 1.25, color: now ? W.ink : done ? W.foam : "rgba(234,251,255,0.62)" }}>{x.text.replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- gambar-gambar MG ----------
// botol kaca 1974 (tinggi) dengan air yang naik
function GlassBottle({ x, y, h = 560, at, fill = 0, label, tilt = 0, plastic = false }: { x: number; y: number; h?: number; at: number; fill?: number; label?: string; tilt?: number; plastic?: boolean }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.6, 0.82);
  if (s <= 0.001) return null;
  const k = h / 560, bw = 220 * k;
  // siluet botol: leher, bahu, badan
  const path = plastic
    ? `M ${bw * 0.40} 0 L ${bw * 0.60} 0 L ${bw * 0.60} ${40 * k} C ${bw * 0.62} ${80 * k} ${bw} ${90 * k} ${bw} ${150 * k} L ${bw} ${200 * k} C ${bw * 0.94} ${220 * k} ${bw * 0.94} ${240 * k} ${bw} ${260 * k} L ${bw} ${520 * k} Q ${bw} ${560 * k} ${bw * 0.85} ${560 * k} L ${bw * 0.15} ${560 * k} Q 0 ${560 * k} 0 ${520 * k} L 0 ${260 * k} C ${bw * 0.06} ${240 * k} ${bw * 0.06} ${220 * k} 0 ${200 * k} L 0 ${150 * k} C 0 ${90 * k} ${bw * 0.38} ${80 * k} ${bw * 0.40} ${40 * k} Z`
    : `M ${bw * 0.38} 0 L ${bw * 0.62} 0 L ${bw * 0.62} ${130 * k} C ${bw * 0.64} ${190 * k} ${bw} ${200 * k} ${bw} ${270 * k} L ${bw} ${530 * k} Q ${bw} ${560 * k} ${bw * 0.86} ${560 * k} L ${bw * 0.14} ${560 * k} Q 0 ${560 * k} 0 ${530 * k} L 0 ${270 * k} C 0 ${200 * k} ${bw * 0.36} ${190 * k} ${bw * 0.38} ${130 * k} Z`;
  const lvl = 560 * k * (1 - 0.86 * fill);
  const id = `cl${x}${y}`;
  const wv = Array.from({ length: 9 }, (_, i) => `L ${i * (bw / 8)} ${lvl + Math.sin(i * 1.3 + f * 0.22) * 6 * k}`).join(" ");
  return (
    <div style={{ position: "absolute", left: x, top: y, width: bw, height: 560 * k, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 90}px) rotate(${tilt}deg)`, transformOrigin: "50% 100%", filter: s < 0.98 ? `blur(${((1 - s) * 10).toFixed(2)}px)` : undefined }}>
      <svg width={bw} height={560 * k} style={{ position: "absolute", overflow: "visible" }}>
        <defs><clipPath id={id}><path d={path} /></clipPath></defs>
        <path d={path} fill={plastic ? "rgba(155,231,242,0.10)" : "rgba(160,220,200,0.14)"} />
        {fill > 0 && <path clipPath={`url(#${id})`} d={`M 0 ${560 * k} L 0 ${lvl} ${wv} L ${bw} ${lvl} L ${bw} ${560 * k} Z`} fill={W.aqua} opacity={0.75} />}
        <path d={path} fill="none" stroke={plastic ? W.foam : "#BFEFE0"} strokeWidth={5} strokeLinejoin="round" />
        <rect x={bw * (plastic ? 0.36 : 0.34)} y={-26 * k} width={bw * (plastic ? 0.28 : 0.32)} height={30 * k} rx={6} fill={plastic ? W.aqua : W.foam} />
        <path d={`M ${bw * 0.16} ${300 * k} L ${bw * 0.16} ${500 * k}`} stroke="rgba(255,255,255,0.45)" strokeWidth={9 * k} strokeLinecap="round" />
      </svg>
      {label && <div style={{ position: "absolute", left: -40, width: bw + 80, top: 560 * k + 16, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 40, color: W.foam }}>{label}</div>}
    </div>
  );
}

// gelas air dengan kuman (coral) berenang
function DirtyGlass({ x, y, at }: { x: number; y: number; at: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.6, 0.8);
  if (s <= 0.001) return null;
  const germs = Array.from({ length: 9 }, (_, i) => ({ gx: 50 + ((i * 53) % 180), gy: 120 + ((i * 71) % 170), r: 9 + (i % 3) * 4 }));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 300, height: 340, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 70}px)` }}>
      <svg width={300} height={340}>
        <defs><clipPath id="dg"><path d="M 20 20 L 280 20 L 252 320 Q 250 336 234 336 L 66 336 Q 50 336 48 320 Z" /></clipPath></defs>
        <path clipPath="url(#dg)" d={`M 0 340 L 0 ${92 + Math.sin(f * 0.2) * 4} Q 150 ${80 + Math.sin(f * 0.2 + 1) * 6} 300 ${92 + Math.sin(f * 0.2) * 4} L 300 340 Z`} fill="#8FB9A8" opacity={0.55} />
        {germs.map((g, i) => {
          const gs = spr(f, at + 8 + i * 3, 0.5, 0.6);
          if (gs <= 0.01) return null;
          return <circle key={i} cx={g.gx + Math.sin(f * 0.12 + i) * 8} cy={g.gy + Math.cos(f * 0.1 + i * 2) * 8} r={g.r * gs} fill="none" stroke={W.coral} strokeWidth={4} />;
        })}
        <path d="M 20 20 L 280 20 L 252 320 Q 250 336 234 336 L 66 336 Q 50 336 48 320 Z" fill="none" stroke={W.foam} strokeWidth={6} strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// kaleng soda generik (tanpa merek)
function Can({ x, y, at, c }: { x: number; y: number; at: number; c: string }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.5, 0.7);
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 150, height: 250, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 80}px) rotate(${(1 - s) * 10}deg)` }}>
      <div style={{ position: "absolute", left: 10, top: 0, width: 130, height: 16, borderRadius: 8, background: "#C9D6DC" }} />
      <div style={{ position: "absolute", left: 0, top: 10, width: 150, height: 230, borderRadius: 22, background: c, border: `4px solid rgba(255,255,255,0.5)` }} />
      <div style={{ position: "absolute", left: 22, top: 40, width: 14, height: 170, borderRadius: 7, background: "rgba(255,255,255,0.35)" }} />
      {[0, 1, 2].map((i) => <div key={i} style={{ position: "absolute", left: 60 + i * 22, top: 60 - ((f * (1.2 + i * 0.3)) % 50), width: 10, height: 10, borderRadius: 5, border: "2px solid rgba(255,255,255,0.6)" }} />)}
    </div>
  );
}

// ---------- adegan ----------
function S01() {
  const id = "s01", f = useCurrentFrame();
  const tg = w(id, "gila") - 3, sg = spr(f, tg, 0.45, 0.62);
  return (
    <AbsoluteFill>
      <Card src="mk_48336.mp4" ss={2} box={[90, 400, 900, 560]} at={-30} tag="ILUSTRASI" />
      <Title text="Air putih|[dijual] dalam botol?" at={-20} y={1000} size={82} gap={0} />
      {sg > 0.001 && (
        <div style={{ position: "absolute", left: 600, top: 840, padding: "18px 34px", borderRadius: 40, background: W.coral, opacity: clamp01(sg * 2), transform: `rotate(${-5 + (1 - sg) * 14}deg) scale(${0.5 + 0.5 * sg})`, boxShadow: "0 18px 40px rgba(0,0,0,0.35)" }}>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, color: W.ink, letterSpacing: 1 }}>GILA?</span>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S02() {
  const id = "s02", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Title text="Buat apa|{beli} air?" at={-4} y={420} size={120} />
      <Card src="mk_32608.mp4" ss={1} box={[90, 720, 900, 540]} at={w(id, "rumah") - 6} tag="ILUSTRASI" />
      {f >= w(id, "merebus") - 3 && <div style={{ position: "absolute", left: 560, top: 680, padding: "12px 26px", borderRadius: 30, background: W.foam, ...rise(f, w(id, "merebus") - 3, 24) }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: W.ink }}>rebus sendiri</span></div>}
    </AbsoluteFill>
  );
}
function S03() {
  const id = "s03";
  return (
    <AbsoluteFill>
      <Card src="kalibesar.jpg" box={[90, 400, 900, 600]} at={0} tag="ARSIP · Kali Besar, Jakarta 1971" pos="50% 62%" gray />
      <Label text="PEGAWAI PERTAMINA" at={w(id, "pegawai") - 3} y={1040} />
      <Title text="Tirto Utomo" at={w(id, "tirto") - 3} y={1090} size={104} />
      <Title text="melihatnya [berbeda]" at={w(id, "melihatnya") - 3} y={1210} size={60} weight={400} />
    </AbsoluteFill>
  );
}
function S04() {
  const id = "s04", f = useCurrentFrame();
  const ti = w(id, "istri") - 4;
  const ph = ease(f, ti - 4, ti + 8);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph, transform: `translateY(${-ph * 60}px)` }}>
        <Label text="PERUNDINGAN" at={w(id, "perundingan") - 3} y={410} />
        <Title text="dengan perusahaan|[Amerika]" at={w(id, "perusahaan") - 3} y={460} size={84} />
        <Card src="res73a.jpg" box={[90, 700, 900, 560]} at={w(id, "dia") - 2} tag="ARSIP · Rumah pegawai AS, Jakarta 1973" pos="50% 55%" />
      </div>
      <Title text="Istri salah satu tamu" at={ti + 2} y={420} size={70} weight={400} />
      <Title text="{diare}" at={w(id, "diare") - 3} y={510} size={150} />
      <DirtyGlass x={390} y={760} at={w(id, "air") - 4} />
      {f >= w(id, "tidak") - 3 && <div style={{ position: "absolute", left: 90, width: 900, top: 1150, textAlign: "center", ...rise(f, w(id, "tidak") - 3, 20) }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 60, color: W.coral }}>air tidak bersih</span></div>}
    </AbsoluteFill>
  );
}
function S05() {
  const id = "s05", f = useCurrentFrame();
  const t = w(id, "orang") - 3, s = spr(f, t, 0.7, 0.75);
  const chips: [string, number][] = [["AMAN", w(id, "aman") - 3], ["LANGSUNG DIMINUM", w(id, "langsung") - 3]];
  return (
    <AbsoluteFill>
      <Title text="Tirto berpikir" at={w(id, "tirto") - 3} y={420} size={96} />
      {s > 0.001 && (
        <div style={{ position: "absolute", left: 340, top: 600, width: 400, height: 520, opacity: clamp01(s * 2), transform: `scale(${0.4 + 0.6 * s}) translateY(${Math.sin(f * 0.08) * 8}px)`, transformOrigin: "50% 100%" }}>
          <svg width={400} height={520} viewBox="0 0 400 520">
            <defs><linearGradient id="dropg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={W.aqua2} /><stop offset="1" stopColor="#2BA8C4" /></linearGradient></defs>
            <path d="M200 10 C 200 10 40 230 40 340 A 160 160 0 0 0 360 340 C 360 230 200 10 200 10 Z" fill="url(#dropg)" />
            <ellipse cx={130} cy={330} rx={26} ry={60} fill="rgba(255,255,255,0.45)" transform="rotate(20 130 330)" />
          </svg>
        </div>
      )}
      {chips.map(([c, at], i) => f >= at && <div key={i} style={{ position: "absolute", left: 90, width: 900, top: 1150 + i * 0, textAlign: "center", opacity: i === 0 ? 1 - ease(f, chips[1][1] - 4, chips[1][1]) : 1 }}><span style={{ display: "inline-block", padding: "12px 30px", borderRadius: 34, background: i ? W.aqua : W.foam, fontFamily: SANS, fontWeight: 700, fontSize: 52, color: W.ink, ...rise(f, at, 24) }}>{c}</span></div>)}
    </AbsoluteFill>
  );
}
function S06() {
  const id = "s06", f = useCurrentFrame();
  const tb = w(id, "bekasi") - 3, tn = w(id, "nama") - 4;
  const ph = ease(f, tn - 4, tn + 8);
  return (
    <AbsoluteFill>
      <FillText text="1973" at={w(id, "1973")} y={400} size={240} />
      <div style={{ opacity: 1 - ph }}>
        <Title text="Tirto & adiknya [Slamet]" at={w(id, "dia") - 3} y={680} size={66} weight={400} />
        <Card src="mk_21075.mp4" ss={2} box={[90, 790, 900, 470]} at={w(id, "mendirikan") - 4} tag="ILUSTRASI" />
        {f >= tb && <div style={{ position: "absolute", left: 560, top: 1110, padding: "12px 26px 12px 20px", borderRadius: 32, background: W.foam, display: "flex", gap: 12, alignItems: "center", ...rise(f, tb, 24) }}>
          <svg width={30} height={40}><path d="M15 38 C 15 38 2 22 2 14 A 13 13 0 0 1 28 14 C 28 22 15 38 15 38 Z" fill={W.coral} /><circle cx={15} cy={14} r={5} fill={W.foam} /></svg>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 44, color: W.ink }}>Bekasi</span></div>}
      </div>
      {f >= tn - 2 && (
        <div style={{ position: "absolute", left: 90, top: 760, width: 900, height: 360, borderRadius: 48, background: W.glass, border: `2px solid ${W.line}`, ...rise(f, tn, 60) }}>
          <div style={{ position: "absolute", left: 50, top: 60, fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 4, color: W.aqua }}>NAMA PERUSAHAAN</div>
          <Title text="PT Golden|Mississippi" at={w(id, "pt") - 3} x={50} y={110} size={92} />
        </div>
      )}
    </AbsoluteFill>
  );
}
function S07() {
  const id = "s07", f = useCurrentFrame();
  const ta = w(id, "aqua") - 3, tk = w(id, "bunyinya") - 3, tw = w(id, "kwa") - 6;
  const letters = ["A", "Q", "U", "A"];
  const morph = ease(f, tw, tw + 14);
  return (
    <AbsoluteFill>
      <Label text="DIUSULKAN SEORANG KONSULTAN" at={w(id, "diusulkan") - 3} y={420} />
      <div style={{ position: "absolute", left: 90, top: 520, width: 900, textAlign: "center" }}>
        {letters.map((L, i) => {
          const s = spr(f, ta + i * 3, 0.5, 0.72);
          return <span key={i} style={{ display: "inline-block", fontFamily: SANS, fontWeight: 700, fontSize: 250, color: W.aqua, opacity: clamp01(s * 1.6) * (1 - morph), transform: `translateY(${(1 - s) * 140}px)`, filter: s < 0.98 ? `blur(${((1 - s) * 12).toFixed(2)}px)` : undefined, margin: "0 4px" }}>{L}</span>;
        })}
      </div>
      {morph > 0 && <div style={{ position: "absolute", left: 90, top: 520, width: 900, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 230, color: W.foam, opacity: morph, filter: morph < 0.98 ? `blur(${((1 - morph) * 14).toFixed(2)}px)` : undefined, transform: `scale(${0.9 + 0.1 * morph})` }}>A Kwa</div>}
      {f >= w(id, "artinya") - 3 && <div style={{ position: "absolute", left: 90, width: 900, top: 840, textAlign: "center", opacity: 1 - ease(f, tk - 6, tk) }}><span style={{ fontFamily: SANS, fontSize: 60, color: W.foam, ...rise(f, w(id, "artinya") - 3, 20), display: "inline-block" }}>= <b>air</b> dalam bahasa Latin</span></div>}
      {f >= tk && <div style={{ position: "absolute", left: 90, width: 900, top: 840, textAlign: "center" }}><span style={{ display: "inline-block", fontFamily: SANS, fontSize: 54, color: W.foam, ...rise(f, tk, 20) }}>mirip nama pena Tirto</span></div>}
      {f >= w(id, "wartawan") - 3 && <div style={{ position: "absolute", left: 90, width: 900, top: 930, textAlign: "center" }}><span style={{ display: "inline-block", padding: "10px 26px", borderRadius: 30, background: W.foam, fontFamily: SANS, fontWeight: 700, fontSize: 42, color: W.ink, ...rise(f, w(id, "wartawan") - 3, 20) }}>waktu jadi wartawan</span></div>}
    </AbsoluteFill>
  );
}
function S08() {
  const id = "s08", f = useCurrentFrame();
  const tb = w(id, "botol") - 4;
  const fill = ease(f, w(id, "950") - 4, w(id, "mililiter") + 10);
  const tp = w(id, "75") - 3, sp = spr(f, tp, 0.5, 0.55);
  return (
    <AbsoluteFill>
      <FillText text="1974" at={w(id, "1974")} y={400} size={200} />
      <Title text="produk [pertama]" at={w(id, "produk") - 3} y={620} size={70} weight={400} />
      <GlassBottle x={160} y={790} h={480} at={tb} fill={fill} />
      {f >= tb + 6 && <div style={{ position: "absolute", left: 470, top: 830, ...rise(f, tb + 6, 20) }}><div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 3, color: W.aqua }}>BOTOL KACA</div></div>}
      {f >= w(id, "950") - 3 && <div style={{ position: "absolute", left: 470, top: 880, ...rise(f, w(id, "950") - 3, 20) }}><div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 104, color: W.foam }}>{Math.round(950 * fill)} <span style={{ fontSize: 50 }}>ml</span></div></div>}
      {sp > 0.001 && (
        <div style={{ position: "absolute", left: 480, top: 1050, padding: "16px 34px", borderRadius: 30, background: W.coral, opacity: clamp01(sp * 2), transform: `rotate(${-6 + (1 - sp) * 24}deg) scale(${0.6 + 0.4 * sp})`, transformOrigin: "20% 0%", boxShadow: "0 16px 36px rgba(0,0,0,0.35)" }}>
          <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 80, color: W.ink }}>Rp75</span>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S09() {
  const id = "s09", f = useCurrentFrame();
  const tm = w(id, "menurut") - 4;
  const ph = ease(f, tm - 4, tm + 8);
  const tank = ease(f, w(id, "belum") - 2, w(id, "bangkrut") + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph, transform: `translateY(${-ph * 60}px)` }}>
        <Title text="{Tidak} {laku}" at={w(id, "tidak") - 3} y={420} size={130} />
        <Title text="orang mencibir" at={w(id, "mencibir") - 3} y={590} size={64} weight={400} />
        <Can x={150} y={830} at={w(id, "minuman") - 4} c="#C8423A" />
        <Can x={330} y={790} at={w(id, "minuman") - 1} c="#3C8F4A" />
        <Can x={510} y={830} at={w(id, "bersoda") - 4} c="#E0A231" />
        <GlassBottle x={lerp(475, 730, ease(f, w(id, "minuman") - 8, w(id, "minuman") + 6))} y={850} h={300} at={w(id, "tidak") - 1} fill={0.8} tilt={Math.sin(f * 0.07) * 3} />
        {f >= w(id, "bersaing") - 3 && <div style={{ position: "absolute", left: 90, width: 900, top: 1170, textAlign: "center", ...rise(f, w(id, "bersaing") - 3, 20) }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 52, color: W.foam }}>vs minuman bersoda</span></div>}
      </div>
      {f >= tm && (
        <AbsoluteFill>
          <Label text="MENURUT SEJUMLAH SUMBER" at={tm + 2} y={420} />
          <FillText text="5 tahun" at={w(id, "lima")} y={470} size={170} fillDur={20} />
          <div style={{ position: "absolute", left: 90, top: 690, width: 900, height: 420, borderRadius: 48, background: W.glass, border: `2px solid ${W.line}`, overflow: "hidden", ...rise(f, tm + 4, 40) }}>
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${lerp(78, 8, tank)}%`, background: `linear-gradient(180deg, ${W.aqua}, #2BA8C4)`, opacity: 0.8 }} />
            <div style={{ position: "absolute", left: 30, top: 30, padding: "6px 16px", borderRadius: 18, background: "rgba(3,32,46,0.85)", fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3, color: W.foam }}>MODAL</div>
            {f >= w(id, "belum") - 3 && <div style={{ position: "absolute", right: 40, top: 34, ...rise(f, w(id, "belum") - 3, 16) }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: W.foam }}>belum balik modal</span></div>}
            {f >= w(id, "nyaris") - 3 && <div style={{ position: "absolute", left: 0, right: 0, top: 240, textAlign: "center", ...rise(f, w(id, "nyaris") - 3, 20) }}><span style={{ display: "inline-block", padding: "12px 30px", borderRadius: 32, background: W.coral, fontFamily: SANS, fontWeight: 700, fontSize: 62, color: W.ink }}>nyaris bangkrut</span></div>}
          </div>
          <div style={{ position: "absolute", left: 90, top: 1140, fontFamily: SANS, fontSize: 24, color: W.dim, ...rise(f, tm + 10, 0) }}>Sumber: Warta Ekonomi, detikFinance</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S10() {
  const id = "s10", f = useCurrentFrame();
  const tp = w(id, "pindah") - 3, arrow = ease(f, w(id, "ke") - 6, w(id, "mata") + 4);
  return (
    <AbsoluteFill>
      <Title text="Tirto tidak [berhenti]" at={w(id, "tirto") - 3} y={410} size={84} />
      <FillText text="1982" at={w(id, "1982")} y={520} size={150} fillDur={18} />
      <Card src="mk_529.mp4" ss={1} box={[90, 720, 900, 430]} at={w(id, "pindah") - 4} tag="ILUSTRASI" />
      {f >= tp && (
        <div style={{ position: "absolute", left: 90, top: 1170, width: 900, height: 120, display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}>
          <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 44, color: W.dim, ...rise(f, w(id, "sumur") - 3, 16), textDecoration: arrow > 0.5 ? "line-through" : undefined }}>sumur bor</span>
          <svg width={110} height={30}><path d="M 4 15 L 96 15 M 80 4 L 98 15 L 80 26" stroke={W.aqua} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${arrow * 160} 200`} /></svg>
          {f >= w(id, "mata") - 3 && <span style={{ display: "inline-block", padding: "10px 24px", borderRadius: 30, background: W.aqua, fontFamily: SANS, fontWeight: 700, fontSize: 44, color: W.ink, ...rise(f, w(id, "mata") - 3, 16) }}>mata air gunung</span>}
        </div>
      )}
    </AbsoluteFill>
  );
}
function S11() {
  const id = "s11", f = useCurrentFrame();
  const tl = w(id, "lebih") - 3;
  const tilt = ease(f, tl, tl + 24);
  const ang = -14 * tilt; // kiri (kaca) turun, kanan (plastik) naik
  const cx = 540, cy = 1000, arm = 330;
  const lx = cx - arm * Math.cos(ang * Math.PI / 180), ly = cy - arm * Math.sin(ang * Math.PI / 180);
  const rx = cx + arm * Math.cos(ang * Math.PI / 180), ry = cy + arm * Math.sin(ang * Math.PI / 180);
  const showBal = f >= tl - 4;
  const ph = ease(f, tl - 6, tl + 4);
  return (
    <AbsoluteFill>
      <FillText text="1985" at={w(id, "1985")} y={400} size={180} fillDur={18} />
      <div style={{ opacity: 1 - ph }}>
        <Title text="botol [plastik]" at={w(id, "botol") - 3} y={610} size={84} />
        <GlassBottle x={420} y={780} h={420} at={w(id, "plastik") - 2} fill={0.85} plastic />
        {f >= w(id, "220") - 3 && <div style={{ position: "absolute", left: 640, top: 960, ...rise(f, w(id, "220") - 3, 20) }}><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 90, color: W.foam }}>220 <span style={{ fontSize: 44 }}>ml</span></span></div>}
      </div>
      {showBal && (
        <div style={{ opacity: ph }}>
          <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
            <path d={`M ${cx} ${cy} L ${cx - 60} 1250 L ${cx + 60} 1250 Z`} fill={W.line} />
            <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={W.foam} strokeWidth={10} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={14} fill={W.aqua} />
          </svg>
          <div style={{ position: "absolute", left: lx - 80, top: ly - 340 }}><GlassBottle x={0} y={0} h={330} at={tl - 4} fill={0.8} /></div>
          <div style={{ position: "absolute", left: rx - 60, top: ry - 200 }}><GlassBottle x={0} y={0} h={190} at={tl - 2} fill={0.8} plastic /></div>
          <div style={{ position: "absolute", left: 90, top: 640, width: 900, textAlign: "center" }}>
            <span style={{ display: "inline-block", fontFamily: SANS, fontWeight: 700, fontSize: 74, color: W.aqua, ...rise(f, w(id, "ringan") - 3, 20) }}>lebih ringan</span>
          </div>
          {f >= w(id, "gampang") - 3 && <div style={{ position: "absolute", left: 90, width: 900, top: 1270, textAlign: "center", ...rise(f, w(id, "gampang") - 3, 20) }}><span style={{ fontFamily: SANS, fontSize: 48, color: W.foam }}>gampang dibawa ke mana-mana</span></div>}
        </div>
      )}
    </AbsoluteFill>
  );
}
function S12() {
  const id = "s12", f = useCurrentFrame();
  const te = w(id, "empat") - 4;
  const ph = ease(f, te - 4, te + 8);
  const tb = w(id, "pemegang") - 3;
  const bar = ease(f, w(id, "mayoritas") - 6, w(id, "mayoritas") + 16);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph, transform: `translateY(${-ph * 60}px)` }}>
        <Title text="Tirto Utomo" at={0} y={520} size={110} />
        {f >= w(id, "meninggal") - 3 && <div style={{ position: "absolute", left: 90, top: 660, ...rise(f, w(id, "meninggal") - 3, 20) }}><span style={{ fontFamily: SANS, fontSize: 64, color: W.dim }}>1930 – </span><span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 64, color: W.foam }}>1994</span></div>}
        <div style={{ position: "absolute", left: 90, top: 790, width: 900 * ease(f, w(id, "1994"), w(id, "1994") + 30), height: 3, background: W.line }} />
      </div>
      {f >= te && (
        <AbsoluteFill>
          <Label text="EMPAT TAHUN KEMUDIAN" at={te + 2} y={420} />
          <FillText text="1998" at={te + 4} y={470} size={170} fillDur={16} />
          <Title text="[Danone]" at={w(id, "danone") - 3} y={680} size={130} />
          {f >= w(id, "prancis") - 3 && <div style={{ position: "absolute", left: 90, top: 830, ...rise(f, w(id, "prancis") - 3, 16) }}><span style={{ fontFamily: SANS, fontSize: 50, color: W.dim }}>perusahaan asal Prancis</span></div>}
          {f >= tb && (
            <div style={{ position: "absolute", left: 90, top: 960, width: 900, ...rise(f, tb, 30) }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: W.foam }}>PEMEGANG SAHAM</div>
              <div style={{ position: "relative", marginTop: 20, width: 900, height: 110, borderRadius: 55, background: W.glass, border: `2px solid ${W.line}`, overflow: "hidden" }}>
                <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lerp(14, 64, bar)}%`, borderRadius: 55, background: W.aqua }} />
                <div style={{ position: "absolute", left: 36, top: 26, fontFamily: SANS, fontWeight: 700, fontSize: 48, color: W.ink }}>Danone</div>
              </div>
              {bar > 0.4 && <div style={{ marginTop: 22, ...rise(f, w(id, "mayoritas") + 4, 16) }}><span style={{ display: "inline-block", padding: "10px 26px", borderRadius: 30, background: W.foam, fontFamily: SANS, fontWeight: 700, fontSize: 48, color: W.ink }}>MAYORITAS</span></div>}
            </div>
          )}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S13() {
  const id = "s13", f = useCurrentFrame();
  const ta = w(id, "aqua") - 4;
  const cols = 5, rows = 2;
  return (
    <AbsoluteFill>
      <Title text="semua air kemasan" at={w(id, "semua") - 3} y={410} size={76} weight={400} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const x = 110 + c * 176, y = 560 + r * 330;
        const flip = ease(f, ta + i * 1.5, ta + i * 1.5 + 8);
        return (
          <div key={i}>
            <GlassBottle x={x} y={y} h={260} at={w(id, "air") - 4 + i * 2} fill={0.82} plastic />
            {f >= w(id, "air") + i * 2 && <div style={{ position: "absolute", left: x - 12, top: y + 150, width: 140, height: 46, borderRadius: 12, background: flip > 0.5 ? W.foam : ["#E0A231", "#C8423A", "#3C8F4A", "#7E6BD6", "#2F7FD0"][i % 5], transform: `scaleY(${Math.abs(1 - 2 * flip) * 0.9 + 0.1})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {flip > 0.5 && <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, color: W.ink }}>aqua</span>}
            </div>}
          </div>
        );
      })}
      <Title text="satu kata: [Aqua]" at={w(id, "satu") - 3} y={1220} size={70} align="center" />
    </AbsoluteFill>
  );
}
function S14() {
  const id = "s14", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Card src="mk_48336.mp4" ss={2} box={[90, 400, 900, 560]} at={0} tag="ILUSTRASI" />
      <Title text="Dulu dianggap {gila}" at={w(id, "dulu") - 3} y={1000} size={86} />
      <Title text="air putih dalam botol" at={w(id, "menjual") - 3} y={1120} size={64} weight={400} />
    </AbsoluteFill>
  );
}
const SCENES: Record<string, () => any> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };

// keluar adegan: tenggelam pelan + blur
function Scene({ id, dur }: { id: string; dur: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const o = id === "s14" ? 0 : ease(f, dur - 8, dur);
  return <AbsoluteFill style={{ opacity: 1 - o, transform: `translateY(${o * 50}px) scale(${1 - o * 0.03})`, filter: o > 0.01 ? `blur(${(o * 8).toFixed(2)}px)` : undefined }}><Comp /></AbsoluteFill>;
}

// transisi: gelombang terang menyapu dari bawah ke atas di tiap pergantian adegan
function Waves() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => f >= x.from - 6 && f < x.from + 12 && x.from > 0);
  if (!s) return null;
  const p = clamp01((f - (s.from - 6)) / 18);
  const y = lerp(2100, -400, p * p * (3 - 2 * p));
  const pts = Array.from({ length: 12 }, (_, i) => `L ${i * 100} ${y + Math.sin(i * 0.9 + f * 0.35) * 40}`).join(" ");
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d={`M 0 ${y + 340} L 0 ${y} ${pts} L 1100 ${y} L 1100 ${y + 340} Z`} fill={W.aqua} opacity={0.14} />
      <path d={`M 0 ${y} ${pts} L 1100 ${y}`} stroke={W.foam} strokeWidth={4} fill="none" opacity={0.35} />
    </svg>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/drop.wav": 8, "sfx/bubbles.wav": 27, "sfx/clink.wav": 42, "sfx/pour.wav": 39, "sfx/swish.wav": 18, "sfx/thud.wav": 21 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SEGS.slice(1).map((s) => ({ src: "sfx/swish.wav", at: () => s.from - 6, db: -20 })),
  ...CHIP.slice(1).map((c) => ({ src: "sfx/drop.wav", at: () => c.at() - 3, db: -18 })),
  { src: "sfx/pour.wav", at: () => 0, db: -18 },
  { src: "sfx/thud.wav", at: () => at("s01", "gila", -3), db: -12 },
  { src: "sfx/bubbles.wav", at: () => at("s04", "diare", -3), db: -15 },
  { src: "sfx/bubbles.wav", at: () => at("s07", "aqua", -3), db: -15 },
  { src: "sfx/pour.wav", at: () => at("s08", "950", -4), db: -16 },
  { src: "sfx/clink.wav", at: () => at("s08", "75", -3), db: -16 },
  { src: "sfx/thud.wav", at: () => at("s09", "tidak", -3), db: -12 },
  { src: "sfx/thud.wav", at: () => at("s09", "nyaris", -3), db: -13 },
  { src: "sfx/clink.wav", at: () => at("s11", "lebih", -3), db: -17 },
  { src: "sfx/bubbles.wav", at: () => at("s13", "aqua", -4), db: -14 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: W.deep }}>
      <Sea />
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} dur={s.dur} /></Sequence>
      ))}
      <Waves />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.045 }} />
      <Chip />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="aqua" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
