import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 12. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: rustic bakery. Cooper Black for the shop signs, Stencil for flour-sack print, Matura Script for the flourishes,
// captions on a strip of kraft bread bag with the spoken word stamped in red ink, plates are flour-sack labels with blue stripes,
// numbers sit on a loaf-shaped badge, ARCHIVE on a little chalkboard tag; cuts are a rolling pin sweeping across. Full-bleed.
// Voice: cloned (OmniVoice, English reference).
const C = { ink: "#2A1E14", flour: "#F7F1E3", sack: "#EADFC6", sackD: "#CDBE9C", blue: "#2D4F86", red: "#B8342A", crust: "#B8742F", crustD: "#7A4519", crustL: "#E3A65E", kraft: "#C9A271", kraftL: "#DDBE90", chalk: "#262B27", wood: "#B07A45", woodD: "#7C522A", white: "#FFFFFF", gold: "#E9B949" };
const CP = "CP", CB = "CB", ST = "ST", MS = "MS", FR = "FR";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "CB"; src: url(${staticFile("fonts/COOPBL.TTF")}); font-weight: 400; }
@font-face { font-family: "ST"; src: url(${staticFile("fonts/STENCIL.TTF")}); font-weight: 400; }
@font-face { font-family: "MS"; src: url(${staticFile("fonts/MATURASC.TTF")}); font-weight: 400; }
@font-face { font-family: "FR"; src: url(${staticFile("fonts/FRADMCN.TTF")}); font-weight: 400; }`;
const EPISODE = 12;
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
      <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(1.02)` }} />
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
const Dim = ({ a = 0.45 }: { a?: number }) => <div style={{ position: "absolute", inset: 0, background: `rgba(30,20,12,${a})` }} />;
// a little chalkboard tag in a wooden frame for ARCHIVE / ILLUSTRATION
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "8px 20px 5px", background: C.chalk, border: `5px solid ${C.wood}`, borderRadius: 4, boxShadow: "0 6px 12px rgba(0,0,0,0.45)" }}>
      <span style={{ fontFamily: FR, fontSize: 28, letterSpacing: 2, color: "#EDEDE6", whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a flour-sack label: woven cream cloth, blue stripes top and bottom, stencil print
function Plate({ text, sub, at, y = 1060, red = false, size = 92, rot = -1.5 }: { text: string; sub?: string; at: number; y?: number; red?: boolean; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.7);
  const fs = Math.min(size, 1080 / Math.max(1, text.length));
  const stripe = red ? C.red : C.blue;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2.5) }}>
      <div style={{ position: "relative", padding: "26px 44px 22px", background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.035) 0 2px, transparent 2px 5px), repeating-linear-gradient(90deg, rgba(0,0,0,0.035) 0 2px, transparent 2px 5px), ${C.sack}`, borderTop: `12px solid ${stripe}`, borderBottom: `12px solid ${stripe}`, boxShadow: "0 16px 28px rgba(0,0,0,0.45)", transform: `rotate(${rot * s}deg) scale(${0.85 + 0.15 * s})`, textAlign: "center" }}>
        <div style={{ fontFamily: ST, fontSize: fs, color: stripe, whiteSpace: "nowrap", lineHeight: 1.05, letterSpacing: 2 }}>{text}</div>
        {sub && <div style={{ fontFamily: MS, fontSize: 52, color: C.ink, whiteSpace: "nowrap", marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
}
// a loaf-shaped badge (crust gradient, three score marks) carrying a number or a year
function Loaf({ text, at, x = 540, y = 600, size = 1, gold = false }: { text: string; at: number; x?: number; y?: number; size?: number; gold?: boolean }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.38, 0.55);
  const W = 300 * size, H = 190 * size;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y - H / 2, width: W, height: H, transform: `translateY(${(1 - s) * -120}px) scale(${lerp(0.6, 1, s)})`, opacity: clamp01(s * 3), filter: "drop-shadow(0 14px 14px rgba(0,0,0,0.5))" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "48% 48% 22% 22% / 62% 62% 26% 26%", background: gold ? `radial-gradient(ellipse at 40% 28%, #FFE6A0, ${C.gold} 55%, #A97C1C 100%)` : `radial-gradient(ellipse at 40% 28%, ${C.crustL}, ${C.crust} 55%, ${C.crustD} 100%)` }} />
      {[0.28, 0.5, 0.72].map((p) => <div key={p} style={{ position: "absolute", left: W * p - 8 * size, top: H * 0.1, width: 16 * size, height: H * 0.3, borderRadius: 8, background: "rgba(255,240,210,0.55)", transform: "rotate(25deg)" }} />)}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", paddingTop: H * 0.18 }}>
        <span style={{ fontFamily: CB, fontSize: 92 * size * (text.length > 3 ? 0.7 : 1), color: gold ? C.ink : C.flour, textShadow: gold ? "0 2px 0 rgba(255,240,200,0.7)" : "0 3px 0 rgba(70,35,10,0.9), 0 0 10px rgba(70,35,10,0.6)", whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
function Title({ text, at, y = 300, size = 110, color = C.flour }: { text: string; at: number; y?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.8);
  return (
    <div style={{ position: "absolute", left: 60, top: y, width: 960, textAlign: "center", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 30}px)` }}>
      <span style={{ fontFamily: CB, fontSize: size, color, whiteSpace: "nowrap", textShadow: "0 6px 18px rgba(0,0,0,0.75)" }}>{text}</span>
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
      <div style={{ fontFamily: CP, fontSize: 72, lineHeight: 1.05, color: C.white, textShadow: sh, whiteSpace: "nowrap" }}>WHY IS A BAKER'S</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: "#1B1A17", fontFamily: CP, fontSize: 96, lineHeight: 1.05, color: C.gold, whiteSpace: "nowrap", transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>DOZEN 13?</div>
      {f >= twist - 1 && (
        <div style={{ display: "block", marginTop: 34 }}>
          <div style={{ display: "inline-block", padding: "12px 26px 6px", border: `7px solid ${C.flour}`, background: "rgba(184,52,42,0.95)", transform: `rotate(-4deg) scale(${lerp(1.8, 1, st)})`, opacity: clamp01(st * 3) }}>
            <span style={{ fontFamily: ST, fontSize: 52, color: C.flour, whiteSpace: "nowrap", letterSpacing: 2 }}>NOT TO DODGE PUNISHMENT</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- captions: a strip of kraft bread bag, the spoken word stamped in red ink ----------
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
const CRINKLE = "polygon(" + [...Array.from({ length: 21 }, (_, i) => `${i * 5}% ${i % 2 ? 3 : 0}%`), ...Array.from({ length: 21 }, (_, i) => `${100 - i * 5}% ${i % 2 ? 97 : 100}%`)].join(", ") + ")";
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 10));
  if (i < 0) return null;
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.4, 0.75);
  return (
    <div style={{ position: "absolute", left: 70, top: 1340, width: 940, display: "flex", justifyContent: "center" }}>
      <div style={{ filter: "drop-shadow(0 12px 14px rgba(0,0,0,0.5))", opacity: clamp01(s * 2), transform: `scale(${0.9 + 0.1 * s})` }}>
        <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 920, padding: "18px 28px 14px", background: `linear-gradient(180deg, ${C.kraftL} 0%, ${C.kraft} 100%)`, clipPath: CRINKLE }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            const k = now ? clamp01((f - x.from + 1) / 3) : 1;
            return (
              <div key={j} style={{ padding: "6px 12px 2px", margin: "0 3px", border: now ? `4px solid ${C.red}` : "4px solid transparent", borderRadius: 6, transform: now ? `rotate(-2deg) scale(${1 + 0.1 * (1 - k)})` : undefined }}>
                <span style={{ fontFamily: FR, fontSize: 68, lineHeight: 1.1, color: now ? C.red : C.ink }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { punish: 1536 / 1626, sled: 998 / 624, baker: 1824 / 1104, b1490: 630 / 549, oven: 1728 / 2430 };
const Hook = ({ len, rev = false }: { len: number; rev?: boolean }) => <Foot src="mk_21927.mp4" ss={rev ? 1 : 2} pos="50% 50%" z0={rev ? 1.04 : 1.14} z1={rev ? 1.14 : 1.04} len={len} />;
const S01 = () => <AbsoluteFill><Hook len={SEG.s01.dur} /><Dim a={0.3} /></AbsoluteFill>;
function S02() {
  return (
    <AbsoluteFill>
      <Pan src="a_sled.jpg" ar={AR.sled} fx={0.55} fy={0.5} fx1={0.45} z0={1.04} z1={1.12} len={SEG.s02.dur} />
      <Tag text="ARCHIVE · BRISTOL RECORD OFFICE" />
      <Plate text="Harsh Fines" at={w("s02", "fines") - 3} y={820} red size={104} />
      <Plate text="Light Bread" sub="underweight loaves" at={w("s02", "light") - 3} y={1040} size={100} rot={1.5} />
    </AbsoluteFill>
  );
}
function S03() {
  const f = useCurrentFrame();
  const ex = w("s03", "extra") - 3;
  return (
    <AbsoluteFill>
      <Foot src="mk_6787.mp4" ss={1} pos="50% 50%" z0={1.1} z1={1.18} len={SEG.s03.dur} />
      <Dim a={0.2} />
      <Tag text="ILLUSTRATION" />
      <Loaf text="+1" at={ex} x={540} y={700} size={1.1} gold />
      <Plate text="Just to Be Safe" at={w("s03", "just") - 3} y={980} size={92} />
      {f >= ex + 4 && <div style={{ position: "absolute", left: 540 - 220, top: 700 - 160, width: 440, height: 320, borderRadius: "50%", border: `6px dashed rgba(247,241,227,${0.7 * (1 - ease(f, ex + 4, ex + 22))})`, transform: `scale(${lerp(0.8, 1.5, ease(f, ex + 4, ex + 22))})` }} />}
    </AbsoluteFill>
  );
}
function S04() {
  const f = useCurrentFrame();
  const q = w("s04", "add") - 3, sq = spr(f, q, 0.35, 0.55);
  return (
    <AbsoluteFill>
      <Pan src="a_punish.jpg" ar={AR.punish} fx={0.5} fy={0.45} z0={1.15} z1={1.22} len={SEG.s04.dur} />
      <Dim a={0.45} />
      <Tag text="ARCHIVE · BRISTOL RECORD OFFICE" />
      <Title text="Historians Say" at={w("s04", "historians") - 3} y={560} size={104} />
      <Plate text="Doesn't Add Up" at={q} y={800} red size={100} rot={-2} />
      {f >= q + 4 && <div style={{ position: "absolute", left: 840, top: 560, fontFamily: CB, fontSize: 170, color: C.gold, transform: `scale(${lerp(2, 1, spr(f, q + 4, 0.35, 0.5))}) rotate(12deg)`, opacity: clamp01(sq * 3), textShadow: "0 8px 16px rgba(0,0,0,0.7)" }}>?</div>}
    </AbsoluteFill>
  );
}
// s05: a balance scale: the light loaf rises (TOO LIGHT), then an extra loaf lands on the counter beside it: still too light
function S05() {
  const f = useCurrentFrame();
  const wgt = w("s05", "weighed") - 4, ex = w("s05", "extra") - 3, sv = w("s05", "save") - 3;
  const tilt = ease(f, wgt, wgt + 14) * 12;
  const cx = 540, cy = 640, arm = 280;
  const ly = cy + Math.sin((-tilt * Math.PI) / 180) * arm, ry = cy + Math.sin((tilt * Math.PI) / 180) * arm;
  const pan = (x: number, y: number, child: any) => (
    <div style={{ position: "absolute", left: x - 140, top: y, width: 280, height: 200 }}>
      <div style={{ position: "absolute", left: 138, top: 0, width: 4, height: 110, background: C.woodD }} />
      <div style={{ position: "absolute", left: 0, top: 110, width: 280, height: 40, borderRadius: "0 0 140px 140px", background: `linear-gradient(180deg, #D9C08A, #A9884A)`, boxShadow: "0 10px 18px rgba(0,0,0,0.45)" }} />
      <div style={{ position: "absolute", left: 0, top: 40, width: 280, height: 80, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>{child}</div>
    </div>
  );
  const loafSvg = <div style={{ width: 170, height: 90, borderRadius: "48% 48% 22% 22% / 62% 62% 26% 26%", background: `radial-gradient(ellipse at 40% 28%, ${C.crustL}, ${C.crust} 55%, ${C.crustD})` }} />;
  const weight = <div style={{ width: 120, height: 80, background: "linear-gradient(180deg, #8A8F94, #4E5358)", clipPath: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)", display: "flex", alignItems: "center", justifyContent: "center", paddingTop: 10 }}><span style={{ fontFamily: ST, fontSize: 30, color: C.flour }}>1 LB</span></div>;
  return (
    <AbsoluteFill>
      <Foot src="mk_42467.mp4" ss={1} pos="50% 50%" z0={1.2} z1={1.26} len={SEG.s05.dur} filter="blur(7px) brightness(0.5)" />
      <Title text="One by One" at={w("s05", "each") - 3} y={300} size={104} />
      <div style={{ position: "absolute", left: cx - 14, top: cy, width: 28, height: 520, background: `linear-gradient(90deg, ${C.woodD}, ${C.wood}, ${C.woodD})`, borderRadius: 8 }} />
      <div style={{ position: "absolute", left: cx - 150, top: cy + 500, width: 300, height: 40, background: C.woodD, borderRadius: 10 }} />
      <div style={{ position: "absolute", left: cx - arm, top: cy - 8, width: arm * 2, height: 16, background: C.wood, borderRadius: 8, transform: `rotate(${tilt}deg)` }} />
      {pan(cx - arm * Math.cos((tilt * Math.PI) / 180), ly, loafSvg)}
      {pan(cx + arm * Math.cos((tilt * Math.PI) / 180), ry, weight)}
      {f >= wgt + 10 && <div style={{ position: "absolute", left: 120, top: 470, padding: "8px 18px 4px", background: C.red, transform: `rotate(-8deg) scale(${spr(f, wgt + 10, 0.35, 0.55)})`, border: `4px solid ${C.flour}` }}><span style={{ fontFamily: ST, fontSize: 44, color: C.flour, whiteSpace: "nowrap" }}>TOO LIGHT</span></div>}
      {f >= ex - 1 && <div style={{ position: "absolute", left: 110, top: 960, transform: `translateY(${(1 - spr(f, ex, 0.4, 0.6)) * -200}px)`, opacity: clamp01(spr(f, ex, 0.4, 0.6) * 3) }}>{loafSvg}<div style={{ fontFamily: CB, fontSize: 50, color: C.gold, textAlign: "center", textShadow: "0 3px 8px rgba(0,0,0,0.8)" }}>+1</div></div>}
      <Plate text="Still Too Light" at={sv} y={1150} red size={76} rot={2} />
    </AbsoluteFill>
  );
}
function S06() {
  return (
    <AbsoluteFill>
      <Pan src="a_punish.jpg" ar={AR.punish} fx={0.35} fy={0.3} fx1={0.45} fy1={0.4} z0={1.3} z1={1.4} len={SEG.s06.dur} />
      <Dim a={0.15} />
      <Tag text="ARCHIVE · BRISTOL RECORD OFFICE" />
      <Plate text="The Real Answer" at={w("s06", "real") - 3} y={780} size={96} />
      <Plate text="Old Law Books" sub="of London" at={w("s06", "law") - 3} y={1000} red size={100} rot={1.5} />
    </AbsoluteFill>
  );
}
function S07() {
  return (
    <AbsoluteFill>
      <Pan src="a_baker.jpg" ar={AR.baker} fx={0.42} fy={0.5} fx1={0.5} z0={1.04} z1={1.12} len={SEG.s07.dur} />
      <Tag text="ARCHIVE · MEDIEVAL BAKERS" />
      <Plate text="Bakers" at={w("s07", "bakers") - 3} y={760} size={110} />
      <Plate text="Hucksters" sub="the street sellers" at={w("s07", "hucksters") - 3} y={1000} red size={110} rot={1.5} />
    </AbsoluteFill>
  );
}
// s08: twelve loaves land one by one in a 4x3 grid, then a golden thirteenth drops on top
function S08() {
  const f = useCurrentFrame();
  const t12 = w("s08", "twelve") - 4, t13 = w("s08", "thirteen") - 3;
  const per = Math.max(1, (t13 - 6 - t12) / 12);
  const count = Math.max(0, Math.min(12, Math.floor((f - t12) / per) + 1));
  return (
    <AbsoluteFill>
      <Foot src="mk_21927.mp4" ss={4} pos="50% 50%" z0={1.2} z1={1.26} len={SEG.s08.dur} filter="blur(7px) brightness(0.45)" />
      <div style={{ position: "absolute", left: 0, top: 330, width: 1080, textAlign: "center" }}>
        <span style={{ fontFamily: CB, fontSize: 150, color: f >= t13 ? C.gold : C.flour, textShadow: "0 8px 20px rgba(0,0,0,0.7)" }}>{f >= t13 ? 13 : f >= t12 ? count : ""}</span>
      </div>
      {Array.from({ length: 12 }, (_, i) => {
        const a = t12 + i * per, s = spr(f, a, 0.35, 0.6);
        const x = 160 + (i % 4) * 253, y = 620 + Math.floor(i / 4) * 165;
        return f >= a - 1 ? <div key={i} style={{ position: "absolute", left: x - 105, top: y, width: 210, height: 120, borderRadius: "48% 48% 22% 22% / 62% 62% 26% 26%", background: `radial-gradient(ellipse at 40% 28%, ${C.crustL}, ${C.crust} 55%, ${C.crustD})`, transform: `translateY(${(1 - s) * -80}px)`, opacity: clamp01(s * 3), boxShadow: "0 10px 14px rgba(0,0,0,0.45)" }} /> : null;
      })}
      <Loaf text="13" at={t13} x={540} y={1180} size={1.05} gold />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Pan src="a_baker1490.jpg" ar={AR.b1490} fx={0.5} fy={0.55} z0={1.06} z1={1.14} len={SEG.s09.dur} />
      <Tag text="ARCHIVE · BOOK OF HOURS, c. 1490–1500" />
      <Plate text="The Vantage Loaf" at={w("s09", "vantage") - 3} y={760} size={90} />
      <Plate text="Seller's Profit" at={w("s09", "profit") - 3} y={980} red size={96} rot={1.5} />
    </AbsoluteFill>
  );
}
// s10: three verdict cards: a gift ✗, a safety net ✗, a paycheck ✓
function S10() {
  const f = useCurrentFrame();
  const card = (t: string, ok: boolean, at: number, y: number) => {
    const s = spr(f, at, 0.4, 0.65), m = spr(f, at + 8, 0.35, 0.5);
    return f >= at - 1 ? (
      <div style={{ position: "absolute", left: 140, top: y, width: 800, height: 150, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 40px", background: ok ? C.flour : "rgba(247,241,227,0.78)", borderLeft: `16px solid ${ok ? C.blue : C.red}`, boxShadow: "0 14px 24px rgba(0,0,0,0.45)", opacity: clamp01(s * 3), transform: `translateX(${(1 - s) * 80}px)` }}>
        <span style={{ fontFamily: CB, fontSize: 70, color: ok ? C.ink : "#6E6458", whiteSpace: "nowrap" }}>{t}</span>
        <svg width={90} height={90} viewBox="0 0 24 24" style={{ transform: `scale(${m})` }}>{ok ? <path d="M4 12.5 L9.5 18 L20 6" fill="none" stroke={C.blue} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" /> : <path d="M5 5 L19 19 M19 5 L5 19" fill="none" stroke={C.red} strokeWidth={3.6} strokeLinecap="round" />}</svg>
      </div>
    ) : null;
  };
  return (
    <AbsoluteFill>
      <Foot src="mk_43015.mp4" ss={1} pos="50% 50%" z0={1.12} z1={1.18} len={SEG.s10.dur} filter="blur(6px) brightness(0.5)" />
      <Loaf text="13" at={w("s10", "thirteenth") - 3} x={540} y={430} size={0.9} gold />
      {card("A Gift", false, w("s10", "gift") - 3, 620)}
      {card("A Safety Net", false, w("s10", "safety") - 3, 800)}
      {card("A Paycheck", true, w("s10", "paycheck") - 3, 980)}
    </AbsoluteFill>
  );
}
function S11() {
  return (
    <AbsoluteFill>
      <Foot src="mk_43039.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s11.dur} />
      <Dim a={0.15} />
      <Tag text="ILLUSTRATION" />
      <Plate text="The Real Baker's Dozen" at={w("s11", "real") - 3} y={700} size={80} />
      <Loaf text="12 + 1" at={w("s11", "dozen") - 3} x={540} y={1000} size={1} gold />
    </AbsoluteFill>
  );
}
// closing keyword call: 12 or 13
function KeywordCTA({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.62);
  const box = (word: string, bg: string, rot: number) => (
    <div style={{ padding: "12px 34px 2px", background: bg, border: `6px solid ${C.flour}`, transform: `rotate(${rot}deg) scale(${1 + 0.04 * Math.sin((f - at) * 0.35 + rot)})`, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
      <span style={{ fontFamily: CP, fontSize: 96, lineHeight: 1, color: C.flour, whiteSpace: "nowrap" }}>“{word}”</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 640, width: 1080, display: "flex", flexDirection: "column", alignItems: "center", opacity: clamp01(s * 2), transform: `scale(${0.7 + 0.3 * s})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 4px 22px", background: "#1B1A17", border: `4px solid ${C.gold}`, borderRadius: 10, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={52} height={48} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.gold} /></svg>
        <span style={{ fontFamily: CP, fontSize: 60, color: C.flour, whiteSpace: "nowrap" }}>COMMENT</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
        {box("12", C.blue, -3)}
        <span style={{ fontFamily: MS, fontSize: 84, color: C.flour, textShadow: "0 4px 12px rgba(0,0,0,0.8)" }}>or</span>
        {box("13", C.red, 3)}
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
      <div style={{ position: "relative", padding: "14px 54px 8px", borderRadius: 40, background: done ? C.flour : C.gold, border: `4px solid ${C.ink}`, transform: `scale(${(0.85 + 0.15 * s) * press})`, boxShadow: "0 12px 26px rgba(0,0,0,0.45)" }}>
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
      <Plate text="12 or 13?" at={w("s12", "twelve") - 3} y={440} size={100} />
      <KeywordCTA at={w("s12", "comment") - 3} />
      <FollowTap at={w("s12", "follow") - 4} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12 };
// rolling pin: the new scene is rolled out from left to right behind a wooden pin
const WIPE = 14;
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  if (p <= 0.002) return null;
  const x = lerp(0, 1080, p);
  const clip = p < 1 ? `inset(0px ${1080 - x}px 0px 0px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function RollingPin() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const x = lerp(0, 1080, ease(f - s.from, 0, WIPE));
  return (
    <div style={{ position: "absolute", left: x - 60, top: -60, width: 120, height: 2040, borderRadius: 60, background: `linear-gradient(90deg, ${C.woodD} 0%, ${C.wood} 30%, #DDB07A 50%, ${C.wood} 70%, ${C.woodD} 100%)`, boxShadow: "0 0 30px rgba(0,0,0,0.5), 30px 0 60px rgba(247,241,227,0.35)" }} />
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/ding.wav": 45, "sfx/roll.wav": 15, "sfx/puff.wav": 12, "sfx/stamp.wav": 11, "sfx/pop.wav": 9, "sfx/clank.wav": 18, "sfx/coin.wav": 24, "sfx/whoosh.wav": 15, "sfx/tick.wav": 3, "sfx/thud.wav": 8 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  { src: "sfx/ding.wav", at: () => 6, db: -18 },
  { src: "sfx/stamp.wav", at: () => at("s01", "it", -2), db: -9 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/roll.wav", at: () => s.from - 1, db: -16 })),
  { src: "sfx/stamp.wav", at: () => at("s02", "fines", -3), db: -11 },
  { src: "sfx/pop.wav", at: () => at("s02", "light", -3), db: -15 },
  { src: "sfx/puff.wav", at: () => at("s03", "extra", -1), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s03", "just", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s04", "historians", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s04", "add", -3), db: -11 },
  { src: "sfx/clank.wav", at: () => at("s05", "weighed", -2), db: -13 },
  { src: "sfx/stamp.wav", at: () => at("s05", "weighed", 8), db: -12 },
  { src: "sfx/thud.wav", at: () => at("s05", "extra", -1), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s05", "save", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s06", "real", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s06", "law", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "bakers", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "hucksters", -3), db: -15 },
  ...Array.from({ length: 12 }, (_, i) => ({ src: "sfx/thud.wav", at: () => { const t12 = w("s08", "twelve") - 4, t13 = w("s08", "thirteen") - 3; return SEG.s08.from + Math.round(t12 + i * Math.max(1, (t13 - 6 - t12) / 12)); }, db: -17 })),
  { src: "sfx/ding.wav", at: () => at("s08", "thirteen", -3), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s09", "vantage", -3), db: -15 },
  { src: "sfx/coin.wav", at: () => at("s09", "profit", -3), db: -13 },
  { src: "sfx/stamp.wav", at: () => at("s10", "gift", 5), db: -13 },
  { src: "sfx/stamp.wav", at: () => at("s10", "safety", 5), db: -13 },
  { src: "sfx/coin.wav", at: () => at("s10", "paycheck", 3), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s11", "real", -3), db: -14 },
  { src: "sfx/ding.wav", at: () => at("s11", "dozen", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s12", "twelve", -3), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s12", "comment", -3), db: -11 },
  { src: "sfx/tick.wav", at: () => at("s12", "follow", 12), db: -9 },
  { src: "sfx/ding.wav", at: () => at("s12", "follow", 16), db: -16 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? WIPE : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <RollingPin />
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
registerRoot(() => <Composition id="bakersdozen" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
