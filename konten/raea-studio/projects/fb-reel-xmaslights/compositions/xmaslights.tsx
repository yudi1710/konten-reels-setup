import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Episode 14 (no series badge on screen any more). Built on the "layered hook" pattern from the reference reel the user sent:
// a big text hook from frame 0 that names the problem, while the voice makes a different promise; numbered chapter chips that stay
// on screen; short 2-3 word captions with one yellow keyword; a save + share tap to close.
// Style: candlelight editorial. Warm archives and footage, clean white cards, Berlin Sans, soft light-leak cross-fades. Full-bleed.
const C = { ink: "#111214", navy: "#141A26", cream: "#FFF7E8", white: "#FFFFFF", gold: "#FFC93C", amber: "#FF9F1C", red: "#E23B2E", blue: "#2E6BE6", grey: "#9AA0A8" };
const BS = "BS", BB = "BB", CP = "CP";
const FONTCSS = `@font-face { font-family: "BS"; src: url(${staticFile("fonts/BRLNSDB.TTF")}); font-weight: 400; }
@font-face { font-family: "BB"; src: url(${staticFile("fonts/BRLNSB.TTF")}); font-weight: 400; }
@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }`;
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function spr(f: number, at: number, response = 0.5, damping = 0.86): number {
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
const inStyle = (s: number, dy = 24) => ({ opacity: clamp01(s * 1.6), transform: `translateY(${((1 - s) * dy).toFixed(2)}px) scale(${(0.95 + 0.05 * s).toFixed(4)})`, filter: `blur(${((1 - clamp01(s * 1.2)) * 9).toFixed(2)}px)` });

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "" }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.navy }}>
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${lerp(z0, z1, clamp01(f / len))})`, filter: `${filter} contrast(1.04) saturate(1.05)` }} />
    </AbsoluteFill>
  );
}
function Pan({ src, ar, fx, fy, fx1, fy1, z0 = 1, z1 = 1.08, len = 120, filter }: { src: string; ar: number; fx: number; fy: number; fx1?: number; fy1?: number; z0?: number; z1?: number; len?: number; filter?: string }) {
  const f = useCurrentFrame();
  const t = clamp01(f / len), te = t * t * (3 - 2 * t), z = lerp(z0, z1, te);
  let H = 1920 * z, W = H * ar;
  if (W < 1080 * z) { W = 1080 * z; H = W / ar; }
  const left = Math.min(0, Math.max(1080 - W, 540 - lerp(fx, fx1 ?? fx, te) * W)), top = Math.min(0, Math.max(1920 - H, 960 - lerp(fy, fy1 ?? fy, te) * H));
  return <AbsoluteFill style={{ overflow: "hidden", background: C.navy }}><Img src={staticFile(src)} style={{ position: "absolute", left, top, width: W, height: H, filter }} /></AbsoluteFill>;
}
const Dim = ({ a = 0.35 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `rgba(10,12,18,${a})` }} />;
// warm candle glow over the engravings so they read as lit by flame
const Warm = () => <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 42%, rgba(255,170,60,0.18) 0%, rgba(120,50,10,0.32) 60%, rgba(20,10,4,0.62) 100%)" }} />;
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 230, padding: "9px 20px 8px", background: "rgba(17,18,20,0.78)", borderRadius: 16 }}>
      <span style={{ fontFamily: BS, fontSize: 28, letterSpacing: 1.5, color: "#E9E3D6", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Card({ text, sub, at, y = 1000, accent = false, size = 92 }: { text: string; sub?: string; at: number; y?: number; accent?: boolean; size?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const fs = Math.min(size, 1360 / Math.max(1, text.length));
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: sub ? "20px 44px 18px" : "22px 46px 22px", borderRadius: 30, background: accent ? C.gold : C.white, boxShadow: "0 22px 46px rgba(0,0,0,0.4)", textAlign: "center", ...inStyle(spr(f, at)) }}>
        <div style={{ fontFamily: BS, fontSize: fs, color: C.ink, whiteSpace: "nowrap", lineHeight: 1.05 }}>{text}</div>
        {sub && <div style={{ fontFamily: BB, fontSize: 42, color: "#5A4A2A", whiteSpace: "nowrap", lineHeight: 1.2, marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ---------- layered hook: big text card from frame 0 (the problem), the voice gives the promise ----------
function HookText() {
  const f = useCurrentFrame();
  const end = SEG.s01.dur + SEG.s02.dur;
  if (f >= end + 10) return null;
  const pulse = 1 + 0.006 * Math.sin(f * 0.25);
  return (
    <div style={{ position: "absolute", left: 0, top: 300, width: 1080, display: "flex", justifyContent: "center", opacity: 1 - ease(f, end, end + 10) }}>
      <div style={{ width: 840, padding: "30px 36px 32px", background: C.white, borderRadius: 34, boxShadow: "0 26px 60px rgba(0,0,0,0.5)", textAlign: "center", transform: `scale(${pulse})` }}>
        <div style={{ fontFamily: BS, fontSize: 92, lineHeight: 1.02, color: C.ink }}>THEY LIT</div>
        <div style={{ fontFamily: BS, fontSize: 92, lineHeight: 1.02, color: C.ink }}>CHRISTMAS TREES</div>
        <div style={{ display: "inline-block", marginTop: 10, padding: "4px 26px 6px", background: C.red, borderRadius: 18 }}><span style={{ fontFamily: BS, fontSize: 104, lineHeight: 1.02, color: C.white }}>WITH FIRE</span></div>
      </div>
    </div>
  );
}
// s02: "stay to the end" shows the three chapters as a menu
function Menu() {
  const f = useCurrentFrame() - SEG.s02.from;
  if (f < 0 || f > SEG.s02.dur + 8) return null;
  const items = ["THE FIRE", "THE STUNT", "THE PRICE"];
  return (
    <div style={{ position: "absolute", left: 210, top: 930, width: 660, opacity: 1 - ease(f, SEG.s02.dur, SEG.s02.dur + 8) }}>
      {items.map((t, i) => (
        <div key={t} style={{ display: "flex", alignItems: "center", gap: 20, height: 104, marginBottom: 14, padding: "0 28px", borderRadius: 26, background: i === 2 ? C.gold : "rgba(255,255,255,0.94)", boxShadow: "0 14px 30px rgba(0,0,0,0.35)", ...inStyle(spr(f, 6 + i * 7)) }}>
          <span style={{ fontFamily: BS, fontSize: 62, color: i === 2 ? C.ink : C.red, width: 50 }}>{i + 1}</span>
          <span style={{ fontFamily: BS, fontSize: 62, color: C.ink, whiteSpace: "nowrap" }}>{t}</span>
          {i === 2 && <span style={{ marginLeft: "auto", fontFamily: BB, fontSize: 34, color: C.ink, whiteSpace: "nowrap" }}>the twist</span>}
        </div>
      ))}
    </div>
  );
}
// persistent chapter chip, like the reference's "1. HOOK TEKS" label
const CHAPTERS: [string, string, string][] = [["s03", "s05", "1. THE FIRE"], ["s05", "s08", "2. THE STUNT"], ["s08", "s12", "3. THE PRICE"]];
function Chapter() {
  const f = useCurrentFrame();
  const c = CHAPTERS.find(([a, b]) => f >= SEG[a].from && f < SEG[b].from);
  if (!c) return null;
  const s = spr(f, SEG[c[0]].from + 2, 0.45, 0.85);
  return (
    <div style={{ position: "absolute", left: 0, top: 1210, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "10px 26px 9px", background: C.white, borderRadius: 14, boxShadow: "0 8px 20px rgba(0,0,0,0.35)", ...inStyle(s, 14) }}>
        <span style={{ fontFamily: BS, fontSize: 40, color: C.ink, whiteSpace: "nowrap", letterSpacing: 1 }}>{c[2]}</span>
      </div>
    </div>
  );
}

// ---------- captions: 2-3 words, white, the longest word in yellow ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 3 || /[.,?!]$/.test(prev!.text) || x.from - prev!.to > 6 || g.map((y) => y.text).join(" ").length + x.text.length > 17) out.push([x]);
    else g.push(x);
  }
  return out;
}
const CAPS = SEGS.filter((s) => s.id !== "s01").flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = CAPS.findIndex((g, n) => f >= g[0].from - 1 && f < Math.min((CAPS[n + 1]?.[0].from ?? 1e9) - 1, g[g.length - 1].to + 14));
  if (i < 0) return null;
  const g = CAPS[i], s = spr(f, g[0].from - 1, 0.32, 0.8);
  const key = g.reduce((a, b) => (b.text.replace(/\W/g, "").length > a.text.replace(/\W/g, "").length ? b : a), g[0]);
  return (
    <div style={{ position: "absolute", left: 80, top: 1330, width: 920, textAlign: "center", ...inStyle(s, 12) }}>
      <div data-raea-role="caption" style={{ display: "inline-block", padding: "6px 22px 10px", borderRadius: 18, background: "rgba(10,12,18,0.55)" }}>
        {g.map((x, j) => <span key={j} style={{ fontFamily: BS, fontSize: 84, lineHeight: 1.1, margin: "0 10px", whiteSpace: "nowrap", color: x === key ? C.gold : C.white, textShadow: "0 4px 10px rgba(0,0,0,0.6)" }}>{x.text.toUpperCase().replace(/[,.?]$/, "")}</span>)}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { windsor: 1184 / 1801, kalck: 2232 / 1900, cleve: 2017 / 2552 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_14501.mp4" ss={rev ? 3 : 1} pos="40% 50%" z0={rev ? 1.05 : 1.14} z1={rev ? 1.14 : 1.05} len={len} />;
const S01 = () => <AbsoluteFill><Hook len={SEG.s01.dur} /><Dim a={0.12} /></AbsoluteFill>;
const S02 = () => <AbsoluteFill><Foot src="mk_46407.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.16} len={SEG.s02.dur} /><Dim a={0.3} /><Tag text="ILLUSTRATION" /></AbsoluteFill>;
function S03() {
  const cut = w("s03", "families") - 4;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_windsor.jpg" ar={AR.windsor} fx={0.42} fy={0.52} fy1={0.48} z0={1.18} z1={1.3} len={cut} /><Warm />
        <Tag text="ARCHIVE · WINDSOR CASTLE TREE, 1848" />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_kalck.jpg" ar={AR.kalck} fx={0.55} fy={0.5} fx1={0.78} fy1={0.62} z0={1.04} z1={1.2} len={SEG.s03.dur - cut} />
        <Tag text="ARCHIVE · KALCKREUTH, CHILDREN BY THE TREE" />
        <Card text="Real Candles" at={w("s03", "real") - cut - 4} y={940} accent size={100} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S04() {
  const cut = w("s04", "pinned") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_30210.mp4" ss={1} pos="72% 50%" z0={1.2} z1={1.3} len={cut} /><Tag text="ILLUSTRATION" /><Card text="Glued With Wax" at={w("s04", "glued") - 4} y={940} size={92} /></Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="a_kalck.jpg" ar={AR.kalck} fx={0.84} fy={0.78} fx1={0.86} fy1={0.74} z0={1.9} z1={2.1} len={SEG.s04.dur - cut} /><Tag text="ARCHIVE · KALCKREUTH, CHILDREN BY THE TREE" />
        <Card text="On a Dry Tree" at={w("s04", "dry") - cut - 5} y={940} accent size={96} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S05() {
  const f = useCurrentFrame();
  const a = w("s05", "december") - 1, j = w("s05", "edward") - 3, e = w("s05", "thomas") - 3;
  const sj = spr(f, j, 0.55, 0.88);
  return (
    <AbsoluteFill>
      <Foot src="mk_47241.mp4" ss={1} pos="50% 50%" z0={1.25} z1={1.32} len={SEG.s05.dur} />
      <Dim a={0.25} /><Tag text="ILLUSTRATION" />
      <Card text="December 1882" at={a} y={420} accent size={88} />
      {f >= j && (
        <div style={{ position: "absolute", left: 330, top: 560, width: 420, borderRadius: 34, background: C.white, boxShadow: "0 26px 56px rgba(0,0,0,0.5)", padding: 16, boxSizing: "border-box", ...inStyle(sj, 40) }}>
          <Img src={staticFile("a_johnson.png")} style={{ width: 388, height: 420, objectFit: "cover", objectPosition: "50% 22%", borderRadius: 22 }} />
          <div style={{ fontFamily: BS, fontSize: 46, color: C.ink, textAlign: "center", marginTop: 8, whiteSpace: "nowrap" }}>Edward Johnson</div>
          {f >= e && <div style={{ fontFamily: BB, fontSize: 30, color: "#6A5A3A", textAlign: "center", whiteSpace: "nowrap", ...inStyle(spr(f, e)) }}>worked with Thomas Edison</div>}
        </div>
      )}
    </AbsoluteFill>
  );
}
// s06: eighty bulbs switch on, red / white / blue, with a live counter
function S06() {
  const f = useCurrentFrame();
  const a = w("s06", "eighty") - 2, b = w("s06", "bulbs") + 10, wal = w("s06", "each") - 4;
  const lit = Math.max(0, Math.min(80, Math.round(((f - a) / Math.max(1, b - a)) * 80)));
  const cols = [C.red, "#FFF6DC", C.blue];
  return (
    <AbsoluteFill>
      <Foot src="mk_12550.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.16} len={SEG.s06.dur} filter="brightness(0.55)" />
      <Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 0, top: 330, width: 1080, textAlign: "center" }}><span style={{ fontFamily: BS, fontSize: 150, color: C.white, textShadow: "0 8px 24px rgba(0,0,0,0.6)" }}>{lit}</span><span style={{ fontFamily: BS, fontSize: 60, color: C.gold, marginLeft: 14 }}>bulbs</span></div>
      <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 530 }}>
        {Array.from({ length: 80 }, (_, i) => {
          const x = 120 + (i % 10) * 93, y = 40 + Math.floor(i / 10) * 78, on = i < lit, c = cols[i % 3];
          return <g key={i}>{on && <circle cx={x} cy={y} r={30} fill={c} opacity={0.28} />}<ellipse cx={x} cy={y} rx={17} ry={22} fill={on ? c : "rgba(255,255,255,0.12)"} stroke={on ? "none" : "rgba(255,255,255,0.3)"} strokeWidth={2} /><rect x={x - 8} y={y + 18} width={16} height={12} rx={3} fill="#5A5148" /></g>;
        })}
      </svg>
      <Card text="Red, White & Blue" at={w("s06", "red") - 3} y={1050} size={84} />
      {f >= wal && <Card text="Each the Size of a Walnut" at={wal} y={1050} accent size={70} />}
    </AbsoluteFill>
  );
}
function S07() {
  const f = useCurrentFrame();
  const ig = w("s07", "ignored") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_3655.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.2} len={SEG.s07.dur} filter="sepia(0.5) brightness(0.8)" />
      <Dim a={0.3} /><Tag text="ILLUSTRATION" />
      {f >= ig && (
        <div style={{ position: "absolute", left: 150, top: 470, width: 780, borderRadius: 30, background: C.cream, boxShadow: "0 26px 56px rgba(0,0,0,0.5)", padding: "30px 40px", boxSizing: "border-box", ...inStyle(spr(f, ig), 40) }}>
          <div style={{ fontFamily: BS, fontSize: 40, color: "#7A6A4A", letterSpacing: 2 }}>LOCAL PAPERS, 1882</div>
          {[0.9, 0.75, 0.95, 0.6].map((x, i) => <div key={i} style={{ height: 18, width: `${x * 100}%`, borderRadius: 9, background: "#D8CDB6", marginTop: 22 }} />)}
          <div style={{ marginTop: 26, fontFamily: BS, fontSize: 64, color: C.red }}>Not a word.</div>
        </div>
      )}
      <Card text="A Publicity Stunt?" at={w("s07", "publicity") - 4} y={1000} accent size={88} />
    </AbsoluteFill>
  );
}
function S08() {
  const a = w("s08", "1895") - 3;
  return (
    <AbsoluteFill>
      <Pan src="a_cleveland.jpg" ar={AR.cleve} fx={0.5} fy={0.38} z0={1.04} z1={1.12} len={SEG.s08.dur} />
      <Tag text="ARCHIVE · PRESIDENT GROVER CLEVELAND" />
      <Card text="1895" sub="the White House" at={a} y={820} accent size={110} />
      <Card text="Electric Tree" at={w("s08", "electric") - 4} y={1040} size={90} />
    </AbsoluteFill>
  );
}
function S09() {
  const f = useCurrentFrame();
  const ex = w("s09", "expensive") - 6;
  return (
    <AbsoluteFill>
      <Foot src="mk_44562.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s09.dur} /><Dim a={0.2} /><Tag text="ILLUSTRATION" />
      <Card text="Regular Families" at={w("s09", "regular") - 3} y={700} size={90} />
      {f >= ex && (
        <div style={{ position: "absolute", left: 0, top: 900, width: 1080, display: "flex", justifyContent: "center", ...inStyle(spr(f, ex, 0.42, 0.7), 30) }}>
          <div style={{ padding: "18px 44px 18px", borderRadius: 30, background: C.red, boxShadow: "0 22px 46px rgba(0,0,0,0.45)", transform: "rotate(-3deg)" }}><span style={{ fontFamily: BS, fontSize: 96, color: C.white, whiteSpace: "nowrap" }}>Too Expensive</span></div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S10() {
  const f = useCurrentFrame();
  const a = w("s10", "candles") - 2, yr = Math.round(lerp(1882, 1930, ease(f, a, w("s10", "1930") + 4)));
  return (
    <AbsoluteFill>
      <Foot src="mk_12673.mp4" ss={1} pos="60% 50%" z0={1.1} z1={1.18} len={SEG.s10.dur} /><Dim a={0.15} /><Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 0, top: 560, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "18px 50px 22px", borderRadius: 34, background: C.white, boxShadow: "0 22px 46px rgba(0,0,0,0.45)", ...inStyle(spr(f, a)) }}>
          <div style={{ fontFamily: BB, fontSize: 40, color: "#6A5A3A", textAlign: "center" }}>candles stayed until</div>
          <div style={{ fontFamily: BS, fontSize: 170, color: C.ink, textAlign: "center", lineHeight: 1 }}>{yr}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
function S11() {
  const f = useCurrentFrame();
  const a = w("s11", "fifty") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_46407.mp4" ss={4} pos="50% 50%" z0={1.02} z1={1.12} len={SEG.s11.dur} /><Dim a={0.3} /><Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 0, top: 520, width: 1080, textAlign: "center", ...inStyle(spr(f, a, 0.5, 0.8), 30) }}>
        <div style={{ fontFamily: BS, fontSize: 260, color: C.gold, lineHeight: 1, textShadow: "0 10px 30px rgba(0,0,0,0.6)" }}>48</div>
        <div style={{ fontFamily: BS, fontSize: 84, color: C.white, textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>YEARS</div>
      </div>
    </AbsoluteFill>
  );
}
// closing like the reference: Save and Share, a finger taps both
function SaveShare({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const t1 = at + 18, t2 = at + 42, saved = f >= t1 + 2, shared = f >= t2 + 2;
  const hx = f < t1 ? lerp(860, 420, ease(f, at + 2, t1)) : lerp(420, 660, ease(f, t1 + 6, t2)), hy = f < t1 ? lerp(1180, 820, ease(f, at + 2, t1)) : 820;
  const press = (t: number) => (f >= t && f < t + 5 ? 0.92 : 1);
  return (
    <div style={{ ...inStyle(spr(f, at), 30) }}>
      <div style={{ position: "absolute", left: 0, top: 600, width: 1080, textAlign: "center", fontFamily: BS, fontSize: 70, color: C.white, textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>Save it for trivia night</div>
      <div style={{ position: "absolute", left: 0, top: 720, width: 1080, display: "flex", justifyContent: "center", gap: 40 }}>
        <div style={{ width: 210, height: 210, borderRadius: 52, background: saved ? C.gold : C.white, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 20px 40px rgba(0,0,0,0.45)", transform: `scale(${press(t1)})` }}>
          <svg width={96} height={120} viewBox="0 0 24 30"><path d="M3 2 H21 V28 L12 21 L3 28 Z" fill={saved ? C.ink : "none"} stroke={C.ink} strokeWidth={2.6} strokeLinejoin="round" /></svg>
        </div>
        <div style={{ width: 210, height: 210, borderRadius: 52, background: shared ? C.blue : C.white, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 20px 40px rgba(0,0,0,0.45)", transform: `scale(${press(t2)})` }}>
          <svg width={110} height={100} viewBox="0 0 26 24"><path d="M15 3 L24 11 L15 19 V14 C8 14 4 16 2 21 C3 13 7 8 15 8 Z" fill={shared ? C.white : "none"} stroke={shared ? C.white : C.ink} strokeWidth={2.2} strokeLinejoin="round" /></svg>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 950, width: 1080, display: "flex", justifyContent: "center", gap: 40 }}>
        <span style={{ width: 210, textAlign: "center", fontFamily: BS, fontSize: 46, color: C.white }}>{saved ? "Saved" : "Save"}</span>
        <span style={{ width: 210, textAlign: "center", fontFamily: BS, fontSize: 46, color: C.white }}>Share</span>
      </div>
      <svg width={84} height={104} viewBox="0 0 28 34" style={{ position: "absolute", left: hx, top: hy, filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.5))" }}><path d="M2 2 L2 26 L8 20 L12 31 L17 29 L13 18 L22 18 Z" fill={C.white} stroke={C.ink} strokeWidth="2" strokeLinejoin="round" /></svg>
    </div>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Hook len={SEG.s12.dur} rev /><Dim a={0.35} /><Tag text="ILLUSTRATION" />
      <SaveShare at={w("s12", "save") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// soft cross-fade with a warm light leak passing over the cut
const XF = 10;
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id], o = idx === 0 ? 1 : ease(f, 0, XF);
  if (o <= 0.002) return null;
  return <AbsoluteFill style={{ opacity: o }}><Comp /></AbsoluteFill>;
}
function Leak() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from - 4 && f < x.from + XF + 4);
  if (!s) return null;
  const p = clamp01((f - s.from + 4) / (XF + 8)), x = lerp(-700, 1500, p);
  return <div style={{ position: "absolute", left: x - 450, top: -200, width: 900, height: 2320, transform: "rotate(14deg)", background: "linear-gradient(90deg, rgba(255,160,60,0) 0%, rgba(255,170,70,0.22) 40%, rgba(255,220,150,0.3) 50%, rgba(255,170,70,0.22) 60%, rgba(255,160,60,0) 100%)" }} />;
}

const at = (id: string, word?: string, off = 0, occ = 1) => Math.max(0, SEG[id].from + (word ? w(id, word, occ) : 0) + off);
const SLEN: Record<string, number> = { sting: 42, whoosh: 18, click: 4, ping: 36, pop: 8, tick: 3, save: 15, crackle: 24 };
const SFX: [string, number, number][] = [
  ["sting", 0, -11], ["crackle", 4, -16],
  ...SEGS.slice(1).map((s) => ["whoosh", s.from - 6, -22] as [string, number, number]),
  ...[0, 1, 2].map((i) => ["pop", at("s02", undefined, 6 + i * 7), -17] as [string, number, number]),
  ["pop", at("s03", undefined, 2), -18], ["crackle", at("s03", "families", -4), -15], ["pop", at("s03", "real", -4), -16],
  ["pop", at("s04", "wax", -5), -16], ["pop", at("s04", "dry", -5), -16],
  ["pop", at("s05", undefined, 2), -18], ["pop", at("s05", "december", -1), -16], ["click", at("s05", "edward", -3), -12],
  ["click", at("s06", "eighty", -2), -10], ["ping", at("s06", "bulbs", 8), -16], ["pop", at("s06", "walnut", -4), -16],
  ["pop", at("s07", "ignored", -3), -16], ["pop", at("s07", "publicity", -4), -16],
  ["pop", at("s08", undefined, 2), -18], ["pop", at("s08", "1895", -3), -15], ["ping", at("s08", "electric", -4), -17],
  ["pop", at("s09", "regular", -3), -16], ["pop", at("s09", "expensive", -6), -14],
  ...Array.from({ length: 8 }, (_, i) => ["tick", at("s10", "candles", i * 6), -15] as [string, number, number]),
  ["pop", at("s11", "fifty", -3), -14],
  ["pop", at("s12", "save", -2), -15], ["save", at("s12", "save", 18), -10], ["tick", at("s12", "save", 40), -10], ["save", at("s12", "save", 42), -12],
];
function Reel() {
  return (
    <AbsoluteFill style={{ background: C.navy }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? XF : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Leak />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <HookText />
      <Menu />
      <Chapter />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1} /></Sequence>
      {SFX.map(([k, a, db], i) => <Sequence key={i} from={a} durationInFrames={SLEN[k]} layout="none" name={`sfx${i}`}><Audio src={staticFile(`sfx/${k}.wav`)} gainDb={db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="xmaslights" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
