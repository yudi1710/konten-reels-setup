import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Series "WHY IS IT LIKE THAT?" episode 3. Opener (hook title from frame 0, black/cream badge, sting) is copied from #1 unchanged.
// Episode style: highway sign shop. Captions sit on a green guide-sign plate with a white inset border; years on yellow
// warning diamonds; tags on white regulatory plates; cuts use an octagon iris with a red rim; animations are a square
// plate whose corners get snipped into an octagon, a night silhouette test, and a back-of-sign lineup.
const C = { green: "#0E6B3E", greenD: "#0A5531", yellow: "#FFC20E", red: "#C8102E", ink: "#141414", cream: "#FFF6E6", white: "#FFFFFF", alu: "#C9CDD2", grey: "#7E848C" };
const CP = "CP";
const NW = "NW";
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); font-weight: 400; }
@font-face { font-family: "NW"; src: url(${staticFile("fonts/narrow.ttf")}); font-weight: 400; }`;
const EPISODE = 3;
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
// regular octagon points (flat top), circumradius r
function octPts(r: number, cx = 0, cy = 0) {
  return Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + (k * Math.PI) / 4; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
}
const octPath = (r: number, cx = 0, cy = 0) => "M" + octPts(r, cx, cy).map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z";

function Foot({ src, ss = 0, pos = "50% 50%", z0 = 1.03, z1 = 1.1, len = 200, filter = "", rate = 1, ty = 0 }: { src: string; ss?: number; pos?: string; z0?: number; z1?: number; len?: number; filter?: string; rate?: number; ty?: number }) {
  const f = useCurrentFrame();
  const z = lerp(z0, z1, clamp01(f / len));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#5A5F66" }}>
      <Video src={staticFile(src)} muted playbackRate={rate} startFrom={Math.round(ss * FPS)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", objectPosition: pos, transform: `translateY(${ty}px) scale(${z})`, filter: `${filter} contrast(0.94) brightness(1.06)` }} />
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
// white regulatory plate tag
function Tag({ text }: { text: string }) {
  return (
    <div style={{ position: "absolute", left: 60, top: 300, padding: 5, background: C.white, borderRadius: 6, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}>
      <div style={{ padding: "4px 14px 0", border: `3px solid ${C.ink}`, borderRadius: 4 }}>
        <span style={{ fontFamily: NW, fontSize: 32, letterSpacing: 1, color: C.ink, whiteSpace: "nowrap" }}>{text}</span>
      </div>
    </div>
  );
}
// green guide-sign plate
function Plate({ text, sub, at, y = 1080, color = C.green }: { text: string; sub?: string; at: number; y?: number; color?: string }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.42, 0.68);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center", opacity: clamp01(s * 2) }}>
      <div style={{ padding: 7, background: color, borderRadius: 18, boxShadow: "0 14px 30px rgba(0,0,0,0.45)", transform: `translateY(${(1 - s) * -40}px) rotate(${(1 - s) * 5}deg)`, transformOrigin: "50% 0%" }}>
        <div style={{ border: `5px solid ${C.white}`, borderRadius: 12, padding: "10px 30px 4px", textAlign: "center" }}>
          <div style={{ fontFamily: NW, fontSize: 70, color: C.white, whiteSpace: "nowrap", lineHeight: 1 }}>{text}</div>
          {sub && <div style={{ fontFamily: NW, fontSize: 34, color: C.white, opacity: 0.92, letterSpacing: 2, whiteSpace: "nowrap", marginTop: 6 }}>{sub}</div>}
        </div>
      </div>
    </div>
  );
}
// yellow warning diamond for years
function Diamond({ text, sub, at, x = 540, y = 760, size = 300 }: { text: string; sub?: string; at: number; x?: number; y?: number; size?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.6);
  const d = size / Math.SQRT2;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -30}deg)`, opacity: clamp01(s * 2) }}>
      <div style={{ position: "absolute", left: (size - d) / 2, top: (size - d) / 2, width: d, height: d, background: C.yellow, borderRadius: 14, transform: "rotate(45deg)", boxShadow: "0 14px 30px rgba(0,0,0,0.45)" }}>
        <div style={{ position: "absolute", left: 9, top: 9, right: 9, bottom: 9, border: `6px solid ${C.ink}`, borderRadius: 9 }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: size, height: size, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: NW, fontSize: size * 0.24, lineHeight: 1, color: C.ink, whiteSpace: "nowrap", marginTop: 8 }}>{text}</div>
        {sub && <div style={{ fontFamily: NW, fontSize: size * 0.1, letterSpacing: 1, color: C.ink, whiteSpace: "nowrap", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}
// octagon sign graphic
function OctSign({ r, fill = C.red, rim = C.white, text = "STOP", textColor = C.white, edges = 0, letters = 1, shadow = true }: { r: number; fill?: string; rim?: string; text?: string; textColor?: string; edges?: number; letters?: number; shadow?: boolean }) {
  const S = r * 2 + 20;
  const pts = octPts(r, S / 2, S / 2);
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} style={{ overflow: "visible", filter: shadow ? "drop-shadow(0 14px 22px rgba(0,0,0,0.45))" : undefined }}>
      <path d={octPath(r, S / 2, S / 2)} fill={rim} />
      <path d={octPath(r * 0.9, S / 2, S / 2)} fill={fill} />
      {letters > 0 && <text x={S / 2} y={S / 2 + r * 0.24} textAnchor="middle" fontFamily={NW} fontSize={r * 0.68} fill={textColor} opacity={letters}>{text}</text>}
      {Array.from({ length: 8 }, (_, k) => {
        const on = clamp01(edges - k);
        if (on <= 0) return null;
        const [a, b] = [pts[(k + 5) % 8], pts[(k + 6) % 8]];
        return <line key={k} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], on)} y2={lerp(a[1], b[1], on)} stroke={C.yellow} strokeWidth={16} strokeLinecap="round" />;
      })}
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
      <div style={{ fontFamily: CP, fontSize: 96, lineHeight: 1.05, color: C.white, textShadow: "0 6px 0 rgba(0,0,0,0.55), 0 0 30px rgba(0,0,0,0.5)" }}>WHY ARE STOP SIGNS</div>
      <div style={{ display: "inline-block", marginTop: 14, padding: "6px 34px 0", background: C.ink, fontFamily: CP, fontSize: 124, lineHeight: 1.05, color: C.yellow, transform: `rotate(-2deg) scale(${1 + 0.03 * Math.sin(f * 0.3)})` }}>OCTAGONS?</div>
    </div>
  );
}

