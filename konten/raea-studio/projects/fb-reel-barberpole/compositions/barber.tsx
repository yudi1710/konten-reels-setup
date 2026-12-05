import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 6. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: barbershop window glass with gold-leaf sign lettering. Captions on green glass in gold, the spoken word turns
// cream with a red/white/blue pole stripe under it; years sit in gold oval cartouches; cuts are a spinning pole stripe that wipes
// diagonally across the frame; the animations draw the staff, the brass basins and a turning pole in gold line on glass.
const C = { ink: "#1A1612", cream: "#FFF6E6", white: "#FFFFFF", glass: "#2F4D41", glassD: "#22382F", gold: "#E0B65A", goldL: "#F6DC98", goldD: "#7A5A1E", red: "#B8262C", navy: "#27426F", bone: "#F3EBDD", skin: "#E6C29C", wood: "#8A5A2B" };
const CP = "CP";
const AL = "AL";
const GB = "GB";
const GI = "GI";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "AL"; src: url(${staticFile("fonts/alger.ttf")}); font-weight: 400; }
@font-face { font-family: "GB"; src: url(${staticFile("fonts/goudyb.ttf")}); font-weight: 400; }
@font-face { font-family: "GI"; src: url(${staticFile("fonts/goudyi.ttf")}); font-weight: 400; }`;
const EPISODE = 6;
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
const GOLDTEXT = `0 3px 0 ${C.goldD}, 0 0 2px rgba(40,25,5,0.9), 0 8px 18px rgba(0,0,0,0.45)`;
const STRIPE = `repeating-linear-gradient(-45deg, ${C.red} 0px, ${C.red} 12px, ${C.bone} 12px, ${C.bone} 24px, ${C.navy} 24px, ${C.navy} 36px, ${C.bone} 36px, ${C.bone} 48px)`;

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: C.glass }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, filter: `${filter} contrast(0.96) brightness(1.04)` }} />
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
  return <AbsoluteFill style={{ overflow: "hidden", background: C.glass }}><Img src={staticFile(src)} style={{ position: "absolute", left: g.left, top: g.top, width: g.W, height: g.H, filter }} /></AbsoluteFill>;
}
// green window glass with a gold pinstripe border and soft reflections
function Glass({ children }: { children?: any }) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 38%, #3E6354 0%, ${C.glass} 60%, #2A463B 100%)` }}>
      <div style={{ position: "absolute", left: -400 + (f % 300) * 0.4, top: -200, width: 260, height: 2600, background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0) 100%)", transform: "rotate(24deg)" }} />
      <div style={{ position: "absolute", left: 300 + (f % 300) * 0.4, top: -200, width: 90, height: 2600, background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%)", transform: "rotate(24deg)" }} />
      <div style={{ position: "absolute", left: 40, top: 150, width: 1000, height: 1640, border: `3px solid ${C.gold}`, borderRadius: 18, opacity: 0.75 }} />
      <div style={{ position: "absolute", left: 54, top: 164, width: 972, height: 1612, border: `1px solid ${C.gold}`, borderRadius: 12, opacity: 0.5 }} />
      {children}
    </AbsoluteFill>
  );
}
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: "7px 16px 3px", background: C.glassD, border: `2px solid ${C.gold}`, borderRadius: 6, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}>
      <span style={{ fontFamily: GB, fontSize: 27, letterSpacing: 2, color: C.goldL, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// gold-leaf lettering on a glass panel
function Plate({ text, sub, at, y = 1080, red = false, size = 78 }: { text: string; sub?: string; at: number; y?: number; red?: boolean; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.75);
  const fs = Math.min(size, 800 / (text.length * 0.7));
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ padding: "16px 36px 10px", background: red ? C.red : "rgba(34,56,47,0.94)", border: `4px double ${C.gold}`, borderRadius: 12, boxShadow: "0 14px 30px rgba(0,0,0,0.42)", transform: `translateY(${(1 - s) * 26}px) scale(${0.94 + 0.06 * s})`, textAlign: "center", filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
        <div style={{ fontFamily: AL, fontSize: fs, color: red ? C.cream : C.gold, whiteSpace: "nowrap", lineHeight: 1.0, letterSpacing: 2, textShadow: red ? "0 3px 0 rgba(60,0,0,0.6)" : GOLDTEXT }}>{text}</div>
        {sub && <div style={{ fontFamily: GI, fontSize: 38, color: C.cream, whiteSpace: "nowrap", marginTop: 6 }}>{sub}</div>}
      </div>
    </div>
  );
}
// gold oval cartouche for years and short marks
function Oval({ text, at, y = 600, x = 540, size = 1, red = false }: { text: string; at: number; y?: number; x?: number; size?: number; red?: boolean }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.62);
  const W = Math.max(300, text.length * 50 + 120) * size, H = 160 * size;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y - H / 2, width: W, height: H, borderRadius: "50%", background: red ? `radial-gradient(ellipse at 40% 30%, #D8434A 0%, ${C.red} 70%)` : `radial-gradient(ellipse at 40% 30%, ${C.goldL} 0%, ${C.gold} 55%, #B98A34 100%)`, border: `5px solid ${red ? C.bone : C.glassD}`, outline: `3px solid ${red ? C.red : C.gold}`, boxShadow: "0 14px 28px rgba(0,0,0,0.45)", transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -8}deg)`, opacity: clamp01(s * 3), display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ fontFamily: AL, fontSize: 86 * size, color: red ? C.cream : C.glassD, letterSpacing: 3, marginTop: 6 * size, whiteSpace: "nowrap" }}>{text}</span>
    </div>
  );
}
// a barber pole: turning stripes, optional brass globe and cup
function Pole({ x, y, w: W, h: H, f, speed = 2.2, basins = true, blue = false, op = 1 }: { x: number; y: number; w: number; h: number; f: number; speed?: number; basins?: boolean; blue?: boolean; op?: number }) {
  const per = blue ? 4 * 38 : 2 * 46;
  const bg = blue
    ? `repeating-linear-gradient(-34deg, ${C.red} 0px, ${C.red} 38px, ${C.bone} 38px, ${C.bone} 76px, ${C.navy} 76px, ${C.navy} 114px, ${C.bone} 114px, ${C.bone} 152px)`
    : `repeating-linear-gradient(-34deg, ${C.red} 0px, ${C.red} 46px, ${C.bone} 46px, ${C.bone} 92px)`;
  const off = (f * speed) % (per / Math.sin((34 * Math.PI) / 180));
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: y, width: W, height: H, opacity: op }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, borderRadius: 14, overflow: "hidden", boxShadow: "0 18px 36px rgba(0,0,0,0.45)" }}>
        <div style={{ position: "absolute", left: 0, top: -400 + off, width: W, height: H + 800, background: bg }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "linear-gradient(90deg, rgba(0,0,0,0.38) 0%, rgba(255,255,255,0.28) 30%, rgba(255,255,255,0.05) 50%, rgba(0,0,0,0.12) 72%, rgba(0,0,0,0.45) 100%)" }} />
      </div>
      {basins && <Basin x={W / 2} y={-6} w={W * 1.5} up f={f} />}
      {basins && <Basin x={W / 2} y={H + 6} w={W * 1.5} f={f} />}
    </div>
  );
}
function Basin({ x, y, w: W, up = false }: { x: number; y: number; w: number; up?: boolean; f?: number }) {
  const H = W * 0.42;
  return (
    <div style={{ position: "absolute", left: x - W / 2, top: up ? y - H : y, width: W, height: H }}>
      <div style={{ position: "absolute", left: 0, top: up ? 0 : 0, width: W, height: H, borderRadius: up ? `${W / 2}px ${W / 2}px 10px 10px` : `10px 10px ${W / 2}px ${W / 2}px`, background: `linear-gradient(90deg, #8E6A26 0%, ${C.goldL} 32%, ${C.gold} 55%, #7A5A1E 100%)`, boxShadow: "0 10px 20px rgba(0,0,0,0.4)" }} />
      <div style={{ position: "absolute", left: -10, top: up ? H - 12 : 0, width: W + 20, height: 12, borderRadius: 6, background: `linear-gradient(90deg, #7A5A1E, ${C.goldL}, #7A5A1E)` }} />
    </div>
  );
}
// small gold label with a leader line
function Label({ text, x, y, at, dir = 1, red = false, size = 60 }: { text: string; x: number; y: number; at: number; dir?: 1 | -1; red?: boolean; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.4, 0.75);
  const lineW = 90 * clamp01(s * 1.4);
  return (
    <div style={{ position: "absolute", left: x, top: y - size * 0.6, opacity: clamp01(s * 2), display: "flex", flexDirection: dir === 1 ? "row" : "row-reverse", alignItems: "center", transform: `translateX(${dir * -1 * 0}px) translateX(${dir === 1 ? 0 : -100}%)` }}>
      <div style={{ width: lineW, height: 4, background: red ? C.red : C.gold, borderRadius: 2 }} />
      <div style={{ width: 14, height: 14, borderRadius: 7, background: red ? C.red : C.gold, margin: "0 12px" }} />
      <span style={{ fontFamily: AL, fontSize: size, color: red ? "#FF8A8F" : C.gold, whiteSpace: "nowrap", textShadow: GOLDTEXT, transform: `translateX(${(1 - s) * dir * 20}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 5}px)` }}>{text}</span>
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
      <div style={{ fontFamily: CP, fontSize: 88, lineHeight: 1.05, color: C.white, textShadow: sh }}>WHY DO BARBERS HAVE</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 36px 0", background: C.ink, fontFamily: CP, fontSize: 140, lineHeight: 1.05, color: C.cream, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>STRIPED</div>
      <div style={{ fontFamily: CP, fontSize: 110, lineHeight: 1.1, marginTop: 10, color: C.white, textShadow: sh }}>POLES?</div>
    </div>
  );
}

