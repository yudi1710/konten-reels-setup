import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 4. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: limewash & sandstone. Captions on a sandstone plaque, the spoken word gets a white limewash swipe;
// years on navy medallions with a gold ring; cuts are a limewash brush stroke; animations are a MYTH stamp + timeline
// and a porous sandstone block soaking up water.
const C = { navy: "#1C2B4A", sand: "#D9C4A0", sandD: "#A88A5C", lime: "#F8F5EE", red: "#A8322D", gold: "#C9A24A", ink: "#141414", cream: "#FFF6E6", white: "#FFFFFF", water: "#3E7FB8" };
const CP = "CP";
const SB = "SB";
const GI = "GI";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "SB"; src: url(${staticFile("fonts/school.ttf")}); font-weight: 400; }
@font-face { font-family: "GI"; src: url(${staticFile("fonts/garait.ttf")}); font-weight: 400; }`;
const EPISODE = 4;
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
let rs = 7;
const rr = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1, ty = 0 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number; ty?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#8A8378" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `translateY(${ty}px) scale(${z})`, filter: `${filter} contrast(0.95) brightness(1.04)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: "#8A8378" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "6px 16px 2px", background: C.navy, borderRadius: 4, borderBottom: `3px solid ${C.gold}`, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}>
      <span style={{ fontFamily: SB, fontSize: 28, letterSpacing: 1.5, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// limewash card with engraved rule
function Plate({ text, sub, at, y = 1080, color = C.lime, ink = C.navy }: { text: string; sub?: string; at: number; y?: number; color?: string; ink?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.72);
  const wipe = ease(f, at, at + 9);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ padding: "14px 34px 10px", background: color, borderRadius: 6, boxShadow: "0 14px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - s) * 24}px)`, clipPath: `inset(0 ${(1 - wipe) * 99.5}% 0 0)`, textAlign: "center" }}>
        <div style={{ fontFamily: SB, fontSize: 62, color: ink, whiteSpace: "nowrap", lineHeight: 1 }}>{text}</div>
        <div style={{ height: 4, background: C.gold, marginTop: 8 }} />
        {sub && <div style={{ fontFamily: GI, fontSize: 40, color: ink, whiteSpace: "nowrap", marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}
// navy medallion for years
function Medal({ text, sub, at, x = 540, y = 720, size = 280 }: { text: string; sub?: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.6);
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -40}deg)`, opacity: clamp01(s * 2) }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", left: 0, top: 0, filter: "drop-shadow(0 10px 16px rgba(0,0,0,0.45))" }}>
        <circle cx={50} cy={50} r={49} fill={C.gold} />
        <circle cx={50} cy={50} r={44} fill={C.navy} />
        <circle cx={50} cy={50} r={41} fill="none" stroke={C.gold} strokeWidth={0.8} />
        {Array.from({ length: 13 }, (_, k) => { const a = Math.PI * (1.12 + (k / 12) * 0.76); return <circle key={k} cx={50 + 36 * Math.cos(a)} cy={50 + 36 * Math.sin(a)} r={1.6} fill={C.cream} />; })}
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: SB, fontSize: size * 0.26, lineHeight: 1, color: C.cream, whiteSpace: "nowrap", marginTop: size * 0.06 }}>{text}</div>
        {sub && <div style={{ fontFamily: GI, fontSize: size * 0.11, color: C.gold, whiteSpace: "nowrap", marginTop: 4 }}>{sub}</div>}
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
      <div style={{ fontFamily: CP, fontSize: 96, lineHeight: 1.05, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)" }}>WHY IS THE WHITE HOUSE</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 34px 0", background: C.ink, fontFamily: CP, fontSize: 132, lineHeight: 1.05, color: C.white, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>WHITE?</div>
    </div>
  );
}

// ---------- captions: sandstone plaque, limewash swipe on the spoken word ----------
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
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "10px 18px 4px", background: `linear-gradient(180deg, ${C.sand} 0%, #CDB48A 100%)`, borderRadius: 10, border: `3px solid ${C.sandD}`, boxShadow: "0 12px 26px rgba(0,0,0,0.42)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const sw = now ? ease(f, x.from - 1, x.from + 4) : 0;
          return (
            <div key={j} style={{ padding: "0 10px", margin: "4px 2px", borderRadius: "6px 14px 8px 12px", background: now ? `linear-gradient(90deg, ${C.lime} ${sw * 100}%, rgba(248,245,238,0) ${sw * 100}%)` : "transparent" }}>
              <span style={{ fontFamily: SB, fontSize: 76, lineHeight: 1.14, color: C.navy }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR1 = 1920 / 1537, AR2 = 1920 / 1083, AR3 = 1920 / 1471, AR4 = 1920 / 2534;
function S01() {
  return <AbsoluteFill><Foot src="mk_11799.mp4" ss={1} pos="52% 50%" z0={1.32} z1={1.24} len={SEG.s01.dur} /></AbsoluteFill>;
}
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_32537.mp4" ss={2} pos="55% 50%" z0={1.06} z1={1.14} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="“PAINTED TO HIDE" sub="the burn marks”" at={w("s02", "painted") - 2} y={1000} />
    </AbsoluteFill>
  );
}
function S03() {
  const cut = w("s03", "fire") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="arc1.jpg" ar={AR1} fx={0.45} fx1={0.55} fy={0.32} fy1={0.4} z0={1.0} z1={1.08} len={cut} filter="brightness(1.08)" />
        <Tag text="ARCHIVE · ENGRAVING, 1876" />
        <Medal text="1814" sub="War of 1812" at={w("s03", "1814") - 2} x={790} y={560} size={270} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="arc2.jpg" ar={AR2} fx={0.38} fx1={0.5} fy={0.3} z0={1.0} z1={1.06} len={90} />
        <Tag text="ARCHIVE · GEORGE MUNGER, C. 1815" />
        <Plate text="BURNED & CHARRED" at={8} y={1100} />
      </Sequence>
    </AbsoluteFill>
  );
}
// s04: MYTH stamp + timeline c.1800 white -> 1814 fire
function HouseIcon({ color, w: W = 220 }: { color: string; w?: number }) {
  return (
    <svg width={W} height={W * 0.62} viewBox="0 0 100 62">
      <path d="M20 22 L50 6 L80 22 Z" fill={color} />
      <rect x={6} y={24} width={88} height={6} fill={color} />
      {[16, 30, 44, 56, 70, 84].map((x, k) => <rect key={k} x={x - 3} y={31} width={6} height={22} fill={color} />)}
      <rect x={2} y={54} width={96} height={7} fill={color} />
    </svg>
  );
}
function Flame({ f, s = 1 }: { f: number; s?: number }) {
  const k = 1 + 0.06 * Math.sin(f * 0.9) + 0.04 * Math.sin(f * 1.7);
  return (
    <svg width={120 * s} height={150 * s} viewBox="0 0 120 150" style={{ transform: `scaleY(${k})`, transformOrigin: "50% 100%" }}>
      <path d="M60 4 C 80 40 108 60 100 100 C 94 132 72 146 60 146 C 40 146 16 132 16 100 C 16 70 40 60 44 30 C 52 46 58 50 60 4 Z" fill="#D9622B" />
      <path d="M60 60 C 70 80 84 92 80 112 C 76 132 66 138 60 138 C 48 138 38 128 40 112 C 42 96 54 90 60 60 Z" fill="#F2B33D" />
    </svg>
  );
}
function S04() {
  const f = useCurrentFrame();
  const myth = w("s04", "myth") - 2;
  const st = spr(f, myth, 0.32, 0.5);
  const tl = w("s04", "house") - 6;
  const line = ease(f, tl, tl + 14);
  const wh = w("s04", "white") - 2, fi = w("s04", "fire") - 4;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #E6D5B6 0%, ${C.sand} 60%, #C7AE85 100%)` }}>
      {Array.from({ length: 70 }, (_, i) => { rs = 11 + i * 31; const x = rr() * 1080, y = rr() * 1920, r = 3 + rr() * 9; return <div key={i} style={{ position: "absolute", left: x, top: y, width: r, height: r, borderRadius: r, background: "rgba(120,92,52,0.22)" }} />; })}
      <Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 140, top: 420, width: 800, padding: "34px 30px 110px", background: C.lime, borderRadius: 6, boxShadow: "0 14px 30px rgba(0,0,0,0.3)", transform: "rotate(-1.5deg)", textAlign: "center" }}>
        <div style={{ fontFamily: GI, fontSize: 48, color: C.navy }}>“It was painted white</div>
        <div style={{ fontFamily: GI, fontSize: 48, color: C.navy }}>to hide the burn marks.”</div>
        {f >= myth - 1 && (
          <div style={{ position: "absolute", left: 380, top: 150, padding: "4px 26px 0", border: `9px solid ${C.red}`, borderRadius: 10, transform: `rotate(-12deg) scale(${lerp(2.2, 1, st)})`, opacity: clamp01(st * 3) * 0.92 }}>
            <span style={{ fontFamily: SB, fontSize: 96, color: C.red, letterSpacing: 6 }}>MYTH</span>
          </div>
        )}
      </div>
      {f >= tl && (
        <>
          <div style={{ position: "absolute", left: 160, top: 1060, width: 760 * line, height: 8, background: C.navy, borderRadius: 4 }} />
          {[[280, wh, "c. 1800", "WHITE"], [800, fi, "1814", "FIRE"]].map(([x, a, yr, lab], k) => {
            const s = spr(f, a as number, 0.4, 0.6);
            if (f < (a as number) - 1) return null;
            return (
              <div key={k} style={{ position: "absolute", left: (x as number) - 160, top: 760, width: 320, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)` }}>
                <div style={{ height: 200, display: "flex", alignItems: "flex-end" }}>{k === 0 ? <div style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))" }}><HouseIcon color={C.white} w={300} /></div> : <Flame f={f} s={1.4} />}</div>
                <div style={{ width: 44, height: 44, borderRadius: 22, background: k === 0 ? C.white : "#D9622B", border: `6px solid ${C.navy}`, marginTop: 70 }} />
                <div style={{ fontFamily: SB, fontSize: 56, color: C.navy, marginTop: 12 }}>{yr}</div>
                <div style={{ fontFamily: GI, fontSize: 44, color: C.navy }}>{lab}</div>
              </div>
            );
          })}
        </>
      )}
    </AbsoluteFill>
  );
}
// s05: porous sandstone block soaking up water
function S05() {
  const f = useCurrentFrame();
  const holes = w("s05", "holes") - 8;
  const soak = w("s05", "soak") - 2;
  const lens = spr(f, holes, 0.5, 0.7);
  const wet = ease(f, soak + 4, soak + 30);
  rs = 99;
  const pores = Array.from({ length: 60 }, () => ({ x: 170 + rr() * 740, y: 560 + rr() * 560, r: 6 + rr() * 16 }));
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #9FB3C6 0%, #C9D3DA 100%)" }}>
      <Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 140, top: 520, width: 800, height: 640, borderRadius: 18, background: `linear-gradient(160deg, rgb(${Math.round(lerp(222, 176, wet))},${Math.round(lerp(198, 160, wet))},${Math.round(lerp(158, 126, wet))}) 0%, rgb(${Math.round(lerp(196, 150, wet))},${Math.round(lerp(168, 132, wet))},${Math.round(lerp(124, 98, wet))}) 100%)`, boxShadow: "0 24px 40px rgba(0,0,0,0.35)", overflow: "hidden" }}>
        {pores.map((p, i) => {
          const fill = clamp01(wet * 1.6 - (p.y - 560) / 900);
          return <div key={i} style={{ position: "absolute", left: p.x - 140 - p.r, top: p.y - 520 - p.r, width: p.r * 2 * (1 + 0.5 * lens), height: p.r * 2 * (1 + 0.5 * lens), borderRadius: p.r * 2, background: `rgba(${Math.round(lerp(120, 62, fill))},${Math.round(lerp(92, 127, fill))},${Math.round(lerp(58, 184, fill))},${0.55 + 0.35 * fill})` }} />;
        })}
        <div style={{ position: "absolute", left: 0, top: 0, width: 800, height: 640 * wet * 0.85, background: "linear-gradient(180deg, rgba(62,127,184,0.28), rgba(62,127,184,0.08))" }} />
      </div>
      <div style={{ position: "absolute", left: 140, top: 430, width: 800, textAlign: "center", fontFamily: SB, fontSize: 62, color: C.navy, letterSpacing: 4, opacity: clamp01(spr(f, w("s05", "sandstone") - 3, 0.4, 0.7) * 2) }}>SANDSTONE</div>
      {Array.from({ length: 9 }, (_, i) => {
        const t0 = soak - 6 + i * 3;
        if (f < t0) return null;
        const p = clamp01((f - t0) / 14);
        const x = 220 + i * 80;
        return <div key={i} style={{ position: "absolute", left: x, top: lerp(260, 540, p * p), width: 26, height: 36, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: C.water, opacity: 1 - clamp01((p - 0.9) * 10) }} />;
      })}
      {f >= holes && <Plate text="FULL OF TINY HOLES" at={holes + 6} y={1190} />}
    </AbsoluteFill>
  );
}
const RECIPE = [["lime", "LIME"], ["rice", "RICE GLUE"], ["casein", "CASEIN"], ["lead", "LEAD"]];
function S06() {
  const f = useCurrentFrame();
  const ww = w("s06", "whitewash") - 3;
  const r0 = w("s06", "lime") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_32537.mp4" ss={9} pos="50% 50%" z0={1.04} z1={1.12} len={SEG.s06.dur} />
      <Tag text="ILLUSTRATION" />
      {f < r0 && <Plate text="WHITEWASH" at={ww} y={980} />}
      {f >= r0 - 1 && (
        <div style={{ position: "absolute", left: 230, top: 640, width: 620, padding: "26px 40px 20px", background: C.lime, borderRadius: 8, boxShadow: "0 16px 34px rgba(0,0,0,0.4)", opacity: clamp01(spr(f, r0, 0.4, 0.7) * 2) }}>
          <div style={{ fontFamily: GI, fontSize: 46, color: C.navy, textAlign: "center" }}>Whitewash, c. 1800</div>
          <div style={{ height: 4, background: C.gold, margin: "8px 0 14px" }} />
          {RECIPE.map(([k, lab], i) => {
            const a = w("s06", k) - 3;
            if (f < a - 1) return null;
            const s = spr(f, a, 0.38, 0.7);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, margin: "6px 0", opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * -40}px)` }}>
                <div style={{ width: 22, height: 22, borderRadius: 11, background: C.navy }} />
                <span style={{ fontFamily: SB, fontSize: 64, color: C.navy }}>{lab}</span>
              </div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Pan src="arc3.jpg" ar={AR3} fx={0.5} fx1={0.58} fy={0.4} z0={1.0} z1={1.08} len={SEG.s07.dur} filter="brightness(1.1) contrast(0.95)" />
      <Tag text="ARCHIVE · DAGUERREOTYPE, 1846" />
      <Medal text="1811" sub="“White House”" at={w("s07", "1811") - 3} x={540} y={720} size={300} />
      <Plate text="3 YEARS BEFORE" sub="the fire of 1814" at={w("s07", "three") - 2} y={1060} />
    </AbsoluteFill>
  );
}
function NamePlate({ text, at, strike = -1, y }: { text: string; at: number; strike?: number; y: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.65);
  const st = strike >= 0 ? ease(f, strike, strike + 8) : 0;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ position: "relative", padding: "16px 40px 10px", background: `linear-gradient(180deg, #E9D48F 0%, ${C.gold} 100%)`, borderRadius: 6, border: `4px solid #8A6A22`, boxShadow: "0 14px 30px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * -60}px)` }}>
        <span style={{ fontFamily: SB, fontSize: 70, color: C.navy, letterSpacing: 3, whiteSpace: "nowrap" }}>{text}</span>
        {st > 0 && <div style={{ position: "absolute", left: 24, top: "50%", width: `calc(${st * 100}% - 48px)`, height: 10, background: C.red, transform: "rotate(-4deg)", borderRadius: 5 }} />}
      </div>
    </div>
  );
}
function S08() {
  const cut = w("s08", "until") - 3;
  const made = w("s08", "made") - 2;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_22786.mp4" ss={1} pos="58% 50%" z0={1.06} z1={1.12} len={cut} />
        <Tag text="ILLUSTRATION" />
        <NamePlate text="EXECUTIVE MANSION" at={w("s08", "executive") - 3} y={1000} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Pan src="arc4.jpg" ar={AR4} fx={0.5} fy={0.3} fy1={0.34} z0={1.0} z1={1.06} len={110} filter="brightness(1.06)" />
        <Tag text="ARCHIVE · THEODORE ROOSEVELT, 1904" />
        <NamePlate text="EXECUTIVE MANSION" at={0} strike={made - cut} y={880} />
        <NamePlate text="THE WHITE HOUSE" at={w("s08", "white") - cut - 2} y={1030} />
        <Medal text="1901" sub="made official" at={w("s08", "1901") - cut - 3} x={820} y={620} size={250} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_11798.mp4" ss={2} pos="38% 50%" z0={1.2} z1={1.3} len={SEG.s09.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="1 · THE WHITE" sub="c. 1800" at={w("s09", "first") - 6} y={860} />
      <Plate text="2 · THE FIRE STORY" sub="came later" at={w("s09", "later") - 8} y={1080} />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.lime, borderRadius: 12, border: `4px solid ${C.navy}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.navy} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.navy, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S10() {
  return (
    <AbsoluteFill>
      <Foot src="mk_11799.mp4" ss={1} rate={0.75} pos="52% 50%" z0={1.32} z1={1.24} len={SEG.s10.dur} />
      <Plate text="THE BURN MARK STORY?" at={w("s10", "burn") - 4} y={880} />
      <CommentPill at={w("s10", "tell") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10 };
// limewash brush wipe: the new scene is revealed behind a slanted brush edge moving left to right
const WIPE = 10, SLANT = 260;
const edgeX = (p: number) => lerp(-SLANT - 60, 1080 + SLANT + 60, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const X = edgeX(p);
  const clip = p < 1 ? `polygon(0px 0px, ${(X + SLANT).toFixed(0)}px 0px, ${(X - SLANT).toFixed(0)}px 1920px, 0px 1920px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
rs = 4242;
const BRISTLE = Array.from({ length: 40 }, (_, i) => ({ y: i * 48, o: (rr() - 0.5) * 50, wd: 60 + rr() * 50 }));
function BrushEdge() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const X = edgeX(ease(f - s.from, 0, WIPE));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {BRISTLE.map((b, i) => {
        const cx = X + SLANT - (b.y / 1920) * 2 * SLANT + b.o;
        return <rect key={i} x={cx - b.wd} y={b.y - 2} width={b.wd + 24} height={52} rx={18} fill={C.lime} opacity={0.94} />;
      })}
    </svg>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/brush.wav": 17, "sfx/flame.wav": 48, "sfx/stamp.wav": 15, "sfx/drip.wav": 12, "sfx/chime.wav": 42, "sfx/pop.wav": 9, "sfx/paper.wav": 12 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/brush.wav", at: () => s.from - 1, db: -17 })),
  { src: "sfx/paper.wav", at: () => at("s02", "painted", -2), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s03", "1814", -2), db: -15 },
  { src: "sfx/flame.wav", at: () => at("s03", "fire", -4), db: -16 },
  { src: "sfx/stamp.wav", at: () => at("s04", "myth", -2), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s04", "white", -2), db: -15 },
  { src: "sfx/flame.wav", at: () => at("s04", "fire", -4), db: -19 },
  { src: "sfx/pop.wav", at: () => at("s05", "sandstone", -3), db: -16 },
  ...Array.from({ length: 6 }, (_, i) => ({ src: "sfx/drip.wav", at: () => at("s05", "soak", 4 + i * 3), db: -16 })),
  { src: "sfx/paper.wav", at: () => at("s06", "lime", -3), db: -17 },
  ...RECIPE.map(([k]) => ({ src: "sfx/pop.wav", at: () => at("s06", k, -3), db: -16 })),
  { src: "sfx/chime.wav", at: () => at("s07", "1811", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s08", "executive", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s08", "made", -2), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s08", "1901", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s09", "first", -6), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "later", -8), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s10", "tell", -2), db: -15 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#8A8378" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <BrushEdge />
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
registerRoot(() => <Composition id="whitehouse" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
