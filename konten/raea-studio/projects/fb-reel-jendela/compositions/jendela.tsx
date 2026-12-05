import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "bandara & kartu keselamatan". ~70% footage layar penuh, caption = papan petunjuk bandara (kuning/hitam),
// tahun di papan split-flap, transisi tirai jendela pesawat, animasi bergaya kartu petunjuk keselamatan di kursi pesawat.
const C = { yellow: "#FFD100", black: "#111111", cream: "#F1ECE0", navy: "#1F2A4D", orange: "#F0652B", red: "#D63A3A", blue: "#3F7CC0", sky: "#BFD8EE", metal: "#C7CDD4", green: "#2E9B5F", white: "#FFFFFF" };
const SANS = "Segoe UI";
const MONO = "Consolas";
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
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter }} />
    </AbsoluteFill>
  );
}
// foto lebar: tempatkan titik fokus (fx,fy) di layar (sx,sy), tetap menutup layar
function panGeom(ar: number, fx: number, fy: number, z: number, sx = 540, sy = 960) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, sx - fx * W)), top = Math.min(0, Math.max(1920 - H, sy - fy * H));
  return { left, top, W, H, at: (px: number, py: number) => [left + px * W, top + py * H] as const };
}
function Pan({ src, ar, fx, fy, fx1, z0 = 1, z1 = 1.08, len = 200, sy = 960, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; z0?: number; z1?: number; len?: number; sy?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, fx1 === undefined ? fx : lerp(fx, fx1, te), fy, lerp(z0, z1, t), 540, sy);
  return <Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} />;
}
// foto arsip kecil: latar blur + kartu foto utuh
function Framed({ src, ar, len = 200, gray, cy = 800, shake = 0 }: { src: string; ar: number; len?: number; gray?: boolean; cy?: number; shake?: number }) {
  const f = useCurrentFrame();
  const z = lerp(1, 1.08, clamp01(f / len));
  const Wd = 980, H = Wd / ar;
  const filt = gray ? "grayscale(1) contrast(1.1)" : "contrast(1.04) saturate(0.95)";
  const sx = shake ? Math.sin(f * 2.3) * shake : 0, sy = shake ? Math.cos(f * 3.1) * shake : 0;
  return (
    <AbsoluteFill style={{ background: "#2A2E35", overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -200, top: -100, width: 1480, height: 2120, objectFit: "cover", filter: `blur(40px) brightness(0.6) ${gray ? "grayscale(1)" : ""}`, transform: `scale(${z})` }} />
      <div style={{ position: "absolute", left: 50 + sx, top: cy - H / 2 + sy, width: Wd, height: H, borderRadius: 18, overflow: "hidden", border: "8px solid #F4F1EA", boxShadow: "0 30px 60px rgba(0,0,0,0.55)" }}>
        <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width: Wd - 16, height: H - 16, objectFit: "cover", transform: `scale(${z})`, filter: filt }} />
      </div>
    </AbsoluteFill>
  );
}
// label kejujuran visual
function Tag({ text, at = 0 }: { text: string; at?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.85);
  const arsip = text.startsWith("ARSIP");
  return (
    <div style={{ position: "absolute", left: 60, top: 336, display: "flex", alignItems: "center", gap: 12, padding: "8px 20px 9px 14px", borderRadius: 30, background: "rgba(255,255,255,0.94)", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -30}px)`, boxShadow: "0 8px 20px rgba(0,0,0,0.3)" }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, background: arsip ? C.red : C.blue }} />
      <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, letterSpacing: 1.5, color: C.black, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Chip({ text, at, x = 60, y = 1180 }: { text: string; at: number; x?: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 14, padding: "12px 26px 14px 18px", borderRadius: 12, background: C.black, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 20}px)` }}>
      <svg width={30} height={38} viewBox="0 0 30 38"><path d="M15 2 C7 2 2 8 2 15 C2 25 15 36 15 36 C15 36 28 25 28 15 C28 8 23 2 15 2 Z" fill={C.yellow} /><circle cx={15} cy={15} r={5} fill={C.black} /></svg>
      <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 2, color: C.yellow, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}

