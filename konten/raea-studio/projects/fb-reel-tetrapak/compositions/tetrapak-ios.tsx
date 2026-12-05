import { AbsoluteFill, Audio, Composition, Mix, Sequence, Video, interpolate, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya iOS: latar abu terang, kartu bulat bayangan lembut, gerak pegas halus, masuk dengan blur ke tajam.
const C = { bg0: "#F5F5F7", bg1: "#E8E8ED", ink: "#1D1D1F", sub: "#6E6E73", blue: "#007AFF", teal: "#30B0C7", orange: "#FF9F0A", red: "#FF453A", card: "#FFFFFF", line: "rgba(0,0,0,0.06)" };
const F = "Segoe UI Variable Display";
const FPS = 30;
const OVER = 9; // frame tumpang tindih antar adegan (crossfade)
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** pegas teredam ala iOS (response detik, damping 0..1). 0 sebelum `at`, menuju 1. */
function spr(f: number, at: number, response = 0.55, damping = 0.86): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
/** gaya masuk: fade + naik + skala kecil + blur ke tajam */
function enter(f: number, at: number, opt: { y?: number; scale?: number; blur?: number; resp?: number } = {}) {
  const s = spr(f, at, opt.resp ?? 0.55);
  const y = opt.y ?? 36, sc = opt.scale ?? 0.94, bl = opt.blur ?? 14;
  return {
    opacity: clamp01(s * 1.6),
    transform: `translateY(${(1 - s) * y}px) scale(${sc + (1 - sc) * s})`,
    filter: s < 0.995 ? `blur(${Math.max(0, (1 - s) * bl).toFixed(2)}px)` : undefined,
  } as const;
}
/** nilai halus antara dua frame (in-out) */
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
  for (const x of s.words) if (norm(x.text).startsWith(norm(prefix)) && ++n === occ) return x.from - s.from;
  throw new Error(`kata "${prefix}" tidak ada di ${id}`);
}

// ---------- latar: gradasi abu + dua bola warna lembut yang bergeser pelan ----------
function Backdrop() {
  const f = useCurrentFrame();
  const a = f / 240;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bg0} 0%, ${C.bg1} 100%)` }}>
      <div style={{ position: "absolute", left: 540 + Math.cos(a) * 260 - 450, top: 380 + Math.sin(a * 1.3) * 160 - 450, width: 900, height: 900, borderRadius: 450, background: "rgba(0,122,255,0.10)", filter: "blur(120px)" }} />
      <div style={{ position: "absolute", left: 540 + Math.cos(a + 2.4) * 280 - 420, top: 1250 + Math.sin(a * 0.9 + 1) * 180 - 420, width: 840, height: 840, borderRadius: 420, background: "rgba(48,176,199,0.12)", filter: "blur(120px)" }} />
    </AbsoluteFill>
  );
}

// ---------- pembungkus adegan: keluar halus (crossfade + blur) ----------
function Scene({ dur, children }: { dur: number; children: any }) {
  const f = useCurrentFrame();
  const out = ease(f, dur - 1, dur + OVER - 1);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 - 0.04 * out}) translateY(${-30 * out}px)`, filter: out > 0.01 ? `blur(${(out * 12).toFixed(2)}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
}

// ---------- chip / kapsul ----------
function Chip({ text, at, dot = C.blue, x, y, align = "left", size = 46 }: { text: string; at: number; dot?: string; x: number; y: number; align?: "left" | "right" | "center"; size?: number }) {
  const f = useCurrentFrame();
  const st = enter(f, at, { y: 18, scale: 0.9, blur: 10, resp: 0.5 });
  const pos: any = align === "right" ? { right: 1080 - x } : align === "center" ? { left: 0, width: 1080, display: "flex", justifyContent: "center" } : { left: x };
  return (
    <div style={{ position: "absolute", top: y, ...pos }}>
      <div style={{ ...st, display: "flex", alignItems: "center", gap: 16, background: "rgba(255,255,255,0.92)", borderRadius: 999, padding: `${size * 0.32}px ${size * 0.62}px`, boxShadow: "0 14px 34px rgba(0,0,0,0.10), 0 1px 0 rgba(255,255,255,0.8) inset" }}>
        <div style={{ width: size * 0.36, height: size * 0.36, borderRadius: 99, background: dot }} />
        <span style={{ fontFamily: F, fontWeight: 600, fontSize: size, color: C.ink, letterSpacing: -0.5 }}>{text}</span>
      </div>
    </div>
  );
}

// ---------- kartu footage ----------
interface Shot { src: string; ss?: number; pos?: string; tag?: string; from?: number; to?: number }
function Card({ shot, dur, first }: { shot: Shot; dur: number; first: boolean }) {
  const f = useCurrentFrame();
  const a = shot.from ?? 0, b = shot.to ?? dur;
  if (f < a - 1 || f > b + 14) return null;
  const s = first ? spr(f, a, 0.6) : spr(f, a, 0.55);
  const leave = b < dur ? spr(f, b, 0.5) : 0; // didorong ke belakang oleh kartu berikutnya
  const inY = (1 - s) * (first ? 140 : 220), inSc = 0.92 + 0.08 * s;
  const sc = inSc * (1 - 0.08 * leave), y = inY - 70 * leave;
  const op = clamp01(s * 1.5) * (1 - leave);
  const blur = Math.max((1 - s) * 16, leave * 14);
  const z = interpolate(f - a, [0, b - a + 14], [1.1, 1.0], cl);
  return (
    <div style={{ position: "absolute", left: 60, top: 250, width: 960, height: 1030, borderRadius: 56, overflow: "hidden", opacity: op,
      transform: `translateY(${y}px) scale(${sc})`, filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
      boxShadow: "0 40px 90px rgba(0,0,0,0.18), 0 8px 20px rgba(0,0,0,0.08)", background: "#ddd" }}>
      <Video src={staticFile(shot.src)} muted startFrom={Math.round((shot.ss ?? 1) * FPS)}
        style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${z})` }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0) 22%)" }} />
      {shot.tag && (
        <div style={{ position: "absolute", top: 34, left: 34, background: "rgba(0,0,0,0.42)", color: "#fff", fontFamily: F, fontWeight: 600, fontSize: 30, letterSpacing: 1.5, padding: "10px 22px", borderRadius: 999 }}>{shot.tag}</div>
      )}
    </div>
  );
}
function Footage({ id }: { id: string }) {
  const dur = SEG[id].dur;
  return <AbsoluteFill>{shotsFor(id).map((s, i) => <Card key={i} shot={s} dur={dur} first={i === 0} />)}</AbsoluteFill>;
}