// ---------- captions: green glass, gold leaf, spoken word cream with a pole stripe ----------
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
      <div data-raea-role="caption" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 900, padding: "12px 20px 4px", background: "rgba(30,50,42,0.95)", borderRadius: 14, border: `3px solid ${C.gold}`, boxShadow: "0 12px 26px rgba(0,0,0,0.42)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)`, filter: `blur(${(1 - clamp01(s * 1.5)) * 5}px)` }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const k = now ? clamp01((f - x.from + 1) / 4) : 0;
          return (
            <div key={j} style={{ padding: "0 10px 14px", margin: "0 1px", background: now ? STRIPE : "none", backgroundSize: now ? `${100 * k}% 10px` : undefined, backgroundRepeat: "no-repeat", backgroundPosition: "50% 100%" }}>
              <span style={{ fontFamily: GB, fontSize: 92, lineHeight: 1.05, letterSpacing: 1, color: now ? C.cream : C.gold, textShadow: now ? "0 3px 0 rgba(0,0,0,0.5)" : `0 3px 0 ${C.goldD}` }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- scenes ----------
const AR = { shop: 1800 / 2177, bleed: 1800 / 2146, holbein: 1800 / 1047, koken: 1800 / 2607, bob: 1800 / 2609, elio: 1800 / 2588, canton: 1800 / 2600, carriage: 1800 / 1485 };
const S01 = () => <Pan src="a_canton.jpg" ar={AR.canton} fx={0.42} fy={0.5} fy1={0.46} z0={1.55} z1={1.5} len={SEG.s01.dur} />;
function S02() {
  return (
    <AbsoluteFill>
      <Foot src="mk_40611.mp4" ss={1} pos="50% 50%" z0={1.04} z1={1.1} len={SEG.s02.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="YOUR SURGEON" at={w("s02", "surgeon") - 3} y={1060} red />
    </AbsoluteFill>
  );
}
function S03() {
  return (
    <AbsoluteFill>
      <Pan src="a_shop.jpg" ar={AR.shop} fx={0.3} fx1={0.5} fy={0.58} z0={1.08} z1={1.14} len={SEG.s03.dur} />
      <Tag text="ARCHIVE · BARBER-SURGEON'S SHOP, 1669" />
      <Oval text="MIDDLE AGES" at={w("s03", "middle") - 2} y={620} size={0.9} />
      <Plate text="MORE THAN HAIR" at={w("s03", "more") - 3} y={1080} />
    </AbsoluteFill>
  );
}
// s04: the barber-surgeon's list of services, lettered on the glass
function Icon({ kind }: { kind: string }) {
  const st = { fill: "none", stroke: kind === "blood" ? C.red : C.gold, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={96} height={96} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
      {kind === "comb" && <><path d="M15 35 H85 V48 H15 Z" {...st} />{[22, 32, 42, 52, 62, 72, 82].map((x) => <path key={x} d={`M${x} 48 V75`} {...st} />)}</>}
      {kind === "razor" && <><path d="M12 62 L58 30 L72 44 L30 72 Z" {...st} /><path d="M66 38 L90 22" {...st} /></>}
      {kind === "tooth" && <path d="M28 20 C40 12 46 22 50 22 C54 22 60 12 72 20 C84 30 78 48 72 58 C68 70 68 86 62 88 C56 90 56 70 50 70 C44 70 44 90 38 88 C32 86 32 70 28 58 C22 48 16 30 28 20 Z" {...st} />}
      {kind === "bone" && <path d="M30 26 C22 14 6 22 14 34 C4 40 14 56 24 46 L54 76 C46 86 62 96 68 86 C80 94 88 78 76 72 L46 42 C56 34 42 18 30 26 Z" {...st} />}
      {kind === "blood" && <path d="M50 12 C50 12 22 48 22 64 C22 80 35 90 50 90 C65 90 78 80 78 64 C78 48 50 12 50 12 Z" {...st} fill="rgba(184,38,44,0.35)" />}
    </svg>
  );
}
function S04() {
  const f = useCurrentFrame();
  const rows = [
    { t: "HAIRCUT", k: "comb", at: -6 },
    { t: "SHAVE", k: "razor", at: -2 },
    { t: "PULL TEETH", k: "tooth", at: w("s04", "pulled") - 3 },
    { t: "SET BONES", k: "bone", at: w("s04", "set") - 3 },
    { t: "LET BLOOD", k: "blood", at: w("s04", "let") - 3 },
  ];
  return (
    <Glass>
      <div style={{ position: "absolute", left: 0, top: 360, width: 1080, textAlign: "center", fontFamily: AL, fontSize: 70, color: C.gold, textShadow: GOLDTEXT, letterSpacing: 4, opacity: clamp01(spr(f, -6, 0.4, 0.8) * 2) }}>BARBER · SURGEON</div>
      <div style={{ position: "absolute", left: 240, top: 455, width: 600, height: 4, background: C.gold, opacity: 0.7 }} />
      {rows.map((r, i) => {
        const s = spr(f, r.at, 0.42, 0.7);
        if (f < r.at - 1) return null;
        const old = i < 2;
        return (
          <div key={i} style={{ position: "absolute", left: 170, top: 500 + i * 150, display: "flex", alignItems: "center", gap: 34, opacity: clamp01(s * 2) * (old && f > rows[2].at ? 0.55 : 1), transform: `translateX(${(1 - s) * -40}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
            <Icon kind={r.k} />
            <span style={{ fontFamily: AL, fontSize: 84, color: r.k === "blood" ? "#FF8A8F" : C.gold, textShadow: GOLDTEXT, whiteSpace: "nowrap", letterSpacing: 2 }}>{r.t}</span>
          </div>
        );
      })}
    </Glass>
  );
}
function S05() {
  return (
    <AbsoluteFill>
      <Pan src="a_bleed.jpg" ar={AR.bleed} fx={0.47} fy={0.47} fy1={0.5} z0={1.7} z1={1.8} len={SEG.s05.dur} />
      <Tag text="ARCHIVE · 'THE BLOODLETTING', 1660" />
      <Plate text="BALANCE THE BODY" sub="what doctors believed" at={w("s05", "balance") - 3} y={1030} />
    </AbsoluteFill>
  );
}
// s06: a forearm grips the staff, veins swell (gold line on glass)
function S06() {
  const f = useCurrentFrame();
  const grip = spr(f, w("s06", "gripped") - 2, 0.35, 0.6);
  const sw = ease(f, w("s06", "swell") - 4, w("s06", "swell") + 10);
  const staff = spr(f, -4, 0.5, 0.8);
  const armIn = spr(f, 0, 0.55, 0.85);
  const vein = { fill: "none", stroke: "#5D82C2", strokeLinecap: "round" as const, strokeWidth: 3 + 9 * sw, opacity: 0.35 + 0.65 * sw };
  return (
    <Glass>
      <div style={{ position: "absolute", left: 590, top: 420, width: 70, height: 780 * staff, borderRadius: 35, background: `linear-gradient(90deg, #5E3B1A 0%, #B27A43 35%, ${C.wood} 60%, #4E3016 100%)`, boxShadow: "0 16px 30px rgba(0,0,0,0.45)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `translateX(${(1 - armIn) * -500}px)` }}>
        <path d="M-20 790 C200 800 420 812 560 820 L560 940 C420 952 200 970 -20 990 Z" fill={C.skin} stroke={C.goldD} strokeWidth={5} />
        <path d="M40 860 C160 850 300 880 430 870 C480 866 520 876 560 872" {...vein} />
        <path d="M80 930 C200 920 320 905 450 912 C500 915 530 900 560 905" {...vein} />
        <path d="M250 873 C300 895 340 905 380 908" {...vein} />
        <g transform={`translate(625 880) scale(${1 - 0.06 * grip}) translate(-625 -880)`}>
          <rect x={548} y={796} width={150} height={170} rx={56} fill={C.skin} stroke={C.goldD} strokeWidth={5} />
          {[0, 1, 2, 3].map((k) => <path key={k} d={`M${600 + 0} ${826 + k * 34} C640 ${822 + k * 34} 680 ${826 + k * 34} 694 ${840 + k * 34}`} fill="none" stroke={C.goldD} strokeWidth={4} strokeLinecap="round" />)}
        </g>
      </svg>
      <Label text="GRIPPED" x={570} y={600} dir={-1} at={w("s06", "gripped") - 2} size={56} />
      <Label text="VEINS SWELL" x={570} y={1140} at={w("s06", "veins") - 2} dir={-1} size={52} />
    </Glass>
  );
}
// s07: a brass basin drops on top (leeches), another slides under (blood)
function S07() {
  const f = useCurrentFrame();
  const top = spr(f, w("s07", "brass") - 4, 0.42, 0.55);
  const bot = spr(f, w("s07", "bottom") - 6, 0.42, 0.6);
  const drip = w("s07", "caught") - 2;
  const dy = clamp01((f - drip) / 14);
  return (
    <Glass>
      <div style={{ position: "absolute", left: 505, top: 480, width: 70, height: 580, borderRadius: 35, background: `linear-gradient(90deg, #5E3B1A 0%, #B27A43 35%, ${C.wood} 60%, #4E3016 100%)`, boxShadow: "0 16px 30px rgba(0,0,0,0.45)" }} />
      <div style={{ position: "absolute", left: 0, top: (1 - top) * -700, width: 1080 }}>
        <Basin x={540} y={480} w={300} up />
        {f >= w("s07", "leeches") - 2 && [0, 1, 2].map((k) => (
          <div key={k} style={{ position: "absolute", left: 470 + k * 50, top: 378 - (k % 2) * 10, width: 34, height: 14, borderRadius: 8, background: "#3A2E25", transform: `rotate(${Math.sin(f * 0.2 + k) * 20}deg)` }} />
        ))}
      </div>
      <div style={{ position: "absolute", left: (1 - bot) * 900, top: 0, width: 1080, opacity: clamp01(bot * 3) }}>
        <Basin x={540} y={1060} w={300} />
      </div>
      {f >= drip && dy < 1 && <div style={{ position: "absolute", left: 532, top: lerp(940, 1080, dy * dy), width: 18, height: 26, borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%", background: C.red }} />}
      <Label text="LEECHES" x={375} y={420} dir={-1} at={w("s07", "leeches") - 2} size={46} />
      <Label text="BLOOD" x={375} y={1120} dir={-1} at={w("s07", "blood") - 2} red size={50} />
    </Glass>
  );
}
function S08() {
  return (
    <AbsoluteFill>
      <Pan src="a_koken.jpg" ar={AR.koken} fx={0.5} fy={0.3} fy1={0.62} z0={1.35} z1={1.25} len={SEG.s08.dur} />
      <Tag text="ARCHIVE · BARBER POLE, PENNSYLVANIA" />
      <Plate text="THE SIGN OUTSIDE" at={w("s08", "sign") - 3} y={1080} />
    </AbsoluteFill>
  );
}
function S09() {
  return (
    <AbsoluteFill>
      <Foot src="mk_12717.mp4" ss={1} pos="40% 50%" z0={1.06} z1={1.12} len={SEG.s09.dur} />
      <Tag text="ILLUSTRATION" />
      <Oval text="BLOOD" at={w("s09", "blood") - 3} y={700} x={540} red />
      <Oval text="BANDAGES" at={w("s09", "bandages") - 3} y={920} x={540} />
    </AbsoluteFill>
  );
}
function S10() {
  return (
    <AbsoluteFill>
      <Pan src="a_holbein.jpg" ar={AR.holbein} fx={0.3} fx1={0.55} fy={0.5} z0={1.0} z1={1.05} len={SEG.s10.dur} />
      <Tag text="ARCHIVE · HOLBEIN, BARBER-SURGEONS" />
      <Oval text="1540" at={w("s10", "1540") - 1} y={620} />
      <Plate text="ONE COMPANY" sub="barbers + surgeons" at={w("s10", "one") - 3} y={1050} />
    </AbsoluteFill>
  );
}
// s11: the turning pole, red = surgery, white = barbering
function S11() {
  const f = useCurrentFrame();
  const pin = spr(f, -4, 0.5, 0.8);
  const row = (at: number, sw: string, t: string, y: number) => {
    if (f < at - 1) return null;
    const s = spr(f, at, 0.4, 0.72);
    return (
      <div style={{ position: "absolute", left: 470, top: y, display: "flex", alignItems: "center", gap: 26, opacity: clamp01(s * 2), transform: `translateX(${(1 - s) * 40}px)`, filter: `blur(${(1 - clamp01(s * 1.4)) * 6}px)` }}>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: sw, border: `4px solid ${C.gold}` }} />
        <span style={{ fontFamily: AL, fontSize: 70, color: C.gold, textShadow: GOLDTEXT, whiteSpace: "nowrap" }}>{t}</span>
      </div>
    );
  };
  return (
    <Glass>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${(1 - pin) * 120}px)`, opacity: clamp01(pin * 2) }}>
        <Pole x={290} y={520} w={150} h={720} f={f} />
      </div>
      {f >= w("s11", "both") - 4 && <div style={{ position: "absolute", left: 470, top: 520, fontFamily: AL, fontSize: 64, color: C.goldL, textShadow: GOLDTEXT, opacity: clamp01(spr(f, w("s11", "both") - 3, 0.4, 0.8) * 2) }}>BOTH CRAFTS</div>}
      {row(w("s11", "red", 2) - 3, C.red, "SURGERY", 700)}
      {row(w("s11", "white", 2) - 3, C.bone, "BARBERING", 880)}
    </Glass>
  );
}
function S12() {
  return (
    <AbsoluteFill>
      <Foot src="mk_22930.mp4" ss={1} pos="55% 50%" z0={1.04} z1={1.1} len={SEG.s12.dur} />
      <Tag text="ILLUSTRATION · SURGEONS TODAY" />
      <Oval text="1745" at={2} y={620} />
      <Plate text="THEIR OWN COMPANY" sub="later the Royal College of Surgeons" at={w("s12", "formed") - 3} y={1060} />
    </AbsoluteFill>
  );
}
function S13() {
  return (
    <AbsoluteFill>
      <Pan src="a_carriage.jpg" ar={AR.carriage} fx={0.1} fy={0.36} z0={1.9} z1={2.0} len={SEG.s13.dur} />
      <Tag text="ARCHIVE · PHOTO BY W. G. SWEKOSKY" />
      <Plate text="BARBERS KEPT IT" at={w("s13", "kept") - 3} y={1080} />
    </AbsoluteFill>
  );
}
function S14() {
  const cut = w("s14", "possibly") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Pan src="a_elio.jpg" ar={AR.elio} fx={0.53} fy={0.4} fy1={0.45} z0={1.3} z1={1.38} len={cut} />
        <Tag text="ARCHIVE · BARBER POLE, FLORIDA" />
        <Oval text="+ BLUE" at={w("s14", "blue") - 3} y={1080} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="mk_46901.mp4" ss={1} pos="40% 50%" z0={1.04} z1={1.1} len={60} />
        <Tag text="ILLUSTRATION" />
        <Plate text="FOR THE FLAG?" at={w("s14", "flag") - cut - 3} y={1060} />
      </Sequence>
    </AbsoluteFill>
  );
}
function S15() {
  return (
    <AbsoluteFill>
      <Foot src="mk_47577.mp4" ss={0.5} pos="55% 50%" z0={1.04} z1={1.1} len={SEG.s15.dur} />
      <Tag text="ILLUSTRATION" />
      <Plate text="HAIRCUT · SHAVE" at={w("s15", "haircut") - 3} y={1060} />
    </AbsoluteFill>
  );
}
function S16() {
  return (
    <AbsoluteFill>
      <Pan src="a_bob.jpg" ar={AR.bob} fx={0.5} fy={0.5} fy1={0.42} z0={1.25} z1={1.35} len={SEG.s16.dur} />
      <Tag text="ARCHIVE · BARBER POLE, SEATTLE" />
      <Plate text="A LEFTOVER" sub="from medieval surgery" at={w("s16", "leftover") - 3} y={1040} />
    </AbsoluteFill>
  );
}
function CommentPill({ at }: { at: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.72);
  return (
    <div style={{ position: "absolute", left: 0, top: 1160, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 32px 4px 22px", background: C.glassD, borderRadius: 14, border: `4px solid ${C.gold}`, transform: `scale(${0.8 + 0.2 * s})`, boxShadow: "0 12px 26px rgba(0,0,0,0.4)" }}>
        <svg width={48} height={44} viewBox="0 0 52 48"><path d="M8 4 H44 A6 6 0 0 1 50 10 V30 A6 6 0 0 1 44 36 H22 L12 45 V36 H8 A6 6 0 0 1 2 30 V10 A6 6 0 0 1 8 4 Z" fill={C.red} /></svg>
        <span style={{ fontFamily: CP, fontSize: 52, color: C.goldL, whiteSpace: "nowrap" }}>COMMENT BELOW</span>
      </div>
    </div>
  );
}
function S17() {
  return (
    <AbsoluteFill>
      <Pan src="a_canton.jpg" ar={AR.canton} fx={0.42} fy={0.46} fy1={0.5} z0={1.5} z1={1.55} len={SEG.s17.dur} />
      <Plate text="YOUR TOOTH?" at={w("s17", "pull") - 3} y={940} />
      <CommentPill at={w("s17", "tell") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14, s15: S15, s16: S16, s17: S17 };
// pole-stripe wipe: the new scene is revealed behind a diagonal band of turning stripes, from bottom-left to top-right
const WIPE = 12;
const edge = (p: number) => lerp(-160, 3160, p);
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, WIPE);
  const c = edge(p);
  // reveal region: x + (1920 - y) < c  (sweeps from the bottom-left corner)
  const clip = p < 1 ? `polygon(0px 1920px, ${c.toFixed(0)}px 1920px, 0px ${(1920 - c).toFixed(0)}px)` : undefined;
  return <AbsoluteFill style={{ clipPath: clip }}><Comp /></AbsoluteFill>;
}
function Wiper() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + WIPE);
  if (!s) return null;
  const c = edge(ease(f - s.from, 0, WIPE));
  // band centred on the line x - y = c - 1920, running from top-left to bottom-right
  const cx = c / 2, cy = 1920 - c / 2;
  return (
    <div style={{ position: "absolute", left: cx - 1700, top: cy - 60, width: 3400, height: 120, transform: "rotate(45deg)", overflow: "hidden", boxShadow: "0 0 30px rgba(0,0,0,0.45)", border: `4px solid ${C.gold}` }}>
      <div style={{ position: "absolute", left: -200 + ((f * 9) % 192), top: 0, width: 3800, height: 120, background: `repeating-linear-gradient(60deg, ${C.red} 0px, ${C.red} 32px, ${C.bone} 32px, ${C.bone} 64px, ${C.navy} 64px, ${C.navy} 96px, ${C.bone} 96px, ${C.bone} 128px)` }} />
    </div>
  );
}

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/snip.wav": 9, "sfx/strop.wav": 14, "sfx/clink.wav": 48, "sfx/spiral.wav": 17, "sfx/chime.wav": 48, "sfx/pop.wav": 9, "sfx/drip.wav": 12 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/spiral.wav", at: () => s.from - 2, db: -20 })),
  { src: "sfx/strop.wav", at: () => at("s02", "surgeon", -4), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s03", "middle", -2), db: -15 },
  { src: "sfx/clink.wav", at: () => at("s04", "pulled", -3), db: -17 },
  { src: "sfx/clink.wav", at: () => at("s04", "set", -3), db: -17 },
  { src: "sfx/drip.wav", at: () => at("s04", "let", -3), db: -13 },
  { src: "sfx/pop.wav", at: () => at("s05", "balance", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s06", "gripped", -2), db: -15 },
  { src: "sfx/clink.wav", at: () => at("s07", "brass", 4), db: -14 },
  { src: "sfx/clink.wav", at: () => at("s07", "bottom", 2), db: -15 },
  { src: "sfx/drip.wav", at: () => at("s07", "caught", 10), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s08", "sign", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "blood", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s09", "bandages", -3), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s10", "1540", -1), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s11", "red", -3, 2), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s11", "white", -3, 2), db: -15 },
  { src: "sfx/chime.wav", at: () => at("s12", undefined, 2), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s13", "kept", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s14", "blue", -3), db: -15 },
  { src: "sfx/snip.wav", at: () => at("s15", "haircut", -2), db: -14 },
  { src: "sfx/strop.wav", at: () => at("s15", "shave", -3), db: -16 },
  { src: "sfx/pop.wav", at: () => at("s16", "leftover", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s17", "pull", -3), db: -14 },
  { src: "sfx/chime.wav", at: () => at("s17", "tell", -2), db: -15 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.glass }}>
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
registerRoot(() => <Composition id="barber" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
