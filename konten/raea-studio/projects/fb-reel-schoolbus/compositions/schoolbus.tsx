import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 2. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: paint-chip cards. Captions sit on a white paint chip with a colour strip; cuts use a fan of paint chips;
// animations are a 48-state roll call and a dusk legibility test of colour samples.
const C = { yellow: "#F7B500", yellowD: "#C98F00", ink: "#141414", cream: "#FFF6E6", white: "#FFFFFF", red: "#C8362B", blue: "#2B5FB5", green: "#3F8F4F", grey: "#8A8F96" };
const CP = "CP";
const TW = "TW";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "TW"; src: url(${staticFile("fonts/twcen.ttf")}); font-weight: 400; }`;
const EPISODE = 2;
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
    <AbsoluteFill style={{ overflow: "hidden", background: "#5A5F66" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.94) brightness(1.06)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: "#5A5F66" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "6px 16px 4px", background: "rgba(20,20,20,0.72)", borderRadius: 6 }}>
      <span style={{ fontFamily: TW, fontSize: 30, letterSpacing: 2, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// paint chip card label
function Chip({ text, sub, color = C.yellow, at, y = 1110 }: { text: string; sub?: string; color?: string; at: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.7);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "stretch", background: C.white, borderRadius: 10, overflow: "hidden", boxShadow: "0 14px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - s) * 30}px) rotate(${(1 - s) * -4}deg)` }}>
        <div style={{ width: 70, background: color }} />
        <div style={{ padding: "10px 30px 8px" }}>
          <div style={{ fontFamily: TW, fontSize: 64, color: C.ink, whiteSpace: "nowrap", lineHeight: 1 }}>{text}</div>
          {sub && <div style={{ fontFamily: TW, fontSize: 30, color: "#55595E", letterSpacing: 2, whiteSpace: "nowrap", marginTop: 4 }}>{sub}</div>}
        </div>
      </div>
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
  return (
    <div style={{ position: "absolute", left: 110, top: 760, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 96, lineHeight: 1.05, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)" }}>WHY ARE SCHOOL BUSES</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 34px 0", background: C.ink, fontFamily: CP, fontSize: 132, lineHeight: 1.05, color: C.yellow, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>YELLOW?</div>
    </div>
  );
}

