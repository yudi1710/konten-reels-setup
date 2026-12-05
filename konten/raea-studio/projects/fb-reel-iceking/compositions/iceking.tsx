import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Style: "Victorian ice ledger". Full-screen footage; captions on a frosted ice slab in Bodoni,
// years on an engraved brass plaque, transitions = frost creeping in from the edges then cracking,
// animations as navy engraving-style line art on pale ice-blue paper.
const C = { ice: "#F3F8FB", frost: "#CFE4F1", navy: "#14294A", navyL: "#2C4A75", brass: "#B98A3A", brassL: "#E2C07A", brassT: "#6E4F17", red: "#A3302A", cream: "#F1E9D8", white: "#FFFFFF", green: "#2E8A5A" };
const BOD = "BOD";
const BASK = "BASK";
const ENGR = "ENGR";
const FONTCSS = `@font-face { font-family: "BOD"; src: url(${staticFile("fonts/bodoni-b.ttf")}); font-weight: 400; }
@font-face { font-family: "BASK"; src: url(${staticFile("fonts/bask.ttf")}); font-weight: 400; }
@font-face { font-family: "ENGR"; src: url(${staticFile("fonts/engr.ttf")}); font-weight: 400; }`;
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
// TTS sometimes merges words into one token ("In 1806"): match any part of the token
function w(id: string, prefix: string, occ = 1): number {
  const s = SEG[id];
  let n = 0;
  for (const x of s.words) if (x.text.split(/\s+/).some((p) => norm(p).startsWith(norm(prefix))) && ++n === occ) return x.from - s.from;
  throw new Error(`word "${prefix}" not in ${id}`);
}
const abs = (id: string, prefix: string, occ = 1) => SEG[id].from + w(id, prefix, occ);

// ---------- media ----------
function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "contrast(1.03) saturate(1.04)", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#3A4A5A" }}>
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
  return <AbsoluteFill style={{ overflow: "hidden", background: "#3A4A5A" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}

// ---------- labels ----------
function Tag({ text, at = 0 }: { text: string; at?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.85);
  const arch = text.startsWith("ARCHIVE");
  return (
    <div style={{ position: "absolute", left: 60, top: 356, display: "flex", alignItems: "center", gap: 12, padding: "9px 18px 7px", borderRadius: 6, background: "rgba(243,248,251,0.93)", border: `2px solid ${arch ? C.brass : C.navyL}`, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -30}px)`, boxShadow: "0 8px 20px rgba(0,0,0,0.3)" }}>
      <svg width={18} height={18} viewBox="0 0 18 18"><path d="M9 1 L9 17 M1 9 L17 9 M3.5 3.5 L14.5 14.5 M14.5 3.5 L3.5 14.5" stroke={arch ? C.brass : C.navyL} strokeWidth={2} strokeLinecap="round" /></svg>
      <span style={{ fontFamily: ENGR, fontSize: 24, letterSpacing: 2, color: C.navy, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Plaque({ text, sub, at, x = 60, y = 1150 }: { text: string; sub?: string; at: number; x?: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.78);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 24}px)` }}>
      <div style={{ padding: "12px 30px 10px", borderRadius: 8, background: "linear-gradient(160deg, #F6F1E6, #E5DCC8)", border: `3px solid ${C.brass}`, boxShadow: "0 14px 30px rgba(0,0,0,0.38)" }}>
        <div style={{ fontFamily: BOD, fontSize: 48, color: C.navy, whiteSpace: "nowrap" }}>{text}</div>
        {sub && <div style={{ fontFamily: ENGR, fontSize: 24, color: C.brassT, letterSpacing: 2, marginTop: 2, whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}

// ---------- year: engraved brass plaque ----------
const YEARS: { at: () => number; v: string }[] = [
  { at: () => abs("s01", "1806") - 2, v: "1806" },
  { at: () => abs("s08", "1812") - 2, v: "1812" },
  { at: () => abs("s14", "1833") - 2, v: "1833" },
  { at: () => abs("s20", "1900s") - 2, v: "1900s" },
];
const ANIM = new Set(["s07", "s10", "s11", "s13", "s15", "s19"]);
function YearPlaque() {
  const f = useCurrentFrame();
  const end = SEG.s21.from - 6;
  if (f < YEARS[0].at() || f >= end + 8) return null;
  const seg = SEGS.find((s) => f >= s.from && f < s.from + s.dur);
  if (seg && (seg.id === "s02")) return null;
  let cur = 0;
  YEARS.forEach((c, i) => { if (f >= c.at()) cur = i; });
  const at = YEARS[cur].at(), s = spr(f, at, 0.4, 0.75);
  const o = (1 - ease(f, end, end + 8)) * (seg && ANIM.has(seg.id) ? 0 : 1);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 60, top: 222, opacity: o * clamp01(s * 2), transform: `scale(${0.85 + 0.15 * s})`, transformOrigin: "0% 50%" }}>
      <div style={{ padding: "4px 26px 4px", borderRadius: 6, background: `linear-gradient(170deg, ${C.brassL} 0%, ${C.brass} 55%, #8E6A2B 100%)`, border: "2px solid #7A5A22", boxShadow: "0 10px 22px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.5)" }}>
        <div style={{ fontFamily: ENGR, fontSize: 18, color: "#4A3712", letterSpacing: 4, textAlign: "center" }}>YEAR</div>
        <div style={{ fontFamily: BOD, fontSize: 64, lineHeight: 1, color: "#2B1F08", letterSpacing: 3, textShadow: "0 1px 0 rgba(255,255,255,0.45)" }}>{YEARS[cur].v}</div>
      </div>
    </div>
  );
}

