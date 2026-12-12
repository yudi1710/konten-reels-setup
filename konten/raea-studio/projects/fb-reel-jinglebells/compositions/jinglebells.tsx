import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";
import { CW } from "./widths.gen";

// Series "WHY IS IT LIKE THAT?" episode 13. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: quiet winter, iOS-smooth. 1850s lithographs and the real 1857 sheet music under falling snow; rounded porcelain cards
// that come out of a blur; Elephant (a fat face of the period) for headlines, High Tower italic for subs; captions are a sing-along bar
// where a little red sleigh bell hops from word to word; cuts are a snow drift rising over the frame. Every frame is full-bleed.
const C = { night: "#0F1D30", ink: "#14202E", snow: "#F8FAFC", frost: "#E3EBF2", red: "#C32032", redL: "#E8515C", redD: "#86101F", gold: "#E8BE5A", green: "#34C759", white: "#FFFFFF" };
const CP = "CP", EL = "EL", HT = "HT", GL = "GL";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "EL"; src: url(${staticFile("fonts/ELEPHNT.TTF")}); font-weight: 400; }
@font-face { font-family: "HT"; src: url(${staticFile("fonts/HTOWERTI.TTF")}); font-weight: 400; }
@font-face { font-family: "GL"; src: url(${staticFile("fonts/GLECB.TTF")}); font-weight: 400; }`;
const EPISODE = 13, FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function spr(f: number, at: number, response = 0.6, damping = 0.88): number {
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
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.night }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${lerp(z0, z1, clamp01(f / len))})`, filter: `${filter} contrast(1.03)` }} />
    </AbsoluteFill>
  );
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t), z = lerp(z0, z1, te);
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, 540 - lerp(fx, fx1 ?? fx, te) * W)), top = Math.min(0, Math.max(1920 - H, 960 - lerp(fy, fy1 ?? fy, te) * H));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.night }}><Img src={staticFile(src)} style={{ position: "absolute", left, top, width: W, height: H, filter }} /></AbsoluteFill>;
}
const Dim = ({ a = 0.4 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `rgba(12,24,42,${a})` }} />;
// cool the paper tone of the lithographs so they sit in the same winter light as the footage
const Cool = () => <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(38,78,124,0.34) 0%, rgba(38,78,124,0.16) 45%, rgba(15,29,48,0.42) 100%)" }} />;
const FLAKES = Array.from({ length: 70 }, (_, i) => ({ x: (i * 397) % 1080, y: (i * 733) % 2000, r: 3 + ((i * 7) % 8), v: 2.4 + ((i * 13) % 10) * 0.42, a: 0.35 + ((i * 17) % 10) * 0.05, p: i * 1.7 }));
function Snow({ n = 70 }: { n?: number }) {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {FLAKES.slice(0, n).map((k, i) => <circle key={i} cx={k.x + 26 * Math.sin(f * 0.03 + k.p)} cy={((k.y + f * k.v) % 2000) - 40} r={k.r} fill={C.white} opacity={k.a} />)}
    </svg>
  );
}
const inStyle = (s: number, dy = 26) => ({ opacity: clamp01(s * 1.6), transform: `translateY(${((1 - s) * dy).toFixed(2)}px) scale(${(0.94 + 0.06 * s).toFixed(4)})`, filter: `blur(${((1 - clamp01(s * 1.2)) * 10).toFixed(2)}px)` });
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "9px 22px 8px", background: "rgba(15,29,48,0.86)", borderRadius: 22 }}>
      <span style={{ fontFamily: GL, fontSize: 32, letterSpacing: 2, color: C.frost, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Card({ text, sub, at, y = 1040, red = false, size = 88 }: { text: string; sub?: string; at: number; y?: number; red?: boolean; size?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const fs = Math.min(size, 1180 / Math.max(1, text.length));
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: sub ? "24px 50px 22px" : "24px 50px 26px", borderRadius: 38, background: red ? `linear-gradient(170deg, ${C.red}, ${C.redD})` : `linear-gradient(170deg, ${C.white}, ${C.frost})`, boxShadow: "0 24px 50px rgba(8,18,34,0.42)", textAlign: "center", ...inStyle(spr(f, at)) }}>
        <div style={{ fontFamily: EL, fontSize: fs, color: red ? C.white : C.ink, whiteSpace: "nowrap", lineHeight: 1.1 }}>{text}</div>
        {sub && <div style={{ fontFamily: HT, fontSize: 50, color: red ? "#FFE3E3" : C.red, whiteSpace: "nowrap", lineHeight: 1.15, marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// one red sleigh bell, the mark of this episode
function Bell({ d }: { d: number }) {
  return (
    <svg width={d} height={d} viewBox="0 0 100 100">
      <defs><radialGradient id="bg" cx="36%" cy="30%" r="75%"><stop offset="0%" stopColor="#FF8A8E" /><stop offset="45%" stopColor={C.red} /><stop offset="100%" stopColor={C.redD} /></radialGradient></defs>
      <circle cx={50} cy={52} r={44} fill="url(#bg)" />
      <path d="M18 62 H82" stroke="#4A0710" strokeWidth={6} strokeLinecap="round" /><circle cx={18} cy={62} r={7} fill="#4A0710" /><circle cx={82} cy={62} r={7} fill="#4A0710" />
      <ellipse cx={35} cy={30} rx={12} ry={7} fill="#FFFFFF" opacity={0.6} transform="rotate(-30 35 30)" />
    </svg>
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
        <div style={{ padding: "8px 18px 4px", background: "#1B1A17" }}><span style={{ fontFamily: CP, fontSize: 40, color: "#F3EAD3", whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span></div>
        <div style={{ padding: "8px 16px 4px", background: "#F3EAD3" }}><span style={{ fontFamily: CP, fontSize: 40, color: "#1B1A17" }}>#{EPISODE}</span></div>
      </div>
    </div>
  );
}
function HookTitle() {
  const f = useCurrentFrame();
  const end = SEG.s01.dur + 2;
  if (f >= end + 8) return null;
  const sh = "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)";
  const tw = w("s01", "it") - 2;
  return (
    <div style={{ position: "absolute", left: 100, top: 900, width: 880, textAlign: "center", opacity: 1 - ease(f, end, end + 8) }}>
      <div style={{ fontFamily: CP, fontSize: 66, lineHeight: 1.1, color: C.white, textShadow: sh, whiteSpace: "nowrap" }}>WHY IS JINGLE BELLS</div>
      <div style={{ display: "inline-block", marginTop: 12, padding: "8px 30px 2px", background: "#1B1A17", fontFamily: CP, fontSize: 74, lineHeight: 1.05, color: C.gold, whiteSpace: "nowrap", transform: "rotate(-2deg)" }}>A CHRISTMAS SONG?</div>
      {f >= tw && (
        <div style={{ marginTop: 58, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "18px 40px 20px", borderRadius: 34, background: `linear-gradient(170deg, ${C.red}, ${C.redD})`, boxShadow: "0 20px 40px rgba(0,0,0,0.45)", ...inStyle(spr(f, tw, 0.45, 0.85)) }}>
            <div style={{ fontFamily: EL, fontSize: 52, color: C.white, whiteSpace: "nowrap", lineHeight: 1.15 }}>It never mentions</div>
            <div style={{ fontFamily: EL, fontSize: 72, color: C.white, whiteSpace: "nowrap", lineHeight: 1.1 }}>Christmas</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- captions: sing-along bar; the bell hops to the centre of each spoken word ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 4 || x.from - prev!.to > 7 || g.map((y) => y.text).join(" ").length + x.text.length > 21) out.push([x]);
    else g.push(x);
  }
  return out;
}
const CFS = 88, SPACE = 24;
const textW = (t: string) => [...t].reduce((a, c) => a + (CW[c] ?? 0.4), 0) * CFS;
const LINES = SEGS.filter((s) => s.id !== "s01").flatMap((s) => groups(s.words)).map((g) => {
  let x = 0;
  const ws = g.map((y) => { const t = y.text.toUpperCase().replace(/[,.?]$/, ""), W = textW(t), o = { t, x, W, from: y.from, to: y.to }; x += W + SPACE; return o; });
  return { ws, W: x - SPACE, from: g[0].from, to: g[g.length - 1].to };
});
function Captions() {
  const f = useCurrentFrame();
  const i = LINES.findIndex((l, n) => f >= l.from - 3 && f < Math.min((LINES[n + 1]?.from ?? 1e9) - 3, l.to + 12));
  if (i < 0) return null;
  const l = LINES[i], cont = i > 0 && l.from - LINES[i - 1].to < 12, s = cont ? 1 : spr(f, l.from - 3, 0.4, 0.9);
  let k = 0;
  l.ws.forEach((x, n) => { if (f >= x.from) k = n; });
  const cur = l.ws[k], prev = l.ws[Math.max(0, k - 1)], mid = (a: typeof cur) => a.x + a.W / 2;
  const p = ease(f, cur.from - 1, cur.from + 5), x0 = 540 - l.W / 2;
  const bx = x0 + lerp(mid(prev), mid(cur), k ? p : 1), by = k ? -46 * Math.sin(Math.PI * p) : 0;
  return (
    <div style={{ position: "absolute", left: 0, top: 1318, width: 1080, height: 190, opacity: clamp01(s * 2) }}>
      <div data-raea-role="caption" style={{ position: "absolute", left: x0 - 44, top: 46, width: l.W + 88, height: 124, borderRadius: 40, background: "rgba(248,250,252,0.97)", boxShadow: "0 18px 40px rgba(8,18,34,0.4)" }}>
        {l.ws.map((x, n) => <span key={n} data-raea-role="caption" style={{ position: "absolute", left: 44 + x.x, top: 18, fontFamily: GL, fontSize: CFS, lineHeight: 1.05, whiteSpace: "nowrap", color: n === k && f >= x.from ? C.red : f >= x.from ? C.ink : "#5C6B7A" }}>{x.t}</span>)}
      </div>
      <div style={{ position: "absolute", left: bx - 29, top: 2 + by, transform: `rotate(${(12 * Math.sin(Math.PI * p * 2)).toFixed(1)}deg)`, filter: "drop-shadow(0 6px 8px rgba(8,18,34,0.4))" }}><Bell d={58} /></div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { race: 3186 / 2042, road: 3148 / 2062, pier: 1050 / 1680, page1: 1078 / 1444, crew: 1882 / 2782, sim: 3686 / 2764 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_44582.mp4" ss={rev ? 0.2 : 0.6} pos="56% 50%" z0={rev ? 1.04 : 1.12} z1={rev ? 1.12 : 1.04} len={len} />;
const S01 = () => <AbsoluteFill><Hook len={SEG.s01.dur} /><Dim a={0.18} /></AbsoluteFill>;
// s02: the real 1857 page; three switches for Santa / Tree / Presents slide off as he says no
function S02() {
  const f = useCurrentFrame();
  const rows: [string, number][] = [["Santa", w("s02", "santa")], ["Tree", w("s02", "tree")], ["Presents", w("s02", "presents")]];
  const a0 = w("s02", "lyrics") - 2;
  return (
    <AbsoluteFill>
      <Pan src="a_page1.jpg" ar={AR.page1} fx={0.5} fy={0.35} fy1={0.6} z0={1.08} z1={1.2} len={SEG.s02.dur} />
      <div style={{ position: "absolute", inset: 0, background: "rgba(27,51,80,0.62)" }} />
      <Snow n={40} />
      <Tag text="ARCHIVE · ORIGINAL SHEET MUSIC, 1857" />
      {f >= a0 && (
        <div style={{ position: "absolute", left: 150, top: 560, width: 780, borderRadius: 48, background: C.snow, boxShadow: "0 30px 60px rgba(8,18,34,0.5)", padding: "34px 50px 24px", boxSizing: "border-box", ...inStyle(spr(f, a0), 40) }}>
          <div style={{ fontFamily: HT, fontSize: 52, color: C.red, marginBottom: 8 }}>In the lyrics</div>
          {rows.map(([t, a], i) => {
            const off = ease(f, a - 1, a + 8);
            return (
              <div key={t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 148, borderTop: `3px solid ${i ? "#D5DEE7" : "transparent"}` }}>
                <span style={{ fontFamily: EL, fontSize: 76, color: off > 0.5 ? "#66727F" : C.ink, whiteSpace: "nowrap" }}>{t}</span>
                <div style={{ position: "relative", width: 150, height: 86, borderRadius: 43, background: off > 0.5 ? "#C3CDD7" : C.green }}>
                  <div style={{ position: "absolute", left: lerp(70, 6, off), top: 6, width: 74, height: 74, borderRadius: 37, background: C.white, boxShadow: "0 4px 10px rgba(0,0,0,0.28)" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
}
function S03() {
  const cut = w("s03", "horse") - 5;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_3352.mp4" ss={1} z0={1.04} z1={1.08} len={cut} /><Tag text="ILLUSTRATION" /></Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_road.jpg" ar={AR.road} fx={0.76} fy={0.5} fx1={0.36} z0={1.04} z1={1.1} len={SEG.s03.dur - cut + 6} />
        <Cool /><Snow /><Tag text="ARCHIVE · THE ROAD, WINTER, 1853" />
      </Sequence>
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const cut = w("s04", "published") + 5, as = w("s04", "one") - 4, s = spr(f, cut, 0.7, 0.9), z = ease(f, as, as + 20);
  return (
    <AbsoluteFill>
      <Pan src="a_pierpont.jpg" ar={AR.pier} fx={0.5} fy={0.4} z0={1.02} z1={1.1} len={SEG.s04.dur} filter={f >= cut ? "blur(9px)" : undefined} />
      <Cool />
      {f >= cut && <Dim a={0.45 * clamp01(s)} />}
      <Snow n={36} />
      <Tag text={f < cut ? "ARCHIVE · JAMES LORD PIERPONT" : "ARCHIVE · TITLE PAGE, 1857"} />
      {f < cut && <Card text="James Pierpont" at={w("s04", "james") - 3} y={1080} size={92} />}
      {f >= cut && (
        <div style={{ position: "absolute", left: 130, top: 400, width: 820, height: 880, borderRadius: 44, overflow: "hidden", background: C.white, boxShadow: "0 34px 70px rgba(6,14,28,0.6)", ...inStyle(s, 60) }}>
          <Img src={staticFile("a_title.jpg")} style={{ position: "absolute", left: lerp(0, -20, z), top: lerp(-16, 110, z), width: lerp(820, 860, z), height: lerp(913, 958, z) }} />
          {z > 0 && <div style={{ position: "absolute", left: 36, top: 440, width: 748 * z, height: 10, borderRadius: 5, background: C.red }} />}
        </div>
      )}
      <Card text="September 1857" at={w("s04", "september") + 2} y={1130} red size={76} />
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Pan src="a_race.jpg" ar={AR.race} fx={0.78} fy={0.6} fx1={0.3} z0={1.04} z1={1.12} len={SEG.s05.dur + 8} />
      <Cool /><Snow /><Tag text="ARCHIVE · SLEIGH RACE, NEW YORK, 1867" />
      <Card text="Sleigh Songs" sub="the trend of the day" at={w("s05", "sleigh") - 3} y={1050} size={96} />
    </AbsoluteFill>
  );
}
// s06: the bell, then the sleigh gliding: its sound wave settles to a flat line
function S06() {
  const f = useCurrentFrame();
  const cut = w("s06", "a", 2) - 3, flat = ease(f, w("s06", "snow"), w("s06", "silent") + 6);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_44582.mp4" ss={5} pos="58% 50%" z0={1.25} z1={1.34} len={cut} /><Tag text="ILLUSTRATION" />
        <Card text="Not Decoration" at={w("s06", "not") - 3} y={1060} red size={84} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_road.jpg" ar={AR.road} fx={0.3} fy={0.6} fx1={0.4} z0={1.22} z1={1.3} len={SEG.s06.dur - cut + 10} /><Cool /><Snow /><Tag text="ARCHIVE · THE ROAD, WINTER, 1853" />
      </Sequence>
      {f >= cut + 4 && (
        <div style={{ position: "absolute", left: 130, top: 1040, width: 820, height: 210, borderRadius: 44, background: "rgba(15,29,48,0.9)", boxShadow: "0 24px 50px rgba(8,18,34,0.45)", ...inStyle(spr(f, cut + 4)) }}>
          <span style={{ position: "absolute", left: 44, top: 24, fontFamily: HT, fontSize: 46, color: C.frost, whiteSpace: "nowrap" }}>Sound of a sleigh on snow</span>
          <svg width={732} height={110} style={{ position: "absolute", left: 44, top: 86 }}>
            {Array.from({ length: 41 }, (_, i) => { const h = 6 + (1 - flat) * (22 + 62 * Math.abs(Math.sin(i * 0.9 + f * 0.23) * Math.cos(i * 0.37 - f * 0.11))); return <rect key={i} x={i * 18} y={55 - h / 2} width={9} height={h} rx={4.5} fill={flat > 0.9 ? "#9FB3C8" : C.redL} />; })}
          </svg>
        </div>
      )}
    </AbsoluteFill>
  );
}
// s07: push in on the bell strap that is really drawn on the 1853 horse
function S07() {
  return (
    <AbsoluteFill>
      <Pan src="a_road.jpg" ar={AR.road} fx={0.72} fy={0.5} fx1={0.70} fy1={0.6} z0={1.2} z1={2.1} len={w("s07", "help")} />
      <Cool /><Snow n={50} /><Tag text="ARCHIVE · THE ROAD, WINTER, 1853" />
      <Card text="Bells = Safety" sub="hear it before you meet it" at={w("s07", "avoid") - 6} y={1040} red size={92} />
    </AbsoluteFill>
  );
}
function S08() {
  const cut = w("s08", "became") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_2618.mp4" ss={1} pos="62% 50%" z0={1.04} z1={1.1} len={cut} /><Snow /><Tag text="ILLUSTRATION" />
        <Card text="A Winter Song" at={w("s08", "winter") - 5} y={1060} size={92} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_5655.mp4" ss={2} pos="88% 50%" z0={1.06} z1={1.12} len={SEG.s08.dur - cut} filter="brightness(1.25)" /><Tag text="ILLUSTRATION" />
        <Card text="A Christmas Song" at={3} y={1060} red size={84} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s09: orbit; the crew; then the "object", a small light crossing low over the Earth
function S09() {
  const f = useCurrentFrame();
  const c1 = w("s09", "two") - 3, c2 = w("s09", "strange") - 4, p = clamp01((f - c2) / (SEG.s09.dur - c2 + 8));
  const ox = lerp(120, 900, p), oy = 760 - 190 * Math.sin(Math.PI * (0.15 + p * 0.7));
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={c1} layout="none">
        <Foot src="mk_45033.mp4" ss={5} pos="60% 50%" z0={1.04} z1={1.12} len={c1} filter="brightness(1.3)" /><Tag text="ILLUSTRATION" />
        <Card text="December 1965" at={w("s09", "december") + 2} y={900} size={88} />
      </Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none">
        <Pan src="a_crew.jpg" ar={AR.crew} fx={0.55} fy={0.35} z0={1.04} z1={1.14} len={c2 - c1} /><Tag text="ARCHIVE · NASA, GEMINI 6 CREW, 1965" />
        <Card text="Stafford & Schirra" at={4} y={1060} size={80} />
      </Sequence>
      <Sequence from={c2} layout="none"><Foot src="mk_45033.mp4" ss={11} pos="50% 50%" z0={1.06} z1={1.12} len={SEG.s09.dur - c2} filter="brightness(1.3)" /><Tag text="ILLUSTRATION" /></Sequence>
      {f >= c2 && (
        <div style={{ opacity: clamp01((f - c2) / 8) }}>
          <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
            <defs><radialGradient id="gl"><stop offset="0%" stopColor="#FFF6D8" stopOpacity={1} /><stop offset="25%" stopColor={C.gold} stopOpacity={0.6} /><stop offset="100%" stopColor={C.gold} stopOpacity={0} /></radialGradient></defs>
            <circle cx={ox} cy={oy} r={74} fill="url(#gl)" /><circle cx={ox} cy={oy} r={9} fill="#FFFFFF" />
            <circle cx={ox} cy={oy} r={lerp(150, 92, ease(f, c2, c2 + 14))} fill="none" stroke={C.snow} strokeWidth={4} opacity={0.85} />
          </svg>
          <Card text="Unknown Object" at={w("s09", "object") - 4} y={980} size={84} />
        </div>
      )}
    </AbsoluteFill>
  );
}
function Notes() {
  const f = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {Array.from({ length: 6 }, (_, i) => {
        const t = (f - i * 8) / 50;
        if (t <= 0 || t >= 1) return null;
        const x = 600 + i * 34 + 60 * Math.sin(t * 5 + i), y = 760 - t * 330;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${12 * Math.sin(t * 6 + i)}) scale(1.5)`} opacity={Math.sin(Math.PI * t)}><ellipse cx={0} cy={0} rx={15} ry={11} fill={C.snow} transform="rotate(-20)" /><path d="M13 -3 V-62 Q36 -52 32 -28" fill="none" stroke={C.snow} strokeWidth={6} strokeLinecap="round" /></g>;
      })}
    </svg>
  );
}
function S10() {
  const c1 = w("s10", "they") - 3, c2 = w("s10", "played") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={c1} layout="none">
        <Pan src="a_crew.jpg" ar={AR.crew} fx={0.66} fy={0.4} fx1={0.67} fy1={0.385} z0={1.5} z1={1.75} len={c1} /><Tag text="ARCHIVE · NASA, GEMINI 6 CREW, 1965" />
        <Card text="A Prank" at={w("s10", "prank") - 3} y={1060} red size={110} />
      </Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none">
        <Pan src="a_sim.jpg" ar={AR.sim} fx={0.34} fy={0.55} fx1={0.64} z0={1.1} z1={1.2} len={c2 - c1} /><Tag text="ARCHIVE · NASA, GEMINI SIMULATOR, 1965" />
        <Card text="A Harmonica" at={w("s10", "harmonica") - c1 - 3} y={830} size={88} />
        <Card text="& Small Bells" at={w("s10", "and") - c1 - 4} y={1040} red size={88} />
      </Sequence>
      <Sequence from={c2} layout="none">
        <Pan src="a_g7.jpg" ar={1} fx={0.5} fy={0.68} fx1={0.53} z0={1.22} z1={1.32} len={SEG.s10.dur - c2 + 10} /><Tag text="ARCHIVE · NASA, GEMINI 7 SEEN FROM GEMINI 6" />
        <Notes />
        <Card text="Live From Space" at={w("s10", "bells", 2) - c2 - 4} y={1060} size={86} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S11() {
  const cut = w("s11", "became") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_race.jpg" ar={AR.race} fx={0.3} fy={0.75} fx1={0.5} z0={1.3} z1={1.38} len={cut} /><Cool /><Snow /><Tag text="ARCHIVE · SLEIGH RACE, NEW YORK, 1867" />
        <Card text="A Sleigh Song" at={w("s11", "sleigh") - 3} y={1060} size={92} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_45159.mp4" ss={1} pos="55% 50%" z0={1.04} z1={1.1} len={SEG.s11.dur - cut} /><Tag text="ILLUSTRATION" />
        <Card text="Sound of Christmas" at={w("s11", "sound") - cut - 4} y={1060} red size={76} />
      </Sequence>
    </AbsoluteFill>
  );
}
function KeywordCTA({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const a1 = w("s12", "snow", 2) - 4, a2 = w("s12", "santa", 2) - 5;
  const pill = (t: string, bg: string, fg: string, a: number) => <div style={{ padding: "20px 42px 22px", borderRadius: 44, background: bg, boxShadow: "0 20px 44px rgba(8,18,34,0.45)", ...inStyle(spr(f, a)) }}><span style={{ fontFamily: EL, fontSize: 84, lineHeight: 1.05, color: fg, whiteSpace: "nowrap" }}>“{t}”</span></div>;
  return (
    <div style={{ position: "absolute", left: 0, top: 660, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
      <div style={{ padding: "14px 40px 8px", borderRadius: 34, background: C.ink, ...inStyle(spr(f, at)) }}><span style={{ fontFamily: CP, fontSize: 56, color: C.snow, whiteSpace: "nowrap" }}>COMMENT</span></div>
      <div style={{ display: "flex", gap: 24 }}>
        {pill("Snow", `linear-gradient(170deg, ${C.white}, ${C.frost})`, C.ink, a1)}
        {pill("Santa", `linear-gradient(170deg, ${C.red}, ${C.redD})`, C.white, a2)}
      </div>
    </div>
  );
}
function FollowTap({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const tap = at + 16, done = f >= tap + 3, cur = ease(f, at + 2, tap), press = f >= tap && f < tap + 4 ? 0.95 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 1120, width: 1080, display: "flex", justifyContent: "center", ...inStyle(spr(f, at)) }}>
      <div style={{ padding: "20px 62px 12px", borderRadius: 50, background: done ? C.snow : "#0A5BC8", transform: `scale(${press})`, boxShadow: "0 18px 36px rgba(8,18,34,0.45)" }}><span style={{ fontFamily: CP, fontSize: 56, color: done ? C.ink : C.white, whiteSpace: "nowrap" }}>{done ? "FOLLOWING ✓" : "FOLLOW"}</span></div>
      <svg width={70} height={86} viewBox="0 0 28 34" style={{ position: "absolute", left: lerp(840, 640, cur), top: lerp(150, 60, cur), filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.5))" }}><path d="M2 2 L2 26 L8 20 L12 31 L17 29 L13 18 L22 18 Z" fill={C.white} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" /></svg>
    </div>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Hook len={SEG.s12.dur} rev /><Dim a={0.18} /><Snow n={30} /><Tag text="ILLUSTRATION" />
      <Card text="Snow or Santa?" at={w("s12", "snow") - 4} y={430} size={92} />
      <KeywordCTA at={w("s12", "comment") - 4} />
      <FollowTap at={w("s12", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// snow drift: the new scene rises from below behind a soft, rolling bank of snow
const WIPE = 16;
const bank = (p: number) => Array.from({ length: 19 }, (_, i) => [i * 60, lerp(2060, -160, p) + 58 * Math.sin(i * 0.52 + p * 3) + 24 * Math.sin(i * 1.1 + 1)]);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id], p = idx === 0 ? 1 : ease(f + 1, 0, WIPE);
  if (p <= 0.002) return null;
  const clip = p < 1 ? `polygon(${bank(p).map(([x, y]) => `${x}px ${y.toFixed(0)}px`).join(", ")}, 1080px 2100px, 0px 2100px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Drift() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const pts = bank(ease(f - s.from + 1, 0, WIPE)), top = pts.map(([x, y]) => `${x},${(y - 46).toFixed(0)}`), bot = [...pts].reverse().map(([x, y]) => `${x},${(y + 22).toFixed(0)}`);
  return <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><polygon points={[...top, ...bot].join(" ")} fill={C.snow} /><polyline points={pts.map(([x, y]) => `${x},${(y + 14).toFixed(0)}`).join(" ")} fill="none" stroke="#C9D8E6" strokeWidth={16} /></svg>;
}

const at = (id: string, word?: string, off = 0, occ = 1) => Math.max(0, SEG[id].from + (word ? w(id, word, occ) : 0) + off);
const SLEN: Record<string, number> = { sting: 42, jingle: 27, snow: 18, soft: 9, off: 6, page: 15, beep: 9, tick: 3 };
const SFX: [string, number, number][] = [
  ["sting", 0, -10], ["jingle", 8, -17], ["soft", at("s01", "it", -2), -13],
  ...SEGS.slice(1).map((s) => ["snow", s.from - 2, -17] as [string, number, number]),
  ["off", at("s02", "santa"), -11], ["off", at("s02", "tree"), -11], ["off", at("s02", "presents"), -11],
  ["page", at("s04", "published", 5), -15], ["soft", at("s04", "september", 2), -15], ["soft", at("s05", "sleigh", -3), -16],
  ["jingle", at("s06", "bells", -2), -15], ["jingle", at("s07", "bells", -2), -13], ["soft", at("s07", "avoid", -6), -16],
  ["soft", at("s08", "winter", -5), -16], ["jingle", at("s08", "became", -1), -17],
  ["beep", at("s09", undefined, 8), -23], ["soft", at("s09", "december", 2), -16], ["beep", at("s09", "strange", -4), -21],
  ["soft", at("s10", "prank", -3), -14], ["soft", at("s10", "harmonica", -3), -16], ["jingle", at("s10", "and", -4), -15],
  ["soft", at("s11", "sleigh", -3), -16], ["jingle", at("s11", "became", -1), -16],
  ["soft", at("s12", "comment", -4), -15], ["soft", at("s12", "santa", -5, 2), -16], ["tick", at("s12", "follow", 12), -10], ["jingle", at("s12", "follow", 16), -17],
];
function Reel() {
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Drift />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <HookTitle />
      <SeriesBadge />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-19} fadeOut={1} /></Sequence>
      {SFX.map(([k, a, db], i) => <Sequence key={i} from={a} durationInFrames={SLEN[k]} layout="none" name={`sfx${i}`}><Audio src={staticFile(`sfx/${k}.wav`)} gainDb={db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="jinglebells" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
