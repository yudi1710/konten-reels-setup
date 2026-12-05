import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series: "WHY IS IT LIKE THAT?" — the same opener on every episode: big question on screen from frame 0,
// series badge punched in with the same sting sound, then the answer.
// Style for this episode: copper -> verdigris. Caption plate shifts from copper to green as the story moves on;
// cuts use a diagonal oxidation wipe. Copperplate Gothic for titles, Franklin Gothic Demi Condensed for captions.
const C = { copper: "#B5651D", copperD: "#7C4214", verd: "#3E9C87", verdD: "#24645A", cream: "#FFF6E6", ink: "#14201E", red: "#C8362B", white: "#FFFFFF" };
const CP = "CP";
const FR = "FR";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "FR"; src: url(${staticFile("fonts/franklin.ttf")}); font-weight: 400; }`;
const EPISODE = 1;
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
function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(",")})`;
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
    <AbsoluteFill style={{ overflow: "hidden", background: "#3A4A50" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.94) brightness(1.07)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: "#3A4A50" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "6px 16px 4px", background: "rgba(20,32,30,0.72)", borderRadius: 6 }}>
      <span style={{ fontFamily: FR, fontSize: 26, letterSpacing: 2, color: C.cream, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
function Plaque({ text, sub, at, y = 1120 }: { text: string; sub?: string; at: number; y?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.7);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ padding: "12px 34px 8px", borderRadius: 10, background: "rgba(20,32,30,0.88)", border: `3px solid ${C.cream}`, transform: `scale(${0.7 + 0.3 * s})`, textAlign: "center" }}>
        <div style={{ fontFamily: CP, fontSize: 60, color: C.cream, whiteSpace: "nowrap" }}>{text}</div>
        {sub && <div style={{ fontFamily: FR, fontSize: 30, color: "#D8EDE7", letterSpacing: 2, whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}
function Stamp({ text, at, x = 540, y = 900, color = C.red, size = 96, rot = -8 }: { text: string; at: number; x?: number; y?: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.35, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${2 - s}) rotate(${rot}deg)`, opacity: clamp01(s * 3), padding: "6px 30px 2px", border: `8px solid ${color}`, borderRadius: 10, background: "rgba(255,246,230,0.9)" }}>
      <span style={{ fontFamily: CP, fontSize: size, color, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}

// ---------- series opener (reuse on every episode) ----------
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
// the hook question is on screen from frame 0 (no fade) and stays until it is answered
function HookTitle() {
  const f = useCurrentFrame();
  const end = SEG.s01.dur + 2;
  if (f >= end + 8) return null;
  const o = 1 - ease(f, end, end + 8);
  return (
    <div style={{ position: "absolute", left: 110, top: 760, width: 860, textAlign: "center", opacity: o }}>
      <div style={{ fontFamily: CP, fontSize: 92, lineHeight: 1.05, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)" }}>WHY IS THE STATUE OF LIBERTY</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 34px 0", background: C.verd, fontFamily: CP, fontSize: 132, lineHeight: 1.05, color: C.white, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>GREEN?</div>
    </div>
  );
}

// ---------- captions: plate that oxidises from copper to verdigris ----------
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
  const ox = clamp01((f - SEG.s05.from) / (SEG.s09.from - SEG.s05.from));
  const bg = mix(C.copperD, C.verdD, ox);
  return (
    <div style={{ position: "absolute", left: 70, top: 1330, width: 940, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", padding: "10px 24px 6px", borderRadius: 12, background: bg, border: `3px solid ${C.cream}`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          return (
            <div key={j} style={{ padding: "0 10px", margin: "0 2px", borderRadius: 6, background: now ? C.cream : "transparent" }}>
              <span style={{ fontFamily: FR, fontSize: 78, lineHeight: 1.12, color: now ? C.ink : C.cream }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- statue silhouette (animation) ----------
const STATUE = "M 520 360 L 530 300 L 520 250 L 540 250 L 548 300 L 556 360 L 590 380 L 600 420 L 588 470 L 600 520 L 620 520 L 640 560 L 620 700 L 640 900 L 660 1080 L 680 1150 L 400 1150 L 420 1080 L 440 900 L 450 760 L 430 640 L 460 560 L 470 470 L 480 420 Z M 540 420 Q 500 430 505 470 Q 520 500 548 498 Q 575 495 578 465 Q 578 430 540 420 Z";
function Statue({ t, glow = 0 }: { t: number; glow?: number }) {
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs><linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={mix("#E0914A", "#7FD0BB", t)} /><stop offset="1" stopColor={mix(C.copperD, C.verdD, t)} /></linearGradient></defs>
      <path d={STATUE} fill="url(#st)" fillRule="evenodd" stroke={C.cream} strokeWidth={4} style={{ filter: glow ? `drop-shadow(0 0 ${20 * glow}px rgba(127,208,187,0.8))` : undefined }} />
      <path d="M 520 250 L 530 205 L 545 250" fill="#FFC94A" stroke={C.cream} strokeWidth={3} />
      <rect x={380} y={1150} width={320} height={60} fill="#5A6B70" stroke={C.cream} strokeWidth={4} />
    </svg>
  );
}
function Sky({ children }: { children?: React.ReactNode }) {
  return <AbsoluteFill style={{ background: "linear-gradient(180deg, #4E6F86 0%, #8DB2C4 60%, #C9DCE3 100%)", overflow: "hidden" }}>{children}</AbsoluteFill>;
}

// ---------- scenes ----------
function S01() {
  return <AbsoluteFill><Foot src="mk_26828.mp4" ss={1} pos="40% 50%" z0={1.75} z1={1.6} len={SEG.s01.dur} /></AbsoluteFill>;
}
const MORAN_AR = 1260 / 1600, DARG_AR = 3320 / 4789, SHOP_AR = 3840 / 3046;
function S02() {
  const f = useCurrentFrame();
  const c1 = w("s02", "1886") - 3, c2 = w("s02", "shiny") - 3;
  const fade = ease(f, 0, c1);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={c1} layout="none">
        <Foot src="mk_26828.mp4" ss={3} pos="40% 50%" z0={1.6} z1={1.7} len={c1} filter={`sepia(${fade}) saturate(${1 + fade * 1.6}) hue-rotate(${-12 * fade}deg)`} />
        <Tag text="RECOLORED" />
      </Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none">
        <Pan src="moran.jpg" ar={MORAN_AR} fx={0.38} fy={0.3} z0={1.05} z1={1.12} len={c2 - c1} filter="sepia(0.5) contrast(1.05)" />
        <Tag text="ARCHIVE · E. MORAN, 1886" />
      </Sequence>
      <Sequence from={c2} layout="none">
        <Foot src="mk_28881.mp4" ss={0.5} pos="35% 50%" z0={1.2} z1={1.3} len={80} filter="saturate(1.3)" />
        <Tag text="ILLUSTRATION · COPPER" />
      </Sequence>
      <Plaque text="1886" sub="DEDICATED · OCT 28" at={c1 + 2} y={1110} />
    </AbsoluteFill>
  );
}
function S03() {
  const c1 = w("s03", "then") - 3, c2 = w("s03", "shipped") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={c1} layout="none"><Pan src="dargaud.jpg" ar={DARG_AR} fx={0.42} fy={0.3} fy1={0.25} z0={1.02} z1={1.1} len={c1} /><Tag text="ARCHIVE · PARIS, 1884" /></Sequence>
      <Sequence from={c1} durationInFrames={c2 - c1} layout="none"><Pan src="workshop.jpg" ar={SHOP_AR} fx={0.42} fx1={0.6} fy={0.45} z0={1.0} z1={1.08} len={c2 - c1} filter="brightness(1.15) contrast(1.02)" /><Tag text="ARCHIVE · BARTHOLDI'S WORKSHOP, 1882" /></Sequence>
      <Sequence from={c2} layout="none"><Foot src="mk_16534.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={60} /><Tag text="ILLUSTRATION" /></Sequence>
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const at = w("s04", "two") - 4, s = spr(f, at, 0.42, 0.7);
  return (
    <AbsoluteFill>
      <Foot src="mk_31115.mp4" ss={1} pos="70% 50%" z0={1.25} z1={1.35} len={SEG.s04.dur} />
      <Tag text="ILLUSTRATION" />
      {f >= at && (
        <div style={{ position: "absolute", left: 540, top: 820, transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * s})`, opacity: clamp01(s * 2), textAlign: "center" }}>
          <svg width={420} height={200}>
            {[0, 1].map((k) => <g key={k}><ellipse cx={210} cy={130 - k * 34} rx={170} ry={34} fill={mix("#C77B3C", "#9C5A26", k)} stroke={C.cream} strokeWidth={4} /><rect x={40} y={96 - k * 34} width={340} height={34} fill={mix("#B86E33", "#8E4F1F", k)} /><ellipse cx={210} cy={96 - k * 34} rx={170} ry={34} fill={mix("#D98A48", "#B06A2E", k)} stroke={C.cream} strokeWidth={4} /></g>)}
            <path d="M 400 60 L 400 140 M 390 60 L 410 60 M 390 140 L 410 140" stroke={C.white} strokeWidth={5} />
          </svg>
          <div style={{ fontFamily: CP, fontSize: 84, color: C.white, textShadow: "0 4px 0 rgba(0,0,0,0.5)" }}>2.4 MM</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S05() {
  const f = useCurrentFrame();
  const ox = ease(f, 4, SEG.s05.dur - 4);
  const year = Math.round(lerp(1886, 1906, ox));
  const labels: [string, string, number, number][] = [["air", "AIR", 250, 640], ["water", "WATER", 830, 780], ["pollution", "POLLUTION", 300, 1000]];
  const cop = 1 - ox;
  return (
    <AbsoluteFill>
      <Foot src="mk_26828.mp4" ss={4} pos="40% 50%" z0={1.7} z1={1.85} len={SEG.s05.dur} filter={`sepia(${cop}) saturate(${1 + cop * 1.6}) hue-rotate(${-12 * cop}deg)`} />
      {Array.from({ length: 46 }, (_, i) => { const x = (i * 263) % 1080, y = ((i * 397 + f * 30) % 1700) + 150; return <div key={i} style={{ position: "absolute", left: x, top: y, width: 4, height: 40, borderRadius: 2, background: "rgba(255,255,255,0.5)", transform: "rotate(12deg)" }} />; })}
      <Tag text="ILLUSTRATION · RECOLORED" />
      <div style={{ position: "absolute", left: 0, top: 380, width: 1080, display: "flex", justifyContent: "center" }}><div style={{ padding: "6px 40px 0", background: "rgba(20,32,30,0.8)", borderRadius: 14, fontFamily: CP, fontSize: 120, color: C.white }}>{year}</div></div>
      {labels.map(([k, t, x, y]) => {
        const at = w("s05", k) - 3;
        if (f < at - 1) return null;
        const s = spr(f, at, 0.4, 0.65);
        return <div key={k} style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${0.6 + 0.4 * s})`, opacity: clamp01(s * 2), padding: "8px 22px 2px", background: C.ink, borderRadius: 8 }}><span style={{ fontFamily: CP, fontSize: 48, color: C.cream }}>{t}</span></div>;
      })}
    </AbsoluteFill>
  );
}
const NYPL_AR = 1920 / 1274;
function S06() {
  const cut = w("s06", "green") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Pan src="nypl.jpg" ar={NYPL_AR} fx={0.5} fy={0.38} z0={1.5} z1={1.6} len={cut} filter="contrast(1.05)" /><Tag text="ARCHIVE · POSTCARD, EARLY 1900s" /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_26829.mp4" ss={1} pos="50% 50%" z0={1.7} z1={1.8} len={80} /><Tag text="ILLUSTRATION" /></Sequence>
      <Plaque text="BY 1906" sub="FULLY GREEN" at={w("s06", "1906") - 3} y={1110} />
    </AbsoluteFill>
  );
}
function S07() {
  const cut = w("s07", "so") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_26826.mp4" ss={1} pos="50% 45%" z0={1.9} z1={2.0} len={cut} /><Tag text="ILLUSTRATION" /><Stamp text="RUST?" at={w("s07", "rust") - 3} /></Sequence>
      <Sequence from={cut} layout="none"><Foot src="mk_32537.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={70} /><Tag text="ILLUSTRATION" /><Plaque text="$62,800" sub="APPROVED TO PAINT IT" at={0} y={1110} /></Sequence>
    </AbsoluteFill>
  );
}
function S08() {
  const cut = w("s08", "in") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none"><Foot src="mk_15996.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={cut} filter="grayscale(0.6)" /><Tag text="ILLUSTRATION" /><Stamp text="NO PAINT!" at={4} color={C.verdD} size={84} rot={5} /></Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_26828.mp4" ss={6} pos="40% 50%" z0={1.6} z1={1.7} len={80} />
        <Tag text="ILLUSTRATION" />
        <Plaque text="INSIDE: PAINTED" sub="OUTSIDE: LEFT GREEN" at={w("s08", "inside") - cut - 3} y={1110} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S09() {
  const f = useCurrentFrame();
  const sh = ease(f, w("s09", "protects") - 6, w("s09", "protects") + 8);
  return (
    <Sky>
      <div style={{ position: "absolute", left: 0, top: 250, width: 1080, textAlign: "center", fontFamily: CP, fontSize: 70, color: C.white, textShadow: "0 4px 0 rgba(0,0,0,0.35)" }}>THE GREEN LAYER</div>
      <div style={{ position: "absolute", left: 140, top: 820, width: 800, height: 220, background: `linear-gradient(180deg, #E0914A, ${C.copperD})`, border: `4px solid ${C.cream}`, borderRadius: 8 }}>
        <div style={{ position: "absolute", left: 0, top: 80, width: 800, textAlign: "center", fontFamily: CP, fontSize: 48, color: C.cream }}>COPPER</div>
      </div>
      <div style={{ position: "absolute", left: 140, top: 820 - 70 * sh, width: 800, height: 70 * sh, background: `linear-gradient(180deg, #7FD0BB, ${C.verd})`, border: sh > 0 ? `4px solid ${C.cream}` : undefined, borderRadius: 8, boxShadow: sh > 0.5 ? "0 0 30px rgba(127,208,187,0.8)" : undefined }}>
        {sh > 0.6 && <div style={{ position: "absolute", left: 0, top: 6, width: 800, textAlign: "center", fontFamily: CP, fontSize: 40, color: C.ink }}>PATINA</div>}
      </div>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 180 + i * 76, t = ((f * 2.2 + i * 17) % 60) / 60;
        const y = sh > 0.6 ? 380 + Math.min(t, 0.62) * 600 - Math.max(0, t - 0.62) * 300 : 380 + t * 450;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: 14, height: 26, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: "#BFE3F2", opacity: 0.9 }} />;
      })}
      {sh > 0.8 && <Stamp text="PROTECTED" at={w("s09", "protects") + 10} y={1200} color={C.verdD} size={74} rot={-4} />}
    </Sky>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.cream, borderRadius: 12, border: `4px solid ${C.verdD}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.verd} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.ink, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S10() {
  return (
    <AbsoluteFill>
      <Foot src="mk_26828.mp4" ss={1} rate={0.7} pos="40% 50%" z0={1.6} z1={1.75} len={SEG.s10.dur} />
      <CommentPill at={w("s10", "which") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10 };
function Scene({ id }: { id: string }) {
  const Comp = SCENES[id];
  return <AbsoluteFill><Comp /></AbsoluteFill>;
}
// cut transition: diagonal band of verdigris sweeps across (6 frames)
function OxWipe() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => x.id !== "s01" && f >= x.from - 3 && f < x.from + 5);
  if (!s) return null;
  const p = (f - s.from + 3) / 8;
  const x = lerp(-900, 1500, p);
  return <div style={{ position: "absolute", left: x, top: -400, width: 260, height: 2800, background: `linear-gradient(90deg, rgba(62,156,135,0), rgba(127,208,187,0.85), rgba(181,101,29,0.6), rgba(62,156,135,0))`, transform: "rotate(18deg)" }} />;
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/pop.wav": 9, "sfx/whoosh.wav": 15, "sfx/ding.wav": 36, "sfx/coin.wav": 24, "sfx/brush.wav": 18, "sfx/crowd.wav": 66, "sfx/rain.wav": 60, "sfx/shimmer.wav": 42 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/whoosh.wav", at: () => s.from - 3, db: -20 })),
  { src: "sfx/pop.wav", at: () => at("s02", "1886", -2), db: -15 },
  { src: "sfx/shimmer.wav", at: () => at("s02", "shiny", -3), db: -16 },
  { src: "sfx/coin.wav", at: () => at("s04", "two", -4), db: -13 },
  { src: "sfx/rain.wav", at: () => at("s05", undefined, 0), db: -18 },
  ...["air", "water", "pollution"].map((k) => ({ src: "sfx/pop.wav", at: () => at("s05", k, -3), db: -15 })),
  { src: "sfx/ding.wav", at: () => at("s06", "1906", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s07", "rust", -3), db: -12 },
  { src: "sfx/brush.wav", at: () => at("s07", "paint", -4), db: -14 },
  { src: "sfx/crowd.wav", at: () => at("s08", undefined, 0), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s08", "inside", -3), db: -15 },
  { src: "sfx/rain.wav", at: () => at("s09", undefined, 0), db: -21 },
  { src: "sfx/shimmer.wav", at: () => at("s09", "protects", -6), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s10", "which", -2), db: -13 },
  { src: "sfx/ding.wav", at: () => at("s10", "which", 8), db: -18 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#3A4A50" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} /></Sequence>)}
      <OxWipe />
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
registerRoot(() => <Composition id="liberty" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