// ---------- captions: green guide sign ----------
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
      <div data-raea-role="caption" style={{ padding: 7, background: C.green, borderRadius: 18, boxShadow: "0 12px 26px rgba(0,0,0,0.45)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 18}px)` }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", maxWidth: 880, padding: "6px 14px 0", border: `5px solid ${C.white}`, borderRadius: 12 }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <div key={j} style={{ padding: "0 10px", margin: "2px 2px", borderRadius: 8, background: now ? C.white : "transparent" }}>
                <span style={{ fontFamily: NW, fontSize: 84, lineHeight: 1.08, color: now ? C.green : C.white }}>{x.text.toUpperCase().replace(/[,.]$/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------- scenes ----------
// hook / loop shot: stop beacon, sign pushed below the hook title
function Beacon({ rate = 1, len }: { rate?: number; len: number }) {
  return <Foot src="beacon.mp4" ss={0} rate={rate} pos="88% 50%" z0={1.4} z1={1.32} len={len} ty={360} />;
}
function S01() {
  return <AbsoluteFill><Beacon len={SEG.s01.dur} /></AbsoluteFill>;
}
// s02: 1930s street; the first sign was a white square
function S02() {
  const f = useCurrentFrame();
  const sq = w("s02", "square") - 3;
  const s = spr(f, sq, 0.5, 0.55);
  const wh = w("s02", "white") - 2;
  return (
    <AbsoluteFill>
      <Foot src="a_street.mp4" ss={0.2} pos="40% 50%" z0={1.06} z1={1.14} len={SEG.s02.dur} />
      <Tag text="ARCHIVE · 1936 FILM" />
      <Diamond text="1915" sub="MICHIGAN" at={w("s02", "1915") - 4} x={800} y={520} size={280} />
      {f >= sq - 1 && (
        <div style={{ position: "absolute", left: 470 - 190, top: 640, width: 380, height: 380, transform: `translateY(${(1 - s) * -900}px) rotate(${(1 - s) * 14}deg)`, background: C.white, borderRadius: 12, boxShadow: "0 18px 34px rgba(0,0,0,0.5)" }}>
          <div style={{ position: "absolute", left: 16, top: 16, right: 16, bottom: 16, border: `8px solid ${C.ink}`, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: NW, fontSize: 150, color: C.ink, marginTop: 14 }}>STOP</span>
          </div>
        </div>
      )}
      {f >= wh && <Plate text="WHITE · BLACK LETTERS" sub="24 × 24 INCHES" at={wh} y={1090} />}
    </AbsoluteFill>
  );
}
// s03: sign shop — corners snipped off the square, eight edges light up
function S03() {
  const f = useCurrentFrame();
  const cut0 = w("s03", "picked") - 2;
  const eight = w("s03", "eight") - 2;
  const R = 300, cx = 540, cy = 930;
  const side = 2 * R * Math.cos(Math.PI / 8); // square that circumscribes the octagon
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const cutAt = (k: number) => cut0 + k * 7;
  const allCut = f >= cutAt(3) + 4;
  const edges = (f - eight) / 2.2;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(160deg, #D7DADE 0%, #AEB3B9 100%)" }}>
      {Array.from({ length: 48 }, (_, i) => <div key={i} style={{ position: "absolute", left: 0, top: i * 40, width: 1080, height: 2, background: "rgba(255,255,255,0.18)" }} />)}
      <Diamond text="1922" sub="HIGHWAY OFFICIALS" at={w("s03", "1922") - 4} x={240} y={500} size={270} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <clipPath id="oct"><path d={octPath(R, cx, cy)} /></clipPath>
        </defs>
        {/* the sign body: octagon + corners still attached */}
        <g filter="drop-shadow(0 16px 20px rgba(0,0,0,0.35))">
          <path d={octPath(R, cx, cy)} fill={C.white} />
          {corners.map(([sx, sy], k) => {
            const t = (f - cutAt(k)) / FPS;
            if (t > 1.2) return null;
            const fall = t > 0 ? t : 0;
            const ox = cx + (sx * side) / 2, oy = cy + (sy * side) / 2;
            const e = side / 2 - R * Math.sin(Math.PI / 8); // leg of the snipped triangle
            const tri = `M${ox} ${oy} L${ox - sx * e} ${oy} L${ox} ${oy - sy * e} Z`;
            return <path key={k} d={tri} fill={C.white} stroke={fall > 0 ? C.grey : "none"} strokeWidth={3} transform={`translate(${sx * fall * 260} ${fall * fall * 1500}) rotate(${fall * 200 * sx} ${ox} ${oy})`} opacity={1 - clamp01((fall - 0.8) * 3)} />;
          })}
        </g>
        <path d={octPath(R * 0.9, cx, cy)} fill="none" stroke={C.ink} strokeWidth={14} />
        <text x={cx} y={cy + 80} textAnchor="middle" fontFamily={NW} fontSize={230} fill={C.ink}>STOP</text>
        {/* cut lines preview */}
        {corners.map(([sx, sy], k) => {
          const a = cutAt(k) - 6;
          if (f < a || f > cutAt(k)) return null;
          const p = clamp01((f - a) / 6);
          const e = side / 2 - R * Math.sin(Math.PI / 8);
          const ox = cx + (sx * side) / 2, oy = cy + (sy * side) / 2;
          return <line key={k} x1={ox - sx * e} y1={oy} x2={lerp(ox - sx * e, ox, p)} y2={lerp(oy, oy - sy * e, p)} stroke={C.red} strokeWidth={6} strokeDasharray="18 10" />;
        })}
        {/* eight edges */}
        {allCut && f >= eight && octPts(R, cx, cy).map((a, k, P) => {
          const on = clamp01(edges - k);
          if (on <= 0) return null;
          const b = P[(k + 1) % 8];
          return <line key={k} x1={a[0]} y1={a[1]} x2={lerp(a[0], b[0], on)} y2={lerp(a[1], b[1], on)} stroke={C.yellow} strokeWidth={18} strokeLinecap="round" />;
        })}
      </svg>
      {f >= eight && <div style={{ position: "absolute", left: 560, top: 420, width: 460, textAlign: "center", fontFamily: NW, fontSize: 96, color: C.ink, letterSpacing: 3, opacity: clamp01((f - eight) / 6) }}>{Math.min(8, Math.max(1, Math.ceil(edges)))} SIDES</div>}
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
// s04: 1930s driver, then the shape speaks without letters
function S04() {
  const f = useCurrentFrame();
  const sh = w("s04", "so") - 3;
  const fade = ease(f, w("s04", "say") - 4, w("s04", "say") + 10);
  const s = spr(f, sh, 0.5, 0.7);
  return (
    <AbsoluteFill>
      <Foot src="a_driver.mp4" ss={0} pos="45% 50%" z0={1.04} z1={1.1} len={SEG.s04.dur} filter="brightness(1.3)" />
      <Tag text="ARCHIVE · 1936 FILM" />
      {f < sh && <Plate text="TROUBLE READING" sub="MANY DRIVERS, 1920s" at={w("s04", "trouble") - 2} y={1020} />}
      {f >= sh - 1 && (
        <div style={{ position: "absolute", left: 540 - 270, top: 520, transform: `scale(${0.5 + 0.5 * s})`, opacity: clamp01(s * 2) }}>
          <OctSign r={260} fill={C.white} rim={C.ink} textColor={C.ink} letters={1 - fade} />
        </div>
      )}
      {f >= sh && fade > 0.6 && <Plate text="THE SHAPE SAYS STOP" at={w("s04", "say") + 6} y={1110} />}
    </AbsoluteFill>
  );
}
// s05: night drive; then only the octagon silhouette stays readable
function S05() {
  const f = useCurrentFrame();
  const an = w("s05", "an") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={an} layout="none">
        <Foot src="a_night.mp4" ss={0.4} pos="55% 50%" z0={1.04} z1={1.1} len={an} filter="brightness(1.5) contrast(0.85)" />
        <Tag text="ARCHIVE · 1936 FILM" />
        <Plate text="NO REFLECTIVE PAINT" sub="NOT YET" at={w("s05", "reflect") - 2} y={1040} />
      </Sequence>
      <Sequence from={an} layout="none">
        <NightTest />
      </Sequence>
    </AbsoluteFill>
  );
}
function NightTest() {
  const f = useCurrentFrame();
  const sweep = ease(f, 4, 40);
  const bx = lerp(-200, 1280, sweep);
  const shapes: [string, number][] = [["circle", 240], ["diamond", 540], ["oct", 840]];
  const lit = f >= w("s05", "spot") - (w("s05", "an") - 3) - 2;
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #2A3546 0%, #1F2836 100%)" }}>
      <div style={{ position: "absolute", left: bx - 330, top: 380, width: 660, height: 900, background: "radial-gradient(ellipse at 50% 50%, rgba(255,240,200,0.32) 0%, rgba(255,240,200,0) 70%)" }} />
      {shapes.map(([k, x], i) => {
        const near = clamp01(1 - Math.abs(bx - x) / 360);
        const isOct = k === "oct";
        const col = isOct && lit ? C.white : `rgba(${lerp(80, 175, near)},${lerp(92, 180, near)},${lerp(110, 190, near)},1)`;
        const y = 820;
        return (
          <div key={i} style={{ position: "absolute", left: x - 120, top: y - 120, width: 240, height: 240 }}>
            <svg width={240} height={240} style={{ overflow: "visible" }}>
              {k === "circle" && <circle cx={120} cy={120} r={110} fill={col} />}
              {k === "diamond" && <rect x={42} y={42} width={156} height={156} fill={col} transform="rotate(45 120 120)" />}
              {isOct && <path d={octPath(118, 120, 120)} fill={col} stroke={lit ? C.yellow : "none"} strokeWidth={10} />}
            </svg>
            <div style={{ position: "absolute", left: 120 - 4, top: 240, width: 8, height: 260, background: col }} />
          </div>
        );
      })}
      {lit && <Plate text="EASY TO SPOT IN THE DARK" at={w("s05", "spot") - (w("s05", "an") - 3)} y={1180} />}
      <Tag text="ILLUSTRATION" />
    </AbsoluteFill>
  );
}
// s06: the back of a real stop sign, then a lineup of sign backs
const BACK_AR = 1440 / 1920;
function S06() {
  const f = useCurrentFrame();
  const no = w("s06", "no") - 3;
  const so = w("s06", "so") - 3;
  const shapes = ["circle", "tri", "rect", "diamond", "oct"];
  return (
    <AbsoluteFill>
      <Pan src="back.jpg" ar={BACK_AR} fx={0.5} fy={0.38} fy1={0.42} z0={1.02} z1={1.1} len={SEG.s06.dur} filter="brightness(1.04)" />
      <Tag text="PHOTO · BACK OF A STOP SIGN" />
      {f >= no && f < so + 40 && (
        <div style={{ position: "absolute", left: 60, top: 1010, width: 960, height: 250, padding: 0 }}>
          {shapes.map((k, i) => {
            const s = spr(f, no + i * 3, 0.4, 0.65);
            const isOct = k === "oct";
            const hi = isOct && f >= no + 18;
            const col = hi ? C.white : "#B4BAC2";
            return (
              <div key={i} style={{ position: "absolute", left: 20 + i * 188, top: 20, width: 168, height: 168, transform: `translateY(${(1 - s) * 260}px) scale(${hi ? 1.12 : 1})`, opacity: clamp01(s * 2) }}>
                <div style={{ position: "absolute", left: -8, top: -8, width: 184, height: 184, borderRadius: 20, background: "rgba(20,24,30,0.8)" }} />
                <svg width={168} height={168}>
                  {k === "circle" && <circle cx={84} cy={84} r={66} fill={col} />}
                  {k === "tri" && <path d="M18 30 L150 30 L84 144 Z" fill={col} />}
                  {k === "rect" && <rect x={30} y={22} width={108} height={124} fill={col} />}
                  {k === "diamond" && <rect x={38} y={38} width={92} height={92} fill={col} transform="rotate(45 84 84)" />}
                  {isOct && <path d={octPath(72, 84, 84)} fill={col} stroke={hi ? C.red : "none"} strokeWidth={8} />}
                </svg>
              </div>
            );
          })}
        </div>
      )}
      {f >= so && <Plate text="THE OTHER ROAD STOPS" at={so + 4} y={860} />}
    </AbsoluteFill>
  );
}
// s07: a 1954 stop sign on film; the yellow years; red paint that faded
function S07() {
  const f = useCurrentFrame();
  const cut = 62;
  const red = w("s07", "red") - 3;
  const fadeP = ease(f, w("s07", "faded") - 2, w("s07", "faded") + 22);
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="a_sign.mp4" ss={0} rate={0.85} pos="62% 50%" z0={1.1} z1={1.18} len={cut} />
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="a_signcar.mp4" ss={0.9} rate={0.8} pos="55% 50%" z0={1.04} z1={1.1} len={80} />
      </Sequence>
      <Tag text="ARCHIVE · PHOENIX, 1954" />
      {f < red && <Diamond text="1924–54" sub="YELLOW + BLACK" at={w("s07", "thirty") - 3} x={540} y={720} size={340} />}
      {f >= red - 1 && (
        <div style={{ position: "absolute", left: 540 - 145, top: 560, transform: `scale(${0.6 + 0.4 * spr(f, red, 0.4, 0.6)})` }}>
          <OctSign r={135} fill={`rgb(${Math.round(lerp(200, 236, fadeP))},${Math.round(lerp(16, 170, fadeP))},${Math.round(lerp(46, 172, fadeP))})`} />
        </div>
      )}
      {fadeP > 0.5 && <Plate text="RED PAINT FADED" at={w("s07", "faded") + 10} y={1000} color={C.greenD} />}
    </AbsoluteFill>
  );
}
// s08: 1954 — red, like the traffic light (light turns red at ~7.5 s in the clip)
function S08() {
  const f = useCurrentFrame();
  const red = w("s08", "red") - 2;
  const tl = w("s08", "traffic") - 2;
  const ring = spr(f, tl, 0.4, 0.6);
  return (
    <AbsoluteFill>
      <Foot src="mk_4272.mp4" ss={5.2} pos="57% 50%" z0={1.28} z1={1.36} len={SEG.s08.dur} />
      <Tag text="ILLUSTRATION · NEW YORK" />
      <Diamond text="1954" sub="RED + WHITE" at={w("s08", "1954") - 2} x={260} y={640} size={300} />
      {f >= red - 1 && (
        <div style={{ position: "absolute", left: 640, top: 470, transform: `scale(${0.4 + 0.6 * spr(f, red, 0.42, 0.55)})` }}>
          <OctSign r={150} />
        </div>
      )}
      {f >= tl && <div style={{ position: "absolute", left: 545 - 110, top: 1010 - 110, width: 220, height: 220, borderRadius: 110, border: `10px solid ${C.yellow}`, transform: `scale(${0.5 + 0.5 * ring})`, opacity: clamp01(ring * 2), boxShadow: "0 0 30px rgba(0,0,0,0.5)" }} />}
    </AbsoluteFill>
  );
}
// s09: everyone at the crossing; even kids who can't read yet
function S09() {
  const f = useCurrentFrame();
  const cut = w("s09", "even") - 3;
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={cut} layout="none">
        <Foot src="mk_1755.mp4" ss={2} pos="50% 50%" z0={1.04} z1={1.12} len={cut} />
        <Tag text="ILLUSTRATION" />
        <div style={{ position: "absolute", left: 540 - 140, top: 520, transform: `scale(${0.5 + 0.5 * spr(f, w("s09", "eight") - 3, 0.42, 0.6)})` }}>
          <OctSign r={130} edges={(f - w("s09", "eight") + 2) / 1.5} />
        </div>
      </Sequence>
      <Sequence from={cut} layout="none">
        <Foot src="a_kids.mp4" ss={0.5} pos="70% 50%" z0={1.06} z1={1.12} len={100} />
        <Tag text="ARCHIVE · PHOENIX, 1954" />
      </Sequence>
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
  const f = useCurrentFrame();
  const y = w("s10", "yellow") - 3;
  const sy = spr(f, y, 0.42, 0.6), sr = spr(f, y + 6, 0.42, 0.6);
  return (
    <AbsoluteFill>
      <Beacon rate={0.7} len={SEG.s10.dur} />
      {f >= y - 1 && (
        <div style={{ position: "absolute", left: 0, top: 560, width: 1080, display: "flex", justifyContent: "center", gap: 50 }}>
          <div style={{ transform: `scale(${0.4 + 0.6 * sy})`, opacity: clamp01(sy * 2) }}><OctSign r={120} fill={C.yellow} rim={C.ink} textColor={C.ink} /></div>
          <div style={{ alignSelf: "center", fontFamily: NW, fontSize: 90, color: C.white, textShadow: "0 4px 10px rgba(0,0,0,0.6)", opacity: clamp01(sr * 2) }}>→</div>
          <div style={{ transform: `scale(${0.4 + 0.6 * sr})`, opacity: clamp01(sr * 2) }}><OctSign r={120} /></div>
        </div>
      )}
      <CommentPill at={w("s10", "tell") - 2} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => JSX.Element> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10 };
// octagon iris: each new scene opens through a growing octagon with a red/white rim
const IRIS = 9;
function Scene({ id, idx }: { id: string; idx: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const p = idx === 0 ? 1 : ease(f, 0, IRIS);
  const r = lerp(30, 1260, p);
  const clip = p < 1 ? `polygon(${octPts(r, 540, 960).map(([x, y]) => `${x.toFixed(0)}px ${y.toFixed(0)}px`).join(", ")})` : undefined;
  return (
    <AbsoluteFill style={{ clipPath: clip }}>
      <Comp />
    </AbsoluteFill>
  );
}
function IrisRim() {
  const f = useCurrentFrame();
  const s = SEGS.find((x, i) => i > 0 && f >= x.from && f < x.from + IRIS);
  if (!s) return null;
  const p = ease(f - s.from, 0, IRIS);
  const r = lerp(30, 1260, p);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d={octPath(r + 14, 540, 960)} fill="none" stroke={C.white} strokeWidth={10} />
      <path d={octPath(r + 4, 540, 960)} fill="none" stroke={C.red} strokeWidth={22} />
    </svg>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/sting.wav": 42, "sfx/ticker.wav": 15, "sfx/clang.wav": 36, "sfx/snip.wav": 8, "sfx/whoosh.wav": 15, "sfx/ding.wav": 36, "sfx/pop.wav": 9, "sfx/beam.wav": 42, "sfx/thunk.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/sting.wav", at: () => 0, db: -10 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/ticker.wav", at: () => s.from - 1, db: -19 })),
  { src: "sfx/pop.wav", at: () => at("s02", "1915", -4), db: -15 },
  { src: "sfx/clang.wav", at: () => at("s02", "square", 4), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s03", "1922", -4), db: -15 },
  ...[0, 1, 2, 3].map((k) => ({ src: "sfx/snip.wav", at: () => at("s03", "picked", -2 + k * 7), db: -13 })),
  { src: "sfx/ding.wav", at: () => at("s03", "eight", -2), db: -16 },
  { src: "sfx/thunk.wav", at: () => at("s04", "so", -3), db: -15 },
  { src: "sfx/beam.wav", at: () => at("s05", "an", 1), db: -15 },
  { src: "sfx/ding.wav", at: () => at("s05", "spot", -2), db: -17 },
  ...[0, 1, 2, 3, 4].map((k) => ({ src: "sfx/pop.wav", at: () => at("s06", "no", -3 + k * 3), db: -18 })),
  { src: "sfx/thunk.wav", at: () => at("s06", "so", 1), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s07", "thirty", -3), db: -15 },
  { src: "sfx/whoosh.wav", at: () => at("s07", "faded", -2), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s08", "1954", -2), db: -15 },
  { src: "sfx/clang.wav", at: () => at("s08", "red", -2), db: -15 },
  { src: "sfx/ding.wav", at: () => at("s08", "traffic", -2), db: -17 },
  { src: "sfx/pop.wav", at: () => at("s09", "eight", -3), db: -15 },
  { src: "sfx/pop.wav", at: () => at("s10", "yellow", -3), db: -14 },
  { src: "sfx/pop.wav", at: () => at("s10", "yellow", 3), db: -14 },
  { src: "sfx/ding.wav", at: () => at("s10", "tell", -2), db: -15 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#5A5F66" }}>
      <style>{FONTCSS}</style>
      {SEGS.map((s, i) => <Sequence key={s.id} from={s.from} durationInFrames={s.dur + (i < SEGS.length - 1 ? IRIS : 0)} name={s.id}><Scene id={s.id} idx={i} /></Sequence>)}
      <IrisRim />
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
registerRoot(() => <Composition id="stopsign" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
