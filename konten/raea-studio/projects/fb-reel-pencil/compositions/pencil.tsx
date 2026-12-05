import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 7. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: a Vienna Secession poster of 1890. Cream poster paper, black ink, pencil yellow and gold, Hoffmann checkerboard
// bands; tall Niagara lettering, Perpetua Titling captions on a black band where the spoken word becomes a yellow block;
// years sit in a yellow hexagon (a pencil seen end-on); cuts are a giant yellow pencil that rolls down the frame.
const C = { ink: "#1B1A17", inkS: "#2A2825", cream: "#F3EAD3", paper: "#EDE3C8", white: "#FFFFFF", yel: "#F2B705", yelL: "#FFD54A", yelD: "#B98500", gold: "#C9A227", goldL: "#F0D77A", goldD: "#7C6312", wood: "#E2B47C", woodD: "#B9844C", lead: "#3C3C3E", green: "#2E5E3E", blue: "#2D4E8C", maroon: "#5A2620", slate: "#303438" };
const CP = "CP";
const NS = "NS";
const PT = "PT";
const PI = "PI";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "NS"; src: url(${staticFile("fonts/niagsol.ttf")}); font-weight: 400; }
@font-face { font-family: "PT"; src: url(${staticFile("fonts/pertibd.ttf")}); font-weight: 400; }
@font-face { font-family: "PI"; src: url(${staticFile("fonts/perbi.ttf")}); font-weight: 400; }`;
const EPISODE = 7;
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
const CHECK = (sz: number, a = C.ink, b = C.cream) => `repeating-conic-gradient(${a} 0% 25%, ${b} 0% 50%) 0 0 / ${sz * 2}px ${sz * 2}px`;

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.inkS }}>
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
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.inkS }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
// a picture too small or too wide for a full-frame crop: blurred copy behind, the picture itself on a cream mat with a black frame
function Framed({ src, ar, width = 820, cy = 820, z0 = 1, z1 = 1.04, len = 120, ox = 0.5, oy = 0.5 }: { src: string; ar: number; width?: number; cy?: number; z0?: number; z1?: number; len?: number; ox?: number; oy?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  const H = width / ar;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.paper }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -200, top: -200, width: 1480, height: 2320, objectFit: "cover", filter: "blur(28px) brightness(0.55) sepia(0.4)" }} />
      <div style={{ position: "absolute", left: 540 - width / 2 - 26, top: cy - H / 2 - 26, width: width + 52, height: H + 52, background: C.cream, border: `6px solid ${C.ink}`, boxShadow: "0 24px 50px rgba(0,0,0,0.5)", transform: `scale(${z})` }}>
        <div style={{ position: "absolute", left: 20, top: 20, width: width, height: H, overflow: "hidden", outline: `2px solid ${C.gold}` }}>
          <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width, height: H, transformOrigin: `${ox * 100}% ${oy * 100}%` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
}
// cream poster paper: checker bands top and bottom, a gold rule, faint square grid
function Poster({ children }: { children?: any }) {
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #F6EED8 0%, ${C.paper} 65%, #DED2B2 100%)` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, backgroundImage: `linear-gradient(rgba(27,26,23,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(27,26,23,0.045) 2px, transparent 2px)`, backgroundSize: "60px 60px" }} />
      <div style={{ position: "absolute", left: 40, top: 150, width: 1000, height: 1640, border: `5px solid ${C.ink}` }} />
      <div style={{ position: "absolute", left: 54, top: 164, width: 972, height: 1612, border: `2px solid ${C.gold}` }} />
      <div style={{ position: "absolute", left: 45, top: 155, width: 990, height: 24, background: CHECK(12) }} />
      <div style={{ position: "absolute", left: 45, top: 1761, width: 990, height: 24, background: CHECK(12) }} />
      {children}
    </AbsoluteFill>
  );
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, display: "flex", alignItems: "stretch", boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}>
      <div style={{ width: 16, background: CHECK(8, C.ink, C.yel) }} />
      <div style={{ padding: "8px 16px 4px", background: C.ink, border: `2px solid ${C.gold}`, borderLeft: "none" }}>
        <span style={{ fontFamily: PT, fontSize: 26, letterSpacing: 2, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
// poster lettering: tall Niagara on a cream card with a checker rim, or black on pencil yellow
function Plate({ text, sub, at, y = 1080, yellow = false, size = 120 }: { text: string; sub?: string; at: number; y?: number; yellow?: boolean; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.75);
  const fs = Math.min(size, 1500 / Math.max(1, text.length));
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "12px 44px 10px", background: yellow ? C.yel : C.cream, border: `5px solid ${C.ink}`, boxShadow: `8px 8px 0 ${C.ink}`, transform: `translateY(${(1 - s) * 26}px) scale(${0.94 + 0.06 * s})`, textAlign: "center", filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 18, height: "100%", background: CHECK(9) }} />
        <div style={{ position: "absolute", right: 0, top: 0, width: 18, height: "100%", background: CHECK(9) }} />
        <div style={{ fontFamily: NS, fontSize: fs, color: C.ink, whiteSpace: "nowrap", lineHeight: 1.0, letterSpacing: 3 }}>{text}</div>
        {sub && <div style={{ fontFamily: PI, fontSize: 40, color: C.ink, whiteSpace: "nowrap", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// pencil end-on: a yellow hexagon with a wood ring and the lead, holding a year or a short word
function Hex({ text, at, y = 620, x = 540, size = 1 }: { text: string; at: number; y?: number; x?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.62);
  const R = 150 * size;
  const hex = "polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0% 50%)";
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R * 0.87, width: R * 2, height: R * 1.74, transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -30}deg)`, opacity: clamp01(s * 3), filter: "drop-shadow(0 14px 18px rgba(0,0,0,0.45))" }}>
      <div style={{ position: "absolute", inset: 0, clipPath: hex, background: C.ink }} />
      <div style={{ position: "absolute", left: 10 * size, top: 9 * size, right: 10 * size, bottom: 9 * size, clipPath: hex, background: `linear-gradient(160deg, ${C.yelL} 0%, ${C.yel} 50%, ${C.yelD} 100%)` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: R * 2, height: R * 1.74, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: NS, fontSize: 120 * size, color: C.ink, letterSpacing: 4, marginTop: 8 * size, whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
// a standing pencil drawn in SVG: point up, hex shading, ferrule-free end that can be gilded
function Pencil({ x, y, h = 760, wd = 92, body = C.yel, gold = 0, paint = 1, base, tilt = 0, op = 1 }: { x: number; y: number; h?: number; wd?: number; body?: string; gold?: number; paint?: number; base?: string; tilt?: number; op?: number }) {
  const tip = wd * 1.35, barrel = h - tip;
  const under = base ?? C.wood;
  const paintH = barrel * clamp01(paint);
  return (
    <div style={{ position: "absolute", left: x - wd / 2, top: y, width: wd, height: h, transform: `rotate(${tilt}deg)`, transformOrigin: "50% 100%", opacity: op, filter: "drop-shadow(10px 14px 0 rgba(27,26,23,0.18))" }}>
      <svg width={wd} height={h} viewBox={`0 0 ${wd} ${h}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M0 ${tip} L${wd / 2} 0 L${wd} ${tip} Z`} fill={C.wood} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M${wd * 0.37} ${tip * 0.27} L${wd / 2} 0 L${wd * 0.63} ${tip * 0.27} Z`} fill={C.lead} />
        <rect x={0} y={tip} width={wd} height={barrel} fill={under} stroke={C.ink} strokeWidth={4} />
        <rect x={2} y={tip + barrel - paintH} width={wd - 4} height={paintH} fill={body} />
        <rect x={wd * 0.34} y={tip + 2} width={wd * 0.32} height={barrel - 4} fill="rgba(255,255,255,0.22)" />
        <rect x={wd * 0.72} y={tip + 2} width={wd * 0.26} height={barrel - 4} fill="rgba(0,0,0,0.16)" />
        <path d={`M${wd * 0.34} ${tip} V${h} M${wd * 0.66} ${tip} V${h}`} stroke="rgba(27,26,23,0.35)" strokeWidth={2} />
        {gold > 0 && <rect x={0} y={h - 70 * gold} width={wd} height={70 * gold} fill={`url(#g${Math.round(x)})`} stroke={C.ink} strokeWidth={4} />}
        <defs><linearGradient id={`g${Math.round(x)}`} x1="0" x2="1"><stop offset="0" stopColor={C.goldD} /><stop offset="0.35" stopColor={C.goldL} /><stop offset="0.6" stopColor={C.gold} /><stop offset="1" stopColor={C.goldD} /></linearGradient></defs>
      </svg>
    </div>
  );
}
function Label({ text, x, y, at, size = 58, align = "center", chip = false }: { text: string; x: number; y: number; at: number; size?: number; align?: "center" | "left"; chip?: boolean }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.75);
  return (
    <div style={{ position: "absolute", left: align === "center" ? x - 400 : x, top: y, width: align === "center" ? 800 : undefined, textAlign: align, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 5}px)` }}>
      <span style={{ fontFamily: PT, fontSize: size, color: C.ink, whiteSpace: "nowrap", letterSpacing: 2, background: chip ? C.cream : "none", padding: chip ? "8px 20px 2px" : 0, border: chip ? `4px solid ${C.ink}` : "none" }}>{text}</span>
    </div>
  );
}
function Title({ text, at, y = 300, size = 150 }: { text: string; at: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 100, top: y, width: 880, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
      <span style={{ fontFamily: NS, fontSize: size, color: C.ink, letterSpacing: 4, whiteSpace: "nowrap" }}>{text}</span>
      <div style={{ margin: "4px auto 0", width: 520 * s, height: 14, background: CHECK(7, C.ink, C.yel) }} />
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
        <div style={{ padding: "8px 18px 4px", background: C.ink }}>
          <span style={{ fontFamily: CP, fontSize: 40, color: C.cream, whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span>
        </div>
        <div style={{ padding: "8px 16px 4px", background: C.cream }}>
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
  return (
    <div style={{ position: "absolute", left: 110, top: 700, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 88, lineHeight: 1.05, color: C.white, textShadow: sh }}>WHY ARE PENCILS</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: C.ink, fontFamily: CP, fontSize: 140, lineHeight: 1.05, color: C.yel, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>YELLOW?</div>
    </div>
  );
}

// ---------- captions: black band with a checker rim, spoken word on a yellow block ----------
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
    <div style={{ position: "absolute", left: 80, top: 1330, width: 920, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "26px 18px 12px", background: "rgba(27,26,23,0.96)", border: `3px solid ${C.gold}`, boxShadow: "0 12px 26px rgba(0,0,0,0.42)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.5)) * 5}px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: 12, background: CHECK(6, C.ink, C.cream) }} />
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const k = now ? clamp01((f - x.from + 1) / 4) : 0;
          return (
            <div key={j} style={{ padding: "8px 12px 0", margin: "0 3px", background: now ? `linear-gradient(${C.yel}, ${C.yel})` : "none", backgroundSize: now ? `100% ${100 * Math.max(0.15, k)}%` : undefined, backgroundRepeat: "no-repeat", backgroundPosition: "50% 100%" }}>
              <span style={{ fontFamily: PT, fontSize: 76, lineHeight: 1.1, letterSpacing: 1, color: now && k > 0.45 ? C.ink : C.cream }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { no2: 1307 / 1537, sharp: 1, ad: 444 / 688, mountain: 1920 / 872, franz: 1920 / 2600, alibert: 1920 / 2082, side: 1920 / 1440, hb: 1920 / 1440, cup: 1920 / 2980 };
function Hook({ len, rev = false }: { len: number; rev?: boolean }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), z = rev ? lerp(1.0, 1.05, t) : lerp(1.05, 1.0, t);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#504E47" }}>
      <Img src={staticFile("p_hook.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${z}) rotate(${rev ? lerp(-1.5, 0, t) : lerp(0, -1.5, t)}deg)` }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,19,16,0.45) 100%)" }} />
    </AbsoluteFill>
  );
}
const S01 = () => <Hook len={SEG.s01.dur} />;
function S02() {
  const cut = w("s02", "or") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_35368.mp4" ss={0.5} pos="45% 50%" z0={1.04} z1={1.1} len={cut} />
        <Tag text="ILLUSTRATION" />
        <Hex text="1800s" at={w("s02", "1800s") - 2} y={640} size={0.85} />
        <Plate text="PAINTED DARK" at={w("s02", "dark") - 3} y={1060} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="p_sharp.jpg" ar={AR.sharp} fx={0.45} fy={0.8} fy1={0.78} z0={1.65} z1={1.72} len={70} />
        <Tag text="ILLUSTRATION" />
        <Plate text="OR BARE WOOD" at={w("s02", "not") - cut - 3} y={1060} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Framed src="a_ad.png" ar={AR.ad} width={560} cy={760} len={SEG.s03.dur} />
      <Tag text="ARCHIVE · PENCIL AD, 1908" />
      <Hex text="1890" at={w("s03", "1890") - 2} y={470} x={830} size={0.8} />
      <Plate text="A LUXURY PENCIL" sub="from Austria-Hungary" at={w("s03", "luxury") - 3} y={1100} />
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const cut = w("s04", "after") - 2;
  const zoom = ease(f, 0, 30);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <AbsoluteFill style={{ background: C.paper, overflow: "hidden" }}>
          <Img src={staticFile("a_ad.png")} style={{ position: "absolute", left: lerp(260, -150, zoom), top: lerp(200, -40, zoom), width: lerp(560, 1380, zoom), height: lerp(560, 1380, zoom) / AR.ad, filter: "sepia(0.25)" }} />
        </AbsoluteFill>
        <Tag text="ARCHIVE · PENCIL AD, 1908" />
        <Plate text="KOH-I-NOOR" at={w("s04", "koh") - 2} y={1060} yellow />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Framed src="a_mountain.jpg" ar={AR.mountain} width={980} cy={760} z0={1.0} z1={1.06} len={60} />
        <Tag text="ARCHIVE · THE KOH-I-NOOR DIAMOND, 1851" />
        <Plate text="A FAMOUS DIAMOND" at={w("s04", "famous") - cut - 3} y={1060} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s05: a bare-wood pencil, its end lowered into gold
function S05() {
  const f = useCurrentFrame();
  const dip = w("s05", "dipped") - 4, up = dip + 16;
  const down = ease(f, dip, dip + 10) * (1 - ease(f, up, up + 14));
  const gilt = f >= dip + 8 ? 1 : 0;
  const pin = spr(f, 0, 0.5, 0.8);
  const drop = clamp01((f - up - 10) / 14);
  return (
    <Poster>
      <Title text="THE BEST PENCIL" at={w("s05", "best") - 3} y={250} size={130} />
      <Label text="MONEY COULD BUY" x={540} y={445} at={w("s05", "money") - 3} size={46} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${(1 - pin) * -300 + down * 200}px)`, opacity: clamp01(pin * 2) }}>
        <Pencil x={540} y={520} h={640} wd={96} body={C.wood} paint={0} gold={gilt} />
      </div>
      {/* gold pot */}
      <div style={{ position: "absolute", left: 360, top: 1180, width: 360, height: 150, borderRadius: "0 0 180px 180px", background: `linear-gradient(90deg, ${C.goldD} 0%, ${C.goldL} 35%, ${C.gold} 60%, ${C.goldD} 100%)`, border: `5px solid ${C.ink}`, boxShadow: "8px 8px 0 rgba(27,26,23,0.25)" }} />
      <div style={{ position: "absolute", left: 340, top: 1166, width: 400, height: 30, borderRadius: 15, background: `linear-gradient(90deg, ${C.goldD}, ${C.goldL}, ${C.goldD})`, border: `5px solid ${C.ink}` }} />
      {drop > 0 && drop < 1 && <div style={{ position: "absolute", left: 528, top: lerp(1160, 1180, drop), width: 22, height: 30, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: C.gold, border: `3px solid ${C.ink}`, opacity: 1 - drop }} />}
      <Hex text="14K" at={w("s05", "fourteen") - 3} y={760} x={830} size={0.62} />
      <Label text="CARAT GOLD" x={830} y={850} at={w("s05", "carat") - 3} size={40} />
    </Poster>
  );
}
// s06: a row of dark and bare pencils; the gilded one is painted yellow from the bottom up
function S06() {
  const f = useCurrentFrame();
  const paint = ease(f, w("s06", "painted") - 2, w("s06", "bright") + 8);
  const row = [
    { b: C.slate, base: C.slate }, { b: C.green, base: C.green }, { b: C.yel, base: C.wood, gold: 1, star: true }, { b: C.maroon, base: C.maroon }, { b: C.wood, base: C.wood },
  ];
  return (
    <Poster>
      <Title text="UNLIKE THE OTHERS" at={-4} y={250} size={124} />
      {row.map((p, i) => {
        const s = spr(f, i * 2, 0.5, 0.75);
        return <Pencil key={i} x={180 + i * 180} y={560 + (1 - s) * 400} h={620} wd={92} body={p.b} base={p.base} paint={p.star ? paint : 1} gold={p.gold ?? 0} op={clamp01(s * 2) * (p.star || paint < 0.5 ? 1 : 0.55)} />;
      })}
      {paint > 0 && paint < 1 && <div style={{ position: "absolute", left: 470, top: 1172 - 560 * paint, width: 140, height: 40, borderRadius: 10, background: C.yel, border: `5px solid ${C.ink}` }} />}
      <Plate text="BRIGHT YELLOW" at={w("s06", "bright") - 3} y={1200} yellow size={110} />
    </Poster>
  );
}
function S07() {
  const f = useCurrentFrame();
  const at = w("s07", "black") - 3;
  const s = spr(f, at, 0.42, 0.7);
  return (
    <AbsoluteFill>
      <Pan src="a_franz.jpg" ar={AR.franz} fx={0.62} fy={0.42} fy1={0.4} z0={1.45} z1={1.55} len={SEG.s07.dur} />
      <Tag text="ARCHIVE · EMPEROR FRANZ JOSEPH, 1890" />
      <Plate text="WHY YELLOW?" at={-2} y={560} yellow size={110} />
      {f >= at - 1 && (
        <div style={{ position: "absolute", left: 340, top: 860, width: 400, height: 240, border: `6px solid ${C.ink}`, boxShadow: `10px 10px 0 rgba(27,26,23,0.5)`, transform: `scale(${0.5 + 0.5 * s}) rotate(${(1 - s) * 8}deg)`, opacity: clamp01(s * 2) }}>
          <div style={{ height: "50%", background: C.ink }} />
          <div style={{ height: "50%", background: C.yel }} />
        </div>
      )}
      <Plate text="BLACK & GOLD" sub="colors of Austria-Hungary" at={w("s07", "gold") - 3} y={1110} size={100} />
    </AbsoluteFill>
  );
}
function S08() {
  const cut = w("s08", "best") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_3399.mp4" ss={0.5} pos="40% 50%" z0={1.04} z1={1.1} len={cut} />
        <Tag text="ILLUSTRATION" />
        <Plate text="THE EAST" at={w("s08", "east") - 3} y={1060} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_alibert.jpg" ar={AR.alibert} fx={0.55} fy={0.78} fy1={0.72} z0={1.2} z1={1.28} len={80} />
        <Tag text="SIBERIAN GRAPHITE · MUSEUM, VIENNA" />
        <Plate text="SIBERIA" sub="the best graphite" at={w("s08", "siberia") - cut - 3} y={1060} yellow />
      </Sequence>
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Pan src="p_side.jpg" ar={AR.side} fx={0.55} fy={0.36} fx1={0.45} z0={1.7} z1={1.8} len={SEG.s09.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="IT STOOD OUT" at={w("s09", "stood") - 3} y={1060} yellow />
    </AbsoluteFill>
  );
}
// s10: one yellow original, then the rivals' pencils turn yellow one after another
function S10() {
  const f = useCurrentFrame();
  const flip0 = w("s10", "copied") - 2;
  return (
    <Poster>
      <Title text="RIVAL MAKERS" at={-4} y={250} size={130} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const s = spr(f, i * 2, 0.5, 0.75);
        const orig = i === 0;
        const fl = orig ? 1 : ease(f, flip0 + i * 3, flip0 + i * 3 + 6);
        const dark = [C.slate, C.green, C.maroon, C.slate, C.blue][(i - 1 + 5) % 5];
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: 0 }}>
            <Pencil x={160 + i * 152} y={540 + (1 - s) * 400} h={500} wd={80} body={orig ? C.yel : C.yel} base={orig ? C.yel : dark} paint={fl} gold={orig ? 1 : 0} op={clamp01(s * 2)} />
          </div>
        );
      })}
      <Label text="THE FAMOUS ONE" x={70} y={1076} at={6} size={34} align="left" />
      <Plate text="COPIED THE COLOR" at={w("s10", "copied") - 3} y={1150} yellow size={100} />
    </Poster>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Pan src="p_cup.jpg" ar={AR.cup} fx={0.5} fy={0.42} fy1={0.48} z0={1.05} z1={1.12} len={SEG.s11.dur} />
      <Tag text="ILLUSTRATION" />
      <Label text="EASTERN NAMES" x={540} y={600} at={w("s11", "eastern") - 3} size={50} chip />
      <Plate text="MIKADO" at={w("s11", "mikado") - 3} y={760} yellow />
      <Plate text="MONGOL" at={w("s11", "mongol") - 3} y={950} yellow />
    </AbsoluteFill>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Pan src="p_hb.jpg" ar={AR.hb} fx={0.18} fy={0.5} fx1={0.22} z0={1.05} z1={1.1} len={SEG.s12.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="STILL YELLOW" sub="most pencils in America" at={w("s12", "still") - 3} y={1060} yellow />
    </AbsoluteFill>
  );
}
// s13: the USA yellow pencil, then green, blue and black ones for Germany and Brazil
function S13() {
  const f = useCurrentFrame();
  const list = [
    { c: C.yel, at: -2, x: 220 },
    { c: C.green, at: w("s13", "green") - 3, x: 560 },
    { c: C.blue, at: w("s13", "blue") - 3, x: 720 },
    { c: C.ink, at: w("s13", "black") - 3, x: 880 },
  ];
  return (
    <Poster>
      <Title text="NOT EVERYWHERE" at={w("s13", "not") - 3} y={250} size={130} />
      <div style={{ position: "absolute", left: 400, top: 560, width: 6, height: 760, background: CHECK(3, C.ink, C.cream), opacity: 0.8 }} />
      {list.map((p, i) => {
        const s = spr(f, p.at, 0.45, 0.65);
        if (f < p.at - 1) return null;
        return <Pencil key={i} x={p.x} y={640 + (1 - s) * 300} h={600} wd={96} body={p.c} base={p.c} op={clamp01(s * 2)} />;
      })}
      <Label text="AMERICA" x={220} y={560} at={-2} size={46} />
      <Label text="GERMANY · BRAZIL" x={720} y={520} at={w("s13", "germany") - 3} size={44} />
    </Poster>
  );
}
function S14() {
  const cut = w("s14", "luxury") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_4953.mp4" ss={0.5} pos="50% 50%" z0={1.0} z1={1.06} len={cut} />
        <Tag text="ILLUSTRATION" />
        <Plate text="YOUR DESK" at={w("s14", "desk") - 3} y={1060} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Framed src="a_ad.png" ar={AR.ad} width={560} cy={760} z0={1.02} z1={1.08} len={60} />
        <Tag text="ARCHIVE · PENCIL AD, 1908" />
        <Hex text="1890" at={w("s14", "1890") - cut - 2} y={470} x={830} size={0.8} />
        <Plate text="DRESSED FOR LUXURY" at={2} y={1100} yellow size={100} />
      </Sequence>
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.ink, border: `4px solid ${C.yel}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.yel} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.cream, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S15() {
  const cut = w("s15", "tell") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_28326.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} />
        <Tag text="ILLUSTRATION" />
        <Plate text="YOUR SCHOOL?" sub="what color were they" at={w("s15", "color") - 4} y={1000} yellow />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Hook len={SEG.s15.dur - cut} rev />
        <CommentPill at={0} />
      </Sequence>
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15 };
// pencil wipe: a giant yellow pencil lying across the frame rolls from top to bottom; the new scene is above it
const WIPE = 14;
const pencilY = (p: number) => lerp(-120, 2040, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const y = pencilY(p);
  const clip = p < 1 ? `polygon(0px 0px, 1080px 0px, 1080px ${(y + 30).toFixed(0)}px, 0px ${(y - 30).toFixed(0)}px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Wiper() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const y = pencilY(ease(f - s.from, 0, WIPE));
  const H = 130;
  return (
    <div style={{ position: "absolute", left: -120, top: y - H / 2, width: 1320, height: H, transform: "rotate(3.2deg)", filter: "drop-shadow(0 18px 18px rgba(0,0,0,0.45))" }}>
      <svg width={1320} height={H} viewBox={`0 0 1320 ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={`M150 0 L0 ${H / 2} L150 ${H} Z`} fill={C.wood} stroke={C.ink} strokeWidth={5} />
        <path d={`M45 ${H / 2 - 14} L0 ${H / 2} L45 ${H / 2 + 14} Z`} fill={C.lead} />
        <rect x={150} y={0} width={1010} height={H} fill={C.yel} stroke={C.ink} strokeWidth={5} />
        <rect x={152} y={H * 0.3} width={1006} height={H * 0.24} fill="rgba(255,255,255,0.3)" />
        <rect x={152} y={H * 0.7} width={1006} height={H * 0.28} fill="rgba(0,0,0,0.16)" />
        <rect x={1160} y={-4} width={70} height={H + 8} fill={C.gold} stroke={C.ink} strokeWidth={5} />
        <path d={`M1178 -4 V${H + 4} M1196 -4 V${H + 4} M1214 -4 V${H + 4}`} stroke={C.goldD} strokeWidth={4} />
        <rect x={1230} y={4} width={90} height={H - 8} rx={14} fill="#E58C8A" stroke={C.ink} strokeWidth={5} />
      </svg>
    </div>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/scribble.wav": 15, "sfx/sharpen.wav": 18, "sfx/brush.wav": 15, "sfx/plop.wav": 12, "sfx/tick.wav": 4, "sfx/pop.wav": 9, "sfx/chime.wav": 48 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/scribble.wav", at: () => s.from - 1, db: -19 })),
  { src: "sfx/sharpen.wav", at: () => at("s02", "painted", -4), db: -17 },
  { src: "sfx/chime.wav", at: () => at("s02", "1800s", -2), db: -18 },
  { src: "sfx/pop.wav", at: () => at("s02", "dark", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s02", "not", -3), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s03", "1890", -2), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s03", "luxury", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "koh", -2), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s04", "famous", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s05", "best", -3), db: -15 },
  { src: "sfx/plop.wav", at: () => at("s05", "dipped", 4), db: -13 },
  { src: "sfx/chime.wav", at: () => at("s05", "fourteen", -3), db: -16 },
  { src: "sfx/brush.wav", at: () => at("s06", "painted", -2), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s06", "bright", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "black", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s08", "east", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s08", "siberia", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "stood", -3), db: -14 },
  ...[1, 2, 3, 4, 5].map((i) => ({ src: "sfx/tick.wav", at: () => at("s10", "copied", -2 + i * 3), db: -15 })),
  { src: "sfx/pop.wav", at: () => at("s11", "mikado", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "mongol", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s12", "still", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s13", "green", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s13", "blue", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s13", "black", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s14", "desk", -3), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s14", "1890", -2), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s15", "school", -3), db: -14 },
  { src: "sfx/chime.wav", at: () => at("s15", "tell", -2), db: -15 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.inkS }}>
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
registerRoot(() => <Composition id="pencil" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
