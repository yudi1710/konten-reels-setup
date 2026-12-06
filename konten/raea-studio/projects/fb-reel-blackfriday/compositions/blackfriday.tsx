import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 11. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: 1960s department store. Rockwell Extra Bold signs, Brush Script for the shop-window flourishes, captions printed
// on a till receipt in Courier with the spoken word reversed out, red SALE cards, years on round price-gun stickers, ARCHIVE on
// embossed label-maker tape; cuts roll a store shutter up. Every frame is full-bleed. Voice: cloned (OmniVoice).
const C = { ink: "#161412", paper: "#FBF8F0", paperD: "#E7E1D2", red: "#D2232A", redD: "#8E1418", orange: "#F28C28", orangeD: "#B85E10", steel: "#9AA3AB", steelD: "#5E666D", gold: "#E9B949", white: "#FFFFFF", black: "#0B0B0B" };
const CP = "CP", RO = "RO", BR = "BR", CO = "CO";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "RO"; src: url(${staticFile("fonts/ROCKEB.TTF")}); font-weight: 400; }
@font-face { font-family: "BR"; src: url(${staticFile("fonts/BRUSHSCI.TTF")}); font-weight: 400; }
@font-face { font-family: "CO"; src: url(${staticFile("fonts/courbd.ttf")}); font-weight: 400; }`;
const EPISODE = 11;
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

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "" }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.ink }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(1.03)` }} />
    </AbsoluteFill>
  );
}
function panGeom(ar: number, fx: number, fy: number, z: number) {
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, 540 - fx * W)), top = Math.min(0, Math.max(1920 - H, 960 - fy * H));
  return { left, top, W, H };
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120 }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t);
  const g = panGeom(ar, lerp(fx, fx1 ?? fx, te), lerp(fy, fy1 ?? fy, te), lerp(z0, z1, t));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.ink }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H }} /></AbsoluteFill>;
}
const Dim = ({ a = 0.45 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `rgba(14,12,10,${a})` }} />;
// embossed label-maker tape for ARCHIVE / ILLUSTRATION
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "8px 20px 5px", background: "linear-gradient(180deg, #1F1F1F, #0A0A0A)", borderRadius: 4, boxShadow: "0 6px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.15)", transform: "rotate(-1deg)" }}>
      <span style={{ fontFamily: CO, fontSize: 26, letterSpacing: 3, color: "#F2F2F2", whiteSpace: "nowrap", textShadow: "0 1px 0 rgba(255,255,255,0.35), 0 -1px 0 rgba(0,0,0,0.9)" }}>{text}</span>
    </div>
  );
}
// a red (or white / black) shop card that swings in from a hanging string
function Plate({ text, sub, at, y = 1060, white = false, black = false, size = 92, rot = -1.5 }: { text: string; sub?: string; at: number; y?: number; white?: boolean; black?: boolean; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.5, 0.45);
  const fs = Math.min(size, 1100 / Math.max(1, text.length));
  const bg = white ? C.paper : black ? C.black : C.red, fg = white ? C.ink : C.white;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 3) }}>
      <div style={{ position: "relative", padding: "18px 44px 12px", background: bg, border: `6px solid ${white ? C.red : C.white}`, borderRadius: 8, boxShadow: "0 18px 30px rgba(0,0,0,0.5)", transform: `rotate(${rot + (1 - s) * 14}deg)`, transformOrigin: "50% -60px", textAlign: "center" }}>
        <div style={{ fontFamily: RO, fontSize: fs, color: fg, whiteSpace: "nowrap", lineHeight: 1.05 }}>{text}</div>
        {sub && <div style={{ fontFamily: BR, fontSize: 58, color: white ? C.red : C.gold, whiteSpace: "nowrap", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// a round price-gun sticker carrying a year
function Sticker({ text, at, x = 540, y = 600, size = 1 }: { text: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.32, 0.5);
  const R = 135 * size;
  return (
    <div style={{ position: "absolute", left: x - R, top: y - R * 0.75, width: R * 2, height: R * 1.5, borderRadius: 28 * size, background: `radial-gradient(circle at 38% 32%, #FFD08F, #F9AC55 55%, #E38A2C 100%)`, border: `${6 * size}px solid ${C.white}`, boxShadow: "0 14px 22px rgba(0,0,0,0.5)", transform: `scale(${lerp(1.7, 1, s)}) rotate(${(1 - s) * 25 - 8}deg)`, opacity: clamp01(s * 4), display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontFamily: RO, fontSize: 86 * size * (text.length > 4 ? 0.75 : 1), color: C.ink, textShadow: "0 2px 0 rgba(255,220,170,0.6)", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Title({ text, at, y = 300, size = 120, color = C.white }: { text: string; at: number; y?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 60, top: y, width: 960, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)` }}>
      <span style={{ fontFamily: RO, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 6px 18px rgba(0,0,0,0.75)" }}>{text}</span>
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
    <div style={{ position: "absolute", left: 110, top: 860, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 72, lineHeight: 1.05, color: C.white, textShadow: sh, whiteSpace: "nowrap" }}>WHY IS IT CALLED</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: "#1B1A17", fontFamily: CP, fontSize: 84, lineHeight: 1.05, color: C.white, whiteSpace: "nowrap", transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>BLACK FRIDAY?</div>
      {f >= twist - 1 && (
        <div style={{ display: "block", marginTop: 34 }}>
          <div style={{ display: "inline-block", padding: "12px 30px 6px", border: `7px solid ${C.white}`, background: "rgba(210,35,42,0.95)", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: clamp01(st * 3) }}>
            <span style={{ fontFamily: RO, fontSize: 60, color: C.white, whiteSpace: "nowrap" }}>NOT ABOUT PROFIT</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- captions: a till receipt in Courier; the spoken word is reversed out in black ----------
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
const ZIG = "polygon(" + ["0% 0%", "100% 0%", "100% 88%", ...Array.from({ length: 41 }, (_, i) => `${100 - i * 2.5}% ${i % 2 ? 100 : 88}%`)].join(", ") + ")";
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.4, 0.8);
  return (
    <div style={{ position: "absolute", left: 70, top: 1340, width: 940, display: "flex", justifyContent: "center" }}>
      <div style={{ filter: "drop-shadow(0 12px 14px rgba(0,0,0,0.5))", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * -24}px)` }}>
        <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 920, padding: "16px 28px 30px", background: `linear-gradient(180deg, ${C.paper} 0%, ${C.paperD} 100%)`, clipPath: ZIG }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "6px 12px 2px", margin: "0 3px", background: now ? C.black : "none" }}>
                <span style={{ fontFamily: CO, fontSize: 60, lineHeight: 1.15, color: now ? C.white : C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { allentown: 767 / 1150, windows: 954 / 1200, police: 1920 / 1399, indmall: 720 / 480 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_47926.mp4" ss={rev ? 1 : 2} pos="62% 50%" z0={rev ? 1.04 : 1.12} z1={rev ? 1.12 : 1.04} len={len} />;
const S01 = () => <AbsoluteFill><Hook len={SEG.s01.dur} /><Dim a={0.4} /></AbsoluteFill>;
// s02: a ledger card: a red line drops all year, then turns black at the end
function S02() {
  const f = useCurrentFrame();
  const a = w("s02", "lose") - 3, b = w("s02", "black") - 4;
  const p = ease(f, a, b + 8);
  const pts = Array.from({ length: 12 }, (_, i) => [60 + i * 60, i < 10 ? 120 + i * 12 + (i % 2) * 10 : 240 - (i - 9) * 110]);
  const shown = Math.max(1, Math.floor(p * 12));
  return (
    <AbsoluteFill>
      <Foot src="mk_47925.mp4" ss={1} pos="45% 50%" z0={1.08} z1={1.16} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="The Story" sub="you have heard" at={w("s02", "story") - 3} y={480} white size={96} />
      {f >= a - 1 && (
        <div style={{ position: "absolute", left: 140, top: 780, width: 800, height: 380, background: C.paper, border: `5px solid ${C.ink}`, boxShadow: "0 18px 30px rgba(0,0,0,0.5)", opacity: clamp01(spr(f, a, 0.4, 0.8) * 2) }}>
          {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, top: 50 + i * 55, width: 800, height: 2, background: "#B9D3E6" }} />)}
          <svg width={800} height={380} style={{ position: "absolute", left: 0, top: 0 }}>
            <polyline points={pts.slice(0, Math.min(shown, 10)).map((q) => q.join(",")).join(" ")} fill="none" stroke={C.red} strokeWidth={9} strokeLinejoin="round" />
            {shown > 9 && <polyline points={pts.slice(9, shown).map((q) => q.join(",")).join(" ")} fill="none" stroke={C.black} strokeWidth={11} strokeLinejoin="round" />}
          </svg>
          <span style={{ position: "absolute", left: 24, bottom: 14, fontFamily: CO, fontSize: 34, color: C.red }}>JAN – NOV</span>
          {shown > 10 && <span style={{ position: "absolute", right: 24, top: 14, fontFamily: CO, fontSize: 34, color: C.black }}>DEC</span>}
        </div>
      )}
    </AbsoluteFill>
  );
}
// s03: a calendar: the date pages flip forward fast
function S03() {
  const f = useCurrentFrame();
  const p = ease(f, 4, SEG.s03.dur);
  const year = Math.round(lerp(1950, 1981, p));
  return (
    <AbsoluteFill>
      <Foot src="mk_21331.mp4" ss={2} pos="50% 50%" z0={1.2} z1={1.28} len={SEG.s03.dur} filter="blur(7px) brightness(0.5)" />
      <Title text="Much Later" at={w("s03", "later") - 3} y={330} size={120} />
      <div style={{ position: "absolute", left: 540 - 230, top: 640, width: 460, height: 520, background: C.paper, borderRadius: 18, boxShadow: "0 24px 40px rgba(0,0,0,0.6)", overflow: "hidden" }}>
        <div style={{ height: 130, background: C.red, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontFamily: RO, fontSize: 70, color: C.white }}>YEAR</span></div>
        <div style={{ position: "absolute", left: 0, top: 130, width: 460, height: 390, display: "flex", alignItems: "center", justifyContent: "center", transform: `rotateX(${(f % 3) * 8}deg)` }}><span style={{ fontFamily: RO, fontSize: 150, color: C.ink }}>{year}</span></div>
        {[110, 350].map((x) => <div key={x} style={{ position: "absolute", left: x - 14, top: -14, width: 28, height: 50, borderRadius: 14, background: C.steelD }} />)}
      </div>
    </AbsoluteFill>
  );
}
function S04() {
  return (
    <AbsoluteFill>
      <Pan src="a_indmall.jpg" ar={AR.indmall} fx={0.48} fy={0.5} fx1={0.52} z0={1.04} z1={1.12} len={SEG.s04.dur} />
      <Dim a={0.15} />
      <Tag text="ARCHIVE · PHILADELPHIA, 1952" />
      <Sticker text="1950s" at={w("s04", "1950") - 3} x={540} y={600} size={0.95} />
      <Plate text="Philadelphia Police" at={w("s04", "philadelphia") - 3} y={860} size={88} />
      <Plate text="Day After Thanksgiving" at={w("s04", "thanksgiving") - 3} y={1060} white size={80} rot={1.5} />
    </AbsoluteFill>
  );
}
function S05() {
  const cut = w("s05", "traffic") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_allentown.jpg" ar={AR.allentown} fx={0.5} fy={0.5} fy1={0.42} z0={1.06} z1={1.14} len={cut} />
        <Tag text="ARCHIVE · CHRISTMAS SHOPPING, PA, c. 1950" />
        <Plate text="Huge Crowds" at={w("s05", "crowds") - 3} y={860} size={100} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_34562.mp4" ss={1} pos="50% 50%" z0={1.06} z1={1.14} len={SEG.s05.dur - cut} filter="grayscale(0.4)" />
        <Tag text="ILLUSTRATION" />
        <Plate text="Traffic Jammed" at={3} y={860} black size={96} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s06: the police photo; on "Black Friday" a big black stamp lands
function S06() {
  const f = useCurrentFrame();
  const bf = w("s06", "black") - 3, sb = spr(f, bf, 0.35, 0.6);
  return (
    <AbsoluteFill>
      <Pan src="a_police.jpg" ar={AR.police} fx={0.28} fy={0.5} fx1={0.34} z0={1.18} z1={1.26} len={SEG.s06.dur} />
      <Tag text="ARCHIVE · PHILADELPHIA POLICE, 1914" />
      <Plate text="A Nightmare" at={w("s06", "nightmare") - 3} y={620} size={100} />
      {f >= bf - 1 && (
        <div style={{ position: "absolute", left: 0, top: 880, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(sb * 3) }}>
          <div style={{ padding: "18px 40px 8px", background: C.black, border: `8px solid ${C.white}`, transform: `rotate(-5deg) scale(${lerp(2, 1, sb)})`, boxShadow: "0 20px 34px rgba(0,0,0,0.6)" }}>
            <span style={{ fontFamily: RO, fontSize: 96, color: C.white, whiteSpace: "nowrap" }}>BLACK FRIDAY</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
// s07: a BIG FRIDAY price tag gets marked down to nothing
function S07() {
  const f = useCurrentFrame();
  const big = w("s07", "big") - 3, nev = w("s07", "never") - 3;
  const cross = ease(f, nev, nev + 10);
  return (
    <AbsoluteFill>
      <Foot src="mk_6302.mp4" ss={2} pos="50% 50%" z0={1.1} z1={1.18} len={SEG.s07.dur} filter="blur(4px) brightness(0.55)" />
      <Sticker text="1961" at={w("s07", "1961") - 3} x={540} y={520} size={0.9} />
      <Plate text="Big Friday" sub="the new name" at={big} y={760} white size={120} rot={-2} />
      {f >= nev && <div style={{ position: "absolute", left: 200, top: 845, width: 680 * cross, height: 18, background: C.red, borderRadius: 9, transform: "rotate(-7deg)", transformOrigin: "0% 50%", boxShadow: "0 4px 8px rgba(0,0,0,0.4)" }} />}
      <Plate text="Never Caught On" at={nev + 6} y={1080} size={84} rot={2} />
    </AbsoluteFill>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Foot src="mk_41192.mp4" ss={1} pos="50% 50%" z0={1.08} z1={1.16} len={SEG.s08.dur} filter="grayscale(0.5) blur(4px)" />
      <Tag text="ILLUSTRATION" />
      <Sticker text="1975" at={w("s08", "1975") - 3} x={540} y={600} size={0.9} />
      <Plate text="The New York Times" at={w("s08", "york") - 4} y={860} white size={84} />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Pan src="a_windows.jpg" ar={AR.windows} fx={0.45} fy={0.5} z0={1.08} z1={1.16} len={SEG.s09.dur} />
      <Tag text="ARCHIVE · STORE WINDOW, 1951" />
      <Plate text="Stores Didn't Like It" at={w("s09", "like") - 3} y={780} size={96} />
      <Plate text="Too Gloomy" at={w("s09", "gloomy") - 3} y={980} black size={96} rot={2} />
    </AbsoluteFill>
  );
}
// s10: the accounting story: red ink LOSS, black ink PROFIT
function S10() {
  const f = useCurrentFrame();
  const r = w("s10", "red") - 3, b = w("s10", "black") - 3;
  const ink = (word: string, sub: string, color: string, at: number, x: number) => {
    const s = spr(f, at, 0.4, 0.65);
    return f >= at - 1 ? (
      <div style={{ position: "absolute", left: x - 210, top: 820, width: 420, height: 330, background: C.paper, border: `5px solid ${C.ink}`, borderRadius: 10, boxShadow: "0 18px 30px rgba(0,0,0,0.55)", opacity: clamp01(s * 3), transform: `translateY(${(1 - s) * 40}px) rotate(${x < 540 ? -3 : 3}deg)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: CO, fontSize: 40, color: C.steelD }}>{sub}</span>
        <span style={{ fontFamily: RO, fontSize: 92, color }}>{word}</span>
        <div style={{ width: 320 * clamp01(s * 1.2), height: 10, background: color, borderRadius: 5, marginTop: 8 }} />
      </div>
    ) : null;
  };
  return (
    <AbsoluteFill>
      <Foot src="mk_47923.mp4" ss={1} pos="40% 50%" z0={1.12} z1={1.2} len={SEG.s10.dur} filter="blur(5px) brightness(0.5)" />
      <Sticker text="1981" at={w("s10", "1981") - 3} x={540} y={470} size={0.9} />
      <Plate text="A Happier Story" at={w("s10", "happier") - 3} y={640} white size={84} />
      {ink("LOSS", "RED INK", C.red, r, 300)}
      {ink("PROFIT", "BLACK INK", C.black, b, 780)}
    </AbsoluteFill>
  );
}
function S11() {
  const f = useCurrentFrame();
  const row = (n: string, t: string, at: number, y: number, hi: boolean) => {
    const s = spr(f, at, 0.4, 0.7);
    return f >= at - 1 ? (
      <div style={{ position: "absolute", left: 120, top: y, width: 840, display: "flex", alignItems: "center", gap: 26, opacity: clamp01(s * 3), transform: `translateX(${(1 - s) * -60}px)` }}>
        <div style={{ width: 120, height: 120, borderRadius: 60, background: hi ? C.red : C.steelD, border: `6px solid ${C.white}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 20px rgba(0,0,0,0.5)" }}><span style={{ fontFamily: RO, fontSize: 70, color: C.white }}>{n}</span></div>
        <div style={{ padding: "14px 30px 8px", background: hi ? C.paper : "rgba(20,20,20,0.85)", border: `5px solid ${hi ? C.red : C.steel}`, borderRadius: 8 }}><span style={{ fontFamily: RO, fontSize: 70, color: hi ? C.ink : C.paperD, whiteSpace: "nowrap" }}>{t}</span></div>
      </div>
    ) : null;
  };
  return (
    <AbsoluteFill>
      <Foot src="mk_21331.mp4" ss={4} pos="55% 50%" z0={1.06} z1={1.12} len={SEG.s11.dur} />
      <Dim a={0.25} />
      <Tag text="ILLUSTRATION" />
      {row("1", "Traffic Jam", w("s11", "traffic") - 3, 680, true)}
      {row("2", "Profit Story", w("s11", "profit") - 3, 900, false)}
    </AbsoluteFill>
  );
}
// closing keyword call: BIG or BLACK
function KeywordCTA({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.62);
  const box = (word: string, bg: string, fg: string, rot: number) => (
    <div style={{ padding: "12px 30px 2px", background: bg, border: `6px solid ${C.white}`, transform: `rotate(${rot}deg) scale(${1 + 0.04 * Math.sin((f - at) * 0.35 + rot)})`, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
      <span style={{ fontFamily: CP, fontSize: 84, lineHeight: 1, color: fg, whiteSpace: "nowrap" }}>“{word}”</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 4px 22px", background: "#1B1A17", border: `4px solid ${C.gold}`, borderRadius: 10, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.gold} /></svg>
        <span style={{ fontFamily: CP, fontSize: 60, color: C.white, whiteSpace: "nowrap" }}>COMMENT</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
        {box("BIG", C.red, C.white, -3)}
        <span style={{ fontFamily: BR, fontSize: 84, color: C.white, textShadow: "0 4px 12px rgba(0,0,0,0.8)" }}>or</span>
        {box("BLACK", C.black, C.white, 3)}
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
      <div style={{ position: "relative", padding: "14px 54px 8px", borderRadius: 40, background: done ? C.paper : C.gold, border: `4px solid ${C.ink}`, transform: `scale(${(0.85 + 0.15 * s) * press})`, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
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
      <Dim a={0.4} />
      <Tag text="ILLUSTRATION" />
      <Plate text="Big or Black?" at={w("s12", "big") - 3} y={440} white size={100} />
      <KeywordCTA at={w("s12", "comment") - 3} />
      <FollowTap at={w("s12", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// store shutter: the old scene is a steel roll-up door going up; the new scene is behind it
const WIPE = 14;
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  if (p <= 0.002) return null;
  const y = lerp(1920, 0, p);
  const clip = p < 1 ? `inset(${y}px 0px 0px 0px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Shutter() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const y = lerp(1920, 0, ease(f - s.from, 0, WIPE));
  return (
    <div style={{ position: "absolute", left: 0, top: y - 90, width: 1080, height: 90, background: `repeating-linear-gradient(180deg, ${C.steel} 0px, #C9D0D6 10px, ${C.steelD} 18px, ${C.steel} 22px)`, borderBottom: `10px solid ${C.ink}`, boxShadow: "0 12px 18px rgba(0,0,0,0.5)" }} />
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/ching.wav": 45, "sfx/shutter.wav": 14, "sfx/gun.wav": 6, "sfx/stamp.wav": 11, "sfx/pop.wav": 9, "sfx/horn.wav": 24, "sfx/marker.wav": 15, "sfx/whoosh.wav": 15, "sfx/tick.wav": 3, "sfx/flip.wav": 3 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/ching.wav", at: () => 6, db: -17 },
  { src: "sfx/stamp.wav", at: () => at("s01", "it", -2), db: -9 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/shutter.wav", at: () => s.from - 1, db: -17 })),
  { src: "sfx/pop.wav", at: () => at("s02", "story", -3), db: -15 },
  { src: "sfx/marker.wav", at: () => at("s02", "lose", -3), db: -14 },
  { src: "sfx/ching.wav", at: () => at("s02", "black", -2), db: -15 },
  ...Array.from({ length: 12 }, (_, i) => ({ src: "sfx/flip.wav", at: () => at("s03", undefined, 5 + i * 4), db: -15 })),
  { src: "sfx/gun.wav", at: () => at("s04", "1950", -3), db: -10 },
  { src: "sfx/pop.wav", at: () => at("s04", "philadelphia", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "thanksgiving", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s05", "crowds", -3), db: -15 },
  { src: "sfx/horn.wav", at: () => at("s05", "traffic", -1), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s06", "nightmare", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s06", "black", -3), db: -8 },
  { src: "sfx/gun.wav", at: () => at("s07", "1961", -3), db: -10 },
  { src: "sfx/pop.wav", at: () => at("s07", "big", -3), db: -15 },
  { src: "sfx/marker.wav", at: () => at("s07", "never", -3), db: -13 },
  { src: "sfx/gun.wav", at: () => at("s08", "1975", -3), db: -10 },
  { src: "sfx/pop.wav", at: () => at("s08", "york", -4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "like", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "gloomy", -3), db: -15 },
  { src: "sfx/gun.wav", at: () => at("s10", "1981", -3), db: -10 },
  { src: "sfx/pop.wav", at: () => at("s10", "happier", -3), db: -15 },
  { src: "sfx/marker.wav", at: () => at("s10", "red", -3), db: -15 },
  { src: "sfx/ching.wav", at: () => at("s10", "black", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "traffic", -3), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s11", "profit", -3), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s12", "big", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s12", "comment", -3), db: -11 },
  { src: "sfx/tick.wav", at: () => at("s12", "follow", 12), db: -9 },
  { src: "sfx/ching.wav", at: () => at("s12", "follow", 16), db: -16 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Shutter />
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
registerRoot(() => <Composition id="blackfriday" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