// ---------- papan split-flap ----------
const FLAPCH = "ABCDEFGHIJKLMNOPRSTU0123456789";
function Flap({ text, at, size = 56, gap = 6 }: { text: string; at: number; size?: number; gap?: number }) {
  const f = useCurrentFrame();
  const tw = Math.round(size * 0.92), th = Math.round(size * 1.45);
  return (
    <div style={{ display: "flex", gap }}>
      {[...text].map((ch, i) => {
        const t0 = at + i * 2, p = (f - t0) / 9;
        const spin = p >= 0 && p < 1 && ch !== " ";
        const show = p < 0 ? " " : spin ? FLAPCH[(Math.floor(f * 1.7) + i * 7) % FLAPCH.length] : ch;
        const sy = spin ? 0.35 + 0.65 * Math.abs(Math.cos(p * Math.PI * 3)) : 1;
        if (ch === " ") return <div key={i} style={{ width: tw * 0.45 }} />;
        return (
          <div key={i} style={{ position: "relative", width: tw, height: th, borderRadius: 6, background: "linear-gradient(180deg, #262626 0%, #1B1B1B 49%, #0C0C0C 51%, #1A1A1A 100%)", boxShadow: "0 4px 10px rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: size, color: "#F5F2E8", transform: `scaleY(${sy})`, lineHeight: 1 }}>{show}</span>
            <div style={{ position: "absolute", left: 0, top: th / 2 - 1, width: tw, height: 2, background: "rgba(0,0,0,0.85)" }} />
          </div>
        );
      })}
    </div>
  );
}
const YEARS: { at: () => number; v: string }[] = [
  { at: () => abs("s01", "1954") - 2, v: "1954" },
  { at: () => abs("s02", "1952") - 2, v: "1952" },
  { at: () => abs("s05", "januari") - 2, v: "1954" },
];
function YearBoard() {
  const f = useCurrentFrame();
  const end = SEG.s08.from - 10;
  if (f < YEARS[0].at() || f >= end + 8) return null;
  let cur = 0;
  YEARS.forEach((c, i) => { if (f >= c.at()) cur = i; });
  const o = 1 - ease(f, end, end + 8);
  return (
    <div style={{ position: "absolute", left: 60, top: 222, padding: 10, borderRadius: 12, background: "rgba(10,10,10,0.82)", opacity: o, boxShadow: "0 10px 24px rgba(0,0,0,0.4)" }}>
      <Flap text={YEARS[cur].v} at={YEARS[cur].at()} size={54} />
    </div>
  );
}

// ---------- caption: papan petunjuk bandara ----------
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
function PlaneIcon({ s = 46, color = C.yellow }: { s?: number; color?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 48 48">
      <path d="M44 27 L44 23 L28 14 L28 5 C28 3 26 1 24 1 C22 1 20 3 20 5 L20 14 L4 23 L4 27 L20 22 L20 35 L15 39 L15 42 L24 39.5 L33 42 L33 39 L28 35 L28 22 Z" fill={color} transform="rotate(90 24 24)" />
    </svg>
  );
}
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 12));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.38, 0.86);
  return (
    <div style={{ position: "absolute", left: 50, top: 1340, width: 980, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ display: "flex", alignItems: "center", gap: 18, padding: "10px 26px 12px 12px", borderRadius: 14, background: C.yellow, boxShadow: "0 14px 30px rgba(0,0,0,0.4)", opacity: clamp01(s * 2.2), transform: `translateY(${(1 - s) * 16}px)` }}>
        <div style={{ width: 66, height: 66, borderRadius: 10, background: C.black, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><PlaneIcon /></div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 840 }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "2px 10px 4px", margin: "0 2px", borderRadius: 8, background: now ? C.black : "transparent" }}>
                <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 52, lineHeight: 1.2, color: now ? C.yellow : f >= x.from ? C.black : "rgba(17,17,17,0.4)" }}>{x.text.replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- jendela kabin (hook & penutup) ----------
const WIN = { x: 170, y: 300, w: 740, h: 960, r: 250 };
// footage layar penuh; tirai jendela naik di awal, garis kuning menggambar bentuk jendela bulat di atas video
function CabinWindow({ ss, traceAt, holeAt, len }: { ss: number; traceAt: number; holeAt?: number; len: number }) {
  const f = useCurrentFrame();
  const shade = 1 - ease(f, 2, 26);
  const per = 2 * (WIN.w + WIN.h - 4 * WIN.r) + 2 * Math.PI * WIN.r;
  const tr = ease(f, traceAt, traceAt + 26);
  const glow = f > traceAt ? 0.5 + 0.5 * Math.sin((f - traceAt) * 0.25) : 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0B1830" }}>
      <Foot src="mk_40101.mp4" ss={ss} pos="100% 50%" z0={1.02} z1={1.1} len={len} filter="brightness(1.18) contrast(0.92) saturate(1.05)" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x={WIN.x - 4} y={WIN.y - 4} width={WIN.w + 8} height={WIN.h + 8} rx={WIN.r + 4} fill="none" stroke={C.yellow} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${per * tr} ${per}`} opacity={tr > 0 ? 0.75 + 0.25 * glow : 0} style={{ filter: "drop-shadow(0 0 10px rgba(0,0,0,0.45))" }} />
      </svg>
      {holeAt !== undefined && f >= holeAt && (
        <div style={{ position: "absolute", left: 540 - 70, top: WIN.y + WIN.h - 150 - 70, width: 140, height: 140, borderRadius: 70, border: `5px solid ${C.yellow}`, opacity: clamp01((f - holeAt) / 6) * (0.6 + 0.4 * Math.sin((f - holeAt) * 0.3)), transform: `scale(${0.6 + 0.4 * spr(f, holeAt)})` }}>
          <div style={{ position: "absolute", left: 60, top: 60, width: 10, height: 10, borderRadius: 5, background: "rgba(20,20,20,0.85)", boxShadow: "0 0 0 2px rgba(255,255,255,0.6)" }} />
        </div>
      )}
      {shade > 0.002 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 * shade, overflow: "hidden", boxShadow: "0 22px 44px rgba(0,0,0,0.45)" }}>
          <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 1920, background: "repeating-linear-gradient(180deg, #EFECE5 0px, #E4E0D6 40px, #F3F0EA 46px)" }} />
          <div style={{ position: "absolute", left: 430, bottom: 12, width: 220, height: 22, borderRadius: 11, background: "#A8A193" }} />
        </div>
      )}
    </AbsoluteFill>
  );
}

// ---------- kartu keselamatan (latar animasi) ----------
function Card({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: C.cream, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 26, background: C.orange }} />
      <div style={{ position: "absolute", left: 40, top: 200, width: 1000, height: 1110, borderRadius: 34, border: `4px solid rgba(31,42,77,0.12)` }} />
      {children}
    </AbsoluteFill>
  );
}
function Head({ text, at, color = C.navy, n }: { text: string; at: number; color?: string; n?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.5, 0.78);
  return (
    <div style={{ position: "absolute", left: 80, top: 236, display: "flex", alignItems: "center", gap: 18, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * -24}px)` }}>
      {n && <div style={{ width: 74, height: 74, borderRadius: 37, background: C.orange, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 44, color: C.white }}>{n}</span></div>}
      <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 66, letterSpacing: 1, color }}>{text}</span>
    </div>
  );
}
function Stamp({ text, at, x, y, color = C.red, size = 72, rot = -8 }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, padding: "6px 28px 10px", border: `8px solid ${color}`, borderRadius: 14, background: "rgba(241,236,224,0.94)", opacity: clamp01(s * 3), transform: `scale(${2 - s}) rotate(${rot}deg)` }}>
      <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, color, letterSpacing: 4 }}>{text}</span>
    </div>
  );
}

