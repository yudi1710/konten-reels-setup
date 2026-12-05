import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Style: "marker doodles on a notebook". Full-screen footage with hand-drawn marker circles, arrows and scribbles that draw
// themselves; captions on a torn notebook strip in Ink Free with a yellow highlighter swipe on the active word.
const C = { paper: "#FFFDF6", line: "#9EC5E8", margin: "#E8837A", ink: "#1C2A3A", hi: "#FFE34D", red: "#E0413A", blue: "#2D6CDF", green: "#2E9B5F", white: "#FFFFFF" };
const INK = "INK";
const FONTCSS = `@font-face { font-family: "INK"; src: url(${staticFile("fonts/inkfree.ttf")}); font-weight: 400; }`;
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
  for (const x of s.words) if (x.text.split(/\s+/).some((p) => norm(p).startsWith(norm(prefix))) && ++n === occ) return x.from - s.from;
  throw new Error(`word "${prefix}" not in ${id}`);
}

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#8A8F96" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.94) brightness(1.07)` }} />
    </AbsoluteFill>
  );
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "4px 16px 6px", background: C.paper, border: `3px solid ${C.ink}`, borderRadius: 6, transform: "rotate(-3deg)", boxShadow: "3px 3px 0 rgba(0,0,0,0.25)" }}>
      <span style={{ fontFamily: INK, fontSize: 30, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a marker stroke that draws itself
function Draw({ d, at, dur = 12, color = C.red, width = 12, len = 2000 }: { d: string; at: number; dur?: number; color?: string; width?: number; len?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const p = ease(f, at, at + dur);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d={d} stroke="rgba(0,0,0,0.25)" strokeWidth={width + 6} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} transform="translate(3 4)" />
      <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
    </svg>
  );
}
function circle(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx + rx} ${cy} C ${cx + rx} ${cy - ry * 1.1} ${cx - rx * 1.05} ${cy - ry * 1.05} ${cx - rx} ${cy} C ${cx - rx * 0.95} ${cy + ry * 1.1} ${cx + rx * 1.1} ${cy + ry} ${cx + rx * 1.05} ${cy - ry * 0.2}`;
}
function Note({ children, at, x, y, rot = -3, bg = C.hi, size = 56 }: { children: React.ReactNode; at: number; x: number; y: number; rot?: number; bg?: string; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.65);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s}) rotate(${rot}deg)`, opacity: clamp01(s * 2), padding: "16px 30px 18px", background: bg, boxShadow: "4px 6px 0 rgba(0,0,0,0.22)" }}>
      <span style={{ fontFamily: INK, fontSize: size, color: C.ink, whiteSpace: "nowrap", lineHeight: 1.15 }}>{children}</span>
    </div>
  );
}