// ---------- caption kapsul ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1];
    const prev = g?.[g.length - 1];
    if (!g || g.length >= 4 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min(ALL[n + 1]?.[0].from - 2 ?? 1e9, g[g.length - 1].to + 14));
  if (i < 0) return null;
  const g = ALL[i];
  const st = enter(f, g[0].from - 2, { y: 14, scale: 0.97, blur: 8, resp: 0.4 });
  return (
    <div style={{ position: "absolute", top: 1345, left: 0, width: 1080, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ ...st, background: "rgba(255,255,255,0.9)", borderRadius: 40, padding: "20px 38px 24px", maxWidth: 940, textAlign: "center",
        boxShadow: "0 18px 44px rgba(0,0,0,0.12)" }}>
        <span style={{ fontFamily: F, fontWeight: 700, fontSize: 70, lineHeight: 1.12, letterSpacing: -1 }}>
          {g.map((x, j) => {
            const on = clamp01((f - x.from + 2) / 4);
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return <span key={j} style={{ color: now ? C.blue : `rgba(29,29,31,${0.28 + 0.72 * on})` }}>{x.text.replace(/[,.]$/, "")}{j < g.length - 1 ? " " : ""}</span>;
          })}
        </span>
      </div>
    </div>
  );
}

// ---------- 3D sederhana, tanpa garis hitam ----------
type V3 = [number, number, number];
function proj(p: V3, yaw: number, pitch: number, s: number, cx: number, cy: number): [number, number, number] {
  const [x0, y0, z0] = p;
  const x1 = x0 * Math.cos(yaw) + z0 * Math.sin(yaw), z1 = -x0 * Math.sin(yaw) + z0 * Math.cos(yaw);
  const y2 = y0 * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y0 * Math.sin(pitch) + z1 * Math.cos(pitch);
  const k = 7 / (7 + z2);
  return [cx + x1 * s * k, cy - y2 * s * k, z2];
}
function shade(base: string, n: number) {
  const m = base.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const k = 0.8 + 0.22 * n;
  return `rgb(${m.map((v) => Math.round(Math.min(255, v * k))).join(",")})`;
}
type MP = (x: number, y: number) => [number, number];
interface Face { pts: V3[]; color: string; front?: boolean }
function Solid({ faces, yaw, pitch, s, cx, cy, front }: { faces: Face[]; yaw: number; pitch: number; s: number; cx: number; cy: number; front?: (mp: MP) => any }) {
  const L: V3 = [-0.4, 0.6, -0.7];
  const drawn = faces.map((fc) => {
    const P = fc.pts.map((p) => proj(p, yaw, pitch, s, cx, cy));
    const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1];
    const r = (p: V3) => { const [x0, y0, z0] = p; return [x0 * Math.cos(yaw) + z0 * Math.sin(yaw), y0, -x0 * Math.sin(yaw) + z0 * Math.cos(yaw)] as V3; };
    const A = r(fc.pts[0]), B = r(fc.pts[1]), Cc = r(fc.pts[2]);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    const lit = Math.abs((nx * L[0] + ny * L[1] + nz * L[2]) / (Math.hypot(nx, ny, nz) || 1) / Math.hypot(...L));
    return { P, visible: ax * by - ay * bx > 0, lit, depth: P.reduce((q, p) => q + p[2], 0) / P.length, fc };
  }).filter((d) => d.visible).sort((a, b) => b.depth - a.depth);
  return (
    <>
      {drawn.map((d, i) => {
        const Q = d.P;
        const mp: MP = (x, y) => { const uu = x / 100, vv = y / 100;
          return [(1 - uu) * (1 - vv) * Q[0][0] + uu * (1 - vv) * Q[1][0] + uu * vv * Q[2][0] + (1 - uu) * vv * Q[3][0], (1 - uu) * (1 - vv) * Q[0][1] + uu * (1 - vv) * Q[1][1] + uu * vv * Q[2][1] + (1 - uu) * vv * Q[3][1]]; };
        return (
          <g key={i}>
            <polygon points={Q.map((p) => `${p[0]},${p[1]}`).join(" ")} fill={shade(d.fc.color, d.lit)} stroke="rgba(0,0,0,0.06)" strokeWidth={2} strokeLinejoin="round" />
            {d.fc.front && front && front(mp)}
          </g>
        );
      })}
    </>
  );
}
function brick(wd = 1, h = 1.55, dp = 0.62): Face[] {
  const x = wd / 2, y = h / 2, z = dp / 2;
  const v = (a: number, b: number, c: number): V3 => [a * x, b * y, c * z];
  return [
    { pts: [v(-1, 1, -1), v(1, 1, -1), v(1, -1, -1), v(-1, -1, -1)], color: "FFFFFF", front: true },
    { pts: [v(1, 1, -1), v(1, 1, 1), v(1, -1, 1), v(1, -1, -1)], color: "2A9DB3" },
    { pts: [v(1, 1, 1), v(-1, 1, 1), v(-1, -1, 1), v(1, -1, 1)], color: "FFFFFF" },
    { pts: [v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1), v(-1, -1, 1)], color: "2A9DB3" },
    { pts: [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], color: "F2F2F4" },
    { pts: [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], color: "E5E5EA" },
  ];
}
const poly = (mp: MP, pts: [number, number][]) => pts.map(([x, y]) => mp(x, y).join(",")).join(" ");
function CartonFront({ mp, ring = 0 }: { mp: MP; ring?: number }) {
  const wave: [number, number][] = [];
  for (let x = 0; x <= 100; x += 5) wave.push([x, 54 + Math.sin((x / 100) * 6.283) * 4]);
  const drop: [number, number][] = [];
  for (let a = 0; a <= 40; a++) { const t = (a / 40) * 6.283; drop.push([50 + 14 * Math.sin(t) * Math.sin(t / 2), 32 - 15 * Math.cos(t)]); }
  const [lx0, ly0] = mp(30, 85), [lx1, ly1] = mp(70, 85), [, ly2] = mp(30, 94);
  const cx = (lx0 + lx1) / 2, cy = (ly0 + ly2) / 2 + (ly1 - ly0) / 2;
  const wpx = Math.hypot(lx1 - lx0, ly1 - ly0), ang = Math.atan2(ly1 - ly0, lx1 - lx0) * 57.3;
  // cincin biru membulat di sekitar label
  const rr: [number, number][] = [];
  const n = Math.round(60 * ring);
  for (let a = 0; a <= n; a++) { const t = (a / 60) * 6.283 - 1.57; rr.push([50 + Math.cos(t) * 26, 89.5 + Math.sin(t) * 8.5]); }
  return (
    <g>
      <polygon points={poly(mp, [...wave, [100, 100], [0, 100]])} fill="#30B0C7" />
      <polygon points={poly(mp, drop)} fill="#FF9F0A" />
      <polygon points={poly(mp, [[30, 85], [70, 85], [70, 94], [30, 94]])} fill="#FFFFFF" />
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontFamily="Segoe UI" fontWeight={700} fontSize={wpx * 0.15} fill={C.ink} transform={`rotate(${ang} ${cx} ${cy})`}>TETRA PAK</text>
      {rr.length > 1 && <polyline points={poly(mp, rr)} fill="none" stroke={C.blue} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}

// ---------- s01 / s14 ----------
function HookCarton({ id, cta }: { id: string; cta?: boolean }) {
  const f = useCurrentFrame();
  const zAt = cta ? w(id, "ada") : w(id, "biasanya");
  const mark = cta ? w(id, "tulisannya") : w(id, "tulisan");
  const z = ease(f, zAt - 2, zAt + 24);
  const pop = spr(f, cta ? 0 : -6, 0.7);
  const zoom = 1 + 1.05 * z;
  const S = 420 * zoom * (0.86 + 0.14 * pop);
  const cyy = 760 + (860 - 0.62 * 420 * 2.05 - 760) * z + Math.sin(f / 22) * 10 * (1 - z);
  const yaw = -0.5 + Math.sin(f / 40) * 0.1 + 0.36 * z;
  const ring = ease(f, mark, mark + 20);
  return (
    <AbsoluteFill style={{ opacity: clamp01(pop * 1.4), filter: pop < 0.99 ? `blur(${((1 - pop) * 14).toFixed(2)}px)` : undefined }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <ellipse cx={540} cy={cyy + 1.12 * S} rx={0.62 * S} ry={0.07 * S} fill="rgba(0,0,0,0.10)" />
        <Solid faces={brick()} yaw={yaw} pitch={-0.2} s={S} cx={540} cy={cyy} front={(mp) => <CartonFront mp={mp} ring={ring} />} />
      </svg>
      {cta && <Chip text="Jawab di komentar" at={w(id, "jawab") - 2} x={0} y={250} align="center" size={56} />}
    </AbsoluteFill>
  );
}

// ---------- s03 ----------
function Counter() {
  const id = "s03", f = useCurrentFrame();
  const a = w(id, "178"), yr = w(id, "2024"), st = w(id, "mengirim");
  const p = ease(f, st, a + 6);
  const n = Math.round(178 * p);
  const cells = 12 * 8;
  return (
    <AbsoluteFill>
      <Chip text="Tahun 2024" at={yr} x={0} y={250} align="center" />
      <svg width={1080} height={520} style={{ position: "absolute", top: 400 }}>
        {Array.from({ length: cells }, (_, i) => {
          const c = i % 12, r = Math.floor(i / 12);
          const at = st + (i / cells) * (a + 4 - st);
          const s = spr(f, at, 0.45);
          const x = 140 + c * 72, y = 30 + r * 62;
          return <rect key={i} x={x - 22 * s} y={y - 28 * s} width={44 * s} height={56 * s} rx={12 * s} fill={i % 9 === 4 ? C.orange : C.teal} opacity={0.25 + 0.75 * clamp01(s)} />;
        })}
      </svg>
      <div style={{ position: "absolute", top: 930, width: 1080, textAlign: "center", fontFamily: F, color: C.ink, ...enter(f, st, { y: 30 }) }}>
        <div style={{ fontSize: 250, fontWeight: 700, lineHeight: 1, letterSpacing: -10 }}>{n}</div>
        <div style={{ fontSize: 70, fontWeight: 600, color: C.sub, letterSpacing: -1, ...enter(f, w(id, "miliar") - 2, { y: 20 }) }}>miliar kemasan</div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s05: kartu widget ----------
function Founded() {
  const id = "s05", f = useCurrentFrame();
  const yr = w(id, "1951"), name = w(id, "ruben"), lund = w(id, "lund");
  const digits = "1951".split("");
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 330, width: 860, height: 860, borderRadius: 64, background: C.card, boxShadow: "0 40px 90px rgba(0,0,0,0.14)", ...enter(f, 0, { y: 80, scale: 0.92, resp: 0.6 }) }}>
        <div style={{ position: "absolute", top: 90, width: "100%", textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 44, color: C.sub, letterSpacing: 2, ...enter(f, 4, { y: 16 }) }}>DIDIRIKAN</div>
        <div style={{ position: "absolute", top: 170, width: "100%", display: "flex", justifyContent: "center", gap: 4 }}>
          {digits.map((d, i) => (
            <div key={i} style={{ fontFamily: F, fontWeight: 700, fontSize: 240, color: C.ink, letterSpacing: -8, ...enter(f, yr - 3 + i * 2, { y: 70, scale: 0.9, blur: 18, resp: 0.5 }) }}>{d}</div>
          ))}
        </div>
        <div style={{ position: "absolute", top: 480, left: 120, width: 620, height: 3, borderRadius: 2, background: C.line, transform: `scaleX(${spr(f, name - 4, 0.6)})` }} />
        <div style={{ position: "absolute", top: 530, width: "100%", textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 76, color: C.ink, letterSpacing: -1.5, ...enter(f, name - 2) }}>Ruben Rausing</div>
        <div style={{ position: "absolute", top: 650, width: "100%", display: "flex", justifyContent: "center", alignItems: "center", gap: 16, ...enter(f, lund - 2) }}>
          <svg width={44} height={56}><path d="M22 54 C22 54 4 32 4 20 A18 18 0 0 1 40 20 C40 32 22 54 22 54 Z" fill={C.blue} /><circle cx={22} cy={20} r={7} fill="#fff" /></svg>
          <span style={{ fontFamily: F, fontWeight: 600, fontSize: 60, color: C.blue }}>Lund, Swedia</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s06 ----------
function tetra(sz = 1.25): Face[] {
  const a: V3 = [0, 1 * sz, 0], b: V3 = [-0.94 * sz, -0.45 * sz, -0.54 * sz], c: V3 = [0.94 * sz, -0.45 * sz, -0.54 * sz], d: V3 = [0, -0.45 * sz, 1.08 * sz];
  return [{ pts: [a, c, b], color: "FFFFFF" }, { pts: [a, d, c], color: "30B0C7" }, { pts: [a, b, d], color: "7FD3E3" }, { pts: [b, c, d], color: "E5E5EA" }];
}
function Tetra() {
  const id = "s06", f = useCurrentFrame();
  const lim = w(id, "limas"), ker = w(id, "kertas"), nama = w(id, "tetra");
  const s = spr(f, 0, 0.7);
  return (
    <AbsoluteFill>
      <Chip text="Kemasan pertama" at={0} x={0} y={250} align="center" dot={C.orange} />
      <svg width={1080} height={1000} style={{ position: "absolute", top: 330, opacity: clamp01(s * 1.5), filter: s < 0.99 ? `blur(${((1 - s) * 14).toFixed(2)}px)` : undefined }}>
        <ellipse cx={540} cy={800} rx={230 * s} ry={22 * s} fill="rgba(0,0,0,0.08)" />
        <Solid faces={tetra()} yaw={f / 30} pitch={-0.38 + Math.sin(f / 36) * 0.06} s={300 * (0.85 + 0.15 * s)} cx={540} cy={470 + Math.sin(f / 24) * 10} />
      </svg>
      <Chip text="Limas segitiga" at={lim - 2} x={70} y={470} />
      <Chip text="Kertas + plastik" at={ker - 2} x={1010} y={1000} align="right" dot={C.teal} />
      <div style={{ position: "absolute", top: 1170, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 92, letterSpacing: -2, color: C.blue, ...enter(f, nama - 3, { y: 24 }) }}>Tetra Pak</div>
    </AbsoluteFill>
  );
}

// ---------- s07 ----------
function ToBrick() {
  const id = "s07", f = useCurrentFrame();
  const yr = w(id, "1963"), kot = w(id, "kotak"), tum = w(id, "ditumpuk");
  const tOut = ease(f, kot - 10, kot + 2);
  const bIn = spr(f, kot - 2, 0.6);
  const spread = ease(f, tum - 10, tum + 6);
  const side = (k: number) => spr(f, tum - 4 + k * 4, 0.55);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 230, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 150, letterSpacing: -6, color: C.ink, ...enter(f, yr - 3, { y: 40, blur: 18 }) }}>1963</div>
      <svg width={1080} height={1000} style={{ position: "absolute", top: 400 }}>
        {tOut < 1 && <g opacity={1 - tOut}><Solid faces={tetra(1.1)} yaw={f / 30} pitch={-0.38} s={300 * (1 - 0.4 * tOut)} cx={540} cy={430} /></g>}
        <ellipse cx={540} cy={780} rx={400 * spread + 150 * bIn * (1 - spread)} ry={26} fill="rgba(0,0,0,0.08)" opacity={clamp01(bIn)} />
        {bIn > 0.01 && [0, 1, 2].map((k) => {
          const main = k === 1;
          if (!main && spread <= 0) return null;
          const sp = main ? 1 : side(k === 0 ? 0 : 1);
          const dx = (k - 1) * 290 * spread;
          const dy = main ? 0 : (1 - sp) * -220;
          const sc = main ? 0.88 + 0.12 * bIn - 0.3 * spread : 0.7;
          return <g key={k} opacity={main ? clamp01(bIn * 1.5) : clamp01(sp * 1.5)}>
            <Solid faces={brick()} yaw={-0.5 + (main ? (1 - spread) * Math.sin(f / 26) * 0.3 : 0)} pitch={-0.2} s={300 * sc} cx={540 + dx} cy={540 + dy + 60 * spread} front={(mp) => <CartonFront mp={mp} />} />
          </g>;
        })}
      </svg>
    </AbsoluteFill>
  );
}

// ---------- s08: lapisan ----------
function Layers() {
  const id = "s08", f = useCurrentFrame();
  const kt = w(id, "kertas"), pl = w(id, "plastik"), al = w(id, "aluminium"), ca = w(id, "cahaya"), ud = w(id, "udara");
  const L = [
    { at: kt, label: "Kertas", sub: "biar kuat", top: ["#E8C9A0", "#D4AE80"], side: "#BC9465" },
    { at: pl, label: "Plastik", sub: "biar nggak bocor", top: ["#EAF6FB", "#CFE8F2"], side: "#B4D3DF" },
    { at: al, label: "Aluminium", sub: "menahan cahaya dan udara", top: ["#F4F5F7", "#C9CDD3"], side: "#A7ADB5" },
  ];
  const open = ease(f, kt - 16, kt + 4);
  return (
    <AbsoluteFill>
      <Chip text="Dinding kotaknya" at={0} x={0} y={250} align="center" dot={C.teal} />
      <svg width={1080} height={1000} style={{ position: "absolute", top: 360 }}>
        <defs>
          {L.map((l, i) => <linearGradient key={i} id={`g${i}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={l.top[0]} /><stop offset="1" stopColor={l.top[1]} /></linearGradient>)}
        </defs>
        {L.map((l, i) => {
          const s = spr(f, l.at - 4, 0.55);
          const y = 120 + i * 240 * open + (1 - open) * i * 26;
          const x0 = 150, x1 = 690, dx = 170, dy = 92, th = 26;
          return (
            <g key={i} opacity={0.3 + 0.7 * clamp01(s)} transform={`translate(${(1 - s) * -30} 0)`}>
              <ellipse cx={(x0 + x1 + dx) / 2} cy={y + dy + th + 26} rx={330} ry={18} fill="rgba(0,0,0,0.06)" />
              <polygon points={`${x0},${y + dy} ${x1},${y + dy} ${x1},${y + dy + th} ${x0},${y + dy + th}`} fill={l.side} />
              <polygon points={`${x1},${y + dy} ${x1 + dx},${y} ${x1 + dx},${y + th} ${x1},${y + dy + th}`} fill={l.side} opacity={0.8} />
              <polygon points={`${x0},${y + dy} ${x0 + dx},${y} ${x1 + dx},${y} ${x1},${y + dy}`} fill={`url(#g${i})`} />
            </g>
          );
        })}
        {[{ at: ca, c: C.orange, dy: -40 }, { at: ud, c: C.blue, dy: 40 }].map((r, i) => {
          const p1 = ease(f, r.at - 4, r.at + 8), p2 = ease(f, r.at + 6, r.at + 18);
          const yA = 120 + 2 * 240 * open + 110 + r.dy, xA = 900, x0 = 1060;
          if (p1 <= 0) return null;
          return (
            <g key={i} opacity={1 - 0.4 * p2}>
              <line x1={x0} y1={yA - 110} x2={x0 + (xA - x0) * p1} y2={yA - 110 + 110 * p1} stroke={r.c} strokeWidth={10} strokeLinecap="round" />
              {p2 > 0 && <line x1={xA} y1={yA} x2={xA + (x0 - xA) * p2} y2={yA + 110 * p2} stroke={r.c} strokeWidth={10} strokeLinecap="round" opacity={0.6} />}
              {p2 > 0 && <circle cx={xA} cy={yA} r={14 + 26 * p2} fill="none" stroke={r.c} strokeWidth={5} opacity={1 - p2} />}
            </g>
          );
        })}
      </svg>
      {L.map((l, i) => (
        <div key={i} style={{ position: "absolute", left: 130, top: 360 + 120 + i * 240 * open + 140, display: "flex", alignItems: "baseline", gap: 18, ...enter(f, l.at - 2, { y: 16, blur: 10 }) }}>
          <span style={{ fontFamily: F, fontWeight: 700, fontSize: 60, color: C.ink, letterSpacing: -1 }}>{l.label}</span>
          <span style={{ fontFamily: F, fontWeight: 500, fontSize: 40, color: C.sub }}>{l.sub}</span>
        </div>
      ))}
    </AbsoluteFill>
  );
}

// ---------- s10: roda pemilih bulan ala iOS ----------
function Months() {
  const id = "s10", f = useCurrentFrame();
  const bb = w(id, "berbulan-bulan"), tk = w(id, "tanpa");
  const M = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober"];
  const pos = 8 * ease(f, bb - 8, bb + 22); // posisi gulir halus
  const RH = 96, cy = 300;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 140, top: 330, width: 800, height: 600, borderRadius: 60, background: C.card, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.14)", ...enter(f, 0, { y: 60, resp: 0.6 }) }}>
        <div style={{ position: "absolute", left: 40, right: 40, top: cy - RH / 2, height: RH, borderRadius: 24, background: "rgba(118,118,128,0.12)" }} />
        {M.map((m, i) => {
          const d = i - pos, y = cy + d * RH;
          const k = Math.max(0, 1 - Math.abs(d) / 3.2);
          return <div key={i} style={{ position: "absolute", top: y - RH / 2, width: "100%", height: RH, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F,
            fontWeight: Math.abs(d) < 0.5 ? 700 : 500, fontSize: 66, color: C.ink, opacity: k, transform: `scaleY(${0.6 + 0.4 * k}) scale(${0.85 + 0.15 * k})` }}>{m}</div>;
        })}
      </div>
      <div style={{ position: "absolute", top: 1010, width: 1080, display: "flex", justifyContent: "center", ...enter(f, tk - 3) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, background: C.card, borderRadius: 999, padding: "22px 44px", boxShadow: "0 18px 44px rgba(0,0,0,0.10)" }}>
          <svg width={70} height={90}>
            <rect x={10} y={6} width={50} height={78} rx={12} fill="none" stroke={C.ink} strokeWidth={6} />
            <line x1={10} y1={34} x2={60} y2={34} stroke={C.ink} strokeWidth={6} />
            <line x1={48} y1={16} x2={48} y2={26} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
            <line x1={4} y1={86} x2={66} y2={4} stroke={C.red} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${110 * ease(f, tk + 2, tk + 14)} 200`} />
          </svg>
          <span style={{ fontFamily: F, fontWeight: 700, fontSize: 64, color: C.ink, letterSpacing: -1 }}>Tanpa kulkas</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s12: dua widget dan cincin berputar ----------
function Loop() {
  const id = "s12", f = useCurrentFrame();
  const ms = w(id, "mesin"), te = w(id, "terus"), bh = w(id, "bahan");
  const ring = ease(f, te - 4, te + 18);
  const spin = f >= te ? (f - te) * 1.6 : 0;
  const cx = 540, cy = 790, R = 300;
  const Widget = ({ at, y, title, icon }: { at: number; y: number; title: string; icon: any }) => (
    <div style={{ position: "absolute", left: 240, top: y, width: 600, height: 200, borderRadius: 48, background: C.card, boxShadow: "0 30px 70px rgba(0,0,0,0.12)", display: "flex", alignItems: "center", gap: 30, padding: "0 44px", ...enter(f, at, { y: 40, resp: 0.55 }) }}>
      <div style={{ width: 112, height: 112, borderRadius: 30, background: "rgba(0,122,255,0.10)", display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
      <span style={{ fontFamily: F, fontWeight: 700, fontSize: 56, color: C.ink, letterSpacing: -1 }}>{title}</span>
    </div>
  );
  return (
    <AbsoluteFill>
      <Chip text="Bisnisnya" at={0} x={0} y={250} align="center" />
      <svg width={1080} height={1600} style={{ position: "absolute", top: 0 }}>
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={C.blue} /><stop offset="1" stopColor={C.teal} /></linearGradient></defs>
        <g transform={`rotate(${spin} ${cx} ${cy})`} opacity={clamp01(ring * 1.5)}>
          {[0, 180].map((r0) => {
            const len = 2 * Math.PI * R * 0.36 * ring;
            const a1 = ((r0 - 70) * Math.PI) / 180, a2 = a1 + (len / R);
            const hx = cx + Math.cos(a2) * R, hy = cy + Math.sin(a2) * R;
            const tx = -Math.sin(a2), ty = Math.cos(a2);
            return <g key={r0}>
              <path d={`M ${cx + Math.cos(a1) * R} ${cy + Math.sin(a1) * R} A ${R} ${R} 0 0 1 ${hx} ${hy}`} fill="none" stroke="url(#rg)" strokeWidth={14} strokeLinecap="round" />
              {ring > 0.2 && <polygon points={`${hx + tx * 26},${hy + ty * 26} ${hx - ty * 18},${hy + tx * 18} ${hx + ty * 18},${hy - tx * 18}`} fill={C.teal} />}
            </g>;
          })}
        </g>
      </svg>
      <Widget at={ms - 3} y={cy - R - 100} title="Mesin pengisi" icon={
        <svg width={64} height={64}><circle cx={32} cy={32} r={13} fill="none" stroke={C.blue} strokeWidth={6} />{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283 + f / 20; return <line key={i} x1={32 + Math.cos(a) * 19} y1={32 + Math.sin(a) * 19} x2={32 + Math.cos(a) * 28} y2={32 + Math.sin(a) * 28} stroke={C.blue} strokeWidth={7} strokeLinecap="round" />; })}</svg>} />
      <Widget at={bh - 3} y={cy + R - 100} title="Bahan kemasan" icon={
        <svg width={64} height={64}><ellipse cx={22} cy={32} rx={14} ry={24} fill="none" stroke={C.blue} strokeWidth={6} /><ellipse cx={22} cy={32} rx={4} ry={7} fill={C.blue} /><path d="M22 8 L56 8 L56 56 L22 56" fill="none" stroke={C.blue} strokeWidth={6} strokeLinejoin="round" /></svg>} />
    </AbsoluteFill>
  );
}

// ---------- footage per segmen ----------
const SHOTS: Record<string, Shot[]> = {
  s02: [{ src: "mk_21797.mp4", ss: 1, tag: "ILUSTRASI", pos: "40% 50%" }, { src: "mk_47114.mp4", ss: 2, pos: "35% 50%" }],
  s04: [{ src: "mk_20031.mp4", ss: 4, tag: "ILUSTRASI", pos: "15% 50%" }, { src: "mk_21818.mp4", ss: 1, tag: "ILUSTRASI", pos: "40% 50%" }],
  s09: [{ src: "mk_33003.mp4", ss: 1, tag: "ILUSTRASI", pos: "60% 50%" }, { src: "mk_8426.mp4", ss: 1, pos: "35% 50%" }],
  s11: [{ src: "mk_22676.mp4", ss: 1, pos: "60% 50%" }, { src: "mk_22554.mp4", ss: 1, pos: "55% 50%" }],
  s13: [{ src: "mk_6102.mp4", ss: 3, pos: "40% 50%" }, { src: "mk_52212.mp4", ss: 1, pos: "50% 50%" }],
};
const CUT: Record<string, string> = { s02: "bukan", s04: "harus", s09: "lalu", s11: "sampai", s13: "jadi" };
function shotsFor(id: string): Shot[] {
  const s = SHOTS[id], dur = SEG[id].dur, c = w(id, CUT[id]) - 3;
  return [{ ...s[0], from: 0, to: c }, { ...s[1], from: c, to: dur }];
}

const SCENES: Record<string, () => any> = {
  s01: () => <HookCarton id="s01" />, s02: () => <Footage id="s02" />, s03: () => <Counter />, s04: () => <Footage id="s04" />,
  s05: () => <Founded />, s06: () => <Tetra />, s07: () => <ToBrick />, s08: () => <Layers />, s09: () => <Footage id="s09" />,
  s10: () => <Months />, s11: () => <Footage id="s11" />, s12: () => <Loop />, s13: () => <Footage id="s13" />, s14: () => <HookCarton id="s14" cta />,
};

// ---------- SFX lembut ala UI ----------
const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/swoosh.wav", at: () => 0, db: -14 },
  { src: "sfx/tap.wav", at: () => at("s01", "tulisan", 2), db: -10 },
  ...["s02", "s04", "s09", "s11", "s13"].map((id) => ({ src: "sfx/swoosh.wav", at: () => at(id, undefined, -2), db: -16 })),
  ...["s02", "s04", "s09", "s11", "s13"].map((id) => ({ src: "sfx/swoosh.wav", at: () => at(id, CUT[id], -4), db: -18 })),
  { src: "sfx/chime.wav", at: () => at("s03", "178"), db: -12 },
  { src: "sfx/chime.wav", at: () => at("s05", "1951"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s06", "limas"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s06", "kertas"), db: -12 },
  { src: "sfx/chime.wav", at: () => at("s07", "1963"), db: -13 },
  { src: "sfx/tap.wav", at: () => at("s08", "kertas"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s08", "plastik"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s08", "aluminium"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s12", "mesin"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s12", "bahan"), db: -12 },
  { src: "sfx/chime.wav", at: () => at("s14", "jawab"), db: -11 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Backdrop />
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur + OVER} name={s.id}>
          <Scene dur={s.id === "s14" ? s.dur + 99 : s.dur}>{SCENES[s.id]()}</Scene>
        </Sequence>
      ))}
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-23} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => (
        <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>
      ))}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="tetrapak-ios" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