// ---------- adegan ----------
function S01() {
  const len = SEG.s01.dur;
  return <AbsoluteFill><CabinWindow ss={3.2} traceAt={w("s01", "bulat") - 4} len={len} /><Tag text="ILUSTRASI" at={4} /></AbsoluteFill>;
}
function S02() {
  const f = useCurrentFrame();
  const at = w("s02", "de");
  const s = spr(f, at, 0.5, 0.8);
  return (
    <AbsoluteFill>
      <Pan src="comet1952.jpg" ar={800 / 600} fx={0.3} fx1={0.62} fy={0.55} z0={1.02} z1={1.1} len={SEG.s02.dur} filter="contrast(1.04) saturate(0.95)" />
      <Tag text="ARSIP · COMET BOAC 1952" />
      {f >= at && (
        <div style={{ position: "absolute", left: 50, top: 1188, width: 980, display: "flex", justifyContent: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 20}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 26px", borderRadius: 12, background: "#F4F1EA" }}>
            <PlaneIcon s={40} color={C.navy} />
            <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 40, letterSpacing: 3, color: C.navy }}>DE HAVILLAND COMET</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S03() {
  const cut = w("s03", "kabinnya") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_13279.mp4" ss={0.5} pos="14% 50%" z0={1} z1={1.06} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_4368.mp4" ss={2} pos="96% 50%" z0={1.02} z1={1.1} len={120} /></Sequence>
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
const PANEL_AR = 3840 / 1341;
const W7 = { x0: 1175 / 2000, x1: 1365 / 2000, y0: 318 / 698, y1: 482 / 698 };
function Brackets({ g, at }: { g: ReturnType<typeof panGeom>; at: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.45, 0.75);
  const [x0, y0] = g.at(W7.x0, W7.y0), [x1, y1] = g.at(W7.x1, W7.y1);
  const L = 70, pad = 22 * (2 - s);
  const corners: [number, number, number, number][] = [[x0 - pad, y0 - pad, 1, 1], [x1 + pad, y0 - pad, -1, 1], [x0 - pad, y1 + pad, 1, -1], [x1 + pad, y1 + pad, -1, -1]];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: clamp01(s * 2) }}>
      {corners.map(([x, y, dx, dy], i) => <path key={i} d={`M ${x} ${y + dy * L} L ${x} ${y} L ${x + dx * L} ${y}`} stroke={C.yellow} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
function S04() {
  const f = useCurrentFrame();
  const len = SEG.s04.dur;
  const z = lerp(1, 1.06, clamp01(f / len));
  const g = panGeom(PANEL_AR, 0.635, 0.57, z, 540, 820);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Pan src="alyu_panel_hi.jpg" ar={PANEL_AR} fx={0.635} fy={0.57} z0={1} z1={1.06} len={len} sy={820} filter="contrast(1.06)" />
      <Brackets g={g} at={w("s04", "hampir") - 2} />
      <Tag text="ARSIP · PANEL UJI COMET G-ALYU" />
    </AbsoluteFill>
  );
}
function S05() {
  const f = useCurrentFrame();
  const cut = w("s05", "jatuh") - 2, pecah = w("s05", "pecah");
  const dark = 0.5 * ease(f, w("s05", "tiga") - 4, w("s05", "tiga") + 20);
  const flash = f >= pecah && f < pecah + 6 ? 1 - (f - pecah) / 6 : 0;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <AbsoluteFill style={{ transform: f >= pecah && f < pecah + 14 ? `translate(${Math.sin(f * 2.3) * 12 * (1 - (f - pecah) / 14)}px, ${Math.cos(f * 3.1) * 12 * (1 - (f - pecah) / 14)}px) scale(1.03)` : undefined }}><Pan src="alyp.jpg" ar={1000 / 741} fx={0.25} fx1={0.72} fy={0.6} z0={1.02} z1={1.08} len={cut} filter="grayscale(1) contrast(1.1)" /></AbsoluteFill>
        <Tag text="ARSIP · COMET G-ALYP" />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_32173.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.14} len={140} filter="saturate(0.45) brightness(0.85) contrast(1.1)" />
        <Tag text="ILUSTRASI" />
      </Sequence>
      <AbsoluteFill style={{ background: "#000", opacity: dark }} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.7 }} />
      <Chip text="PULAU ELBA, ITALIA" at={w("s05", "elba") - 3} y={1170} />
    </AbsoluteFill>
  );
}
function S06() {
  const f = useCurrentFrame();
  const cut = w("s06", "seluruh") - 3, ban = w("s06", "dilarang") - 2;
  const bs = spr(f, ban, 0.45, 0.85);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_7381.mp4" ss={1} pos="50% 50%" z0={1.05} z1={1.12} len={cut} filter="saturate(0.35) contrast(1.1) brightness(0.9)" /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_4084.mp4" ss={1} pos="52% 50%" z0={1.04} z1={1.1} len={80} filter="saturate(0.35) contrast(1.08) brightness(0.85)" /></Sequence>
      <Tag text="ILUSTRASI" />
      <Chip text="NAPOLI" at={w("s06", "napoli") - 3} y={1170} />
      {f >= ban && (
        <div style={{ position: "absolute", left: 50, top: 600, width: 980, display: "flex", justifyContent: "center", opacity: clamp01(bs * 2) }}>
          <div style={{ padding: 18, borderRadius: 16, background: "rgba(8,8,8,0.88)", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}>
            <Flap text="DILARANG" at={ban} size={58} />
            <div style={{ height: 8 }} />
            <Flap text="TERBANG" at={ban + 8} size={58} />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function Gauge({ at, cycles }: { at: number; cycles: number[] }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.5, 0.8);
  // jarum naik di tiap "ditekan", turun di tiap "dikendurkan"; setelahnya berayun cepat
  let v = 0;
  const [up, down] = cycles;
  if (f >= up) v = ease(f, up, up + 10);
  if (f >= down) v = 1 - ease(f, down, down + 10);
  if (f >= down + 12) v = 0.5 + 0.5 * Math.sin((f - down - 12) * 0.35 - Math.PI / 2);
  const ang = -120 + 240 * v;
  return (
    <div style={{ position: "absolute", left: 290, top: 560, width: 500, height: 500, opacity: clamp01(s * 2), transform: `scale(${0.85 + 0.15 * s})` }}>
      <svg width={500} height={500} viewBox="0 0 500 500">
        <circle cx={250} cy={250} r={236} fill="rgba(241,236,224,0.95)" stroke={C.navy} strokeWidth={12} />
        {Array.from({ length: 13 }, (_, i) => { const a = ((-120 + i * 20 - 90) * Math.PI) / 180; return <line key={i} x1={250 + Math.cos(a) * 200} y1={250 + Math.sin(a) * 200} x2={250 + Math.cos(a) * (i % 3 ? 180 : 165)} y2={250 + Math.sin(a) * (i % 3 ? 180 : 165)} stroke={C.navy} strokeWidth={i % 3 ? 5 : 9} />; })}
        <path d={`M ${250 + Math.cos((60 - 90) * Math.PI / 180) * 200} ${250 + Math.sin((60 - 90) * Math.PI / 180) * 200} A 200 200 0 0 1 ${250 + Math.cos((120 - 90) * Math.PI / 180) * 200} ${250 + Math.sin((120 - 90) * Math.PI / 180) * 200}`} stroke={C.red} strokeWidth={14} fill="none" />
        <g transform={`rotate(${ang} 250 250)`}><path d="M 244 262 L 250 70 L 256 262 Z" fill={C.orange} /></g>
        <circle cx={250} cy={250} r={26} fill={C.navy} />
        <path d="M 210 370 L 250 330 L 290 370" stroke={v > 0.5 ? C.orange : "rgba(31,42,77,0.25)"} strokeWidth={12} fill="none" strokeLinecap="round" />
        <path d="M 210 400 L 250 440 L 290 400" stroke={v <= 0.5 ? C.blue : "rgba(31,42,77,0.25)"} strokeWidth={12} fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
function S07() {
  const cut = w("s07", "kabinnya") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="tank.jpg" ar={616 / 462} fx={0.5} fx1={0.72} fy={0.5} z0={1.02} z1={1.12} len={cut} filter="grayscale(1) contrast(1.1)" />
        <Tag text="ARSIP · KOLAM UJI COMET G-ALYU" />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_20474.mp4" ss={0} pos="50% 50%" z0={1.1} z1={1.2} len={140} filter="saturate(1.1) brightness(1.15)" />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, #2C6E93 0%, #164562 55%, #0F3550 100%)", mixBlendMode: "screen", opacity: 0.9 }} />
        <Tag text="ILUSTRASI" />
      </Sequence>
      <Gauge at={cut + 4} cycles={[w("s07", "ditekan") - 2, w("s07", "dikendurkan") - 2]} />
    </AbsoluteFill>
  );
}
// ---- s08: badan pesawat ditekan ribuan kali -> robek, lalu bukti foto asli
const WINX = (i: number) => 330 + i * 105;
function Fuselage({ f, crackAt }: { f: number; crackAt: number }) {
  const breathe = f < crackAt ? 1 + 0.018 * Math.max(0, Math.sin(f * (0.35 + f * 0.004))) : 1;
  const cr = ease(f, crackAt, crackAt + 10);
  const shake = f >= crackAt && f < crackAt + 12 ? (1 - (f - crackAt) / 12) * 10 : 0;
  const cx = WINX(3), cy = 720;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${Math.sin(f * 2.1) * shake} ${Math.cos(f * 2.7) * shake}) translate(540 700) scale(1 ${breathe}) translate(-540 -700)`}>
        <path d="M 1000 560 L 270 560 C 160 560 90 630 90 700 C 90 770 160 840 270 840 L 1000 840" fill="#FBF9F3" stroke={C.navy} strokeWidth={7} />
        <line x1={1000} y1={560} x2={1000} y2={840} stroke={C.navy} strokeWidth={4} strokeDasharray="14 12" />
        <path d="M 135 660 L 190 640 L 200 672 L 140 684 Z" fill={C.navy} />
        <rect x={250} y={760} width={750} height={16} fill={C.blue} />
        {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={WINX(i) - 35} y={640} width={70} height={80} rx={12} fill={C.sky} stroke={C.navy} strokeWidth={5} />)}
        {cr > 0 && <path d={`M ${cx - 35} ${cy} l -14 ${22 * cr} l 10 ${18 * cr} l -18 ${22 * cr} l 8 ${20 * cr} l -14 ${30 * cr}`} stroke={C.red} strokeWidth={7} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
        {cr > 0 && <circle cx={cx - 35} cy={cy} r={20 + 10 * Math.sin(f * 0.4)} fill="none" stroke={C.red} strokeWidth={5} opacity={0.8} />}
      </g>
      {f < crackAt && [0, 1, 2, 3, 4].map((i) => {
        const p = Math.max(0, Math.sin(f * (0.35 + f * 0.004)));
        return (
          <g key={i} opacity={0.25 + 0.75 * p}>
            <path d={`M ${300 + i * 150} ${530 - 26 * p} l -14 18 m 14 -18 l 14 18 m -14 -18 l 0 40`} stroke={C.orange} strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d={`M ${300 + i * 150} ${870 + 26 * p} l -14 -18 m 14 18 l 14 -18 m -14 18 l 0 -40`} stroke={C.orange} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
function S08() {
  const f = useCurrentFrame();
  const robek = w("s08", "robek") - 2, cut = w("s08", "retaknya") - 4, sudut = w("s08", "sudut") - 2;
  const cnt = Math.round(3000 * ease(f, w("s08", "tiga") - 4, w("s08", "terbang")));
  const cs = spr(f, w("s08", "tiga") - 4, 0.5, 0.8);
  // foto bukti: panel uji G-ALYU, zoom ke sudut "origin of failure"
  const zp = lerp(1.25, 1.4, clamp01((f - cut) / 90));
  const g = panGeom(PANEL_AR, 0.59, 0.685, zp, 540, 820);
  const [rx, ry] = g.at(1182 / 2000, 474 / 698);
  const rs = spr(f, sudut, 0.45, 0.6);
  return (
    <AbsoluteFill>
      {f < cut ? (
        <Card>
          <Fuselage f={f} crackAt={robek} />
          {f >= w("s08", "tiga") - 4 && (
            <div style={{ position: "absolute", left: 0, top: 300, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(cs * 2), transform: `scale(${0.8 + 0.2 * cs})` }}>
              <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 150, color: C.navy, lineHeight: 1 }}>±{cnt.toLocaleString("id-ID")}<span style={{ color: C.orange }}>×</span></span>
              <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: 6, color: C.navy, opacity: clamp01((f - w("s08", "kali")) / 6) }}>KALI TERBANG</span>
            </div>
          )}
          <Stamp text="ROBEK" at={robek} x={330} y={980} size={88} />
        </Card>
      ) : (
        <AbsoluteFill style={{ background: "#000" }}>
          <Img src={staticFile("alyu_panel_hi.jpg")} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter: "contrast(1.06)" }} />
          {f >= sudut && (
            <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
              <circle cx={rx} cy={ry} r={(70 + 14 * Math.sin((f - sudut) * 0.3)) * (0.4 + 0.6 * rs)} fill="none" stroke={C.yellow} strokeWidth={10} />
            </svg>
          )}
          <Tag text="ARSIP · PANEL UJI COMET G-ALYU" />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
// ---- s09/s10: aliran tegangan di sekitar bukaan
const PL = { cx: 540, cy: 800, a: 140, x0: 130, x1: 950, y0: 440, y1: 1160 };
function flowPath(y0: number, m: number) {
  const off = y0 - PL.cy, ao = Math.abs(off), sg = off < 0 ? -1 : 1;
  const sharp = ao < PL.a + 14 ? PL.a + 8 + (ao / (PL.a + 14)) * 30 : ao;
  const round = ao < PL.a + 170 ? PL.a + 26 + (ao / (PL.a + 170)) * 144 : ao;
  const target = lerp(sharp, round, m), tw = lerp(24, 190, m);
  let d = "";
  for (let x = PL.x0 + 20; x <= PL.x1 - 20; x += 6) {
    const dx = Math.abs(x - PL.cx);
    const sh = dx <= PL.a ? 1 : dx < PL.a + tw ? 0.5 + 0.5 * Math.cos((Math.PI * (dx - PL.a)) / tw) : 0;
    const y = PL.cy + sg * lerp(ao, target, sh);
    d += (d ? " L " : "M ") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}
const LINES = Array.from({ length: 17 }, (_, i) => PL.y0 + 40 + i * ((PL.y1 - PL.y0 - 80) / 16));
function Plate({ f, m, hot, crack, pulse = 0, dim = 1 }: { f: number; m: number; hot: number; crack: number; pulse?: number; dim?: number }) {
  const rx = lerp(14, PL.a * 0.92, m);
  const sx = 1 + pulse * 0.02 * Math.max(0, Math.sin(f * 0.5));
  const cs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: dim }}>
      <defs>
        <linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E3E7EC" /><stop offset="1" stopColor="#B7BFC9" /></linearGradient>
        <radialGradient id="hot"><stop offset="0" stopColor={C.red} stopOpacity={0.9} /><stop offset="1" stopColor={C.red} stopOpacity={0} /></radialGradient>
      </defs>
      <g transform={`translate(${PL.cx} ${PL.cy}) scale(${sx} 1) translate(${-PL.cx} ${-PL.cy})`}>
        <rect x={PL.x0} y={PL.y0} width={PL.x1 - PL.x0} height={PL.y1 - PL.y0} rx={22} fill="url(#mt)" stroke={C.navy} strokeWidth={6} />
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={PL.x0 + 30 + i * 60} cy={PL.y0 + 24} r={5} fill="rgba(31,42,77,0.35)" />)}
        {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={PL.x0 + 30 + i * 60} cy={PL.y1 - 24} r={5} fill="rgba(31,42,77,0.35)" />)}
        {LINES.map((y, i) => <path key={i} d={flowPath(y, m)} stroke={C.navy} strokeOpacity={0.55} strokeWidth={4} fill="none" strokeDasharray="16 14" strokeDashoffset={-f * 3} />)}
        {hot > 0 && cs.map(([dx, dy], i) => <circle key={i} cx={PL.cx + dx * PL.a} cy={PL.cy + dy * PL.a} r={(60 + 12 * Math.sin(f * 0.35 + i)) * hot} fill="url(#hot)" />)}
        <rect x={PL.cx - PL.a} y={PL.cy - PL.a} width={PL.a * 2} height={PL.a * 2} rx={rx} fill={C.sky} stroke={C.navy} strokeWidth={7} />
        {crack > 0 && <path d={`M ${PL.cx + PL.a - 4} ${PL.cy - PL.a + 4} l ${26 * crack} ${-30 * crack} l ${-6 * crack} ${-26 * crack} l ${30 * crack} ${-24 * crack} l ${4 * crack} ${-34 * crack}`} stroke={C.red} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
function Label({ text, at, x, y, color = C.navy, bg = C.white, size = 44 }: { text: string; at: number; x: number; y: number; color?: string; bg?: string; size?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, 0) scale(${0.7 + 0.3 * s})`, opacity: clamp01(s * 2), padding: "8px 22px 10px", borderRadius: 12, background: bg, boxShadow: "0 8px 18px rgba(31,42,77,0.18)" }}>
      <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, color, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function S09() {
  const f = useCurrentFrame();
  const hot = ease(f, w("s09", "menumpuk") - 4, w("s09", "menumpuk") + 10);
  const crack = ease(f, w("s09", "retak") - 2, w("s09", "retak") + 12);
  const pulse = f >= w("s09", "ditekan") - 4 && f < w("s09", "retak") ? 1 : 0;
  return (
    <Card>
      <Plate f={f} m={0} hot={hot} crack={crack} pulse={pulse} />
      <Head text="SUDUT TAJAM" at={w("s09", "tajam") - 3} color={C.red} n="1" />
      <Stamp text="KELELAHAN LOGAM" at={w("s09", "kelelahan") - 2} x={150} y={1190} size={56} color={C.red} rot={-4} />
    </Card>
  );
}
function S10() {
  const f = useCurrentFrame();
  const m = ease(f, w("s10", "melengkung") - 8, w("s10", "melengkung") + 16);
  const hot = 1 - ease(f, 0, w("s10", "menyebar"));
  const after = w("s10", "sejak") - 4;
  const dim = 1 - 0.85 * ease(f, after, after + 12);
  const ws = spr(f, after + 4, 0.55, 0.75);
  const ok = spr(f, w("s10", "rata") - 2, 0.4, 0.6);
  return (
    <Card>
      <Plate f={f} m={m} hot={hot} crack={1 - ease(f, 0, 10)} dim={dim} />
      <Head text="SUDUT MELENGKUNG" at={w("s10", "melengkung") - 4} color={C.green} n="2" />
      {f >= w("s10", "rata") - 2 && f < after + 10 && (
        <svg width={140} height={140} style={{ position: "absolute", left: 830, top: 400, transform: `scale(${ok})` }}>
          <circle cx={70} cy={70} r={62} fill={C.green} />
          <path d="M 40 72 L 62 94 L 102 50" stroke={C.white} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {f >= after + 4 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: clamp01(ws * 2) }}>
          <g transform={`translate(540 800) scale(${0.6 + 0.4 * ws}) translate(-540 -800)`}>
            <rect x={540 - 210} y={800 - 300} width={420} height={600} rx={190} fill="#F7F4EC" stroke={C.navy} strokeWidth={8} />
            <rect x={540 - 160} y={800 - 250} width={320} height={500} rx={150} fill="url(#skyg)" stroke={C.navy} strokeWidth={6} />
            <defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5B9BD5" /><stop offset="0.7" stopColor="#BFD8EE" /><stop offset="1" stopColor="#F4C98B" /></linearGradient></defs>
            <path d="M 430 900 L 640 820 L 652 836 L 470 930 Z" fill="#E8EBEF" stroke={C.navy} strokeWidth={4} />
            <rect x={540 - 160} y={800 - 250} width={320} height={110} rx={60} fill="#ECE8DE" stroke={C.navy} strokeWidth={4} />
          </g>
        </svg>
      )}
      <Label text="SUDUT MEMBULAT" at={w("s10", "membulat") - 3} x={540} y={1150} color={C.white} bg={C.green} size={52} />
    </Card>
  );
}
function S11() {
  const f = useCurrentFrame();
  const at = w("s11", "lubang") - 3;
  const s = spr(f, at, 0.5, 0.78);
  const R = 250, cx = 540, cy = 780;
  return (
    <AbsoluteFill>
      <Foot src="mk_4368.mp4" ss={6} pos="96% 50%" z0={1.08} z1={1.18} len={SEG.s11.dur} />
      <Tag text="ILUSTRASI" />
      {f >= at && (
        <div style={{ position: "absolute", left: cx - R, top: cy - R, width: R * 2, height: R * 2, borderRadius: R, overflow: "hidden", border: `12px solid ${C.white}`, boxShadow: "0 24px 50px rgba(0,0,0,0.5)", opacity: clamp01(s * 2), transform: `scale(${0.5 + 0.5 * s})`, background: "linear-gradient(180deg, #A9CBEA, #DDEBF6)" }}>
          <svg width={R * 2} height={R * 2} style={{ position: "absolute", left: -12, top: -12 }}>
            <path d={`M 40 ${R * 2} L 40 200 C 40 90 130 40 250 40 C 370 40 460 90 460 200 L 460 ${R * 2}`} fill="none" stroke="rgba(31,42,77,0.55)" strokeWidth={10} />
            <path d="M 90 160 L 150 110" stroke="rgba(255,255,255,0.8)" strokeWidth={10} strokeLinecap="round" />
            <circle cx={250} cy={330} r={9} fill="#1A1F2B" />
            <circle cx={250} cy={330} r={9} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={3} />
            <circle cx={250} cy={330} r={40 + 10 * Math.sin((f - at) * 0.3)} fill="none" stroke={C.orange} strokeWidth={6} />
          </svg>
        </div>
      )}
    </AbsoluteFill>
  );
}
// ---- s12: tiga lapis kaca, lubang di lapis tengah
const PANE = { w: 250, h: 400, rx: 115, y: 560, sk: -16 };
const PX = [190, 420, 650];
const SKT = Math.tan((PANE.sk * Math.PI) / 180);
function S12() {
  const f = useCurrentFrame();
  const L1 = w("s12", "tiga") - 3, L2 = w("s12", "lapis") - 2;
  const app = [L1, L1 + 5, L1 + 10];
  const hole = w("s12", "lubang") - 3, flow = w("s12", "tekanan") - 3, hold = w("s12", "ditahan") - 3;
  const hx = PX[1] + PANE.w / 2, hy = PANE.y + 330 + SKT * (PANE.w / 2);
  const glow = f >= hold ? 0.5 + 0.5 * Math.sin((f - hold) * 0.3) : 0;
  const parts = Array.from({ length: 14 }, (_, i) => i);
  return (
    <Card>
      <Head text="3 LAPIS" at={L2} n="3" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        {f >= flow && parts.map((i) => {
          const p = (((f - flow) / 45 + i / parts.length) % 1);
          const y0 = 620 + ((i * 53) % 320);
          let x: number, y: number;
          if (p < 0.5) { const q = p / 0.5; x = lerp(80, hx - 10, q); y = lerp(y0, hy, q * q); }
          else { const q = (p - 0.5) / 0.5; x = lerp(hx, PX[2] + 40, q); y = lerp(hy, y0 - 20, Math.sqrt(q)); }
          return <circle key={i} cx={x} cy={y} r={9} fill={C.orange} opacity={clamp01((f - flow) / 8) * (p > 0.92 ? (1 - p) / 0.08 : 1)} />;
        })}
        {PX.map((x, i) => {
          if (f < app[i]) return null;
          const s = spr(f, app[i], 0.5, 0.8);
          const fill = ["rgba(210,228,244,0.55)", "rgba(175,208,238,0.6)", "rgba(140,188,232,0.7)"][i];
          const stroke = i === 2 && glow > 0 ? C.orange : C.navy;
          return (
            <g key={i} transform={`translate(${x + (1 - s) * 160} ${PANE.y}) skewY(${PANE.sk})`} opacity={clamp01(s * 2)}>
              <rect x={0} y={0} width={PANE.w} height={PANE.h} rx={PANE.rx} fill={fill} stroke={stroke} strokeWidth={i === 2 ? 9 + 4 * glow : 6} />
              <path d={`M 40 120 L 90 70`} stroke="rgba(255,255,255,0.75)" strokeWidth={8} strokeLinecap="round" />
              {i === 1 && <circle cx={PANE.w / 2} cy={330} r={9} fill="#1A1F2B" />}
            </g>
          );
        })}
        {PX.map((x, i) => f >= app[i] + 4 && (
          <g key={"n" + i} opacity={clamp01((f - app[i] - 4) / 6)}>
            <circle cx={x + PANE.w / 2} cy={PANE.y + SKT * (PANE.w / 2) - 60} r={32} fill={C.navy} />
            <text x={x + PANE.w / 2} y={PANE.y + SKT * (PANE.w / 2) - 46} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={38} fill={C.white}>{i + 1}</text>
          </g>
        ))}
        {f >= hole && <circle cx={hx} cy={hy} r={(36 + 8 * Math.sin((f - hole) * 0.3)) * spr(f, hole, 0.4, 0.6)} fill="none" stroke={C.orange} strokeWidth={7} />}
        {f >= hold && [0, 1, 2].map((k) => (
          <path key={k} d={`M ${PX[2] + 40} ${700 + k * 110 - 60} l 60 0 m -22 -20 l 22 20 l -22 20`} transform={`translate(${6 * Math.sin((f - hold) * 0.3)} 0)`} stroke={C.orange} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={clamp01((f - hold) / 6)} />
        ))}
      </svg>
      <Label text="KABIN" at={w("s12", "kabin") - 2} x={130} y={1040} size={38} color={C.white} bg={C.navy} />
      <Label text="TENGAH" at={w("s12", "tengah") - 3} x={PX[1] + PANE.w / 2} y={1080} size={40} />
      <Label text="LUAR" at={w("s12", "luar") - 3} x={PX[2] + PANE.w / 2} y={1080} size={40} color={C.white} bg={C.orange} />
    </Card>
  );
}
function S13() {
  const cut = w("s13", "lubang") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_6909.mp4" ss={1} pos="55% 50%" z0={1.02} z1={1.1} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_18308.mp4" ss={0} pos="96% 50%" z0={1.05} z1={1.12} len={90} /></Sequence>
      <Tag text="ILUSTRASI" />
    </AbsoluteFill>
  );
}
function S14() {
  return <AbsoluteFill><CabinWindow ss={7} traceAt={w("s14", "bulat") - 3} holeAt={w("s14", "lubang") - 2} len={SEG.s14.dur} /><Tag text="ILUSTRASI" /></AbsoluteFill>;
}

