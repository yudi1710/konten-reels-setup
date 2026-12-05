import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 5 (longer, ~70 s). Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: 1840 letterpress campaign broadside. Captions on cream paper, the spoken word inked red; abbreviations are set
// from metal type sorts dropped into a composing stick; years on red ribbons; cuts are an ink roller rolling down the frame;
// the campaign is a "VOTE FOR O.K." banner whose letters open into OLD KINDERHOOK.
const C = { paper: "#F1E6CC", paperD: "#D9C9A6", ink: "#1A1612", red: "#B3261E", redD: "#86190F", cream: "#FFF6E6", white: "#FFFFFF", metal: "#A7ABB0", metalD: "#6E7378", navy: "#1F2E52" };
const CP = "CP";
const PB = "PB";
const CE = "CE";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "PB"; src: url(${staticFile("fonts/playbill.ttf")}); font-weight: 400; }
@font-face { font-family: "CE"; src: url(${staticFile("fonts/century.ttf")}); font-weight: 400; }`;
const EPISODE = 5;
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

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#8C8170" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.95) brightness(1.04)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: "#8C8170" }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
function Paper({ children }: { children?: any }) {
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #F6EDD8 0%, ${C.paper} 55%, #DCCBA6 100%)` }}>
      {Array.from({ length: 30 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, top: i * 66 + 20, width: 1080, height: 1, background: "rgba(120,96,60,0.10)" }} />)}
      {children}
    </AbsoluteFill>
  );
}
// black ticket tag
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "6px 16px 2px", background: C.ink, borderRadius: 3, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}>
      <span style={{ fontFamily: CE, fontSize: 28, letterSpacing: 2, color: C.paper, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// cream paper slip with black type
function Plate({ text, sub, at, y = 1080, red = false }: { text: string; sub?: string; at: number; y?: number; red?: boolean }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ padding: "12px 34px 8px", background: C.paper, boxShadow: "0 14px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - s) * -30}px) rotate(${(1 - s) * -3 - 0.6}deg)`, textAlign: "center", borderTop: `6px double ${C.ink}`, borderBottom: `6px double ${C.ink}` }}>
        <div style={{ fontFamily: PB, fontSize: 92, color: red ? C.red : C.ink, whiteSpace: "nowrap", lineHeight: 0.95, letterSpacing: 2 }}>{text}</div>
        {sub && <div style={{ fontFamily: CE, fontSize: 36, fontStyle: "italic", color: C.ink, whiteSpace: "nowrap", marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}
// red ribbon banner for years
function Ribbon({ text, at, y = 600, x = 540, size = 1 }: { text: string; at: number; y?: number; x?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.65);
  const W = Math.min(900, Math.max(480, text.length * 36 + 120) * size), H = 120 * size;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y - H / 2, width: W, height: H, transform: `scaleX(${0.2 + 0.8 * s})`, opacity: clamp01(s * 3) }}>
      <svg width={W} height={H} viewBox="0 0 480 120" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.4))" }}>
        <path d="M0 30 L60 30 L60 104 L0 104 L22 67 Z" fill={C.redD} />
        <path d="M480 30 L420 30 L420 104 L480 104 L458 67 Z" fill={C.redD} />
        <rect x={40} y={14} width={400} height={92} fill={C.red} />
        <rect x={50} y={22} width={380} height={76} fill="none" stroke={C.cream} strokeWidth={2} />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontFamily: PB, fontSize: 86 * size, color: C.cream, letterSpacing: 4, marginTop: 6 * size, whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
// metal type sorts dropped one by one
function Sorts({ letters, at, y = 640, size = 210, gap = 26, step = 5 }: { letters: string; at: number; y?: number; size?: number; gap?: number; step?: number }) {
  const f = useCurrentFrame();
  const n = letters.length, total = n * size + (n - 1) * gap, x0 = 540 - total / 2;
  return (
    <>
      {letters.split("").map((ch, i) => {
        const a = at + i * step;
        if (f < a - 1 || ch === " ") return null;
        const s = spr(f, a, 0.34, 0.55);
        return (
          <div key={i} style={{ position: "absolute", left: x0 + i * (size + gap), top: y, width: size, height: size * 1.12, transform: `translateY(${(1 - s) * -520}px)`, opacity: clamp01(s * 4) }}>
            <div style={{ position: "absolute", left: 0, top: size * 0.12, width: size, height: size, background: C.metalD, borderRadius: 6 }} />
            <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size, background: `linear-gradient(150deg, #C9CDD1 0%, ${C.metal} 55%, #8D9297 100%)`, borderRadius: 6, boxShadow: "0 16px 24px rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: PB, fontSize: size * 0.92, lineHeight: 1, color: C.ink, marginTop: size * 0.08 }}>{ch}</span>
            </div>
          </div>
        );
      })}
    </>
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
      <div style={{ fontFamily: CP, fontSize: 96, lineHeight: 1.05, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)" }}>WHY DO WE SAY</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 40px 0", background: C.ink, fontFamily: CP, fontSize: 150, lineHeight: 1.05, color: C.paper, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>OK?</div>
    </div>
  );
}

// ---------- captions: cream paper, spoken word inked red ----------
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
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "8px 22px 2px", background: C.paper, borderRadius: 3, boxShadow: "0 12px 26px rgba(0,0,0,0.42)", borderLeft: `10px solid ${C.ink}`, borderRight: `10px solid ${C.ink}`, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          return (
            <div key={j} style={{ padding: "0 9px", margin: "0 1px" }}>
              <span style={{ fontFamily: PB, fontSize: 104, lineHeight: 1.0, letterSpacing: 2, color: now ? C.red : C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR1 = 1920 / 2430, AR2 = 1536 / 1082, AR3 = 1920 / 2330, AR5 = 1920 / 1252;
const S01 = () => <Foot src="mk_32848.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.04} len={SEG.s01.dur} />;
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_4788.mp4" ss={0.5} pos="45% 50%" z0={1.04} z1={1.12} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="THE MOST USED WORD?" at={w("s02", "most") - 3} y={900} />
      <Ribbon text="IT STARTED AS A JOKE" at={w("s02", "started") - 3} y={1130} size={1.25} />
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Pan src="a5.jpg" ar={AR5} fx={0.35} fx1={0.6} fy={0.5} z0={1.0} z1={1.06} len={SEG.s03.dur} filter="sepia(0.25) brightness(1.06)" />
      <Tag text="ARCHIVE · BOSTON, 1833" />
      <Ribbon text="LATE 1830s · BOSTON" at={w("s03", "1830s") - 3} y={640} size={1.1} />
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const two = w("s04", "two") - 2;
  const mis = w("s04", "misspelled") - 2;
  return (
    <AbsoluteFill>
      <Foot src="mk_50695.mp4" ss={0.3} rate={0.8} pos="60% 50%" z0={1.06} z1={1.14} len={SEG.s04.dur} />
      <Tag text="ILLUSTRATION" />
      {f >= two - 1 && <Sorts letters="??" at={two} y={560} size={190} />}
      {f >= mis && <Plate text="MISSPELLED ON PURPOSE" at={mis + 2} y={1040} red />}
    </AbsoluteFill>
  );
}
function S05() {
  return (
    <Paper>
      <Sorts letters="NG" at={w("s05", "n") - 4} y={560} />
      <Plate text="NO GO" at={w("s05", "no") - 2} y={940} />
    </Paper>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Foot src="mk_51776.mp4" ss={0.5} pos="50% 50%" z0={1.06} z1={1.14} len={SEG.s06.dur} />
      <Tag text="ILLUSTRATION" />
      <Sorts letters="GT" at={-2} y={560} size={190} step={3} />
      <Plate text="GONE TO TEXAS" at={w("s06", "gone") - 2} y={940} />
    </AbsoluteFill>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Foot src="mk_9381.mp4" ss={3} pos="50% 50%" z0={1.06} z1={1.14} len={SEG.s07.dur} />
      <Tag text="ILLUSTRATION" />
      <Sorts letters="SP" at={-2} y={560} size={190} step={3} />
      <Plate text="SMALL POTATOES" at={w("s07", "small") - 2} y={940} />
    </AbsoluteFill>
  );
}
// s08: OK = all correct -> oll korrect
function S08() {
  const f = useCurrentFrame();
  const all = w("s08", "all") - 2;
  const oll = w("s08", "oll") - 2;
  const spelled = w("s08", "spelled") - 2;
  const swap = ease(f, oll, oll + 8);
  const word = (a: string, b: string, k: number) => (
    <span key={k} style={{ position: "relative", display: "inline-block" }}>
      <span style={{ opacity: 1 - swap }}>{a}</span>
      <span style={{ position: "absolute", left: 0, top: 0, color: C.red, opacity: swap }}>{b}</span>
    </span>
  );
  return (
    <Paper>
      <Sorts letters="OK" at={w("s08", "o") - 4} y={460} size={240} />
      {f >= all - 1 && (
        <div style={{ position: "absolute", left: 0, top: 900, width: 1080, textAlign: "center", opacity: clamp01(spr(f, all, 0.4, 0.7) * 2) }}>
          <div style={{ fontFamily: PB, fontSize: 150, color: C.ink, letterSpacing: 6, lineHeight: 1 }}>
            {word("A", "O", 0)}LL {word("C", "K", 1)}ORRECT
          </div>
          {f >= spelled && <div style={{ fontFamily: CE, fontSize: 44, fontStyle: "italic", color: C.ink, marginTop: 18, opacity: clamp01((f - spelled) / 6) }}>spelled wrong on purpose</div>}
        </div>
      )}
    </Paper>
  );
}
// s09: set in type — Boston Morning Post, March 23 1839
function S09() {
  const f = useCurrentFrame();
  const post = w("s09", "boston") - 3;
  const old = w("s09", "oldest") - 3;
  const st = spr(f, old, 0.32, 0.5);
  return (
    <Paper>
      <Tag text="ILLUSTRATION" />
      <Ribbon text="MARCH 23, 1839" at={w("s09", "march") - 2} y={470} size={1.2} />
      {f >= post - 1 && (
        <div style={{ position: "absolute", left: 120, top: 600, width: 840, padding: "30px 40px 34px", background: "#FBF5E6", boxShadow: "0 16px 34px rgba(0,0,0,0.3)", opacity: clamp01(spr(f, post, 0.4, 0.7) * 2), transform: "rotate(-1deg)" }}>
          <div style={{ fontFamily: CE, fontSize: 30, letterSpacing: 6, color: C.ink, textAlign: "center" }}>PRINTED IN THE</div>
          <div style={{ fontFamily: PB, fontSize: 104, color: C.ink, textAlign: "center", lineHeight: 1, marginTop: 6 }}>BOSTON MORNING POST</div>
          <div style={{ height: 4, background: C.ink, margin: "16px 0 8px" }} />
          <div style={{ height: 2, background: C.ink, marginBottom: 22 }} />
          {[0.95, 0.7, 0.88].map((wd, i) => <div key={i} style={{ height: 14, width: `${wd * 100}%`, background: "rgba(26,22,18,0.18)", margin: "12px auto" }} />)}
          <div style={{ fontFamily: PB, fontSize: 130, color: C.red, textAlign: "center", lineHeight: 1, marginTop: 10 }}>“O.K.”</div>
        </div>
      )}
      {f >= old - 1 && (
        <div style={{ position: "absolute", left: 300, top: 1130, padding: "6px 26px 0", border: `8px solid ${C.red}`, transform: `rotate(-7deg) scale(${lerp(2, 1, st)})`, opacity: clamp01(st * 3) * 0.92 }}>
          <span style={{ fontFamily: PB, fontSize: 80, color: C.red, letterSpacing: 3, whiteSpace: "nowrap" }}>OLDEST IN PRINT</span>
        </div>
      )}
    </Paper>
  );
}
// s10: the other jokes fall away, OK stays
function S10() {
  const f = useCurrentFrame();
  const died = w("s10", "died") - 3;
  const ok = w("s10", "almost") - 15;
  const pairs = ["NG", "GT", "SP", "OK"];
  return (
    <Paper>
      {pairs.map((p, i) => {
        const fall = i < 3 ? clamp01((f - died - i * 4) / 18) : 0;
        const col = i % 2, row = Math.floor(i / 2);
        const hi = i === 3 && f >= ok;
        const wob = i === 3 ? Math.sin(Math.max(0, f - ok) * 0.6) * 6 * clamp01(1 - (f - ok - 20) / 20) : 0;
        return (
          <div key={i} style={{ position: "absolute", left: 160 + col * 400, top: 430 + row * 330, width: 360, display: "flex", gap: 14, transform: `translateY(${fall * fall * 1400}px) rotate(${fall * (i % 2 ? 40 : -35) + wob}deg)` }}>
            {p.split("").map((ch, k) => (
              <div key={k} style={{ width: 170, height: 170, background: `linear-gradient(150deg, #C9CDD1 0%, ${C.metal} 55%, #8D9297 100%)`, borderRadius: 6, boxShadow: hi ? `0 0 0 8px ${C.red}, 0 16px 24px rgba(0,0,0,0.4)` : "0 16px 24px rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: PB, fontSize: 160, lineHeight: 1, color: C.ink, marginTop: 14 }}>{ch}</span>
              </div>
            ))}
          </div>
        );
      })}
      {f >= ok && <Plate text="ALMOST GONE TOO" at={ok + 6} y={1110} />}
    </Paper>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Pan src="a1.jpg" ar={AR1} fx={0.45} fy={0.42} fy1={0.36} z0={1.02} z1={1.1} len={SEG.s11.dur} />
      <Tag text="ARCHIVE · MARTIN VAN BUREN, BY G. P. A. HEALY" />
      <Ribbon text="1840" at={w("s11", "1840") - 2} y={640} x={360} size={1.1} />
      <Plate text="MARTIN VAN BUREN" sub="running for a second term" at={w("s11", "martin") - 3} y={1060} />
    </AbsoluteFill>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Pan src="a1.jpg" ar={AR1} fx={0.48} fy={0.2} fy1={0.17} z0={2.0} z1={2.15} len={SEG.s12.dur} />
      <Tag text="ARCHIVE · MARTIN VAN BUREN, BY G. P. A. HEALY" />
      <Plate text="KINDERHOOK, NEW YORK" at={w("s12", "kinderhook") - 3} y={880} />
      <Ribbon text="“OLD KINDERHOOK”" at={w("s12", "old") - 3} y={1150} size={1.2} />
    </AbsoluteFill>
  );
}
// s13: campaign banner — O.K. opens into OLD KINDERHOOK, then VOTE FOR O.K.
function S13() {
  const f = useCurrentFrame();
  const open = ease(f, w("s13", "old") - 3, w("s13", "old") + 10);
  const vote = w("s13", "vote") - 3;
  const vs = spr(f, vote, 0.45, 0.6);
  const unf = ease(f, 0, 14);
  return (
    <AbsoluteFill>
      <Foot src="mk_8764.mp4" ss={2} pos="50% 50%" z0={1.06} z1={1.12} len={SEG.s13.dur} filter="brightness(0.9)" />
      <Tag text="ILLUSTRATION" />
      <div style={{ position: "absolute", left: 100, top: 520, width: 880, height: 330, background: C.paper, boxShadow: "0 18px 36px rgba(0,0,0,0.45)", clipPath: `inset(0 ${(1 - unf) * 49.5}% 0 ${(1 - unf) * 49.5}%)`, borderTop: `12px solid ${C.red}`, borderBottom: `12px solid ${C.navy}` }}>
        <div style={{ position: "absolute", left: 0, top: 50, width: 880, display: "flex", justifyContent: "center", alignItems: "baseline", fontFamily: PB, color: C.ink, whiteSpace: "nowrap" }}>
          <span style={{ fontSize: 210, lineHeight: 1, color: C.red }}>O</span>
          <span style={{ fontSize: 120, lineHeight: 1, display: "inline-block", maxWidth: 200 * open, overflow: "hidden" }}>LD&nbsp;</span>
          <span style={{ fontSize: 210, lineHeight: 1, color: C.red }}>K</span>
          <span style={{ fontSize: 120, lineHeight: 1, display: "inline-block", maxWidth: 560 * open, overflow: "hidden" }}>INDERHOOK</span>
          {open < 0.2 && <span style={{ fontSize: 210, lineHeight: 1, color: C.red }}>.</span>}
        </div>
      </div>
      {f >= vote - 1 && (
        <div style={{ position: "absolute", left: 0, top: 930, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(vs * 2) }}>
          <div style={{ padding: "10px 40px 0", background: C.red, border: `6px solid ${C.cream}`, outline: `6px solid ${C.red}`, transform: `scale(${0.5 + 0.5 * vs}) rotate(-3deg)`, boxShadow: "0 18px 36px rgba(0,0,0,0.45)" }}>
            <span style={{ fontFamily: PB, fontSize: 150, color: C.cream, letterSpacing: 6, whiteSpace: "nowrap", lineHeight: 1 }}>VOTE FOR O.K.</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S14() {
  const f = useCurrentFrame();
  const bad = w("s14", "bad") - 2;
  return (
    <AbsoluteFill>
      <Pan src="a3.jpg" ar={AR3} fx={0.5} fy={0.3} fy1={0.27} z0={1.05} z1={1.14} len={SEG.s14.dur} />
      <Tag text="ARCHIVE · ANDREW JACKSON, BY R. E. W. EARL" />
      <Plate text="THE RIVALS' VERSION" sub="Whig newspapers, 1840" at={w("s14", "rivals") - 2} y={880} />
      {f >= bad && <Plate text="“BAD SPELLING”" at={bad + 2} y={1110} red />}
    </AbsoluteFill>
  );
}
function S15() {
  const cut = w("s15", "but") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a2.jpg" ar={AR2} fx={0.45} fy={0.45} z0={1.0} z1={1.06} len={cut} filter="brightness(1.05)" />
        <Tag text="ARCHIVE · WHIG CARTOON, 1840" />
        <Plate text="VAN BUREN LOST" at={w("s15", "lost") - 3} y={1100} red />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_4788.mp4" ss={4.5} pos="55% 50%" z0={1.1} z1={1.16} len={80} />
        <Tag text="ILLUSTRATION" />
        <Plate text="THE WHOLE COUNTRY: O.K." at={w("s15", "whole") - cut - 3} y={1060} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S16() {
  const f = useCurrentFrame();
  const cw = w("s16", "choctaw") - 3;
  const s = spr(f, cw, 0.42, 0.7);
  return (
    <AbsoluteFill>
      <Foot src="mk_45772.mp4" ss={1} rate={0.35} pos="45% 50%" z0={1.06} z1={1.14} len={SEG.s16.dur} filter="contrast(0.85)" />
      <Tag text="ILLUSTRATION" />
      <Plate text="NOT EVERYONE AGREES" at={w("s16", "not") - 2} y={600} />
      {f >= cw - 1 && (
        <div style={{ position: "absolute", left: 150, top: 820, width: 780, padding: "24px 40px 22px", background: "#FBF5E6", boxShadow: "0 16px 34px rgba(0,0,0,0.4)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)` }}>
          <div style={{ fontFamily: CE, fontSize: 34, letterSpacing: 4, color: C.ink }}>ANOTHER THEORY · CHOCTAW</div>
          <div style={{ height: 3, background: C.ink, margin: "10px 0 12px" }} />
          <div style={{ fontFamily: PB, fontSize: 120, color: C.ink, lineHeight: 1 }}>okeh</div>
          <div style={{ fontFamily: CE, fontSize: 46, fontStyle: "italic", color: C.ink, marginTop: 6, opacity: clamp01((f - (w("s16", "means") - 3)) / 6) }}>“it is so”</div>
        </div>
      )}
    </AbsoluteFill>
  );
}
function S17() {
  return (
    <AbsoluteFill>
      <Foot src="mk_11125.mp4" ss={0} pos="50% 50%" z0={1.06} z1={1.12} len={SEG.s17.dur} />
      <Tag text="ILLUSTRATION · BOSTON TODAY" />
      <Plate text="MOST DICTIONARIES:" sub="the Boston joke, 1839" at={w("s17", "dictionaries") - 3} y={980} />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.paper, borderRadius: 12, border: `4px solid ${C.ink}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.red} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.ink, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S18() {
  return (
    <AbsoluteFill>
      <Foot src="mk_32848.mp4" ss={1} rate={0.7} pos="50% 50%" z0={1.1} z1={1.04} len={SEG.s18.dur} />
      <Ribbon text="A TYPO ON PURPOSE" at={w("s18", "typo") - 3} y={1040} size={1.1} />
      <CommentPill at={w("s18", "tell") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s17: S17, s18: S18 };
// ink roller: the new scene is printed from the top down under a rolling cylinder
const ROLL = 10;
const rollY = (p: number) => lerp(-90, 2010, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, ROLL);
  const Y = rollY(p);
  const clip = p < 1 ? `polygon(0px 0px, 1080px 0px, 1080px ${Y.toFixed(0)}px, 0px ${Y.toFixed(0)}px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Roller() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + ROLL);
  if (!s) return null;
  const Y = rollY(ease(f - s.from, 0, ROLL));
  return (
    <div style={{ position: "absolute", left: -20, top: Y - 46, width: 1120, height: 92, borderRadius: 46, background: "linear-gradient(180deg, #5A544D 0%, #2E2A26 45%, #46403A 70%, #6A635B 100%)", boxShadow: "0 18px 30px rgba(0,0,0,0.45)" }}>
      <div style={{ position: "absolute", left: 0, top: 18, width: 1120, height: 8, background: "rgba(255,255,255,0.18)" }} />
    </div>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/clack.wav": 8, "sfx/roller.wav": 18, "sfx/stamp.wav": 15, "sfx/cheer.wav": 60, "sfx/bell.wav": 39, "sfx/pop.wav": 9, "sfx/paper.wav": 12 };
const clacks = (id: string, word: string, n: number, off: number, step: number) => Array.from({ length: n }, (_, i) => ({ src: "sfx/clack.wav", at: () => at(id, word, off + i * step + 3), db: -12 }));
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/roller.wav", at: () => s.from - 1, db: -19 })),
  { src: "sfx/paper.wav", at: () => at("s02", "most", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s02", "started", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s03", "1830s", -3), db: -15 },
  ...clacks("s04", "two", 2, -2, 5),
  { src: "sfx/stamp.wav", at: () => at("s04", "misspelled", 0), db: -15 },
  ...clacks("s05", "n", 2, -4, 5),
  { src: "sfx/clack.wav", at: () => SEG.s06.from + 1, db: -12 }, { src: "sfx/clack.wav", at: () => SEG.s06.from + 4, db: -12 },
  { src: "sfx/clack.wav", at: () => SEG.s07.from + 1, db: -12 }, { src: "sfx/clack.wav", at: () => SEG.s07.from + 4, db: -12 },
  ...clacks("s08", "o", 2, -4, 5),
  { src: "sfx/paper.wav", at: () => at("s08", "oll", -2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "march", -2), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s09", "oldest", 2), db: -12 },
  { src: "sfx/paper.wav", at: () => at("s10", "died", -3), db: -15 },
  { src: "sfx/bell.wav", at: () => at("s10", "almost", -15), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s11", "1840", -2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s12", "old", -3), db: -15 },
  { src: "sfx/cheer.wav", at: () => at("s13", "vote", -4), db: -16 },
  { src: "sfx/stamp.wav", at: () => at("s14", "bad", 2), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s15", "lost", -3), db: -15 },
  { src: "sfx/bell.wav", at: () => at("s15", "whole", -3), db: -17 },
  { src: "sfx/paper.wav", at: () => at("s16", "choctaw", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s17", "dictionaries", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s18", "typo", -3), db: -14 },
  { src: "sfx/bell.wav", at: () => at("s18", "tell", -2), db: -15 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#8C8170" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? ROLL : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <Roller />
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
registerRoot(() => <Composition id="ok" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
