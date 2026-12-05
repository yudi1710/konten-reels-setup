import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 8. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: telegram office & switchboard, 1877. Buff telegram paper, walnut, polished brass, signal red; Bernard Condensed
// headlines, typewriter captions on a strip of ticker tape where the spoken word is punched in brass; years are struck on a
// brass bell gong; cuts are a sound wave: a circle that opens from a point with brass rings on its edge.
// Every frame is full-bleed: animations are drawn over graded footage or photographs that reach all four edges (a framed or
// plain-background look got episode #5 flagged for "borders").
const C = { ink: "#1E1A16", inkS: "#2B2520", buff: "#F1E3BF", buffD: "#E2CF9F", white: "#FFFFFF", brass: "#C8962F", brassL: "#F2D27A", brassD: "#7A5514", red: "#B3261E", redL: "#E0483C", walnut: "#5A3A22", sea: "#14324A" };
const CP = "CP";
const BC = "BC";
const TW = "TW";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); font-weight: 400; }
@font-face { font-family: "TW"; src: url(${staticFile("fonts/LTYPEB.TTF")}); font-weight: 400; }`;
const EPISODE = 8;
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
  for (const x of s.words) for (const p of x.text.split(/\s+/)) if (norm(p).startsWith(norm(prefix)) && ++n === occ) return x.from - s.from;
  throw new Error(`word "${prefix}" not in ${id}`);
}
const BRASS = `linear-gradient(160deg, ${C.brassL} 0%, ${C.brass} 45%, ${C.brassD} 100%)`;
const TORN = "polygon(0% 8%, 1.5% 0%, 98.5% 0%, 100% 10%, 99% 30%, 100% 52%, 99% 74%, 100% 92%, 98.5% 100%, 1.5% 100%, 0% 90%, 1% 68%, 0% 48%, 1% 26%)";

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.walnut }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.97) brightness(1.04)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, 540 - fx * W)), top = Math.min(0, Math.max(1920 - H, 960 - fy * H));
  return { left, top, W, H };
}
// a photograph cropped to cover the whole frame (never letterboxed), slowly panning
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120, filter = "sepia(0.35) contrast(1.05)" }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.walnut }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
// darkening over a full-bleed plate so drawn graphics read; it never turns into a flat colour at the edges
const Shade = ({ a = 0.45 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 45%, rgba(30,26,22,${a * 0.55}) 0%, rgba(30,26,22,${a}) 100%)` }} />;
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "8px 30px 5px", background: BRASS, borderRadius: 6, border: `2px solid ${C.brassD}`, boxShadow: "0 6px 14px rgba(0,0,0,0.4)" }}>
      <div style={{ position: "absolute", left: 9, top: "50%", width: 9, height: 9, marginTop: -4, borderRadius: 5, background: C.brassD }} />
      <div style={{ position: "absolute", right: 9, top: "50%", width: 9, height: 9, marginTop: -4, borderRadius: 5, background: C.brassD }} />
      <span style={{ fontFamily: TW, fontSize: 24, letterSpacing: 1, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a telegram slip: buff paper, red double rule across the top, condensed headline
function Plate({ text, sub, at, y = 1060, red = false, size = 120, rot = -1.5 }: { text: string; sub?: string; at: number; y?: number; red?: boolean; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.72);
  const fs = Math.min(size, 1650 / Math.max(1, text.length));
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "26px 46px 10px", background: red ? C.red : C.buff, boxShadow: "0 16px 30px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) rotate(${rot * s}deg) scale(${0.92 + 0.08 * s})`, textAlign: "center", filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
        <div style={{ position: "absolute", left: 14, right: 14, top: 10, height: 4, background: red ? C.buff : C.red }} />
        <div style={{ position: "absolute", left: 14, right: 14, top: 17, height: 2, background: red ? C.buff : C.red }} />
        <div style={{ fontFamily: BC, fontSize: fs, color: red ? C.buff : C.ink, whiteSpace: "nowrap", lineHeight: 1.0, letterSpacing: 2 }}>{text}</div>
        {sub && <div style={{ fontFamily: TW, fontSize: 34, color: red ? C.buff : C.inkS, whiteSpace: "nowrap", marginTop: 4, marginBottom: 6 }}>{sub}</div>}
      </div>
    </div>
  );
}
// a brass bell gong with the year struck on it; it shivers when it lands
function Gong({ text, at, x = 540, y = 600, size = 1 }: { text: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.6);
  const R = 140 * size;
  const shiver = Math.sin((f - at) * 2.2) * Math.exp(-(f - at) / 8) * 3;
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: R * 2, height: R * 2, borderRadius: "50%", background: `radial-gradient(circle at 38% 32%, ${C.brassL} 0%, ${C.brass} 42%, ${C.brassD} 100%)`, border: `6px solid ${C.brassD}`, boxShadow: "0 18px 30px rgba(0,0,0,0.5), inset 0 0 0 14px rgba(255,240,200,0.18)", transform: `scale(${0.4 + 0.6 * s}) rotate(${shiver}deg)`, opacity: clamp01(s * 3), display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", left: R * 0.16, top: R * 0.16, width: R * 1.68 - 12, height: R * 1.68 - 12, borderRadius: "50%", border: `3px solid rgba(122,85,20,0.6)` }} />
      <span style={{ fontFamily: BC, fontSize: 104 * size * (text.length > 5 ? 0.78 : 1), color: C.ink, letterSpacing: 2, marginTop: 6 * size, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Title({ text, at, y = 300, size = 140, color = C.buff }: { text: string; at: number; y?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 100, top: y, width: 880, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
      <span style={{ fontFamily: BC, fontSize: size, color, letterSpacing: 3, whiteSpace: "nowrap", textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>{text}</span>
      <div style={{ margin: "6px auto 0", width: 460 * s, height: 8, background: BRASS, borderRadius: 4 }} />
    </div>
  );
}
function Label({ text, x, y, at, size = 52, color = C.buff }: { text: string; x: number; y: number; at: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.75);
  return (
    <div style={{ position: "absolute", left: x - 420, top: y, width: 840, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 5}px)` }}>
      <span style={{ fontFamily: TW, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 4px 14px rgba(0,0,0,0.7)" }}>{text}</span>
    </div>
  );
}
// sound rings spreading from a point
function Rings({ x, y, at, n = 3, color = C.brassL, max = 260 }: { x: number; y: number; at: number; n?: number; color?: string; max?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const p = (((f - at) / 26 + i / n) % 1);
        const r = 40 + p * max;
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `${8 * (1 - p) + 2}px solid ${color}`, opacity: (1 - p) * 0.9 }} />;
      })}
    </>
  );
}

// ---------- series opener (same as episode #1) ----------
function SeriesBadge() {
  const f = useCurrentFrame();
  const s = spr(f, 0, 0.32, 0.6);
  const small = ease(f, SEG.s01.dur - 6, SEG.s01.dur + 8);
  const scale = lerp(1, 0.62, small) * (0.6 + 0.4 * s);
  return (
    <div style={{ position: "absolute", left: 60, top: 226, transform: `scale(${scale})`, transformOrigin: "0% 0%", opacity: clamp01(s * 3) }}>
      <div style={{ display: "flex", alignItems: "stretch", boxShadow: "0 10px 24px rgba(0,0,0,0.4)" }}>
        <div style={{ padding: "8px 18px 4px", background: C.ink }}>
          <span style={{ fontFamily: CP, fontSize: 40, color: "#F3EAD3", whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span>
        </div>
        <div style={{ padding: "8px 16px 4px", background: "#F3EAD3" }}>
          <span style={{ fontFamily: CP, fontSize: 40, color: C.ink }}>#{EPISODE}</span>
        </div>
      </div>
    </div>
  );
}
function HookTitle() {
  const f = useCurrentFrame();
  const end = SEG.s01.dur + 2;
  if (f >= end + 8) return null;
  const o = 1 - ease(f, end, end + 8);
  const sh = "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)";
  const twist = w("s01", "it") - 2, st = spr(f, twist, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: 110, top: 900, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 88, lineHeight: 1.05, color: C.white, textShadow: sh }}>WHY DO WE SAY</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: C.ink, fontFamily: CP, fontSize: 140, lineHeight: 1.05, color: C.brassL, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>HELLO?</div>
      <div style={{ fontFamily: CP, fontSize: 72, lineHeight: 1.05, color: C.white, textShadow: sh, marginTop: 18 }}>ON THE PHONE</div>
      {f >= twist - 1 && (
        <div style={{ display: "inline-block", marginTop: 34, padding: "10px 30px 4px", border: `7px solid ${C.redL}`, background: "rgba(179,38,30,0.92)", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: clamp01(st * 3) }}>
          <span style={{ fontFamily: BC, fontSize: 80, color: C.buff, letterSpacing: 2, whiteSpace: "nowrap" }}>IT WAS NOT BELL'S IDEA</span>
        </div>
      )}
    </div>
  );
}

// ---------- captions: a strip of ticker tape, the spoken word punched in brass ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 3 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.filter((s) => s.id !== "s01").flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.36, 0.8);
  return (
    <div style={{ position: "absolute", left: 80, top: 1340, width: 920, display: "flex", justifyContent: "center" }}>
      <div style={{ filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.5))", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -40}px) rotate(-1deg)` }}>
        <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "18px 30px 12px", background: `linear-gradient(180deg, ${C.buff} 0%, ${C.buffD} 100%)`, clipPath: TORN }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            const k = now ? clamp01((f - x.from + 1) / 3) : 0;
            return (
              <div key={j} style={{ padding: "6px 12px 2px", margin: "0 3px", borderRadius: 6, background: now ? BRASS : "none", transform: now ? `scale(${1 + 0.06 * (1 - k)})` : undefined, boxShadow: now ? "inset 0 -4px 0 rgba(122,85,20,0.5)" : undefined }}>
                <span style={{ fontFamily: TW, fontSize: 64, lineHeight: 1.15, color: C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { bell1: 1600 / 1852, bell2: 1600 / 2053, edison: 1500 / 1890, exchange: 2990 / 2080 };
function Hook({ len, rev = false }: { len: number; rev?: boolean }) {
  return <Foot src="mk_41319.mp4" ss={rev ? 0.2 : 3.2} pos="30% 50%" z0={rev ? 1.12 : 1.2} z1={rev ? 1.18 : 1.12} len={len} />;
}
const S01 = () => <Hook len={SEG.s01.dur} />;
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_14722.mp4" ss={4.6} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="BEFORE THE TELEPHONE" at={w("s02", "before") - 3} y={560} size={96} />
      <Plate text="MOSTLY A SHOUT" at={w("s02", "shout") - 4} y={1080} red />
    </AbsoluteFill>
  );
}
// s03: the word flies across a wheat field and echoes
function S03() {
  const f = useCurrentFrame();
  const at = w("s03", "yelled") - 3;
  const p = ease(f, at, at + 56);
  return (
    <AbsoluteFill>
      <Foot src="mk_38410.mp4" ss={6.5} pos="50% 50%" z0={1.02} z1={1.08} len={SEG.s03.dur} />
      <Tag text="ILLUSTRATION" />
      {f >= at && [0, 1, 2].map((i) => {
        const q = clamp01(p - i * 0.12);
        return <div key={i} style={{ position: "absolute", left: lerp(-700, 1180, q), top: 560 + i * 40, fontFamily: BC, fontSize: 210 - i * 50, color: C.buff, opacity: (i === 0 ? 1 : 0.45 - i * 0.12) * (q > 0 && q < 1 ? 1 : 0), whiteSpace: "nowrap", textShadow: "0 8px 22px rgba(0,0,0,0.55)", transform: `skewX(-10deg)` }}>HELLO!</div>;
      })}
      <Plate text="ACROSS A FIELD" at={w("s03", "across") - 3} y={900} />
      <Plate text="ATTENTION!" at={w("s03", "attention") - 3} y={1110} red />
    </AbsoluteFill>
  );
}
function S04() {
  return (
    <AbsoluteFill>
      <Pan src="a_bell1.jpg" ar={AR.bell1} fx={0.45} fy={0.42} fx1={0.38} fy1={0.4} z0={1.05} z1={1.18} len={SEG.s04.dur} />
      <Tag text="ARCHIVE · BELL ON THE PHONE, 1892" />
      <Gong text="1876" at={w("s04", "1876") - 3} x={790} y={620} size={0.85} />
      <Plate text="ALEXANDER GRAHAM BELL" at={w("s04", "alexander") - 3} y={1050} size={96} />
      <Plate text="THE TELEPHONE" at={w("s04", "telephone") - 3} y={1185} red size={96} rot={1.5} />
    </AbsoluteFill>
  );
}
// a hand telephone of 1877: a turned wooden tube with a round mouthpiece, drawn standing
function HandPhone({ x, y, h = 620, tilt = 0 }: { x: number; y: number; h?: number; tilt?: number }) {
  const wd = h * 0.45;
  return (
    <div style={{ position: "absolute", left: x - wd / 2, top: y, width: wd, height: h, transform: `rotate(${tilt}deg)`, transformOrigin: "50% 90%", filter: "drop-shadow(0 22px 22px rgba(0,0,0,0.55))" }}>
      <svg width={wd} height={h} viewBox="0 0 100 333" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stopColor="#3B2414" /><stop offset="0.35" stopColor="#8A5A34" /><stop offset="0.6" stopColor="#6B4223" /><stop offset="1" stopColor="#2E1B0F" /></linearGradient>
          <linearGradient id="br" x1="0" x2="1"><stop offset="0" stopColor={C.brassD} /><stop offset="0.4" stopColor={C.brassL} /><stop offset="1" stopColor={C.brassD} /></linearGradient>
        </defs>
        <ellipse cx="50" cy="40" rx="48" ry="40" fill="url(#wood)" stroke={C.ink} strokeWidth="3" />
        <ellipse cx="50" cy="40" rx="30" ry="24" fill="#1A120B" />
        <ellipse cx="50" cy="40" rx="12" ry="9" fill="#000" />
        <rect x="34" y="78" width="32" height="14" fill="url(#br)" stroke={C.ink} strokeWidth="2" />
        <path d="M30 92 Q26 210 34 300 L66 300 Q74 210 70 92 Z" fill="url(#wood)" stroke={C.ink} strokeWidth="3" />
        <path d="M33 140 H67 M31 200 H69 M33 260 H67" stroke="rgba(0,0,0,0.35)" strokeWidth="3" />
        <rect x="30" y="300" width="40" height="18" rx="4" fill="url(#br)" stroke={C.ink} strokeWidth="2" />
        <path d="M50 318 Q52 330 70 333" stroke={C.ink} strokeWidth="4" fill="none" />
      </svg>
    </div>
  );
}
// s05: an 1877 hand telephone rises; question marks pop around it
function S05() {
  const f = useCurrentFrame();
  const rise = spr(f, 2, 0.6, 0.8);
  const q = w("s05", "what") - 3;
  const marks = [{ x: 270, y: 560, r: -14 }, { x: 800, y: 520, r: 12 }, { x: 860, y: 860, r: 18 }, { x: 220, y: 900, r: -8 }];
  return (
    <AbsoluteFill>
      <Foot src="mk_234.mp4" ss={1} pos="40% 50%" z0={1.12} z1={1.18} len={SEG.s05.dur} filter="sepia(0.6) blur(3px)" />
      <Shade a={0.55} />
      <Title text="A NEW PROBLEM" at={w("s05", "new") - 3} y={250} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${(1 - rise) * 700}px) rotate(${Math.sin(f * 0.12) * 2}deg)`, transformOrigin: "50% 80%" }}>
        <HandPhone x={540} y={470} h={720} tilt={-8} />
      </div>
      {marks.map((m, i) => {
        const s = spr(f, q + i * 4, 0.4, 0.55);
        if (f < q + i * 4) return null;
        return <div key={i} style={{ position: "absolute", left: m.x - 60, top: m.y, width: 120, textAlign: "center", fontFamily: BC, fontSize: 170, color: i % 2 ? C.brassL : C.buff, transform: `scale(${s}) rotate(${m.r}deg)`, textShadow: "0 8px 18px rgba(0,0,0,0.6)" }}>?</div>;
      })}
      <Label text="WHAT DO YOU SAY FIRST?" x={540} y={1210} at={w("s05", "say") - 3} size={56} />
    </AbsoluteFill>
  );
}
function S06() {
  const cut = w("s06", "ahoy") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_bell2.jpg" ar={AR.bell2} fx={0.48} fy={0.52} fy1={0.5} z0={1.25} z1={1.35} len={cut} />
        <Tag text="ARCHIVE · BELL, 1892" />
        <Plate text="BELL'S ANSWER" at={w("s06", "answer") - 3} y={1080} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_4477.mp4" ss={3} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s06.dur - cut} />
        <Tag text="ILLUSTRATION" />
        <Plate text="AHOY!" at={1} y={640} red size={190} rot={-3} />
        <Plate text="SAILORS" sub="ship to ship" at={w("s06", "sailors") - cut - 3} y={1060} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s07: split screen, Bell's half says AHOY, Edison's half slides in with a question mark
function S07() {
  const f = useCurrentFrame();
  const ed = w("s07", "edison") - 4;
  const sl = ease(f, ed, ed + 12);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "hidden" }}>
        <Pan src="a_bell2.jpg" ar={AR.bell2} fx={0.5} fy={0.5} z0={1.3} z1={1.34} len={SEG.s07.dur} filter="sepia(0.5) brightness(0.7)" />
      </div>
      <div style={{ position: "absolute", left: lerp(1080, 540, sl), top: 0, width: 1080, height: 1920, overflow: "hidden", boxShadow: "-12px 0 30px rgba(0,0,0,0.6)" }}>
        <div style={{ position: "absolute", left: -270, top: 0, width: 1080, height: 1920 }}>
          <Pan src="a_edison.jpg" ar={AR.edison} fx={0.6} fy={0.3} z0={1.5} z1={1.55} len={SEG.s07.dur} filter="sepia(0.5) brightness(0.75)" />
        </div>
      </div>
      <div style={{ position: "absolute", left: lerp(1080, 532, sl), top: 0, width: 16, height: 1920, background: BRASS }} />
      <Label text="BELL" x={lerp(540, 270, sl)} y={560} at={-2} size={60} color={C.brassL} />
      <div style={{ position: "absolute", left: lerp(540, 270, sl) - 540, top: 0, width: 1080 }}><Plate text="AHOY" at={-2} y={660} size={110} /></div>
      {f >= ed && <Label text="EDISON" x={810} y={560} at={ed + 6} size={60} color={C.brassL} />}
      {f >= ed && <div style={{ position: "absolute", left: 790 - 540, top: 0, width: 1080 }}><Plate text="?" at={ed + 10} y={660} red size={110} rot={2} /></div>}
      <Title text="ANOTHER IDEA" at={w("s07", "another") - 3} y={980} size={130} />
    </AbsoluteFill>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Pan src="a_edison.jpg" ar={AR.edison} fx={0.55} fy={0.4} fx1={0.62} fy1={0.3} z0={1.05} z1={1.35} len={SEG.s08.dur} />
      <Tag text="ARCHIVE · THOMAS EDISON, 1878" />
      <Gong text="1877" at={w("s08", "1877") - 3} x={300} y={640} size={0.85} />
      <Plate text="AUGUST 15" at={w("s08", "august") - 3} y={900} red />
      <Plate text="PITTSBURGH" sub="a telegraph company" at={w("s08", "pittsburgh") - 3} y={1100} />
    </AbsoluteFill>
  );
}
// s09: no bell needed; HELLO rings out and a tape measure runs out to twenty feet
function S09() {
  const f = useCurrentFrame();
  const bell = w("s09", "bell") - 3, hello = w("s09", "hello") - 3, ten = w("s09", "ten") - 3;
  const sb = spr(f, bell, 0.4, 0.7), cross = ease(f, bell + 8, bell + 16);
  const tape = ease(f, ten, ten + 26);
  return (
    <AbsoluteFill>
      <Pan src="a_edison.jpg" ar={AR.edison} fx={0.62} fy={0.28} z0={1.9} z1={2.0} len={SEG.s09.dur} filter="sepia(0.6) blur(4px) brightness(0.8)" />
      <Shade a={0.5} />
      {f >= bell && f < hello + 4 && (
        <div style={{ position: "absolute", left: 340, top: 360, width: 400, height: 400, transform: `scale(${sb})`, opacity: 1 - ease(f, hello - 2, hello + 4) }}>
          <svg width={400} height={400} viewBox="0 0 100 100">
            <path d="M50 14 C30 14 26 34 26 50 L20 66 H80 L74 50 C74 34 70 14 50 14 Z" fill={C.brass} stroke={C.ink} strokeWidth="2.5" />
            <circle cx="50" cy="74" r="7" fill={C.brassD} stroke={C.ink} strokeWidth="2" />
            <path d={`M14 14 L${14 + 72 * cross} ${14 + 72 * cross}`} stroke={C.redL} strokeWidth="9" strokeLinecap="round" />
          </svg>
        </div>
      )}
      {f >= bell && f < hello + 4 && <Label text="NO BELL" x={540} y={790} at={bell + 6} size={60} />}
      {f >= hello && <Rings x={540} y={660} at={hello} n={4} max={420} />}
      {f >= hello && <Plate text="HELLO!" at={hello} y={560} red size={200} rot={-2} />}
      {f >= ten && (
        <div style={{ position: "absolute", left: 120, top: 960, width: 840 * tape, height: 70, overflow: "hidden", background: `linear-gradient(180deg, #F4D54E, #D9AE1E)`, border: `3px solid ${C.ink}`, borderLeft: "none", boxShadow: "0 10px 18px rgba(0,0,0,0.45)" }}>
          {Array.from({ length: 21 }, (_, i) => <div key={i} style={{ position: "absolute", left: i * 40, top: 0, width: 3, height: i % 5 === 0 ? 40 : 22, background: C.ink }} />)}
        </div>
      )}
      {f >= ten && <div style={{ position: "absolute", left: 60, top: 940, width: 90, height: 110, borderRadius: 14, background: BRASS, border: `3px solid ${C.ink}` }} />}
      <Label text="10 TO 20 FEET AWAY" x={540} y={1070} at={w("s09", "twenty") - 2} size={60} color={C.brassL} />
    </AbsoluteFill>
  );
}
function S10() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22145.mp4" ss={2} pos="38% 50%" z0={1.04} z1={1.1} len={SEG.s10.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="SHORT." at={w("s10", "short") - 3} y={520} size={110} rot={-3} />
      <Plate text="LOUD." at={w("s10", "loud") - 3} y={690} size={110} rot={2} />
      <Plate text="EASY TO HEAR." at={w("s10", "easy") - 3} y={860} size={110} rot={-1} />
      <Plate text="EDISON'S WORD WON" at={w("s10", "edison") - 3} y={1100} red size={100} />
    </AbsoluteFill>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Pan src="a_exchange.jpg" ar={AR.exchange} fx={0.62} fy={0.55} fx1={0.72} z0={1.0} z1={1.1} len={SEG.s11.dur} />
      <Tag text="ARCHIVE · TELEPHONE OPERATORS" />
      <Gong text="1889" at={w("s11", "1889") - 3} x={780} y={640} size={0.85} />
      <Plate text="OPERATORS" at={w("s11", "operators") - 3} y={900} />
      <Plate text="“HELLO GIRLS”" at={w("s11", "hello") - 3} y={1100} red />
    </AbsoluteFill>
  );
}
// s12: AHOY painted on a life ring drifts out to the horizon at sunset
function S12() {
  const f = useCurrentFrame();
  const s = spr(f, 0, 0.5, 0.7);
  const drift = ease(f, w("s12", "stayed") - 4, SEG.s12.dur + 10);
  const R = lerp(260, 70, drift);
  return (
    <AbsoluteFill>
      <Foot src="mk_2167.mp4" ss={4} pos="62% 50%" z0={1.06} z1={1.12} len={SEG.s12.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="AND AHOY?" at={-2} y={420} size={120} />
      <div style={{ position: "absolute", left: lerp(540, 610, drift) - R, top: lerp(820, 1010, drift) - R + Math.sin(f * 0.2) * 10 * (1 - drift), width: R * 2, height: R * 2, transform: `scale(${s}) rotate(${Math.sin(f * 0.15) * 8}deg)`, opacity: 1 - drift * 0.4 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: `conic-gradient(${C.red} 0deg 45deg, ${C.buff} 45deg 90deg, ${C.red} 90deg 135deg, ${C.buff} 135deg 180deg, ${C.red} 180deg 225deg, ${C.buff} 225deg 270deg, ${C.red} 270deg 315deg, ${C.buff} 315deg 360deg)`, boxShadow: "0 16px 30px rgba(0,0,0,0.5)" }} />
        <div style={{ position: "absolute", left: "30%", top: "30%", width: "40%", height: "40%", borderRadius: "50%", background: "radial-gradient(circle, #1F4B66 0%, #14324A 100%)", boxShadow: "inset 0 6px 12px rgba(0,0,0,0.5)" }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: C.sea, padding: `${R * 0.02}px ${R * 0.08}px 0`, borderRadius: R * 0.06, border: `${Math.max(2, R * 0.02)}px solid ${C.ink}` }}><div style={{ fontFamily: BC, fontSize: R * 0.42, lineHeight: 1.1, color: C.white, background: C.sea, textShadow: `0 0 ${R * 0.03}px ${C.ink}, 0 0 ${R * 0.06}px ${C.ink}, 0 ${R * 0.02}px ${R * 0.04}px #000` }}>AHOY</div></div>
        </div>
      </div>
      <Plate text="IT STAYED AT SEA" at={w("s12", "stayed") - 3} y={1110} />
    </AbsoluteFill>
  );
}
function S13() {
  return (
    <AbsoluteFill>
      <Foot src="mk_49933.mp4" ss={1} pos="45% 50%" z0={1.04} z1={1.1} len={SEG.s13.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="EVERY TIME" at={w("s13", "every") - 3} y={980} size={100} />
      <Plate text="EDISON'S WORD" at={w("s13", "edison") - 3} y={1150} red size={100} />
    </AbsoluteFill>
  );
}
// keyword comment call: one easy word to type, in a big telegram box with the speech-bubble badge
function KeywordCTA({ at, word }: { at: number; word: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.62);
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 4px 22px", background: C.ink, border: `4px solid ${C.brass}`, borderRadius: 10, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.brassL} /></svg>
        <span style={{ fontFamily: CP, fontSize: 60, color: C.buff, whiteSpace: "nowrap" }}>COMMENT</span>
      </div>
      <div style={{ marginTop: 18, padding: "16px 60px 4px", background: C.red, border: `6px solid ${C.buff}`, outline: `5px solid ${C.red}`, transform: `rotate(-3deg) scale(${1 + 0.04 * Math.sin((f - at) * 0.35)})`, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
        <span style={{ fontFamily: BC, fontSize: 190, lineHeight: 1, color: C.buff, letterSpacing: 4, whiteSpace: "nowrap" }}>“{word}”</span>
      </div>
    </div>
  );
}
// follow button pressed by a cursor: Follow turns into Following
function FollowTap({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.7);
  const tap = at + 16, done = f >= tap + 3;
  const cur = ease(f, at + 2, tap);
  const press = f >= tap && f < tap + 4 ? 0.92 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "14px 54px 8px", borderRadius: 40, background: done ? C.buff : BRASS, border: `4px solid ${C.ink}`, transform: `scale(${(0.85 + 0.15 * s) * press})`, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
        <span style={{ fontFamily: CP, fontSize: 56, color: C.ink, whiteSpace: "nowrap" }}>{done ? "FOLLOWING ✓" : "FOLLOW"}</span>
      </div>
      <svg width={70} height={86} viewBox="0 0 28 34" style={{ position: "absolute", left: lerp(820, 600, cur), top: lerp(150, 50, cur), filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.5))" }}>
        <path d="M2 2 L2 26 L8 20 L12 31 L17 29 L13 18 L22 18 Z" fill={C.white} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
function S14() {
  return (
    <AbsoluteFill>
      <Hook len={SEG.s14.dur} rev />
      <Tag text="ILLUSTRATION" />
      <Plate text="WOULD YOU SAY AHOY?" at={w("s14", "would") - 3} y={460} size={96} />
      <KeywordCTA at={w("s14", "comment") - 3} word="AHOY" />
      <FollowTap at={w("s14", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };
// sound-wave cut: the new scene opens as a circle from a point, with brass rings riding its edge
const WIPE = 14;
const ORIGINS = [[540, 960], [860, 520], [220, 1400], [540, 300], [900, 1500], [180, 600]];
const radius = (p: number) => lerp(0, 2300, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const [cx, cy] = ORIGINS[idx % ORIGINS.length];
  const clip = p < 1 ? `circle(${radius(p).toFixed(0)}px at ${cx}px ${cy}px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Wiper() {
  const f = useCurrentFrame();
  const idx = SEGS.findIndex((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (idx < 0) return null;
  const r = radius(ease(f - SEGS[idx].from, 0, WIPE));
  const [cx, cy] = ORIGINS[idx % ORIGINS.length];
  return (
    <>
      {[0, 46, 90].map((d, i) => {
        const rr = r + d;
        return <div key={i} style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", border: `${[22, 10, 5][i]}px solid ${i === 0 ? C.brass : C.brassL}`, opacity: [1, 0.75, 0.5][i], boxShadow: i === 0 ? "0 0 30px rgba(0,0,0,0.5)" : undefined }} />;
      })}
    </>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/ring.wav": 96, "sfx/click.wav": 3, "sfx/gong.wav": 45, "sfx/horn.wav": 42, "sfx/rustle.wav": 15, "sfx/pop.wav": 9, "sfx/whoosh.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/ring.wav", at: () => 4, db: -20 },
  { src: "sfx/click.wav", at: () => at("s01", "it", -2), db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/whoosh.wav", at: () => s.from - 2, db: -21 })),
  { src: "sfx/pop.wav", at: () => at("s02", "before", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s02", "shout", -4), db: -15 },
  { src: "sfx/whoosh.wav", at: () => at("s03", "yelled", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s03", "across", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s03", "attention", -3), db: -15 },
  { src: "sfx/gong.wav", at: () => at("s04", "1876", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "alexander", -3), db: -16 },
  { src: "sfx/click.wav", at: () => at("s04", "telephone", -3), db: -12 },
  { src: "sfx/rustle.wav", at: () => at("s05", "new", -3), db: -16 },
  ...[0, 1, 2, 3].map((i) => ({ src: "sfx/pop.wav", at: () => at("s05", "what", -3 + i * 4), db: -17 })),
  { src: "sfx/pop.wav", at: () => at("s06", "answer", -3), db: -16 },
  { src: "sfx/horn.wav", at: () => at("s06", "ahoy", -1), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s06", "sailors", -3), db: -16 },
  { src: "sfx/whoosh.wav", at: () => at("s07", "edison", -4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "another", -3), db: -16 },
  { src: "sfx/gong.wav", at: () => at("s08", "1877", -3), db: -15 },
  { src: "sfx/rustle.wav", at: () => at("s08", "august", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s08", "pittsburgh", -3), db: -16 },
  { src: "sfx/click.wav", at: () => at("s09", "bell", 5), db: -12 },
  { src: "sfx/ring.wav", at: () => at("s09", "hello", -3), db: -19 },
  { src: "sfx/click.wav", at: () => at("s09", "ten", -3), db: -13 },
  ...["short", "loud", "easy"].map((x) => ({ src: "sfx/click.wav", at: () => at("s10", x, -3), db: -11 })),
  { src: "sfx/pop.wav", at: () => at("s10", "edison", -3), db: -14 },
  { src: "sfx/gong.wav", at: () => at("s11", "1889", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "operators", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s11", "hello", -3), db: -15 },
  { src: "sfx/horn.wav", at: () => at("s12", "stayed", -3), db: -19 },
  { src: "sfx/pop.wav", at: () => at("s13", "every", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s13", "edison", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s14", "would", -3), db: -15 },
  { src: "sfx/gong.wav", at: () => at("s14", "comment", -3), db: -16 },
  { src: "sfx/click.wav", at: () => at("s14", "follow", 12), db: -10 },
  
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.walnut }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Wiper />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.045 }} />
      <HookTitle />
      <SeriesBadge />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="hello" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