function S15() {
  return <AbsoluteFill><Foot src="mk_46128.mp4" ss={1} pos="30% 50%" z0={1.04} z1={1.12} len={SEG.s15.dur} /><Tag text="ILUSTRASI" /></AbsoluteFill>;
}
// penutup: kembali ke shot hook (loop) + ajakan komentar
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  const pulse = 1 + 0.03 * Math.sin((f - at) * 0.18);
  return (
    <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 34px 18px 26px", borderRadius: 16, background: C.black, border: `5px solid ${C.yellow}`, boxShadow: "0 16px 36px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) scale(${(0.8 + 0.2 * s) * pulse})` }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.yellow} /><circle cx={16} cy={20} r={3.5} fill={C.black} /><circle cx={26} cy={20} r={3.5} fill={C.black} /><circle cx={36} cy={20} r={3.5} fill={C.black} /></svg>
        <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, letterSpacing: 3, color: C.yellow, whiteSpace: "nowrap" }}>TULIS DI KOMENTAR</span>
      </div>
    </div>
  );
}
function S16() {
  return (
    <AbsoluteFill>
      <CabinWindow ss={3.2} traceAt={w("s16", "bentuknya") - 3} len={SEG.s16.dur} />
      <Tag text="ILUSTRASI" />
      <CommentPill at={w("s16", "tulis") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16 };
const SHADE = ["s02", "s05", "s08", "s11", "s14", "s16"];
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = SHADE.includes(id) || id === "s01" ? 1 : ease(f, 0, 7);
  return <AbsoluteFill style={{ transform: `scale(${1.05 - 0.05 * k})`, opacity: 0.4 + 0.6 * k }}><Comp /></AbsoluteFill>;
}
// transisi: tirai jendela pesawat turun lalu naik
function Shade() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => SHADE.includes(x.id) && f >= x.from - 10 && f < x.from + 12);
  if (!s) return null;
  const h = 1920 * Math.min(ease(f, s.from - 10, s.from - 1), 1 - ease(f, s.from + 2, s.from + 12));
  if (h < 1) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, overflow: "hidden", boxShadow: "0 22px 44px rgba(0,0,0,0.45)" }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 1920, background: "repeating-linear-gradient(180deg, #EFECE5 0px, #E4E0D6 40px, #F3F0EA 46px)" }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 46, background: "#D9D4C8", borderTop: "3px solid #C5BFB1" }} />
      <div style={{ position: "absolute", left: 430, bottom: 12, width: 220, height: 22, borderRadius: 11, background: "#A8A193" }} />
    </div>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/chime.wav": 72, "sfx/ding.wav": 48, "sfx/jet.wav": 90, "sfx/shade.wav": 17, "sfx/flap.wav": 14, "sfx/creak.wav": 48, "sfx/crack.wav": 30, "sfx/hiss.wav": 42, "sfx/water.wav": 48, "sfx/tick.wav": 4, "sfx/pop.wav": 9 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SHADE.map((d) => ({ src: "sfx/shade.wav", at: () => SEG[d].from - 10, db: -18 })),
  ...SHADE.map((d) => ({ src: "sfx/shade.wav", at: () => SEG[d].from + 2, db: -22 })),
  ...YEARS.map((c) => ({ src: "sfx/flap.wav", at: () => c.at(), db: -15 })),
  { src: "sfx/shade.wav", at: () => 2, db: -18 },
  { src: "sfx/chime.wav", at: () => 6, db: -20 },
  { src: "sfx/pop.wav", at: () => at("s01", "bulat", -4), db: -16 },
  { src: "sfx/jet.wav", at: () => at("s02", "comet", -10), db: -22 },
  { src: "sfx/jet.wav", at: () => at("s03", "comet", -2), db: -20 },
  { src: "sfx/pop.wav", at: () => at("s04", "hampir", -2), db: -16 },
  { src: "sfx/creak.wav", at: () => at("s05", "pecah", -12), db: -17 },
  { src: "sfx/crack.wav", at: () => at("s05", "pecah", 0), db: -13 },
  { src: "sfx/water.wav", at: () => at("s05", "laut", -4), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s05", "elba", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s06", "napoli", -3), db: -17 },
  { src: "sfx/flap.wav", at: () => at("s06", "dilarang", -2), db: -14 },
  { src: "sfx/flap.wav", at: () => at("s06", "dilarang", 8), db: -15 },
  { src: "sfx/water.wav", at: () => at("s07", "kolam", -4), db: -16 },
  { src: "sfx/hiss.wav", at: () => at("s07", "ditekan", -2), db: -18 },
  { src: "sfx/hiss.wav", at: () => at("s07", "dikendurkan", -2), db: -21 },
  ...Array.from({ length: 10 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s08", "tiga", -4 + i * 5), db: -20 })),
  { src: "sfx/creak.wav", at: () => at("s08", "badan", -6), db: -18 },
  { src: "sfx/crack.wav", at: () => at("s08", "robek", -2), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s08", "sudut", -2), db: -15 },
  { src: "sfx/creak.wav", at: () => at("s09", "menumpuk", -4), db: -19 },
  { src: "sfx/crack.wav", at: () => at("s09", "retak", -2), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s09", "kelelahan", -2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s10", "melengkung", -4), db: -16 },
  { src: "sfx/ding.wav", at: () => at("s10", "rata", -2), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s10", "membulat", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "lubang", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s12", "tiga", -3), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s12", "tiga", 2), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s12", "tiga", 7), db: -18 },
  { src: "sfx/hiss.wav", at: () => at("s12", "tekanan", -3), db: -20 },
  { src: "sfx/ding.wav", at: () => at("s12", "luar", -3), db: -19 },
  { src: "sfx/ding.wav", at: () => at("s13", "cadangan", -2), db: -21 },
  { src: "sfx/pop.wav", at: () => at("s14", "bulat", -3), db: -16 },
  { src: "sfx/chime.wav", at: () => at("s14", "keselamatan", -2), db: -18 },
  { src: "sfx/jet.wav", at: () => at("s15", undefined, -6), db: -22 },
  { src: "sfx/pop.wav", at: () => at("s16", "bentuknya", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s16", "tulis", -2), db: -13 },
  { src: "sfx/ding.wav", at: () => at("s16", "komentar", 4), db: -19 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>
      ))}
      <Shade />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <YearBoard />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="jendela" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
