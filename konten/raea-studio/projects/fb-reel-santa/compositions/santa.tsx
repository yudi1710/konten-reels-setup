import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 9. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: gift wrap & gift tags, 1900s. Old English headlines like a Victorian Christmas card, Edwardian script subs,
// captions on a kraft-paper gift tag (hole + twine) with the spoken word wrapped in red ribbon; years pressed into red wax seals;
// cuts tear the wrapping paper downward. Every frame is full-bleed (footage or archive art to all four edges).
const C = { ink: "#22160F", red: "#B3201E", redL: "#E0463C", redD: "#7A1210", green: "#1F5C3A", greenL: "#3F8A5C", gold: "#D4A84B", goldL: "#F4D88C", kraft: "#C9A27A", kraftL: "#E3C9A2", kraftD: "#9C7550", snow: "#FFFDF6", white: "#FFFFFF" };
const CP = "CP", OE = "OE", ES = "ES", FX = "FX";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "OE"; src: url(${staticFile("fonts/OLDENGL.TTF")}); font-weight: 400; }
@font-face { font-family: "ES"; src: url(${staticFile("fonts/ITCEDSCR.TTF")}); font-weight: 400; }
@font-face { font-family: "FX"; src: url(${staticFile("fonts/FELIXTI.TTF")}); font-weight: 400; }`;
const EPISODE = 9;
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
const GOLD = `linear-gradient(160deg, ${C.goldL} 0%, ${C.gold} 50%, #9C7A2C 100%)`;

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "" }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.green }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.98) brightness(1.04)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: C.green }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
const Shade = ({ a = 0.45 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 45%, rgba(20,14,10,${a * 0.5}) 0%, rgba(20,14,10,${a}) 100%)` }} />;
// a green satin ribbon label for ARCHIVE / ILLUSTRATION
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "7px 22px 3px", background: `linear-gradient(180deg, ${C.greenL}, ${C.green})`, borderTop: `3px solid ${C.gold}`, borderBottom: `3px solid ${C.gold}`, boxShadow: "0 6px 14px rgba(0,0,0,0.4)" }}>
      <span style={{ fontFamily: FX, fontSize: 25, letterSpacing: 2, color: C.snow, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a white gift card with a red-and-green candy border, Old English headline
function Plate({ text, sub, at, y = 1060, red = false, green = false, size = 110, rot = -1.5 }: { text: string; sub?: string; at: number; y?: number; red?: boolean; green?: boolean; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.7);
  const fs = Math.min(size, 1500 / Math.max(1, text.length));
  const bg = red ? C.red : green ? C.green : C.snow, fg = red || green ? C.snow : C.ink;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "18px 46px 10px", background: bg, border: `8px solid transparent`, borderImage: `repeating-linear-gradient(45deg, ${C.red} 0 14px, ${C.snow} 14px 28px, ${C.green} 28px 42px, ${C.snow} 42px 56px) 8`, boxShadow: "0 16px 30px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * 30}px) rotate(${rot * s}deg) scale(${0.92 + 0.08 * s})`, textAlign: "center", filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
        <div style={{ fontFamily: OE, fontSize: fs, color: fg, whiteSpace: "nowrap", lineHeight: 1.05 }}>{text}</div>
        {sub && <div style={{ fontFamily: ES, fontSize: 56, color: fg, whiteSpace: "nowrap", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// a red wax seal pressed with a year
function Seal({ text, at, x = 540, y = 600, size = 1 }: { text: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.38, 0.55);
  const R = 140 * size;
  const blob = "polygon(50% 0%, 61% 4%, 72% 2%, 80% 10%, 91% 13%, 94% 25%, 100% 36%, 97% 48%, 100% 60%, 94% 71%, 92% 84%, 80% 89%, 71% 98%, 59% 96%, 48% 100%, 37% 96%, 26% 98%, 18% 88%, 7% 84%, 5% 72%, 0% 61%, 3% 49%, 0% 37%, 6% 26%, 9% 14%, 20% 10%, 29% 2%, 40% 4%)";
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R, width: R * 2, height: R * 2, transform: `scale(${lerp(1.6, 1, s)}) rotate(${(1 - s) * 20 - 6}deg)`, opacity: clamp01(s * 3), filter: "drop-shadow(0 14px 16px rgba(0,0,0,0.5))" }}>
      <div style={{ position: "absolute", inset: 0, clipPath: blob, background: `radial-gradient(circle at 38% 30%, ${C.redL} 0%, ${C.red} 45%, ${C.redD} 100%)` }} />
      <div style={{ position: "absolute", left: R * 0.22, top: R * 0.22, width: R * 1.56, height: R * 1.56, borderRadius: "50%", border: `${5 * size}px solid rgba(122,18,16,0.85)`, boxShadow: "inset 0 4px 8px rgba(0,0,0,0.35)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: OE, fontSize: 92 * size * (text.length > 4 ? 0.8 : 1), color: C.snow, textShadow: "0 3px 0 rgba(90,10,8,0.9)", whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
function Title({ text, at, y = 300, size = 130, color = C.snow }: { text: string; at: number; y?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 100, top: y, width: 880, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
      <span style={{ fontFamily: OE, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 6px 18px rgba(0,0,0,0.7)" }}>{text}</span>
      <div style={{ margin: "4px auto 0", width: 440 * s, height: 8, background: GOLD, borderRadius: 4 }} />
    </div>
  );
}
function Label({ text, x, y, at, size = 64, color = C.snow }: { text: string; x: number; y: number; at: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.75);
  return (
    <div style={{ position: "absolute", left: x - 440, top: y, width: 880, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 5}px)` }}>
      <span style={{ fontFamily: FX, fontSize: size * 0.75, color, whiteSpace: "nowrap", textShadow: "0 4px 14px rgba(0,0,0,0.85)" }}>{text.toUpperCase()}</span>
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
    <div style={{ position: "absolute", left: 110, top: 880, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 84, lineHeight: 1.05, color: C.white, textShadow: sh }}>WHY DOES SANTA</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: "#1B1A17", fontFamily: CP, fontSize: 116, lineHeight: 1.05, color: C.redL, whiteSpace: "nowrap", transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>WEAR RED?</div>
      {f >= twist - 1 && (
        <div style={{ display: "block", marginTop: 34 }}>
          <div style={{ display: "inline-block", padding: "10px 30px 4px", border: `7px solid ${C.snow}`, background: "rgba(31,92,58,0.95)", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: clamp01(st * 3) }}>
            <span style={{ fontFamily: OE, fontSize: 82, color: C.snow, whiteSpace: "nowrap" }}>It was not Coca-Cola</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- captions: a kraft gift tag on twine, the spoken word wrapped in red ribbon ----------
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
const TAGSHAPE = "polygon(9% 0%, 100% 0%, 100% 100%, 9% 100%, 0% 50%)";
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.38, 0.65);
  return (
    <div style={{ position: "absolute", left: 70, top: 1340, width: 940, display: "flex", justifyContent: "center" }}>
      <div style={{ position: "relative", filter: "drop-shadow(0 12px 16px rgba(0,0,0,0.5))", opacity: clamp01(s * 2), transform: `rotate(${(1 - s) * 6 - 1.5}deg) translateY(${(1 - s) * 20}px)`, transformOrigin: "0% 50%" }}>
        <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "16px 28px 10px 84px", background: `linear-gradient(180deg, ${C.kraftL} 0%, ${C.kraft} 100%)`, clipPath: TAGSHAPE }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            const k = now ? clamp01((f - x.from + 1) / 3) : 0;
            return (
              <div key={j} style={{ padding: "6px 12px 2px", margin: "0 3px", background: now ? `linear-gradient(180deg, ${C.redL} 0%, ${C.red} 100%)` : "none", borderTop: now ? `3px solid ${C.gold}` : "3px solid transparent", borderBottom: now ? `3px solid ${C.gold}` : "3px solid transparent", transform: now ? `scale(${1 + 0.06 * (1 - k)})` : undefined }}>
                <span style={{ fontFamily: FX, fontSize: 66, lineHeight: 1.15, color: now ? C.snow : C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 30, top: "50%", width: 22, height: 22, marginTop: -11, borderRadius: 11, background: C.green, boxShadow: `0 0 0 4px ${C.gold}` }} />
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { camp: 1100 / 1350, merry: 880 / 1280, puck: 1880 / 2430, leech: 1050 / 1640 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_51325.mp4" ss={rev ? 0.3 : 0.3} pos="50% 50%" z0={rev ? 1.06 : 1.14} z1={rev ? 1.14 : 1.06} len={len} />;
const S01 = () => <Hook len={SEG.s01.dur} />;
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_50524.mp4" ss={0.5} pos="50% 50%" z0={1.1} z1={1.18} len={SEG.s02.dur} filter="sepia(0.3)" />
      <Tag text="ILLUSTRATION" />
      <Plate text="A Soda Ad?" at={w("s02", "soda") - 3} y={560} />
      <Seal text="1931" at={w("s02", "1931") - 3} x={540} y={1000} size={0.9} />
    </AbsoluteFill>
  );
}
// s03: a pocket-watch face whose hands spin backward while the year counts down
function S03() {
  const f = useCurrentFrame();
  const spin = ease(f, 4, SEG.s03.dur);
  const year = Math.round(lerp(1931, 1550, spin));
  const R = 300;
  return (
    <AbsoluteFill>
      <Foot src="mk_13207.mp4" ss={1} pos="50% 50%" z0={1.2} z1={1.3} len={SEG.s03.dur} filter="blur(6px) brightness(0.6)" />
      <Title text="Rewind" at={w("s03", "rewind") - 3} y={260} size={150} />
      <div style={{ position: "absolute", left: 540 - R, top: 980 - R - 120, width: R * 2, height: R * 2, borderRadius: "50%", background: `radial-gradient(circle at 45% 40%, ${C.snow} 0%, #EFE3C8 70%, #D9C49A 100%)`, border: `16px solid ${C.gold}`, boxShadow: "0 24px 40px rgba(0,0,0,0.55), inset 0 0 0 6px #9C7A2C" }}>
        {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ position: "absolute", left: R - 16 - 4, top: 14, width: 8, height: 34, background: C.ink, transformOrigin: `4px ${R - 30}px`, transform: `rotate(${i * 30}deg)` }} />)}
        <div style={{ position: "absolute", left: R - 16 - 6, top: R - 16 - 200, width: 12, height: 200, background: C.ink, borderRadius: 6, transformOrigin: "6px 200px", transform: `rotate(${-spin * 1440}deg)` }} />
        <div style={{ position: "absolute", left: R - 16 - 8, top: R - 16 - 130, width: 16, height: 130, background: C.red, borderRadius: 8, transformOrigin: "8px 130px", transform: `rotate(${-spin * 360 + 60}deg)` }} />
        <div style={{ position: "absolute", left: R - 16 - 18, top: R - 16 - 18, width: 36, height: 36, borderRadius: 18, background: C.gold }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 1170, width: 1080, textAlign: "center" }}>
        <span style={{ fontFamily: OE, fontSize: 130, color: C.snow, textShadow: "0 6px 18px rgba(0,0,0,0.7)" }}>{year}</span>
      </div>
    </AbsoluteFill>
  );
}
function S04() {
  return (
    <AbsoluteFill>
      <Pan src="a_leech.jpg" ar={AR.leech} fx={0.42} fy={0.38} fy1={0.42} z0={1.12} z1={1.22} len={SEG.s04.dur} />
      <Tag text="ARCHIVE · JOHN LEECH, 1843" />
      <Plate text="Father Christmas" at={w("s04", "father") - 3} y={620} size={100} />
      <Plate text="Green" at={w("s04", "green") - 3} y={860} green size={120} rot={-3} />
      <Plate text="or Scarlet" at={w("s04", "scarlet") - 3} y={1060} red size={110} rot={2} />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Pan src="a_camp.jpg" ar={AR.camp} fx={0.72} fy={0.45} fx1={0.68} fy1={0.42} z0={1.15} z1={1.28} len={SEG.s05.dur} filter="sepia(0.2)" />
      <Tag text="ARCHIVE · HARPER'S WEEKLY, 1863" />
      <Seal text="1863" at={w("s05", "1863") - 3} x={300} y={640} size={0.85} />
      <Plate text="Thomas Nast" at={w("s05", "thomas") - 3} y={900} />
      <Plate text="Harper's Weekly" at={w("s05", "harper") - 3} y={1100} red size={96} rot={1.5} />
    </AbsoluteFill>
  );
}
// s06: Nast's 1881 Santa behind; a drawn Santa grows rounder, his cheeks redden
function S06() {
  const f = useCurrentFrame();
  const g = ease(f, w("s06", "rounder") - 6, w("s06", "rounder") + 12);
  const j = ease(f, w("s06", "jollier") - 4, w("s06", "jollier") + 10);
  const bodyW = lerp(220, 380, g);
  return (
    <AbsoluteFill>
      <Pan src="a_merry.jpg" ar={AR.merry} fx={0.5} fy={0.35} z0={1.3} z1={1.38} len={SEG.s06.dur} filter="sepia(0.5) blur(5px) brightness(0.6)" />
      <Tag text="ARCHIVE · THOMAS NAST, 1881" />
      <Title text="Year after year" at={w("s06", "year") - 3} y={260} size={110} />
      <div style={{ position: "absolute", left: 540 - bodyW / 2, top: 760, width: bodyW, height: lerp(320, 360, g), borderRadius: "48% 48% 44% 44%", background: `radial-gradient(circle at 40% 35%, ${C.redL}, ${C.red} 60%, ${C.redD})`, boxShadow: "0 20px 30px rgba(0,0,0,0.5)" }}>
        <div style={{ position: "absolute", left: 0, top: "48%", width: "100%", height: 34, background: C.ink }} />
        <div style={{ position: "absolute", left: "50%", top: "46%", width: 54, height: 46, marginLeft: -27, background: C.gold, border: `5px solid ${C.ink}` }} />
      </div>
      <div style={{ position: "absolute", left: 540 - 110, top: 560, width: 220, height: 230, borderRadius: "50% 50% 46% 46%", background: "#F2CFAE", boxShadow: "0 10px 16px rgba(0,0,0,0.35)" }}>
        <div style={{ position: "absolute", left: 34, top: 96, width: 46, height: 30, borderRadius: "50%", background: `rgba(224,70,60,${0.15 + 0.55 * j})` }} />
        <div style={{ position: "absolute", right: 34, top: 96, width: 46, height: 30, borderRadius: "50%", background: `rgba(224,70,60,${0.15 + 0.55 * j})` }} />
        <div style={{ position: "absolute", left: 56, top: 70, width: 24, height: lerp(16, 8, j), borderRadius: 12, background: C.ink }} />
        <div style={{ position: "absolute", right: 56, top: 70, width: 24, height: lerp(16, 8, j), borderRadius: 12, background: C.ink }} />
        <div style={{ position: "absolute", left: -20, top: 120, width: 260, height: 170, borderRadius: "40% 40% 50% 50%", background: C.snow }} />
        <div style={{ position: "absolute", left: 70, top: 132, width: 80, height: lerp(10, 34, j), borderRadius: "0 0 40px 40px", background: "#7A2A20" }} />
      </div>
      <div style={{ position: "absolute", left: 540 - 130, top: 470, width: 260, height: 150, clipPath: "polygon(10% 100%, 90% 100%, 60% 0%)", background: C.red }} />
      <div style={{ position: "absolute", left: 540 - 140, top: 590, width: 280, height: 44, borderRadius: 22, background: C.snow }} />
      <Label text="rounder" x={250} y={1190} at={w("s06", "rounder") - 3} size={80} />
      <Label text="& jollier" x={810} y={1190} at={w("s06", "jollier") - 3} size={80} color={C.goldL} />
    </AbsoluteFill>
  );
}
// s07: the 1902 Puck cover; a magnifier ring finds the red-and-white suit
function S07() {
  const f = useCurrentFrame();
  const m = ease(f, w("s07", "red") - 6, w("s07", "red") + 10);
  const zoom = ease(f, 0, 40);
  return (
    <AbsoluteFill>
      <Pan src="a_puck.jpg" ar={AR.puck} fx={0.5} fy={0.42} z0={lerp(1.0, 1.12, zoom)} z1={1.12} len={1} />
      <Tag text="ARCHIVE · PUCK MAGAZINE, 1902" />
      <Seal text="1902" at={w("s07", "1902") - 3} x={850} y={620} size={0.8} />
      {m > 0 && (
        <div style={{ position: "absolute", left: 540 - 190, top: 860 - 190, width: 380, height: 380, borderRadius: "50%", border: `14px solid ${C.gold}`, boxShadow: `0 0 0 ${lerp(900, 0, m)}px rgba(20,14,10,0.45), 0 18px 30px rgba(0,0,0,0.5)`, transform: `scale(${lerp(1.6, 1, m)})`, opacity: clamp01(m * 2) }} />
      )}
      <Plate text="Red & White" at={w("s07", "white") - 2} y={1110} red size={110} />
    </AbsoluteFill>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Foot src="mk_13207.mp4" ss={3} pos="50% 50%" z0={1.05} z1={1.12} len={SEG.s08.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="Almost 30 Years" at={w("s08", "almost") - 3} y={820} size={110} />
      <Label text="before the soda ads" x={540} y={1030} at={w("s08", "before") - 3} size={76} />
    </AbsoluteFill>
  );
}
function S09() {
  const cut = w("s09", "from") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_50524.mp4" ss={3} pos="50% 50%" z0={1.15} z1={1.2} len={cut} filter="sepia(0.3)" />
        <Tag text="ILLUSTRATION" />
        <Plate text="So what did they do?" at={w("s09", "what") - 3} y={820} size={96} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_1245.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s09.dur - cut} />
        <Tag text="ILLUSTRATION" />
        <Seal text="1931" at={w("s09", "1931") - cut - 3} x={800} y={620} size={0.8} />
        <Plate text="Haddon Sundblom" at={w("s09", "haddon") - cut - 3} y={860} size={100} />
        <Plate text="33 Years" sub="every Christmas" at={w("s09", "thirty") - cut - 3} y={1060} red size={110} rot={1.5} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s10: two gift tags: INVENTED (crossed out) and MADE IT FAMOUS (checked)
function S10() {
  const f = useCurrentFrame();
  const inv = w("s10", "invent") - 3, fam = w("s10", "famous") - 3;
  const cross = ease(f, inv + 8, inv + 16);
  return (
    <AbsoluteFill>
      <Foot src="mk_46407.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.18} len={SEG.s10.dur} filter="blur(5px) brightness(0.65)" />
      <Plate text="Invented It" at={inv} y={600} size={120} rot={-2} />
      {f >= inv + 8 && <div style={{ position: "absolute", left: 250, top: 690, width: 580 * cross, height: 16, background: C.redL, borderRadius: 8, transform: "rotate(-6deg)", transformOrigin: "0% 50%", boxShadow: "0 4px 8px rgba(0,0,0,0.4)" }} />}
      <Plate text="Made It Famous" at={fam} y={900} green size={120} rot={2} />
      {f >= fam + 6 && <div style={{ position: "absolute", left: 830, top: 860, fontFamily: FX, fontSize: 130, color: C.goldL, transform: `scale(${spr(f, fam + 6, 0.35, 0.5)})`, textShadow: "0 6px 14px rgba(0,0,0,0.6)" }}>✓</div>}
    </AbsoluteFill>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Foot src="mk_51340.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s11.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="Older than the Soda" at={w("s11", "older") - 3} y={980} red size={96} />
    </AbsoluteFill>
  );
}
// closing keyword call: two easy words, RED or GREEN
function KeywordCTA({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.62);
  const box = (word: string, bg: string, rot: number) => (
    <div style={{ padding: "12px 26px 0", background: bg, border: `6px solid ${C.snow}`, transform: `rotate(${rot}deg) scale(${1 + 0.04 * Math.sin((f - at) * 0.35 + rot)})`, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
      <span style={{ fontFamily: CP, fontSize: 84, lineHeight: 1, color: C.snow, whiteSpace: "nowrap" }}>“{word}”</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 4px 22px", background: "#1B1A17", border: `4px solid ${C.gold}`, borderRadius: 10, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.goldL} /></svg>
        <span style={{ fontFamily: CP, fontSize: 60, color: C.snow, whiteSpace: "nowrap" }}>COMMENT</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
        {box("RED", C.red, -3)}
        <span style={{ fontFamily: ES, fontSize: 80, color: C.snow, textShadow: "0 4px 12px rgba(0,0,0,0.8)" }}>or</span>
        {box("GREEN", C.green, 3)}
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
      <div style={{ position: "relative", padding: "14px 54px 8px", borderRadius: 40, background: done ? C.snow : GOLD, border: `4px solid ${C.ink}`, transform: `scale(${(0.85 + 0.15 * s) * press})`, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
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
      <Plate text="Red or Green?" at={w("s12", "red") - 3} y={440} size={110} />
      <KeywordCTA at={w("s12", "comment") - 3} />
      <FollowTap at={w("s12", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// wrapping-paper tear: the new scene is revealed above a jagged torn edge that runs down the frame
const WIPE = 14;
const edgeY = (p: number) => lerp(-90, 2010, p);
const JAG = Array.from({ length: 19 }, (_, i) => [1080 - i * 60, (i % 2 ? 26 : -26) + ((i * 37) % 17) - 8]);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const y = edgeY(p);
  const clip = p < 1 ? `polygon(0px 0px, 1080px 0px, ${JAG.map(([x, d]) => `${x}px ${(y + d).toFixed(0)}px`).join(", ")})` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Wiper() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const y = edgeY(ease(f - s.from, 0, WIPE));
  const pts = JAG.map(([x, d]) => `${x},${(y + d).toFixed(0)}`).join(" ");
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, filter: "drop-shadow(0 -10px 12px rgba(0,0,0,0.45))" }}>
      <polyline points={pts} fill="none" stroke={C.snow} strokeWidth={22} strokeLinejoin="miter" />
      <polyline points={pts} fill="none" stroke={C.red} strokeWidth={6} strokeLinejoin="miter" transform="translate(0,14)" />
    </svg>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/jingle.wav": 27, "sfx/seal.wav": 11, "sfx/tear.wav": 14, "sfx/tick.wav": 3, "sfx/pop.wav": 9, "sfx/chime.wav": 48, "sfx/whoosh.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/jingle.wav", at: () => 6, db: -18 },
  { src: "sfx/seal.wav", at: () => at("s01", "it", -2), db: -9 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/tear.wav", at: () => s.from - 1, db: -17 })),
  { src: "sfx/pop.wav", at: () => at("s02", "soda", -3), db: -15 },
  { src: "sfx/seal.wav", at: () => at("s02", "1931", -3), db: -11 },
  ...Array.from({ length: 10 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s03", undefined, 6 + i * 6), db: -16 })),
  { src: "sfx/pop.wav", at: () => at("s04", "father", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "green", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "scarlet", -3), db: -15 },
  { src: "sfx/seal.wav", at: () => at("s05", "1863", -3), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s05", "thomas", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s05", "harper", -3), db: -16 },
  { src: "sfx/whoosh.wav", at: () => at("s06", "rounder", -6), db: -16 },
  { src: "sfx/jingle.wav", at: () => at("s06", "jollier", -4), db: -18 },
  { src: "sfx/seal.wav", at: () => at("s07", "1902", -3), db: -11 },
  { src: "sfx/chime.wav", at: () => at("s07", "red", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s08", "almost", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "what", -3), db: -15 },
  { src: "sfx/seal.wav", at: () => at("s09", "1931", -3), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s09", "haddon", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "thirty", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s10", "invent", -3), db: -15 },
  { src: "sfx/tear.wav", at: () => at("s10", "invent", 5), db: -14 },
  { src: "sfx/chime.wav", at: () => at("s10", "famous", 3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "older", -3), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s12", "red", -3), db: -15 },
  { src: "sfx/seal.wav", at: () => at("s12", "comment", -3), db: -11 },
  { src: "sfx/tick.wav", at: () => at("s12", "follow", 12), db: -9 },
  { src: "sfx/jingle.wav", at: () => at("s12", "follow", 16), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.green }}>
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
registerRoot(() => <Composition id="santa" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