// ---------- captions: paint chip ----------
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
      <div data-raea-role="caption" style={{ display: "flex", alignItems: "stretch", background: C.white, borderRadius: 12, overflow: "hidden", boxShadow: "0 12px 26px rgba(0,0,0,0.4)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)` }}>
        <div style={{ width: 26, background: C.yellow }} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 880, padding: "8px 22px 4px" }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "0 10px", margin: "0 2px", borderRadius: 6, background: now ? C.yellow : "transparent" }}>
                <span style={{ fontFamily: TW, fontSize: 80, lineHeight: 1.12, color: C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- scenes ----------
const NARA_AR = 1920 / 1919;
function S01() {
  return <AbsoluteFill><Foot src="mk_35960.mp4" ss={1} pos="40% 50%" z0={1.12} z1={1.04} len={SEG.s01.dur} /></AbsoluteFill>;
}
function S02() {
  return (
    <AbsoluteFill>
      <Pan src="nara1.jpg" ar={NARA_AR} fx={0.55} fx1={0.62} fy={0.55} z0={1.05} z1={1.14} len={SEG.s02.dur} filter="brightness(1.08) contrast(1.02)" />
      <Tag text="ARCHIVE · CALIFORNIA SCHOOL BUS, 1940" />
    </AbsoluteFill>
  );
}
// s03: trucks in every colour, then red/white/blue
function S03() {
  const f = useCurrentFrame();
  const keys = ["trucks", "wagons", "buses", "every"];
  const hues = [-45, 75, 175, 230];
  let k = -1; keys.forEach((kw, i) => { if (f >= w("s03", kw) - 2) k = i; });
  const rwb = w("s03", "red") - 3;
  const hue = k < 0 ? 0 : hues[k];
  const rw = ease(f, rwb, rwb + 10);
  return (
    <AbsoluteFill>
      <Foot src="mk_24970.mp4" ss={4} pos="10% 50%" z0={1.08} z1={1.16} len={SEG.s03.dur} filter={`hue-rotate(${hue}deg) saturate(${k >= 0 ? 1.3 : 0.15})`} />
      <Tag text="ILLUSTRATION" />
      {k >= 0 && f < rwb && <Chip text={["TRUCKS", "WAGONS", "BUSES", "EVERY COLOR"][k]} at={w("s03", keys[k]) - 2} color={[C.red, C.green, C.blue, "#9B4FB5"][k]} y={1080} />}
      {f >= rwb && (
        <div style={{ position: "absolute", left: 0, top: 820, width: 1080, height: 300, opacity: rw, clipPath: `inset(0 ${(1 - rw) * 99.5}% 0 0)` }}>
          {[C.red, C.white, C.blue].map((c, i) => <div key={i} style={{ position: "absolute", left: 0, top: i * 100, width: 1080, height: 100, background: c, opacity: 0.82 }} />)}
          <div style={{ position: "absolute", left: 0, top: 110, width: 1080, textAlign: "center", fontFamily: TW, fontSize: 70, color: C.ink }}>RED · WHITE · BLUE</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S04() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4503.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s04.dur} filter="sepia(0.45) saturate(0.8)" />
      <Tag text="ILLUSTRATION" />
      <Chip text="FRANK W. CYR" sub="PROFESSOR · COLUMBIA TEACHERS COLLEGE" color={C.ink} at={w("s04", "frank") - 3} y={1080} />
    </AbsoluteFill>
  );
}
// s05: 48 states roll call
function S05() {
  const f = useCurrentFrame();
  const at = w("s05", "48") - 8;
  const n = Math.max(0, Math.min(48, Math.floor((f - at) * 1.6)));
  const wk = w("s05", "week") - 3;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #2B3340 0%, #1D232C 100%)" }}>
      <div style={{ position: "absolute", left: 0, top: 380, width: 1080, textAlign: "center", fontFamily: TW, fontSize: 64, color: C.cream, letterSpacing: 4 }}>APRIL 1939 · NEW YORK</div>
      {Array.from({ length: 48 }, (_, i) => {
        const c = i % 8, r = Math.floor(i / 8), on = i < n;
        const s = on ? spr(f, at + i / 1.6, 0.3, 0.6) : 0;
        return <div key={i} style={{ position: "absolute", left: 140 + c * 104, top: 520 + r * 104, width: 84, height: 84, borderRadius: 12, background: on ? C.yellow : "rgba(255,255,255,0.08)", border: "3px solid rgba(255,255,255,0.18)", transform: `scale(${on ? 0.7 + 0.3 * s : 1})` }} />;
      })}
      <div style={{ position: "absolute", left: 0, top: 1150, width: 1080, textAlign: "center", fontFamily: TW, fontSize: 150, lineHeight: 1, color: C.yellow }}>{n} STATES</div>
      {f >= wk && <Chip text="7 DAYS" sub="ONE MEETING" color={C.yellow} at={wk} y={1290 - 210} />}
    </AbsoluteFill>
  );
}
// s06: colour samples at dusk — only yellow-orange with black letters stays readable
const SAMPLES = ["#C8362B", "#2B5FB5", "#3F8F4F", "#F7B500", "#FFFFFF", "#7B4FA0"];
function S06() {
  const f = useCurrentFrame();
  const hang = w("s06", "color") - 6, test = w("s06", "tested") - 4;
  const dusk = ease(f, test, test + 30);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${`rgba(${lerp(170, 20, dusk)},${lerp(200, 26, dusk)},${lerp(225, 44, dusk)},1)`} 0%, ${`rgba(${lerp(230, 40, dusk)},${lerp(225, 36, dusk)},${lerp(210, 50, dusk)},1)`} 100%)` }}>
      <div style={{ position: "absolute", left: 0, top: 380, width: 1080, textAlign: "center", fontFamily: TW, fontSize: 62, color: dusk > 0.5 ? C.cream : C.ink, letterSpacing: 4 }}>{dusk > 0.2 ? "EARLY MORNING LIGHT" : "COLOR SAMPLES"}</div>
      {SAMPLES.map((c, i) => {
        const s = spr(f, hang + i * 3, 0.45, 0.6);
        const col = i % 3, row = Math.floor(i / 3), x = 150 + col * 270, y = 520 + row * 330;
        const isWinner = c === "#F7B500";
        const fade = isWinner ? 1 : 1 - 0.78 * dusk;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: 240, height: 290, transform: `translateY(${(1 - s) * -200}px) rotate(${(1 - s) * 10 * (i % 2 ? 1 : -1)}deg)`, opacity: clamp01(s * 2) }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 240, height: 290, borderRadius: 10, background: c, filter: `brightness(${fade})`, boxShadow: isWinner && dusk > 0.6 ? `0 0 ${40 * dusk}px rgba(247,181,0,0.8)` : "0 8px 18px rgba(0,0,0,0.3)" }} />
            <div style={{ position: "absolute", left: 0, top: 110, width: 240, textAlign: "center", fontFamily: TW, fontSize: 60, color: c === "#F7B500" || c === "#FFFFFF" ? C.ink : C.white, opacity: isWinner ? 1 : clamp01(1 - dusk * 5) }}>SCHOOL</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
function S07() {
  const cut = w("s07", "easy") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_24970.mp4" ss={1} pos="10% 50%" z0={1.08} z1={1.16} len={cut} />
        <Tag text="ILLUSTRATION" />
        <Chip text="YELLOW-ORANGE + BLACK" color={C.yellow} at={w("s07", "yellow") - 3} y={1080} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_41575.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={120} filter="brightness(1.35) contrast(0.9)" />
        <Tag text="ILLUSTRATION" />
        <Chip text="EASY TO READ AT DAWN & DUSK" color={C.yellow} at={6} y={1080} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Foot src="mk_24974.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s08.dur} />
      <Tag text="ILLUSTRATION" />
      <Chip text="NATIONAL SCHOOL BUS CHROME" sub="THE OFFICIAL NAME" color={C.yellow} at={w("s08", "national") - 3} y={1080} />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_24971.mp4" ss={1} pos="40% 50%" z0={1.04} z1={1.1} len={SEG.s09.dur} />
      <Tag text="ILLUSTRATION" />
      <Chip text="44 STANDARDS" sub="SET IN 1939" color={C.ink} at={w("s09", "forty") - 3} y={1080} />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.yellow, borderRadius: 12, border: `4px solid ${C.ink}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.ink} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.ink, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S10() {
  return (
    <AbsoluteFill>
      <Foot src="mk_35960.mp4" ss={1} rate={0.75} pos="40% 50%" z0={1.12} z1={1.04} len={SEG.s10.dur} />
      <Chip text="“THE FATHER OF" sub="THE YELLOW SCHOOL BUS”" color={C.yellow} at={w("s10", "father") - 3} y={900} />
      <CommentPill at={w("s10", "what") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10 };
function Scene({ id }: { id: string }) {
  const Comp = SCENES[id];
  return <AbsoluteFill><Comp /></AbsoluteFill>;
}
// cut transition: a fan of paint chips sweeps across (8 frames)
function ChipFan() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => x.id !== "s01" && f >= x.from - 4 && f < x.from + 5);
  if (!s) return null;
  const p = (f - s.from + 4) / 9;
  return (
    <>
      {[C.red, C.blue, C.green, C.yellow, C.ink].map((c, i) => (
        <div key={i} style={{ position: "absolute", left: lerp(-700, 1500, clamp01(p * 1.2 - i * 0.05)), top: -300, width: 200, height: 2600, background: c, transform: `rotate(${12 + i * 3}deg)`, boxShadow: "0 0 20px rgba(0,0,0,0.3)" }} />
      ))}
    </>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/bell.wav": 42, "sfx/horn.wav": 27, "sfx/door.wav": 27, "sfx/pop.wav": 9, "sfx/whoosh.wav": 15, "sfx/ding.wav": 36, "sfx/tick.wav": 3, "sfx/swipe.wav": 12 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/door.wav", at: () => 8, db: -20 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/swipe.wav", at: () => s.from - 4, db: -18 })),
  ...["trucks", "wagons", "buses", "every"].map((k) => ({ src: "sfx/pop.wav", at: () => at("s03", k, -2), db: -15 })),
  { src: "sfx/whoosh.wav", at: () => at("s03", "red", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s04", "frank", -3), db: -15 },
  ...Array.from({ length: 16 }, (_, i) => ({ src: "sfx/tick.wav", at: () => at("s05", "48", -8 + i * 2), db: -20 })),
  { src: "sfx/ding.wav", at: () => at("s05", "week", -3), db: -17 },
  ...Array.from({ length: 6 }, (_, i) => ({ src: "sfx/pop.wav", at: () => at("s06", "color", -6 + i * 3), db: -18 })),
  { src: "sfx/ding.wav", at: () => at("s07", "winner", -2), db: -15 },
  { src: "sfx/horn.wav", at: () => at("s08", "national", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s09", "forty", -3), db: -14 },
  { src: "sfx/bell.wav", at: () => at("s10", "father", -3), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s10", "what", -2), db: -13 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#5A5F66" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>)}
      <ChipFan />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.04 }} />
      <HookTitle />
      <SeriesBadge />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="music"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="schoolbus" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