// captions: notebook strip
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 3 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.36, 0.8);
  return (
    <div style={{ position: "absolute", left: 80, top: 1320, width: 920, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ position: "relative", display: "flex", flexWrap: "wrap", justifyContent: "center", padding: "10px 30px 12px 46px", background: `repeating-linear-gradient(180deg, ${C.paper} 0px, ${C.paper} 44px, ${C.line} 44px, ${C.line} 46px)`, boxShadow: "4px 6px 0 rgba(0,0,0,0.25)", transform: `rotate(-1.5deg) translateY(${(1 - s) * 20}px)`, opacity: clamp01(s * 2) }}>
        <div style={{ position: "absolute", left: 24, top: 0, width: 3, height: "100%", background: C.margin }} />
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const hp = now ? ease(f, x.from, x.from + 5) : 0;
          return (
            <div key={j} style={{ position: "relative", margin: "0 10px" }}>
              {now && <div style={{ position: "absolute", left: -8, top: 18, height: 52, width: `calc(${hp * 100}% + 16px)`, background: C.hi, opacity: 0.85, transform: "skewX(-8deg)" }} />}
              <span style={{ position: "relative", fontFamily: INK, fontSize: 74, lineHeight: 1.15, color: C.ink }}>{x.text.replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
function S01() {
  return (
    <AbsoluteFill>
      <Foot src="mk_42655.mp4" ss={1} pos="50% 50%" z0={1.14} z1={1.06} len={SEG.s01.dur} />
      <Tag text="illustration" />
      <Draw d={circle(560, 900, 220, 160)} at={w("s01", "hole") - 4} />
      <Note at={w("s01", "hole") + 2} x={760} y={640} rot={6} size={110} bg="transparent">?</Note>
    </AbsoluteFill>
  );
}
function S02() {
  const a = w("s02", "ink") - 3, b = w("s02", "breathing") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_4793.mp4" ss={1} pos="50% 50%" z0={1.06} z1={1.12} len={SEG.s02.dur} />
      <Tag text="illustration" />
      <Note at={a} x={380} y={760} rot={-4}>for the ink?</Note>
      <Draw d="M 220 720 L 560 800" at={a + 8} dur={6} />
      <Note at={b} x={640} y={980} rot={3} bg="#BFF0C8">for breathing!</Note>
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4792.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s03.dur} />
      <Tag text="illustration" />
      <Note at={w("s03", "chew") - 3} x={330} y={700} rot={-5}>*chew chew*</Note>
      <Draw d="M 760 760 Q 860 860 780 960 Q 720 1040 800 1100" at={w("s03", "breathed") - 6} color={C.red} width={10} />
      <Note at={w("s03", "accident") - 3} x={760} y={1150} rot={4} bg="#FFC9C4">oops</Note>
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const n = w("s04", "nine") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_21334.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s04.dur} filter="saturate(0.85)" />
      <Tag text="illustration" />
      <Note at={w("s04", "uk") - 3} x={300} y={620} rot={-6} bg={C.paper}>UK</Note>
      {f >= n && Array.from({ length: 9 }, (_, i) => {
        const d = clamp01((f - n - i * 2) / 5);
        return <div key={i} style={{ position: "absolute", left: 210 + i * 76, top: 860, width: 54, height: 90, opacity: d, transform: `translateY(${(1 - d) * -20}px)` }}><svg width={54} height={90}><circle cx={27} cy={18} r={14} fill="none" stroke={C.ink} strokeWidth={6} /><path d="M 27 32 L 27 62 M 10 46 L 44 46 M 27 62 L 12 86 M 27 62 L 42 86" stroke={C.ink} strokeWidth={6} strokeLinecap="round" /></svg></div>;
      })}
      {f >= n && <div style={{ position: "absolute", left: 180, top: 820, width: 720, height: 170, background: "rgba(255,253,246,0.82)", zIndex: -1 }} />}
      <Note at={w("s04", "1970") - 3} x={540} y={1100} rot={2} size={50} bg={C.paper}>1970 – 1984</Note>
    </AbsoluteFill>
  );
}
// s05: airflow through the cap (notebook page animation)
function S05() {
  const f = useCurrentFrame();
  const air = w("s05", "air") - 4, num = w("s05", "eight") - 4, gal = w("s05", "gallons") - 4;
  const flow = f >= air ? (f - air) * 9 : -1;
  return (
    <AbsoluteFill style={{ background: `repeating-linear-gradient(180deg, ${C.paper} 0px, ${C.paper} 58px, ${C.line} 58px, ${C.line} 60px)` }}>
      <div style={{ position: "absolute", left: 120, top: 0, width: 4, height: 1920, background: C.margin }} />
      <div style={{ position: "absolute", left: 160, top: 250, fontFamily: INK, fontSize: 70, color: C.ink }}>Safety rule</div>
      <Draw d="M 160 345 Q 400 330 640 348" at={4} color={C.red} width={8} />
      <Draw d="M 420 520 L 420 1000 Q 420 1060 470 1070 L 610 1070 Q 660 1060 660 1000 L 660 520 Q 540 440 420 520 Z" at={6} dur={18} color={C.blue} width={12} len={1600} />
      <Draw d={circle(540, 520, 34, 22)} at={22} dur={8} color={C.ink} width={10} />
      {flow > 0 && [480, 540, 600].map((x, i) => {
        const y = 1250 - ((flow + i * 70) % 820);
        return <svg key={i} width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}><path d={`M ${x} ${y + 60} L ${x} ${y} M ${x - 18} ${y + 20} L ${x} ${y} L ${x + 18} ${y + 20}`} stroke={C.green} strokeWidth={9} strokeLinecap="round" fill="none" /></svg>;
      })}
      <Note at={num} x={800} y={760} rot={5} size={58}>8 liters / min</Note>
      <Note at={gal} x={800} y={900} rot={-3} size={50} bg="#BFF0C8">≈ 2 gallons</Note>
      <div style={{ position: "absolute", left: 160, top: 1180, fontFamily: INK, fontSize: 40, color: C.ink, opacity: ease(f, num, num + 10) }}>(ISO 11540)</div>
    </AbsoluteFill>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Foot src="mk_39844.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s06.dur} />
      <Tag text="illustration" />
      <Draw d="M 300 1000 C 380 900 460 1000 540 900 C 620 800 700 900 780 800" at={w("s06", "air") - 4} color={C.green} width={12} />
      <Note at={w("s06", "help") - 3} x={540} y={680} rot={-3} bg="#BFF0C8">air keeps flowing</Note>
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.65);
  return (
    <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 34px 14px 24px", background: C.hi, boxShadow: "5px 7px 0 rgba(0,0,0,0.25)", transform: `scale(${0.7 + 0.3 * s}) rotate(-3deg)` }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill="none" stroke={C.ink} strokeWidth={4} /></svg>
        <span style={{ fontFamily: INK, fontSize: 62, color: C.ink, whiteSpace: "nowrap" }}>tell me in the comments</span>
      </div>
    </div>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Foot src="mk_42655.mp4" ss={1} rate={0.85} pos="50% 50%" z0={1.14} z1={1.06} len={SEG.s07.dur} />
      <Tag text="illustration" />
      <CommentPill at={w("s07", "explain") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07 };
// page flip transition: the next scene slides in like a turned notebook page
function Scene({ id }: { id: string }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const k = id === "s01" ? 1 : ease(f, 0, 9);
  return <AbsoluteFill style={{ transform: `translateX(${(1 - k) * 1080}px) rotate(${(1 - k) * 6}deg)`, transformOrigin: "0% 100%", boxShadow: k < 1 ? "-20px 0 40px rgba(0,0,0,0.35)" : undefined }}><Comp /></AbsoluteFill>;
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/pop.wav": 9, "sfx/tick.wav": 3, "sfx/whoosh.wav": 18, "sfx/ding.wav": 36, "sfx/scribble.wav": 21, "sfx/air.wav": 36 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SEGS.slice(1).map((s) => ({ src: "sfx/whoosh.wav", at: () => s.from - 2, db: -19 })),
  { src: "sfx/scribble.wav", at: () => at("s01", "hole", -4), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s02", "ink", -3), db: -15 },
  { src: "sfx/scribble.wav", at: () => at("s02", "ink", 6), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s02", "breathing", -3), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s03", "chew", -3), db: -15 },
  { src: "sfx/scribble.wav", at: () => at("s03", "breathed", -6), db: -16 },
  ...Array.from({ length: 9 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s04", "nine", -3 + i * 2), db: -20 })),
  { src: "sfx/scribble.wav", at: () => at("s05", undefined, 6), db: -16 },
  { src: "sfx/air.wav", at: () => at("s05", "air", -4), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s05", "eight", -4), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s05", "gallons", -4), db: -15 },
  { src: "sfx/air.wav", at: () => at("s06", "air", -4), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s07", "explain", -2), db: -13 },
  { src: "sfx/ding.wav", at: () => at("s07", "explain", 6), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#8A8F96" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>)}
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="pencap" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