// ---------- captions: frosted ice slab ----------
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
      <div data-raea-role="caption" style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 920, padding: "14px 22px 12px", borderRadius: 14, background: "linear-gradient(165deg, rgba(246,251,254,0.95) 0%, rgba(214,233,245,0.93) 60%, rgba(196,222,239,0.93) 100%)", border: "2px solid rgba(255,255,255,0.9)", boxShadow: "0 14px 30px rgba(10,30,60,0.35), inset 0 2px 0 rgba(255,255,255,0.9)", opacity: clamp01(s * 2.2), transform: `translateY(${(1 - s) * 16}px)` }}>
        <div style={{ position: "absolute", left: 18, top: 6, width: 120, height: 6, borderRadius: 3, background: "rgba(255,255,255,0.8)" }} />
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          return (
            <div key={j} style={{ padding: "2px 10px 4px", margin: "0 2px", borderRadius: 6, background: now ? C.navy : "transparent" }}>
              <span style={{ fontFamily: BOD, fontSize: 52, lineHeight: 1.2, color: now ? C.white : f >= x.from ? C.navy : "rgba(20,41,74,0.38)" }}>{x.text.replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- engraving paper ----------
function Paper({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #EAF3F9 0%, #DCEBF5 100%)", overflow: "hidden" }}>
      {Array.from({ length: 64 }, (_, i) => <div key={i} style={{ position: "absolute", left: -200, top: i * 32, width: 1500, height: 1, background: "rgba(20,41,74,0.05)", transform: "rotate(-8deg)" }} />)}
      <div style={{ position: "absolute", left: 30, top: 170, width: 1020, height: 1130, border: `3px solid rgba(20,41,74,0.35)`, borderRadius: 4 }} />
      <div style={{ position: "absolute", left: 42, top: 182, width: 996, height: 1106, border: `1px solid rgba(20,41,74,0.3)`, borderRadius: 2 }} />
      {children}
    </AbsoluteFill>
  );
}
function Head({ text, at, sub }: { text: string; at: number; sub?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = ease(f, at, at + 12);
  return (
    <div style={{ position: "absolute", left: 0, top: 236, width: 1080, textAlign: "center", opacity: s, filter: `blur(${(1 - s) * 6}px)` }}>
      <div style={{ fontFamily: BOD, fontSize: 70, color: C.navy, whiteSpace: "nowrap" }}>{text}</div>
      <div style={{ margin: "8px auto 0", width: 240 * s, height: 3, background: C.brass }} />
      {sub && <div style={{ fontFamily: ENGR, fontSize: 26, color: C.navyL, letterSpacing: 3, marginTop: 10, whiteSpace: "nowrap" }}>{sub}</div>}
    </div>
  );
}
function Label({ text, at, x, y, color = C.navy, bg = C.ice, size = 40, font = BOD }: { text: string; at: number; x: number; y: number; color?: string; bg?: string; size?: number; font?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.75);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * s})`, opacity: clamp01(s * 2), padding: "8px 22px 8px", borderRadius: 8, background: bg, border: `2px solid ${C.navy}`, boxShadow: "0 8px 18px rgba(0,0,0,0.18)" }}>
      <span style={{ fontFamily: font, fontSize: size, color, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Stamp({ text, at, x, y, color = C.red, size = 64, rot = -8 }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${2 - s}) rotate(${rot}deg)`, opacity: clamp01(s * 3), padding: "6px 26px 4px", border: `6px double ${color}`, borderRadius: 8, background: "rgba(243,248,251,0.9)" }}>
      <span style={{ fontFamily: BOD, fontSize: size, color, letterSpacing: 3, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function IceBlock({ x, y, s, melt = 0 }: { x: number; y: number; s: number; melt?: number }) {
  const h = s * (1 - melt * 0.75), wv = s * (1 - melt * 0.25);
  return (
    <div style={{ position: "absolute", left: x - wv / 2, top: y - h, width: wv, height: h, borderRadius: 6 + melt * 20, background: "linear-gradient(140deg, #FFFFFF 0%, #CFE6F5 45%, #9CC6E4 100%)", border: `3px solid ${C.navy}`, boxShadow: "inset 6px 6px 0 rgba(255,255,255,0.7)" }} />
  );
}

// ---------- scenes ----------
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_47221.mp4" ss={0} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s01.dur} />
      <Tag text="ILLUSTRATION" at={6} />
    </AbsoluteFill>
  );
}
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_15974.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s02.dur} filter="sepia(0.3) saturate(0.85)" />
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
const TUDOR_AR = 1387 / 1600;
function S03() {
  const cut = w("s03", "grew") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="tudor.jpg" ar={TUDOR_AR} fx={0.62} fy={0.3} fy1={0.36} z0={1.05} z1={1.15} len={cut} filter="brightness(1.35) contrast(0.92)" />
        <Tag text="ARCHIVE · PORTRAIT C. 1830" />
        <Plaque text="Frederic Tudor" sub="BOSTON 1783–1864" at={w("s03", "frederic") - 3} y={1120} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_3404.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={120} />
        <Tag text="ILLUSTRATION" />
      </Sequence>
    </AbsoluteFill>
  );
}
function S04() {
  const cut = w("s04", "tudor") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_7060.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_2167.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={120} /></Sequence>
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Foot src="mk_15974.mp4" ss={6} pos="35% 50%" z0={1.06} z1={1.14} len={SEG.s05.dur} filter="sepia(0.35) saturate(0.8)" />
      <Tag text="ILLUSTRATION" />
      <Plaque text="Martinique" sub="CARIBBEAN" at={w("s05", "martinique") - 3} />
    </AbsoluteFill>
  );
}
function S06() {
  const f = useCurrentFrame();
  const at = w("s06", "slippery") - 4, s = spr(f, at, 0.45, 0.78);
  return (
    <AbsoluteFill>
      <Foot src="mk_17043.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s06.dur} filter="sepia(0.4) saturate(0.8)" />
      <Tag text="ILLUSTRATION" />
      {f >= at - 1 && (
        <div style={{ position: "absolute", left: 90, top: 640, width: 900, padding: "30px 40px 26px", background: "linear-gradient(170deg, #F4EEDF, #E6DBC2)", border: `2px solid ${C.navy}`, boxShadow: "0 24px 50px rgba(0,0,0,0.45)", opacity: clamp01(s * 2), transform: `rotate(-2deg) translateY(${(1 - s) * 40}px)` }}>
          <div style={{ fontFamily: ENGR, fontSize: 24, color: C.navyL, letterSpacing: 3 }}>BOSTON NEWSPAPER, 1806</div>
          <div style={{ height: 2, background: C.navy, margin: "10px 0 16px" }} />
          <div style={{ fontFamily: BASK, fontSize: 52, lineHeight: 1.25, color: "#1A1A1A" }}>“We hope this will not prove a <span style={{ fontFamily: BOD }}>slippery speculation.</span>”</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
// s07: ice melts on the voyage, money lost
function S07() {
  const f = useCurrentFrame();
  const melt = ease(f, w("s07", "melted") - 10, w("s07", "voyage") + 20);
  const lost = w("s07", "lost") - 4;
  const n = Math.round(4500 * ease(f, lost, lost + 26));
  const store = w("s07", "nowhere") - 4;
  return (
    <Paper>
      <Head text="The Voyage" at={4} sub="BOSTON → MARTINIQUE · 3 WEEKS" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 170 900 L 910 900 L 850 1010 L 230 1010 Z" fill={C.navy} />
        <path d="M 200 1035 Q 300 1015 400 1035 T 600 1035 T 800 1035 T 1000 1035" stroke={C.navyL} strokeWidth={5} fill="none" />
        <line x1={540} y1={560} x2={540} y2={900} stroke={C.navy} strokeWidth={8} />
      </svg>
      {[300, 420, 540, 660, 780].map((x, i) => <IceBlock key={i} x={x} y={900} s={110} melt={clamp01(melt * 1.2 - i * 0.05)} />)}
      {melt > 0.2 && [330, 470, 610, 750].map((x, i) => <div key={i} style={{ position: "absolute", left: x, top: 930 + ((f * 3 + i * 40) % 60), width: 12, height: 18, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: "#7FB6DD", opacity: 0.8 }} />)}
      <Label text="No ice house to store it" at={store} x={540} y={700} size={38} font={BASK} />
      {f >= lost && <div style={{ position: "absolute", left: 0, top: 1110, width: 1080, textAlign: "center", fontFamily: BOD, fontSize: 120, color: C.red }}>−${n.toLocaleString("en-US")}</div>}
    </Paper>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Foot src="mk_46621.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s08.dur} filter="saturate(0.6) brightness(1.08)" />
      <Tag text="ILLUSTRATION" />
      <Stamp text="DEBTORS’ PRISON" at={w("s08", "prison") - 4} x={540} y={900} size={58} />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_47359.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s09.dur} filter="brightness(1.25) contrast(0.92)" />
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
// s10: insulation test
function S10() {
  const f = useCurrentFrame();
  const t = [w("s10", "wood") - 3, w("s10", "rice") - 3, w("s10", "sawdust") - 3];
  const win = w("s10", "winner") - 3;
  const melt = ease(f, t[2] + 10, win + 6);
  const names = ["Wood shavings", "Rice chaff", "Sawdust"];
  const fills = ["#D9B98A", "#E9DFA8", "#C9A271"];
  return (
    <Paper>
      <Head text="The Insulation Test" at={4} />
      {[0, 1, 2].map((i) => {
        const s = spr(f, t[i], 0.45, 0.8);
        if (f < t[i] - 1) return null;
        const x = 200 + i * 340;
        const m = i === 2 ? melt * 0.1 : melt * (i === 0 ? 0.6 : 0.75);
        return (
          <div key={i} style={{ opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 40}px)` }}>
            <div style={{ position: "absolute", left: x - 140, top: 560, width: 280, height: 380, borderRadius: 10, border: `4px solid ${C.navy}`, background: `repeating-linear-gradient(35deg, ${fills[i]} 0px, ${fills[i]} 6px, rgba(255,255,255,0.35) 6px, rgba(255,255,255,0.35) 10px)` }} />
            <IceBlock x={x} y={880} s={190} melt={m} />
            <div style={{ position: "absolute", left: x - 160, top: 965, width: 320, textAlign: "center", fontFamily: BASK, fontSize: 36, color: C.navy }}>{names[i]}</div>
          </div>
        );
      })}
      {f >= win && <div style={{ position: "absolute", left: 540 + 340 - 150, top: 520, width: 300, height: 480, borderRadius: 14, border: `6px solid ${C.brass}`, boxShadow: "0 0 30px rgba(185,138,58,0.6)", opacity: clamp01((f - win) / 6) }} />}
      <Stamp text="WINNER" at={win} x={880} y={1110} color={C.green} size={52} rot={-6} />
      <Label text="Free waste from sawmills" at={w("s10", "free") - 3} x={460} y={1200} size={36} font={BASK} />
    </Paper>
  );
}
// s11: thick-walled ice house
function S11() {
  const f = useCurrentFrame();
  const draw = ease(f, 2, 30);
  const wall = w("s11", "thick") - 4, slow = w("s11", "slowly") - 4;
  const blocks = Math.floor(clamp01((f - wall) / 30) * 12);
  const out = f >= slow ? Math.floor((f - slow) / 10) : 0;
  return (
    <Paper>
      <Head text="The Ice House" at={2} sub="THICK WALLS · SAWDUST BETWEEN" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={`M 200 1150 L 200 700 L 540 480 L 880 700 L 880 1150 Z`} fill="none" stroke={C.navy} strokeWidth={10} strokeDasharray={2200} strokeDashoffset={2200 * (1 - draw)} />
        {f >= wall && <path d="M 250 1150 L 250 720 L 540 535 L 830 720 L 830 1150" fill="none" stroke={C.brass} strokeWidth={26} opacity={clamp01((f - wall) / 8) * 0.55} />}
      </svg>
      {Array.from({ length: blocks }, (_, i) => {
        if (i < out) return null;
        const c = i % 4, r = Math.floor(i / 4);
        return <IceBlock key={i} x={360 + c * 120} y={1135 - r * 115} s={105} />;
      })}
      <Label text="Stored for months" at={slow} x={540} y={1230} size={36} font={BASK} />
    </Paper>
  );
}
const STEREO_AR = 1286 / 1600;
function S12() {
  const cut = w("s12", "sliced") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Pan src="mark_l.jpg" ar={STEREO_AR} fx={0.45} fy={0.55} fx1={0.55} z0={1.08} z1={1.18} len={cut} filter="sepia(0.25) contrast(1.02)" /></Sequence>
      <Sequence from={cut} layout="none"><Pan src="saw_l.jpg" ar={STEREO_AR} fx={0.35} fy={0.5} fx1={0.5} z0={1.08} z1={1.16} len={100} filter="sepia(0.25) contrast(1.02)" /></Sequence>
      <Tag text="ARCHIVE · ICE HARVEST C. 1907" />
      <Plaque text="Nathaniel Wyeth" sub="TUDOR’S PARTNER" at={w("s12", "nathaniel") - 3} y={1120} />
    </AbsoluteFill>
  );
}
// s13: harvesting cost per ton
function S13() {
  const f = useCurrentFrame();
  const a = w("s13", "thirty") - 4, b = w("s13", "ten") - 4;
  const ha = 520 * ease(f, a, a + 14), hb = (520 / 3) * ease(f, b, b + 12);
  return (
    <Paper>
      <Head text="Cost to Harvest" at={4} sub="PER TON OF ICE" />
      <div style={{ position: "absolute", left: 150, top: 1160, width: 780, height: 5, background: C.navy }} />
      <div style={{ position: "absolute", left: 230, top: 1160 - ha, width: 240, height: ha, background: `repeating-linear-gradient(45deg, ${C.navyL} 0px, ${C.navyL} 8px, ${C.navy} 8px, ${C.navy} 16px)` }} />
      <div style={{ position: "absolute", left: 610, top: 1160 - hb, width: 240, height: hb, background: `repeating-linear-gradient(45deg, ${C.brassL} 0px, ${C.brassL} 8px, ${C.brass} 8px, ${C.brass} 16px)` }} />
      {f >= a && <div style={{ position: "absolute", left: 200, top: 1160 - ha - 110, width: 300, textAlign: "center", fontFamily: BOD, fontSize: 96, color: C.navy }}>30¢</div>}
      {f >= b && <div style={{ position: "absolute", left: 580, top: 1160 - hb - 110, width: 300, textAlign: "center", fontFamily: BOD, fontSize: 96, color: C.brassT }}>10¢</div>}
      <div style={{ position: "absolute", left: 200, top: 1180, width: 300, textAlign: "center", fontFamily: ENGR, fontSize: 24, color: C.navy, letterSpacing: 2 }}>BY HAND</div>
      {f >= b && <div style={{ position: "absolute", left: 580, top: 1180, width: 300, textAlign: "center", fontFamily: ENGR, fontSize: 24, color: C.brassT, letterSpacing: 2 }}>HORSE CUTTER</div>}
    </Paper>
  );
}
function S14() {
  return (
    <AbsoluteFill>
      <Foot src="mk_2167.mp4" ss={4} pos="50% 50%" z0={1.06} z1={1.14} len={SEG.s14.dur} filter="sepia(0.2)" />
      <Tag text="ILLUSTRATION" />
      <Plaque text="The Tuscany" sub="180 TONS OF ICE" at={w("s14", "tuscany") - 3} y={980} />
      <Plaque text="Boston → Calcutta" sub="MAY 1833" at={w("s14", "destination") - 3} y={1150} />
    </AbsoluteFill>
  );
}
// s15: route map
function S15() {
  const f = useCurrentFrame();
  const draw = ease(f, 4, w("s15", "months") + 6);
  const eq = w("s15", "equator") - 4;
  const route = "M 250 560 C 330 760 420 900 470 1060 C 520 1180 560 1230 600 1230 C 680 1220 720 1120 760 1000 C 800 880 830 820 860 760";
  return (
    <Paper>
      <Head text="16,000 Miles" at={4} sub="FOUR MONTHS AT SEA" />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d="M 150 520 C 200 500 260 520 300 560 L 280 640 L 200 620 Z" fill="#C9DCEA" stroke={C.navy} strokeWidth={3} />
        <path d="M 430 760 C 520 740 600 800 610 900 C 620 1020 580 1150 560 1180 C 520 1120 470 1000 460 900 Z" fill="#C9DCEA" stroke={C.navy} strokeWidth={3} />
        <path d="M 780 640 C 860 620 930 660 950 720 C 920 820 880 860 850 900 C 820 840 790 760 780 700 Z" fill="#C9DCEA" stroke={C.navy} strokeWidth={3} />
        <line x1={80} y1={860} x2={1000} y2={860} stroke={C.red} strokeWidth={3} strokeDasharray="14 10" opacity={f >= eq ? 1 : 0.3} />
        <path d={route} fill="none" stroke={C.navy} strokeWidth={8} strokeDasharray="20 12" pathLength={1000} style={{ strokeDashoffset: 0 }} clipPath="url(#rv)" />
        <defs><clipPath id="rv"><rect x={0} y={0} width={1080} height={560 + 720 * draw} /></clipPath></defs>
        <circle cx={250} cy={560} r={14} fill={C.brass} />
        {draw > 0.98 && <circle cx={860} cy={760} r={14} fill={C.brass} />}
      </svg>
      <div style={{ position: "absolute", left: 120, top: 470, fontFamily: BOD, fontSize: 40, color: C.navy }}>Boston</div>
      {draw > 0.9 && <div style={{ position: "absolute", left: 820, top: 690, fontFamily: BOD, fontSize: 40, color: C.navy, opacity: clamp01((draw - 0.9) * 10) }}>Calcutta</div>}
      {f >= eq && <div style={{ position: "absolute", left: 90, top: 820, fontFamily: ENGR, fontSize: 24, color: C.red, letterSpacing: 2 }}>EQUATOR</div>}
      <Label text="Crossed twice" at={eq + 6} x={300} y={1150} size={38} font={BASK} />
    </Paper>
  );
}
const CAL_AR = 3840 / 2748;
function S16() {
  const f = useCurrentFrame();
  const at = w("s16", "joke") - 4;
  return (
    <AbsoluteFill>
      <Pan src="calcutta.jpg" ar={CAL_AR} fx={0.22} fx1={0.34} fy={0.45} z0={1.04} z1={1.12} len={SEG.s16.dur} filter="contrast(1.02)" />
      <Tag text="ARCHIVE · ICE HOUSE, CALCUTTA 1851" />
      <Plaque text="100 tons still frozen" sub="ON ARRIVAL" at={w("s16", "hundred") - 3} y={1120} />
      {f >= at && <Stamp text="A JOKE?" at={at} x={760} y={900} color={C.red} size={60} />}
    </AbsoluteFill>
  );
}
function S17() {
  return (
    <AbsoluteFill>
      <Foot src="mk_48093.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s17.dur} />
      <Tag text="ILLUSTRATION" />
      <Plaque text="≈ $220,000" sub="ESTIMATED, CALCUTTA ALONE" at={w("s17", "two") - 3} y={1100} />
    </AbsoluteFill>
  );
}
function S18() {
  return (
    <AbsoluteFill>
      <Foot src="mk_40078.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s18.dur} />
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
// s19: 90,000 workers
function S19() {
  const f = useCurrentFrame();
  const at = w("s19", "ninety") - 6;
  const p = ease(f, at, at + 30);
  const icons = Math.floor(p * 90);
  return (
    <Paper>
      <Head text="The Ice Trade" at={4} sub="AT ITS PEAK" />
      {Array.from({ length: icons }, (_, i) => {
        const c = i % 10, r = Math.floor(i / 10);
        return (
          <svg key={i} width={60} height={70} style={{ position: "absolute", left: 245 + c * 62, top: 470 + r * 66 }}>
            <circle cx={30} cy={16} r={11} fill={i % 7 === 0 ? C.brass : C.navy} />
            <path d="M 12 66 L 14 38 Q 30 26 46 38 L 48 66 Z" fill={i % 7 === 0 ? C.brass : C.navy} />
          </svg>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: 1090, width: 1080, textAlign: "center", fontFamily: BOD, fontSize: 120, color: C.navy }}>{Math.round(90000 * p).toLocaleString("en-US")}</div>
      <div style={{ position: "absolute", left: 0, top: 1230, width: 1080, textAlign: "center", fontFamily: ENGR, fontSize: 26, color: C.navyL, letterSpacing: 3 }}>{f >= at ? "WORKERS (ESTIMATED) · 1 ICON ≈ 1,000" : ""}</div>
    </Paper>
  );
}
function S20() {
  return (
    <AbsoluteFill>
      <Foot src="mk_47222.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s20.dur} />
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
function S21() {
  const cut = w("s21", "guy") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="tudor.jpg" ar={TUDOR_AR} fx={0.62} fy={0.34} fy1={0.3} z0={1.15} z1={1.05} len={cut} filter="brightness(1.35) contrast(0.92)" />
        <Tag text="ARCHIVE · PORTRAIT C. 1830" />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_34995.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={120} />
        <Tag text="ILLUSTRATION" />
      </Sequence>
    </AbsoluteFill>
  );
}
function S22() {
  return (
    <AbsoluteFill>
      <Foot src="mk_48335.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s22.dur} />
      <Tag text="ILLUSTRATION" />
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
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 34px 14px 26px", borderRadius: 14, background: C.navy, border: `4px solid ${C.brassL}`, boxShadow: "0 16px 36px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) scale(${(0.8 + 0.2 * s) * pulse})` }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.brassL} /><circle cx={16} cy={20} r={3.5} fill={C.navy} /><circle cx={26} cy={20} r={3.5} fill={C.navy} /><circle cx={36} cy={20} r={3.5} fill={C.navy} /></svg>
        <span style={{ fontFamily: BOD, fontSize: 50, color: C.white, whiteSpace: "nowrap" }}>Tell me in the comments</span>
      </div>
    </div>
  );
}
function S23() {
  return (
    <AbsoluteFill>
      <Foot src="mk_47221.mp4" ss={0} rate={0.75} pos="50% 50%" z0={1.12} z1={1.04} len={SEG.s23.dur} />
      <Tag text="ILLUSTRATION" />
      <CommentPill at={w("s23", "tell") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s17: S17, s18: S18, s19: S19, s20: S20, s21: S21, s22: S22, s23: S23 };
// transition: frost creeps in from the edges, cracks, then clears
const FROST = ["s03", "s07", "s10", "s14", "s16", "s20", "s23"];
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = id === "s01" || FROST.includes(id) ? 1 : ease(f, 0, 7);
  return <AbsoluteFill style={{ transform: `scale(${1.05 - 0.05 * k})`, opacity: 0.8 + 0.2 * k }}><Comp /></AbsoluteFill>;
}
const CRACKS = ["M 540 960 L 470 820 L 500 700 L 420 560", "M 540 960 L 660 880 L 720 760 L 860 700", "M 540 960 L 600 1100 L 560 1250 L 640 1400", "M 540 960 L 400 1010 L 300 980 L 160 1060", "M 540 960 L 700 1040 L 820 1160 L 980 1180"];
function Frost() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => FROST.includes(x.id) && f >= x.from - 12 && f < x.from + 12);
  if (!s) return null;
  const inn = ease(f, s.from - 12, s.from), out = ease(f, s.from + 2, s.from + 12);
  const a = inn * (1 - out);
  const crack = f >= s.from - 3 && f < s.from + 6 ? 1 - Math.abs(f - s.from + 0) / 7 : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(240,248,253,${0.15 + 0.8 * a}) ${Math.max(0, 70 - a * 70)}%, rgba(220,236,247,${0.95 * a}) 100%)`, opacity: Math.min(1, a * 1.4) }} />
      {crack > 0 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: crack }}>
          {CRACKS.map((d, i) => <path key={i} d={d} stroke="#FFFFFF" strokeWidth={5} fill="none" style={{ filter: "drop-shadow(0 0 6px rgba(120,170,210,0.9))" }} />)}
        </svg>
      )}
    </AbsoluteFill>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/clink.wav": 36, "sfx/crack.wav": 27, "sfx/wind.wav": 78, "sfx/wave.wav": 90, "sfx/saw.wav": 42, "sfx/bell.wav": 72, "sfx/coin.wav": 24, "sfx/stamp.wav": 12, "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/whoosh.wav": 21, "sfx/drip.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...FROST.map((d) => ({ src: "sfx/wind.wav", at: () => SEG[d].from - 14, db: -22 })),
  ...FROST.map((d) => ({ src: "sfx/crack.wav", at: () => SEG[d].from - 3, db: -16 })),
  ...YEARS.map((c) => ({ src: "sfx/stamp.wav", at: () => c.at(), db: -17 })),
  { src: "sfx/clink.wav", at: () => 2, db: -14 },
  { src: "sfx/wave.wav", at: () => at("s02", undefined, 0), db: -21 },
  { src: "sfx/pop.wav", at: () => at("s03", "frederic", -3), db: -17 },
  { src: "sfx/wave.wav", at: () => at("s04", "tudor", -4), db: -21 },
  { src: "sfx/bell.wav", at: () => at("s05", "ship", -2), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s05", "martinique", -3), db: -17 },
  { src: "sfx/whoosh.wav", at: () => at("s06", "slippery", -6), db: -18 },
  ...[0, 1, 2, 3].map((i) => ({ src: "sfx/drip.wav", at: () => at("s07", "melted", i * 9), db: -18 })),
  { src: "sfx/pop.wav", at: () => at("s07", "nowhere", -4), db: -17 },
  ...Array.from({ length: 8 }, (_, i) => ({ src: "sfx/coin.wav", at: () => at("s07", "lost", -4 + i * 3), db: -22 })),
  { src: "sfx/stamp.wav", at: () => at("s08", "prison", -4), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s10", "wood", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s10", "rice", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s10", "sawdust", -3), db: -17 },
  { src: "sfx/stamp.wav", at: () => at("s10", "winner", -3), db: -13 },
  ...Array.from({ length: 6 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s11", "thick", -4 + i * 5), db: -20 })),
  { src: "sfx/saw.wav", at: () => at("s12", "sliced", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s12", "nathaniel", -3), db: -17 },
  { src: "sfx/coin.wav", at: () => at("s13", "thirty", -4), db: -16 },
  { src: "sfx/coin.wav", at: () => at("s13", "ten", -4), db: -14 },
  { src: "sfx/bell.wav", at: () => at("s14", "tuscany", -4), db: -15 },
  { src: "sfx/wave.wav", at: () => at("s15", undefined, 2), db: -22 },
  { src: "sfx/pop.wav", at: () => at("s15", "equator", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s16", "hundred", -3), db: -17 },
  { src: "sfx/stamp.wav", at: () => at("s16", "joke", -4), db: -13 },
  { src: "sfx/clink.wav", at: () => at("s17", "wasn", -2), db: -15 },
  ...Array.from({ length: 10 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s19", "ninety", -6 + i * 3), db: -21 })),
  { src: "sfx/clink.wav", at: () => at("s22", "drop", -2), db: -15 },
  { src: "sfx/clink.wav", at: () => at("s23", undefined, 4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s23", "tell", -2), db: -13 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#3A4A5A" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>
      ))}
      <Frost />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <YearPlaque />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="iceking" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
