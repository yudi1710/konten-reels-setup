import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 10. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: illuminated manuscript. Castellar capitals like a carved inscription, Blackadder for the decorated letters,
// Palatino for Greek; captions on a vellum strip ruled in red, the spoken word laid in gold leaf; years in a gilded initial box;
// cuts turn the page (a diagonal leaf with a shaded curl sweeps right to left). Every frame is full-bleed.
const C = { ink: "#1E1610", vellum: "#F1E4C3", vellumD: "#D9C59A", rubric: "#A4201B", rubricL: "#D2453A", lapis: "#1F3F8A", lapisL: "#3F66C2", gold: "#D9AE4B", goldL: "#F6DE92", goldD: "#8F6A1E", green: "#2E5B3A", white: "#FFFFFF" };
const CP = "CP", CA = "CA", BA = "BA", PA = "PA", CO = "CO";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "CA"; src: url(${staticFile("fonts/CASTELAR.TTF")}); font-weight: 400; }
@font-face { font-family: "BA"; src: url(${staticFile("fonts/ITCBLKAD.TTF")}); font-weight: 400; }
@font-face { font-family: "PA"; src: url(${staticFile("fonts/palab.ttf")}); font-weight: 400; }
@font-face { font-family: "CO"; src: url(${staticFile("fonts/MTCORSVA.TTF")}); font-weight: 400; }`;
const EPISODE = 10;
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
const GOLD = `linear-gradient(160deg, ${C.goldL} 0%, ${C.gold} 45%, ${C.goldD} 100%)`;
const VELLUM = `linear-gradient(175deg, #F7ECCF 0%, ${C.vellum} 55%, ${C.vellumD} 100%)`;

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "" }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.ink }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(1.02) saturate(0.95)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, 540 - fx * W)), top = Math.min(0, Math.max(1920 - H, 960 - fy * H));
  return { left, top, W, H };
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120, filter = "" }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.ink }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
// a red rubric ribbon for ARCHIVE / ILLUSTRATION
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "8px 22px 4px", background: `linear-gradient(180deg, ${C.rubricL}, ${C.rubric})`, borderLeft: `6px solid ${C.gold}`, boxShadow: "0 6px 14px rgba(0,0,0,0.4)" }}>
      <span style={{ fontFamily: PA, fontSize: 24, letterSpacing: 2, color: C.vellum, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a vellum slip with a gold frame and a red ruled line, Castellar capitals; it unrolls sideways
function Plate({ text, sub, at, y = 1060, red = false, blue = false, size = 92, rot = -1.2, font = CA }: { text: string; sub?: string; at: number; y?: number; red?: boolean; blue?: boolean; size?: number; rot?: number; font?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.78);
  const fs = Math.min(size, 1130 / Math.max(1, text.length));
  const bg = red ? `linear-gradient(180deg, ${C.rubricL}, ${C.rubric})` : blue ? `linear-gradient(180deg, ${C.lapisL}, ${C.lapis})` : VELLUM;
  const fg = red || blue ? C.vellum : C.ink;
  const open = clamp01(s * 1.3);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2.5) }}>
      <div style={{ position: "relative", padding: "20px 48px 12px", background: bg, border: `5px solid ${C.gold}`, outline: `2px solid ${C.goldD}`, outlineOffset: -12, boxShadow: "0 16px 30px rgba(0,0,0,0.45)", transform: `rotate(${rot * s}deg) translateY(${(1 - s) * 22}px)`, clipPath: `inset(0 ${(1 - open) * 50}% 0 ${(1 - open) * 50}%)`, textAlign: "center" }}>
        <div style={{ fontFamily: font, fontSize: fs, color: fg, whiteSpace: "nowrap", lineHeight: 1.08 }}>{text}</div>
        {sub && <div style={{ fontFamily: CO, fontSize: 54, color: red || blue ? C.goldL : C.rubric, whiteSpace: "nowrap", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// a gilded initial box: gold leaf square, lapis inner field, knot corners, the text in vellum
function Initial({ text, at, x = 540, y = 600, size = 1 }: { text: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.62);
  const W = (text.length > 4 ? 330 : 270) * size, H = 230 * size;
  const sheen = ((f - at) * 14) % 700 - 200;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y - H / 2, width: W, height: H, transform: `scale(${lerp(0.5, 1, s)}) rotate(${(1 - s) * -8}deg)`, opacity: clamp01(s * 3), filter: "drop-shadow(0 14px 16px rgba(0,0,0,0.5))" }}>
      <div style={{ position: "absolute", inset: 0, background: GOLD, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: sheen, top: -40, width: 70, height: H + 80, background: "rgba(255,250,220,0.55)", transform: "rotate(20deg)" }} />
      </div>
      <div style={{ position: "absolute", inset: 14 * size, background: `radial-gradient(circle at 40% 35%, #2C4FA0, #132A63 75%)`, border: `3px solid ${C.goldD}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: CA, fontSize: 96 * size * (text.length > 4 ? 0.82 : 1), color: C.vellum, textShadow: "0 3px 0 rgba(10,20,60,0.9), 0 0 14px rgba(5,10,30,0.95)", whiteSpace: "nowrap" }}>{text}</span>
      </div>
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([cx, cy], i) => <div key={i} style={{ position: "absolute", left: cx * W - 16 * size, top: cy * H - 16 * size, width: 32 * size, height: 32 * size, borderRadius: "50%", background: C.rubric, border: `4px solid ${C.goldL}` }} />)}
    </div>
  );
}
function Title({ text, at, y = 300, size = 120, color = C.vellum }: { text: string; at: number; y?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 60, top: y, width: 960, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
      <span style={{ fontFamily: CA, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 6px 18px rgba(0,0,0,0.75)" }}>{text}</span>
      <div style={{ margin: "6px auto 0", width: 420 * s, height: 7, background: GOLD, borderRadius: 4 }} />
    </div>
  );
}
function Label({ text, x, y, at, size = 60, color = C.vellum, font = CO }: { text: string; x: number; y: number; at: number; size?: number; color?: string; font?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.75);
  return (
    <div style={{ position: "absolute", left: x - 440, top: y, width: 880, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 5}px)` }}>
      <span style={{ fontFamily: font, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 4px 14px rgba(0,0,0,0.9)" }}>{text}</span>
    </div>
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
        <div style={{ padding: "8px 18px 4px", background: "#1B1A17" }}>
          <span style={{ fontFamily: CP, fontSize: 40, color: "#F3EAD3", whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span>
        </div>
        <div style={{ padding: "8px 16px 4px", background: "#F3EAD3" }}>
          <span style={{ fontFamily: CP, fontSize: 40, color: "#1B1A17" }}>#{EPISODE}</span>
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
    <div style={{ position: "absolute", left: 90, top: 860, width: 900, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 78, lineHeight: 1.05, color: C.white, textShadow: sh, whiteSpace: "nowrap" }}>WHY DO WE WRITE</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 40px 0", background: "#1B1A17", fontFamily: CP, fontSize: 124, lineHeight: 1.05, color: C.goldL, whiteSpace: "nowrap", transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>XMAS?</div>
      {f >= twist - 1 && (
        <div style={{ display: "block", marginTop: 34 }}>
          <div style={{ display: "inline-block", padding: "12px 30px 6px", border: `7px solid ${C.vellum}`, background: "rgba(164,32,27,0.95)", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: clamp01(st * 3) }}>
            <span style={{ fontFamily: CA, fontSize: 56, color: C.vellum, whiteSpace: "nowrap" }}>NOT ERASING CHRIST</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- captions: a vellum strip ruled in red, the spoken word laid in gold leaf ----------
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
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.38, 0.7);
  return (
    <div style={{ position: "absolute", left: 70, top: 1340, width: 940, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 920, padding: "16px 30px 10px", background: VELLUM, borderTop: `3px solid ${C.rubric}`, borderBottom: `3px solid ${C.rubric}`, boxShadow: "0 12px 22px rgba(0,0,0,0.5)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px) scaleY(${0.7 + 0.3 * clamp01(s * 1.3)})` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const k = now ? clamp01((f - x.from + 1) / 3) : 0;
          return (
            <div key={j} style={{ padding: "6px 12px 2px", margin: "0 3px", background: now ? GOLD : "none", boxShadow: now ? `inset 0 0 0 2px ${C.goldD}` : undefined, transform: now ? `scale(${1 + 0.06 * (1 - k)})` : undefined }}>
              <span style={{ fontFamily: PA, fontSize: 62, lineHeight: 1.15, color: C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { kells: 1123 / 1558, peter: 896 / 1370, byron: 733 / 944, carroll: 957 / 1353, icon: 1920 / 3582 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_47915.mp4" ss={rev ? 2.5 : 3.2} pos="16% 50%" z0={rev ? 1.04 : 1.12} z1={rev ? 1.12 : 1.04} len={len} />;
const S01 = () => <Hook len={SEG.s01.dur} />;
// s02: a gift tag being written; the X gets rubbed out by an eraser stroke
function S02() {
  const f = useCurrentFrame();
  const er = ease(f, w("s02", "erases") - 2, w("s02", "erases") + 12);
  return (
    <AbsoluteFill>
      <Foot src="mk_46252.mp4" ss={2} pos="12% 50%" z0={1.1} z1={1.18} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="A Lazy Shortcut?" at={w("s02", "lazy") - 3} y={560} size={96} />
      {f >= w("s02", "x") - 3 && (
        <div style={{ position: "absolute", left: 540 - 150, top: 820, width: 300, height: 300, opacity: clamp01(spr(f, w("s02", "x") - 3, 0.4, 0.7) * 2) * (1 - er * 0.85), transform: `scale(${spr(f, w("s02", "x") - 3, 0.4, 0.6)})` }}>
          <span style={{ position: "absolute", left: 0, top: -30, width: 300, textAlign: "center", fontFamily: CA, fontSize: 300, lineHeight: 1, color: C.rubricL, textShadow: "0 8px 22px rgba(0,0,0,0.7)" }}>X</span>
          <div style={{ position: "absolute", left: -40, top: 130, width: 380 * er, height: 60, background: "rgba(241,228,195,0.92)", borderRadius: 30, transform: "rotate(-12deg)", transformOrigin: "0% 50%" }} />
        </div>
      )}
    </AbsoluteFill>
  );
}
// s03: a big English X on the page, then a red NOT seal pinned to it
function S03() {
  const f = useCurrentFrame();
  const sx = spr(f, w("s03", "x") - 3, 0.42, 0.65);
  const not = w("s03", "not") - 2;
  const shake = f >= not && f < not + 8 ? Math.sin((f - not) * 2.4) * 10 * (1 - (f - not) / 8) : 0;
  return (
    <AbsoluteFill>
      <Foot src="mk_45772.mp4" ss={1} pos="50% 50%" z0={1.25} z1={1.32} len={SEG.s03.dur} filter="blur(7px) brightness(0.55) sepia(0.4)" />
      <div style={{ position: "absolute", left: 540 - 270, top: 560, width: 540, height: 540, background: VELLUM, border: `8px solid ${C.gold}`, outline: `3px solid ${C.goldD}`, outlineOffset: -20, boxShadow: "0 24px 40px rgba(0,0,0,0.55)", transform: `translateX(${shake}px) rotate(-2deg) scale(${lerp(0.6, 1, sx)})`, opacity: clamp01(sx * 3), display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: "Arial", fontWeight: 700, fontSize: 380, color: C.ink, lineHeight: 1 }}>X</span>
      </div>
      <Label text="the English letter" x={540} y={1150} at={w("s03", "english") - 3} size={74} font={CO} />
      {f >= not - 1 && (
        <div style={{ position: "absolute", left: 640, top: 520, transform: `scale(${lerp(2, 1, spr(f, not, 0.35, 0.6))}) rotate(14deg)`, opacity: clamp01(spr(f, not, 0.35, 0.6) * 3) }}>
          <div style={{ padding: "12px 26px 4px", background: C.rubric, border: `6px solid ${C.vellum}`, boxShadow: "0 12px 24px rgba(0,0,0,0.5)" }}>
            <span style={{ fontFamily: CA, fontSize: 84, color: C.vellum }}>NOT</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
// s04: the X turns into the Greek chi and the word ΧΡΙΣΤΟΣ writes itself out behind it, the chi in gold
function S04() {
  const f = useCurrentFrame();
  const chi = w("s04", "chi") - 3, cs = spr(f, chi, 0.45, 0.7);
  const word = w("s04", "first") - 2;
  const greek = w("s04", "greek") - 3;
  const letters = "ΧΡΙΣΤΟΣ".split("");
  return (
    <AbsoluteFill>
      <Pan src="a_icon.jpg" ar={AR.icon} fx={0.5} fy={0.3} z0={1.2} z1={1.28} len={SEG.s04.dur} filter="blur(6px) brightness(0.42) sepia(0.3)" />
      <Tag text="ARCHIVE · SINAI ICON, 6TH CENTURY" />
      <div style={{ position: "absolute", left: 0, top: 470, width: 1080, textAlign: "center", opacity: clamp01(cs * 2), transform: `scale(${lerp(1.5, 1, cs)})` }}>
        <span style={{ fontFamily: PA, fontSize: 340, lineHeight: 1, color: C.goldL, textShadow: `0 0 40px rgba(246,222,146,${0.25 + 0.2 * Math.sin(f * 0.2)}), 0 8px 20px rgba(0,0,0,0.7)` }}>Χ</span>
      </div>
      <Label text="chi" x={540} y={850} at={chi + 4} size={80} color={C.goldL} font={CA} />
      <div style={{ position: "absolute", left: 0, top: 1000, width: 1080, display: "flex", justifyContent: "center", gap: 6 }}>
        {letters.map((l, i) => {
          const a = word + i * 3, s = spr(f, a, 0.38, 0.7);
          return f >= a - 1 ? <span key={i} style={{ fontFamily: PA, fontSize: 118, color: i === 0 ? C.goldL : C.vellum, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)`, display: "inline-block", textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>{l}</span> : null;
        })}
      </div>
      <Label text="CHRISTOS · Greek for Christ" x={540} y={1170} at={greek} size={56} font={PA} />
    </AbsoluteFill>
  );
}
function S05() {
  const f = useCurrentFrame();
  const glow = ease(f, w("s05", "chi") - 4, w("s05", "chi") + 10);
  return (
    <AbsoluteFill>
      <Pan src="a_kells.jpg" ar={AR.kells} fx={0.4} fy={0.32} fx1={0.45} fy1={0.38} z0={1.18} z1={1.3} len={SEG.s05.dur} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 42% 36%, rgba(0,0,0,0) ${lerp(70, 22, glow)}%, rgba(20,14,10,${0.55 * glow}) ${lerp(90, 46, glow)}%)` }} />
      <Tag text="ARCHIVE · BOOK OF KELLS, c. 800" />
      <Initial text="1200+" at={w("s05", "twelve") - 3} x={540} y={520} size={0.85} />
      <Plate text="Years Ago" at={w("s05", "years") - 3} y={660} size={64} rot={1.5} />
      <Plate text="Chi Rho" sub="a symbol of Christ" at={w("s05", "chi") - 3} y={1040} red size={110} />
    </AbsoluteFill>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Pan src="a_peter.jpg" ar={AR.peter} fx={0.3} fy={0.2} fx1={0.5} fy1={0.42} z0={1.2} z1={1.32} len={SEG.s06.dur} />
      <Tag text="ARCHIVE · PETERBOROUGH CHRONICLE, 12TH C." />
      <Initial text="c. 1100" at={w("s06", "1100") - 3} x={540} y={600} size={0.85} />
      <Plate text="English Scribes" at={w("s06", "english") - 3} y={820} size={96} />
      <Plate text="Xp̄es mæsse" sub="Christmas, written with an X" at={w("s06", "christmas") - 3} y={1040} blue size={110} font={PA} rot={1.5} />
    </AbsoluteFill>
  );
}
// s07: a ruled vellum timeline; three entries ink in, Xmas lands in the 1700s
function S07() {
  const f = useCurrentFrame();
  const rows: [string, string, number][] = [["c. 1100", "Xp̄es mæsse", 14], ["1551", "X'temmas", 26], ["1700s", "Xmas", w("s07", "seventeen") - 4]];
  const line = ease(f, 0, 30);
  return (
    <AbsoluteFill>
      <Foot src="mk_49557.mp4" ss={1} pos="50% 50%" z0={1.2} z1={1.28} len={SEG.s07.dur} filter="blur(6px) brightness(0.5) sepia(0.4)" />
      <Title text="Letters" at={w("s07", "letters") - 3} y={300} size={110} />
      <div style={{ position: "absolute", left: 120, top: 520, width: 840, height: 720, background: VELLUM, border: `6px solid ${C.gold}`, boxShadow: "0 24px 40px rgba(0,0,0,0.55)", transform: `rotate(-1deg)` }}>
        <div style={{ position: "absolute", left: 230, top: 40, width: 5, height: 640 * line, background: C.rubric }} />
        {rows.map(([y, word, a], i) => {
          const s = spr(f, a, 0.4, 0.72);
          const last = i === 2;
          return f >= a - 1 ? (
            <div key={i} style={{ position: "absolute", left: 30, top: 70 + i * 215, width: 780, height: 170, display: "flex", alignItems: "center", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * 40}px)` }}>
              <span style={{ width: 190, textAlign: "right", fontFamily: CA, fontSize: 50, color: "#7E140F", whiteSpace: "nowrap" }}>{y}</span>
              <div style={{ width: 30, height: 30, borderRadius: 15, margin: "0 0 0 -2px", transform: "translateX(10px)", background: last ? GOLD : C.rubric, border: `4px solid ${C.vellum}` }} />
              <span style={{ marginLeft: 50, fontFamily: last ? CA : PA, fontSize: last ? 120 : 84, color: C.ink, whiteSpace: "nowrap", padding: last ? "6px 22px 0" : 0, background: last ? GOLD : "none" }}>{word}</span>
            </div>
          ) : null;
        })}
      </div>
    </AbsoluteFill>
  );
}
function S08() {
  const cut = w("s08", "lewis") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_byron.jpg" ar={AR.byron} fx={0.4} fy={0.32} z0={1.12} z1={1.22} len={cut} />
        <Tag text="ARCHIVE · THOMAS PHILLIPS, 1813" />
        <Plate text="Lord Byron" at={w("s08", "lord") - 3} y={1060} size={104} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_carroll.jpg" ar={AR.carroll} fx={0.4} fy={0.3} z0={1.14} z1={1.24} len={SEG.s08.dur - cut} filter="sepia(0.3)" />
        <Tag text="ARCHIVE · LEWIS CARROLL, 1857" />
        <Plate text="Lewis Carroll" at={2} y={1060} size={104} />
        <Plate text="Used It Too" at={w("s08", "used") - cut - 3} y={860} red size={90} rot={2} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_50695.mp4" ss={0.5} pos="45% 50%" z0={1.1} z1={1.18} len={SEG.s09.dur} filter="sepia(0.35)" />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 50%, rgba(30,22,16,0.25) 0%, rgba(30,22,16,0.6) 100%)" }} />
      <Tag text="ILLUSTRATION" />
      <Plate text="Saved Time" at={w("s09", "time") - 3} y={560} size={100} />
      <Plate text="& Ink" at={w("s09", "ink") - 3} y={760} red size={100} rot={2} />
    </AbsoluteFill>
  );
}
// s10: REMOVE CHRIST gets struck through, then X = CHRIST in gold
function S10() {
  const f = useCurrentFrame();
  const rm = w("s10", "remove") - 3, is = w("s10", "is") - 3;
  const strike = ease(f, rm + 10, rm + 18);
  const eq = spr(f, is, 0.42, 0.62);
  return (
    <AbsoluteFill>
      <Foot src="mk_45772.mp4" ss={4} pos="50% 50%" z0={1.3} z1={1.36} len={SEG.s10.dur} filter="blur(6px) brightness(0.45) sepia(0.4)" />
      <div style={{ position: "absolute", inset: 0, background: "rgba(20,14,10,0.35)" }} />
      <Plate text="Removes Christ" at={rm} y={480} size={100} rot={-2} />
      {f >= rm + 10 && <div style={{ position: "absolute", left: 170, top: 545, width: 740 * strike, height: 16, background: C.rubricL, borderRadius: 8, transform: "rotate(-4deg)", transformOrigin: "0% 50%", boxShadow: "0 4px 8px rgba(0,0,0,0.4)" }} />}
      {f >= is - 1 && (
        <div style={{ position: "absolute", left: 0, top: 760, width: 1080, display: "flex", justifyContent: "center", alignItems: "center", gap: 30, opacity: clamp01(eq * 2), transform: `scale(${lerp(0.7, 1, eq)})` }}>
          <span style={{ fontFamily: PA, fontSize: 250, color: C.goldL, lineHeight: 1, textShadow: "0 0 40px rgba(246,222,146,0.45), 0 8px 18px rgba(0,0,0,0.7)" }}>Χ</span>
          <span style={{ fontFamily: CA, fontSize: 130, color: C.vellum, textShadow: "0 6px 16px rgba(0,0,0,0.8)" }}>=</span>
          <div style={{ padding: "14px 28px 4px", background: GOLD, border: `5px solid ${C.goldD}` }}>
            <span style={{ fontFamily: CA, fontSize: 104, color: C.ink, whiteSpace: "nowrap" }}>CHRIST</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Foot src="mk_44562.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s11.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="Older Than the USA" at={w("s11", "older") - 3} y={600} red size={92} />
      <Initial text="1776" at={w("s11", "united") - 3} x={540} y={940} size={0.8} />
    </AbsoluteFill>
  );
}
// closing keyword call: two easy words, X or CHRISTMAS
function KeywordCTA({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.62);
  const box = (word: string, bg: string, rot: number) => (
    <div style={{ padding: "12px 26px 0", background: bg, border: `6px solid ${C.vellum}`, transform: `rotate(${rot}deg) scale(${1 + 0.04 * Math.sin((f - at) * 0.35 + rot)})`, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
      <span style={{ fontFamily: CP, fontSize: 78, lineHeight: 1, color: C.vellum, whiteSpace: "nowrap" }}>“{word}”</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 4px 22px", background: "#1B1A17", border: `4px solid ${C.gold}`, borderRadius: 10, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.goldL} /></svg>
        <span style={{ fontFamily: CP, fontSize: 60, color: C.vellum, whiteSpace: "nowrap" }}>COMMENT</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
        {box("X", C.lapis, -3)}
        <span style={{ fontFamily: CO, fontSize: 80, color: C.vellum, textShadow: "0 4px 12px rgba(0,0,0,0.8)" }}>or</span>
        {box("CHRISTMAS", C.rubric, 3)}
      </div>
    </div>
  );
}
function FollowTap({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.7);
  const tap = at + 16, done = f >= tap + 3;
  const cur = ease(f, at + 2, tap);
  const press = f >= tap && f < tap + 4 ? 0.92 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "14px 54px 8px", borderRadius: 40, background: done ? C.vellum : GOLD, border: `4px solid ${C.ink}`, transform: `scale(${(0.85 + 0.15 * s) * press})`, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
        <span style={{ fontFamily: CP, fontSize: 56, color: C.ink, whiteSpace: "nowrap" }}>{done ? "FOLLOWING ✓" : "FOLLOW"}</span>
      </div>
      <svg width={70} height={86} viewBox="0 0 28 34" style={{ position: "absolute", left: lerp(820, 600, cur), top: lerp(150, 50, cur), filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.5))" }}>
        <path d="M2 2 L2 26 L8 20 L12 31 L17 29 L13 18 L22 18 Z" fill={C.white} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Hook len={SEG.s12.dur} rev />
      <Tag text="ILLUSTRATION" />
      <Plate text="Xmas or Christmas?" at={w("s12", "xmas") - 3} y={440} size={92} />
      <KeywordCTA at={w("s12", "comment") - 3} />
      <FollowTap at={w("s12", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// page turn: the new scene is revealed behind a slanted edge that sweeps right to left, with a vellum curl on the edge
const WIPE = 14;
const SLANT = 420;
const edgeX = (p: number) => lerp(1080 + SLANT + 60, -60, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const x = edgeX(p);
  const clip = p < 1 ? `polygon(${x}px 0px, 1200px 0px, 1200px 1920px, ${x - SLANT}px 1920px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Turner() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const x = edgeX(ease(f - s.from, 0, WIPE));
  const ang = (Math.atan2(1920, SLANT) * 180) / Math.PI - 90;
  return (
    <div style={{ position: "absolute", left: x - SLANT / 2 - 50, top: -200, width: 100, height: 2320, transform: `rotate(${-ang}deg)`, transformOrigin: "50% 50%", background: `linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.35) 30%, ${C.vellumD} 45%, #FBF3DC 62%, ${C.vellum} 80%, rgba(0,0,0,0) 100%)` }} />
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/bell.wav": 66, "sfx/page.wav": 14, "sfx/quill.wav": 21, "sfx/stamp.wav": 11, "sfx/pop.wav": 9, "sfx/shimmer.wav": 48, "sfx/whoosh.wav": 15, "sfx/tick.wav": 3, "sfx/rub.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/quill.wav", at: () => 4, db: -16 },
  { src: "sfx/stamp.wav", at: () => at("s01", "it", -2), db: -9 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/page.wav", at: () => s.from - 1, db: -16 })),
  { src: "sfx/pop.wav", at: () => at("s02", "lazy", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s02", "x", -3), db: -15 },
  { src: "sfx/rub.wav", at: () => at("s02", "erases", -2), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s03", "x", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s03", "not", -2), db: -9 },
  { src: "sfx/shimmer.wav", at: () => at("s04", "chi", -3), db: -14 },
  ...Array.from({ length: 7 }, (_, i) => ({ src: "sfx/quill.wav", at: () => at("s04", "first", -2 + i * 3), db: -22 })),
  { src: "sfx/stamp.wav", at: () => at("s05", "twelve", -3), db: -11 },
  { src: "sfx/bell.wav", at: () => at("s05", "chi", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s06", "1100", -3), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s06", "english", -3), db: -15 },
  { src: "sfx/quill.wav", at: () => at("s06", "christmas", -3), db: -14 },
  { src: "sfx/quill.wav", at: () => at("s07", undefined, 0), db: -16 },
  { src: "sfx/quill.wav", at: () => at("s07", undefined, 8), db: -16 },
  { src: "sfx/shimmer.wav", at: () => at("s07", "seventeen", -4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s08", "lord", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s08", "used", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "time", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "ink", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s10", "remove", -3), db: -15 },
  { src: "sfx/whoosh.wav", at: () => at("s10", "remove", 8), db: -14 },
  { src: "sfx/bell.wav", at: () => at("s10", "is", -3), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s11", "older", -3), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s11", "united", -3), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s12", "xmas", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s12", "comment", -3), db: -11 },
  { src: "sfx/tick.wav", at: () => at("s12", "follow", 12), db: -9 },
  { src: "sfx/shimmer.wav", at: () => at("s12", "follow", 16), db: -16 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Turner />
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
registerRoot(() => <Composition id="xmas" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
