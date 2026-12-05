import { AbsoluteFill, Audio, Composition, Mix, Sequence, Video, interpolate, registerRoot, staticFile, useCurrentFrame, Easing } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: kolase kertas krem, tinta hitam, merah karton, biru kehijauan. Tanpa maskot.
const C = { paper: "#F1E7D3", paper2: "#E6D8BD", ink: "#1E1A16", red: "#E2462B", teal: "#23707E", kraft: "#C9A27A", white: "#FFFDF7" };
const HEAD = "Bahnschrift";
const SERIF = "Georgia";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const OUT = Easing.out(Easing.cubic);
const BACK = Easing.out(Easing.back(1.7));
const ip = (f: number, a: number[], b: number[], e = OUT) => interpolate(f, a, b, { ...cl, easing: e });

type Seg = (typeof SEGS)[number];
const SEG: Record<string, Seg> = Object.fromEntries(SEGS.map((s) => [s.id, s]));
const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, "");
/** frame lokal segmen saat kata (awalan) diucapkan */
function w(id: string, prefix: string, occ = 1): number {
  const s = SEG[id];
  let n = 0;
  for (const x of s.words) if (norm(x.text).startsWith(norm(prefix)) && ++n === occ) return x.from - s.from;
  throw new Error(`kata "${prefix}" tidak ada di ${id}`);
}

// ---------- latar kertas ----------
function Paper() {
  const f = useCurrentFrame();
  const specks = Array.from({ length: 70 }, (_, i) => ({ x: (i * 397) % 1080, y: (i * 733) % 1920, r: 1 + ((i * 7) % 3) }));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${C.paper} 0%, ${C.paper2} 100%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 30 }, (_, i) => (
          <line key={i} x1={0} x2={1080} y1={i * 72 + ((f * 0.4) % 72)} y2={i * 72 + ((f * 0.4) % 72)} stroke="rgba(35,112,126,0.07)" strokeWidth={2} />
        ))}
        {specks.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="rgba(90,60,30,0.12)" />)}
      </svg>
    </AbsoluteFill>
  );
}

// ---------- kartu foto (footage ditempel) ----------
interface Shot { src: string; ss?: number; pos?: string; tag?: string; from?: number; to?: number; rot?: number; side?: 1 | -1 }
function PhotoCard({ shot, dur, i }: { shot: Shot; dur: number; i: number }) {
  const f = useCurrentFrame();
  const a = shot.from ?? 0;
  const b = shot.to ?? dur;
  const side = shot.side ?? (i % 2 ? 1 : -1);
  const rot = shot.rot ?? (i % 2 ? 2.2 : -2.6);
  const lf = f - a;
  const inX = ip(lf, [0, 12], [side * 1200, 0]);
  const outX = b < dur ? ip(f, [b - 6, b + 6], [0, -side * 1300], Easing.in(Easing.cubic)) : 0;
  const drift = interpolate(lf, [0, b - a], [0, -side * 18], cl);
  const z = interpolate(lf, [0, b - a + 12], [1.12, 1.0], cl);
  if (f < a - 1 || f > b + 8) return null;
  return (
    <div style={{ position: "absolute", left: 70, top: 250, width: 940, height: 1000, transform: `translateX(${inX + outX + drift}px) rotate(${rot + interpolate(lf, [0, 12], [side * 6, 0], cl)}deg)`,
      background: C.white, padding: 22, boxShadow: "0 28px 50px rgba(70,45,20,0.35)", borderRadius: 6 }}>
      <div style={{ width: "100%", height: "100%", overflow: "hidden", position: "relative", background: "#222" }}>
        <Video src={staticFile(shot.src)} muted startFrom={Math.round((shot.ss ?? 1) * 30)}
          style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${z})` }} />
      </div>
      {/* selotip */}
      <div style={{ position: "absolute", top: -26, left: 380, width: 180, height: 56, background: "rgba(232,214,170,0.82)", transform: `rotate(${-rot * 1.5}deg)`, boxShadow: "0 2px 4px rgba(0,0,0,0.12)" }} />
      {shot.tag && (
        <div style={{ position: "absolute", top: 46, left: 46, background: C.ink, color: C.white, fontFamily: HEAD, fontWeight: 700, fontSize: 34, letterSpacing: 3, padding: "8px 18px" }}>{shot.tag}</div>
      )}
    </div>
  );
}
function Footage({ id, shots }: { id: string; shots: Shot[] }) {
  const dur = SEG[id].dur;
  return <AbsoluteFill>{shots.map((s, i) => <PhotoCard key={i} shot={s} dur={dur} i={i} />)}</AbsoluteFill>;
}

// ---------- caption: strip label kertas, kata aktif digaris merah ----------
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
const ALL_GROUPS = SEGS.flatMap((s) => groups(s.words).map((g) => ({ seg: s.id, g })));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL_GROUPS.findIndex((G, n) => f >= G.g[0].from && f < Math.min(ALL_GROUPS[n + 1]?.g[0].from ?? 1e9, G.g[G.g.length - 1].to + 14));
  if (i < 0) return null;
  const g = ALL_GROUPS[i].g;
  const lf = f - g[0].from;
  const rot = i % 2 ? 1.2 : -1.2;
  return (
    <div style={{ position: "absolute", top: 1330, left: 0, width: 1080, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ background: C.white, padding: "18px 34px 22px", maxWidth: 900, textAlign: "center", boxShadow: "0 10px 24px rgba(70,45,20,0.25)",
        transform: `rotate(${rot}deg) translateY(${ip(lf, [0, 5], [30, 0])}px) scale(${ip(lf, [0, 5], [0.92, 1])})`, opacity: ip(lf, [0, 3], [0, 1]) }}>
        <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 78, lineHeight: 1.1, color: C.ink, textTransform: "uppercase" }}>
          {g.map((x, j) => {
            const on = f >= x.from;
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return (
              <span key={j} style={{ color: on ? C.ink : "rgba(30,26,22,0.32)", borderBottom: now ? `8px solid ${C.red}` : "8px solid transparent" }}>
                {x.text.replace(/[,.]$/, "")}{j < g.length - 1 ? " " : ""}
              </span>
            );
          })}
        </span>
      </div>
    </div>
  );
}

// ---------- 3D sederhana (proyeksi + bayangan datar) ----------
type V3 = [number, number, number];
function proj(p: V3, yaw: number, pitch: number, s: number, cx: number, cy: number): [number, number, number] {
  const [x0, y0, z0] = p;
  const x1 = x0 * Math.cos(yaw) + z0 * Math.sin(yaw), z1 = -x0 * Math.sin(yaw) + z0 * Math.cos(yaw);
  const y2 = y0 * Math.cos(pitch) - z1 * Math.sin(pitch), z2 = y0 * Math.sin(pitch) + z1 * Math.cos(pitch);
  const k = 6 / (6 + z2);
  return [cx + x1 * s * k, cy - y2 * s * k, z2];
}
function shade(base: string, n: number) {
  const m = base.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const k = 0.74 + 0.3 * n;
  return `rgb(${m.map((v) => Math.round(Math.min(255, v * k))).join(",")})`;
}
interface Face { pts: V3[]; color: string; front?: boolean }
function Solid({ faces, yaw, pitch, s, cx, cy, stroke = C.ink, front }: { faces: Face[]; yaw: number; pitch: number; s: number; cx: number; cy: number; stroke?: string; front?: (mp: (x: number, y: number) => [number, number]) => any }) {
  const L: V3 = [-0.4, 0.6, -0.7];
  const drawn = faces.map((fc) => {
    const P = fc.pts.map((p) => proj(p, yaw, pitch, s, cx, cy));
    const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1];
    const visible = ax * by - ay * bx > 0;
    // normal dunia untuk cahaya
    const r = (p: V3) => { const [x0, y0, z0] = p; return [x0 * Math.cos(yaw) + z0 * Math.sin(yaw), y0, -x0 * Math.sin(yaw) + z0 * Math.cos(yaw)] as V3; };
    const A = r(fc.pts[0]), B = r(fc.pts[1]), Cc = r(fc.pts[2]);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    const nl = Math.hypot(nx, ny, nz) || 1;
    const lit = Math.abs((nx * L[0] + ny * L[1] + nz * L[2]) / nl / Math.hypot(...L));
    const depth = P.reduce((a, p) => a + p[2], 0) / P.length;
    return { P, visible, lit, depth, fc };
  }).filter((d) => d.visible).sort((a, b) => b.depth - a.depth);
  return (
    <>
      {drawn.map((d, i) => {
        const Q = d.P;
        const mp = (x: number, y: number): [number, number] => { const u = x / 100, v = y / 100;
          return [(1 - u) * (1 - v) * Q[0][0] + u * (1 - v) * Q[1][0] + u * v * Q[2][0] + (1 - u) * v * Q[3][0], (1 - u) * (1 - v) * Q[0][1] + u * (1 - v) * Q[1][1] + u * v * Q[2][1] + (1 - u) * v * Q[3][1]]; };
        return (
          <g key={i}>
            <polygon points={d.P.map((p) => `${p[0]},${p[1]}`).join(" ")} fill={shade(d.fc.color, d.lit)} stroke={stroke} strokeWidth={6} strokeLinejoin="round" />
            {d.fc.front && front && front(mp)}
          </g>
        );
      })}
    </>
  );
}
// kotak susu (brick). Sisi depan menghadap -z. Koordinat depan: (0,0) kiri atas .. (100,100) kanan bawah
function brick(wd = 1, h = 1.55, dp = 0.62): Face[] {
  const x = wd / 2, y = h / 2, z = dp / 2;
  const v = (a: number, b: number, c: number): V3 => [a * x, b * y, c * z];
  return [
    { pts: [v(-1, 1, -1), v(1, 1, -1), v(1, -1, -1), v(-1, -1, -1)], color: "FFFDF7", front: true },
    { pts: [v(1, 1, -1), v(1, 1, 1), v(1, -1, 1), v(1, -1, -1)], color: "2C8796" },
    { pts: [v(1, 1, 1), v(-1, 1, 1), v(-1, -1, 1), v(1, -1, 1)], color: "FFFDF7" },
    { pts: [v(-1, 1, 1), v(-1, 1, -1), v(-1, -1, -1), v(-1, -1, 1)], color: "2C8796" },
    { pts: [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)], color: "E8DCC4" },
    { pts: [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)], color: "E8DCC4" },
  ];
}
type MP = (x: number, y: number) => [number, number];
const poly = (mp: MP, pts: [number, number][]) => pts.map(([x, y]) => mp(x, y).join(",")).join(" ");
function CartonFront({ mp, label = 0 }: { mp: MP; label?: number }) {
  // desain umum tanpa merek: gelombang biru, tetes susu, tulisan kecil di bawah
  const wave: [number, number][] = [];
  for (let x = 0; x <= 100; x += 5) wave.push([x, 52 + Math.sin(x / 100 * 6.283) * 4]);
  const line = wave.map(([x, y]) => [x, y + 8] as [number, number]);
  const dropPts: [number, number][] = [];
  for (let a = 0; a <= 40; a++) { const t = a / 40 * 6.283; dropPts.push([50 + 15 * Math.sin(t) * Math.sin(t / 2), 30 - 16 * Math.cos(t)]); }
  const [lx0, ly0] = mp(31, 86), [lx1, ly1] = mp(69, 86), [, ly2] = mp(31, 94);
  const cx = (lx0 + lx1) / 2, cy = (ly0 + ly2) / 2 + (ly1 - ly0) / 2;
  const wpx = Math.hypot(lx1 - lx0, ly1 - ly0), ang = Math.atan2(ly1 - ly0, lx1 - lx0) * 57.3;
  const ell: [number, number][] = [];
  for (let a = 0; a <= 48 * label; a++) { const t = a / 48 * 6.283 - 1.2; ell.push([50 + Math.cos(t) * 27, 90 + Math.sin(t) * 8]); }
  return (
    <g>
      <polygon points={poly(mp, [...wave, [100, 100], [0, 100]])} fill="#2C8796" />
      <polyline points={poly(mp, line)} stroke="#FFFDF7" strokeWidth={5} fill="none" />
      <polygon points={poly(mp, dropPts)} fill="#E2462B" />
      <polygon points={poly(mp, [[31, 86], [69, 86], [69, 94], [31, 94]])} fill="#FFFDF7" />
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontFamily={HEAD} fontWeight={700} fontSize={wpx * 0.14} fill={C.ink} transform={`rotate(${ang} ${cx} ${cy})`}>TETRA PAK</text>
      {label > 0 && ell.length > 1 && <polyline points={poly(mp, ell)} fill="none" stroke={C.red} strokeWidth={9} strokeLinecap="round" />}
    </g>
  );
}

// ---------- s01 / s14: hook kotak susu ----------
function HookCarton({ id, cta }: { id: string; cta?: boolean }) {
  const f = useCurrentFrame();
  const zAt = cta ? w(id, "ada") : w(id, "biasanya");
  const mark = cta ? w(id, "tulisannya") : w(id, "tulisan");
  const zoom = ip(f, [zAt - 4, zAt + 14], [1, 2.05], Easing.inOut(Easing.cubic));
  const yaw = -0.5 + Math.sin(f / 26) * 0.12 + ip(f, [0, 20], [0.5, 0]) + ip(f, [zAt - 4, zAt + 14], [0, 0.36], Easing.inOut(Easing.cubic));
  const pop = ip(f, [0, 14], [0.6, 1], BACK);
  const lab = ip(f, [mark, mark + 14], [0, 1]);
  const S = 420 * zoom * pop;
  const cyy = interpolate(zoom, [1, 2.05], [760, 860 - 0.62 * 420 * 2.05], cl);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <ellipse cx={540} cy={cyy + 1.1 * S} rx={0.72 * S} ry={0.1 * S} fill="rgba(70,45,20,0.2)" />
        <Solid faces={brick()} yaw={yaw} pitch={-0.2} s={S} cx={540} cy={cyy} front={(mp) => <CartonFront mp={mp} label={lab} />} />
      </svg>
      {cta && (
        <div style={{ position: "absolute", top: 250, width: 1080, display: "flex", justifyContent: "center" }}>
          <div style={{ background: C.red, color: C.white, fontFamily: HEAD, fontWeight: 700, fontSize: 64, padding: "14px 40px", borderRadius: 60,
            transform: `scale(${ip(f, [w(id, "jawab") - 2, w(id, "jawab") + 10], [0, 1], BACK)})` }}>JAWAB DI KOMENTAR</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

// ---------- judul kecil ala label arsip ----------
function Kicker({ text, at = 0, top = 260, color = C.teal }: { text: string; at?: number; top?: number; color?: string }) {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 46, letterSpacing: 6, color: C.white, background: color, padding: "10px 26px",
        clipPath: `inset(0 ${100 - ip(f, [at, at + 10], [0, 100])}% 0 0)` }}>{text}</div>
    </div>
  );
}

// ---------- s03: penghitung 178 miliar ----------
function Counter() {
  const id = "s03", f = useCurrentFrame();
  const a = w(id, "178"), yr = w(id, "2024"), st = w(id, "mengirim");
  const n = Math.round(ip(f, [st, a + 6], [0, 178], Easing.out(Easing.quad)));
  const cells = 12 * 9;
  const filled = Math.round(ip(f, [st, a + 30], [0, cells], Easing.out(Easing.quad)));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 250, width: 1080, textAlign: "center" }}>
        <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 52, letterSpacing: 4, color: C.ink, borderBottom: `6px solid ${C.red}`,
          opacity: ip(f, [yr, yr + 6], [0, 1]) }}>TAHUN 2024</span>
      </div>
      <svg width={1080} height={520} style={{ position: "absolute", top: 360 }}>
        {Array.from({ length: cells }, (_, i) => {
          const c = i % 12, r = Math.floor(i / 12);
          const on = i < filled;
          const x = 120 + c * 72, y = 20 + r * 54;
          return <g key={i} transform={`translate(${x},${y}) scale(${on ? 1 : 0.5})`} opacity={on ? 1 : 0.18}>
            <rect x={-14} y={-20} width={28} height={40} rx={3} fill={i % 7 === 3 ? C.red : C.teal} />
            <rect x={-14} y={-20} width={28} height={10} fill="#FFFDF7" opacity={0.7} />
          </g>;
        })}
      </svg>
      <div style={{ position: "absolute", top: 900, width: 1080, textAlign: "center", fontFamily: HEAD, fontWeight: 700, color: C.ink }}>
        <div style={{ fontSize: 260, lineHeight: 1, letterSpacing: -6 }}>{n}</div>
        <div style={{ fontSize: 84, letterSpacing: 4, color: C.red, transform: `scale(${ip(f, [a + 4, a + 14], [0.4, 1], BACK)})`, opacity: ip(f, [a + 4, a + 8], [0, 1]) }}>MILIAR KEMASAN</div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s05: kartu arsip 1951 ----------
function Archive1951() {
  const id = "s05", f = useCurrentFrame();
  const yr = w(id, "1951"), name = w(id, "ruben"), lund = w(id, "lund");
  const stamp = ip(f, [yr - 2, yr + 4], [2.4, 1], Easing.in(Easing.quad));
  const type = (txt: string, at: number) => txt.slice(0, Math.max(0, Math.floor((f - at) * 1.6)));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 110, top: 330, width: 860, height: 860, background: "#F7EEDA", transform: `rotate(-2deg) translateY(${ip(f, [0, 12], [900, 0])}px)`,
        boxShadow: "0 28px 50px rgba(70,45,20,0.35)", border: `3px solid ${C.kraft}` }}>
        <div style={{ position: "absolute", inset: 30, border: `2px dashed ${C.kraft}` }} />
        <div style={{ position: "absolute", top: 90, width: "100%", textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 52, color: C.ink, opacity: 0.75 }}>didirikan</div>
        {f >= yr - 2 && (
          <div style={{ position: "absolute", top: 170, left: 0, width: "100%", display: "flex", justifyContent: "center", transform: `scale(${stamp}) rotate(-6deg)`, opacity: ip(f, [yr - 2, yr + 1], [0, 1]) }}>
            <div style={{ border: `12px solid ${C.red}`, color: C.red, fontFamily: HEAD, fontWeight: 700, fontSize: 210, padding: "0 40px", lineHeight: 1.15, letterSpacing: 4 }}>1951</div>
          </div>
        )}
        <div style={{ position: "absolute", top: 520, width: "100%", textAlign: "center", fontFamily: SERIF, fontSize: 76, color: C.ink }}>{type("Ruben Rausing", name)}</div>
        <div style={{ position: "absolute", top: 650, width: "100%", textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 64, letterSpacing: 8, color: C.teal }}>{type("LUND, SWEDIA", lund)}</div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s06: limas segitiga (tetrahedron) ----------
function tetra(sz = 1.25): Face[] {
  const a: V3 = [0, 1 * sz, 0], b: V3 = [-0.94 * sz, -0.45 * sz, -0.54 * sz], c: V3 = [0.94 * sz, -0.45 * sz, -0.54 * sz], d: V3 = [0, -0.45 * sz, 1.08 * sz];
  return [
    { pts: [a, c, b], color: "FFFDF7" },
    { pts: [a, d, c], color: "2C8796" },
    { pts: [a, b, d], color: "E2462B" },
    { pts: [b, c, d], color: "E8DCC4" },
  ];
}
function Tetra() {
  const id = "s06", f = useCurrentFrame();
  const lim = w(id, "limas"), ker = w(id, "kertas"), nama = w(id, "tetra");
  const pop = ip(f, [0, 16], [0, 1], BACK);
  const yaw = f / 22, pitch = -0.38 + Math.sin(f / 30) * 0.08;
  return (
    <AbsoluteFill>
      <Kicker text="KEMASAN PERTAMA" at={0} />
      <svg width={1080} height={1000} style={{ position: "absolute", top: 330 }}>
        <ellipse cx={540} cy={820} rx={260 * pop} ry={34 * pop} fill="rgba(70,45,20,0.2)" />
        <g transform={`translate(540 470) scale(${pop}) translate(-540 -470)`}>
          <Solid faces={tetra()} yaw={yaw} pitch={pitch} s={300} cx={540} cy={470} />
        </g>
      </svg>
      <Tag text="LIMAS SEGITIGA" at={lim} x={70} y={420} />
      <Tag text="KERTAS + PLASTIK" at={ker} x={1010} y={1020} right color={C.teal} />
      <div style={{ position: "absolute", top: 1180, width: 1080, textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 96, letterSpacing: 2, color: C.red,
        transform: `scale(${ip(f, [nama - 2, nama + 10], [0, 1], BACK)})` }}>TETRA PAK</div>
    </AbsoluteFill>
  );
}
function Tag({ text, at, x, y, right, color = C.ink }: { text: string; at: number; x: number; y: number; right?: boolean; color?: string }) {
  const f = useCurrentFrame();
  const k = ip(f, [at - 2, at + 9], [0, 1], BACK);
  return (
    <div style={{ position: "absolute", top: y, left: right ? undefined : x, right: right ? 1080 - x : undefined, transform: `scale(${k}) rotate(${right ? 2 : -2}deg)`,
      transformOrigin: right ? "right center" : "left center", background: color, color: C.white, fontFamily: HEAD, fontWeight: 700, fontSize: 52, padding: "10px 24px", letterSpacing: 2 }}>{text}</div>
  );
}

// ---------- s07: dari limas ke kotak, lalu ditumpuk ----------
function ToBrick() {
  const id = "s07", f = useCurrentFrame();
  const yr = w(id, "1963"), kot = w(id, "kotak"), tum = w(id, "ditumpuk");
  const tOut = ip(f, [kot - 8, kot], [1, 0], Easing.in(Easing.cubic));
  const bIn = ip(f, [kot, kot + 14], [0, 1], BACK);
  const stack = (k: number) => ip(f, [tum - 4 + k * 5, tum + 8 + k * 5], [-1400, 0], Easing.out(Easing.bounce));
  const spread = ip(f, [tum - 8, tum + 2], [0, 1]);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 250, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ border: `9px solid ${C.red}`, color: C.red, fontFamily: HEAD, fontWeight: 700, fontSize: 110, padding: "0 30px", transform: `rotate(-5deg) scale(${ip(f, [yr - 2, yr + 4], [2.2, 1], Easing.in(Easing.quad))})`, opacity: ip(f, [yr - 2, yr + 1], [0, 1]) }}>1963</div>
      </div>
      <svg width={1080} height={1000} style={{ position: "absolute", top: 400 }}>
        {tOut > 0 && <g transform={`translate(540 430) scale(${tOut}) translate(-540 -430)`}><Solid faces={tetra(1.1)} yaw={f / 22} pitch={-0.38} s={300} cx={540} cy={430} /></g>}
        {/* rak */}
        <rect x={90} y={748} width={900} height={22} fill={C.kraft} opacity={spread} />
        {bIn > 0 && [0, 1, 2].map((k) => {
          const isMain = k === 1;
          const dx = (k - 1) * 290 * spread;
          const dy = isMain ? 0 : stack(k === 0 ? 0 : 1);
          if (!isMain && spread === 0) return null;
          return <g key={k} transform={`translate(${dx} ${dy}) translate(540 560) scale(${isMain ? bIn * (1 - 0.32 * spread) : 0.68}) translate(-540 -560)`}>
            <Solid faces={brick()} yaw={-0.5 + (isMain ? (1 - spread) * Math.sin(f / 20) * 0.4 : 0)} pitch={-0.2} s={300} cx={540} cy={560} front={(mp) => <CartonFront mp={mp} />} />
          </g>;
        })}
      </svg>
    </AbsoluteFill>
  );
}

// ---------- s08: lapisan dinding kotak ----------
function Layers() {
  const id = "s08", f = useCurrentFrame();
  const kt = w(id, "kertas"), pl = w(id, "plastik"), al = w(id, "aluminium"), ca = w(id, "cahaya"), ud = w(id, "udara");
  const L = [
    { at: kt, label: "KERTAS", sub: "biar kuat", fill: "#C9A27A", side: "#A88159" },
    { at: pl, label: "PLASTIK", sub: "biar nggak bocor", fill: "#DCEBEF", side: "#AFC7CE" },
    { at: al, label: "ALUMINIUM", sub: "tahan cahaya & udara", fill: "#D9DDE1", side: "#A3A9B0" },
  ];
  const open = ip(f, [kt - 14, kt], [0, 1]);
  return (
    <AbsoluteFill>
      <Kicker text="DINDING KOTAKNYA" at={0} />
      <svg width={1080} height={1000} style={{ position: "absolute", top: 340 }}>
        {L.map((l, i) => {
          const k = ip(f, [l.at - 6, l.at + 8], [0, 1], BACK);
          const y = 160 + i * 250 * open + (1 - open) * i * 30;
          const x0 = 140, x1 = 700, dx = 160, dy = 90, th = 34;
          const ox = (1 - k) * -40;
          return (
            <g key={i} transform={`translate(${ox} 0)`} opacity={0.35 + 0.65 * k}>
              <polygon points={`${x0},${y + dy} ${x0 + dx},${y} ${x1 + dx},${y} ${x1},${y + dy}`} fill={l.fill} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
              <polygon points={`${x0},${y + dy} ${x1},${y + dy} ${x1},${y + dy + th} ${x0},${y + dy + th}`} fill={l.side} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
              <polygon points={`${x1},${y + dy} ${x1 + dx},${y} ${x1 + dx},${y + th} ${x1},${y + dy + th}`} fill={l.side} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
              {i === 0 && Array.from({ length: 7 }, (_, j) => <line key={j} x1={x0 + 60 + j * 80} y1={y + dy - 10} x2={x0 + 120 + j * 80} y2={y + 10} stroke="#A88159" strokeWidth={3} />)}
            </g>
          );
        })}
        {/* cahaya & udara memantul dari aluminium */}
        {[{ at: ca, c: "#E9A21F", dy: -70 }, { at: ud, c: C.teal, dy: 40 }].map((r, i) => {
          const p = ip(f, [r.at - 2, r.at + 12], [0, 1]);
          const yA = 160 + 2 * 250 * open + 110 + r.dy, xA = 870, x0 = 1060;
          if (p <= 0) return null;
          const p1 = Math.min(1, p / 0.6), p2 = Math.max(0, (p - 0.6) / 0.4);
          return (
            <g key={i}>
              <line x1={x0} y1={yA - 120} x2={x0 + (xA - x0) * p1} y2={yA - 120 + 120 * p1} stroke={r.c} strokeWidth={12} strokeLinecap="round" strokeDasharray={i ? "22 16" : undefined} />
              {p2 > 0 && <line x1={xA} y1={yA} x2={xA + (x0 - xA) * p2} y2={yA + 120 * p2} stroke={r.c} strokeWidth={12} strokeLinecap="round" strokeDasharray={i ? "22 16" : undefined} />}
              {p2 > 0 && <circle cx={xA} cy={yA} r={18 + 20 * p2} fill="none" stroke={r.c} strokeWidth={6} opacity={1 - p2} />}
            </g>
          );
        })}
      </svg>
      {L.map((l, i) => {
        const k = ip(f, [l.at, l.at + 8], [0, 1], BACK);
        return (
          <div key={i} style={{ position: "absolute", left: 120, top: 340 + 160 + i * 250 * open + 120, transform: `scale(${k})`, transformOrigin: "left center", display: "flex", alignItems: "baseline", gap: 16 }}>
            <span style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 58, color: C.white, background: C.ink, padding: "4px 18px" }}>{l.label}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

// ---------- s10: berbulan-bulan tanpa kulkas ----------
function Months() {
  const id = "s10", f = useCurrentFrame();
  const bb = w(id, "berbulan-bulan"), tk = w(id, "tanpa");
  const BULAN = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP"];
  const idx = Math.min(BULAN.length - 1, Math.max(0, Math.floor((f - bb + 4) / 3)));
  const flip = ((f - bb + 4) % 3) / 3;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 290, top: 330, width: 500, height: 520, background: C.white, boxShadow: "0 24px 44px rgba(70,45,20,0.3)", transform: `translateY(${ip(f, [0, 10], [800, 0])}px) rotate(-2deg)` }}>
        <div style={{ height: 120, background: C.red }} />
        {[0, 1, 2, 3].map((k) => <div key={k} style={{ position: "absolute", top: -26, left: 80 + k * 105, width: 22, height: 60, borderRadius: 11, background: C.ink }} />)}
        <div style={{ position: "absolute", top: 160, width: "100%", textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 190, color: C.ink, transform: `scaleY(${f >= bb - 4 && idx < BULAN.length - 1 ? 1 - flip * 0.6 : 1})` }}>{BULAN[idx]}</div>
      </div>
      <div style={{ position: "absolute", top: 930, width: 1080, display: "flex", justifyContent: "center", gap: 30, alignItems: "center", transform: `scale(${ip(f, [tk - 2, tk + 10], [0, 1], BACK)})` }}>
        <svg width={170} height={230}>
          <rect x={20} y={10} width={130} height={210} rx={14} fill={C.white} stroke={C.ink} strokeWidth={8} />
          <line x1={20} y1={80} x2={150} y2={80} stroke={C.ink} strokeWidth={8} />
          <line x1={128} y1={30} x2={128} y2={60} stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
          <line x1={0} y1={225} x2={170} y2={5} stroke={C.red} strokeWidth={16} strokeLinecap="round" />
        </svg>
        <div style={{ fontFamily: HEAD, fontWeight: 700, fontSize: 92, color: C.red, lineHeight: 1 }}>TANPA<br />KULKAS</div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- s12: model bisnis berputar ----------
function Loop() {
  const id = "s12", f = useCurrentFrame();
  const ms = w(id, "mesin"), te = w(id, "terus"), bh = w(id, "bahan");
  const kM = ip(f, [ms - 2, ms + 10], [0, 1], BACK), kB = ip(f, [bh - 2, bh + 10], [0, 1], BACK);
  const arc = ip(f, [te - 2, te + 22], [0, 1]);
  const spin = f >= te ? (f - te) * 2.4 : 0;
  const R = 290, cx = 540, cy = 760;
  return (
    <AbsoluteFill>
      <Kicker text="BISNISNYA" at={0} />
      <svg width={1080} height={1300} style={{ position: "absolute", top: 0 }}>
        <defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill={C.red} /></marker></defs>
        <g transform={`rotate(${spin} ${cx} ${cy})`}>
          <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.red} strokeWidth={14} strokeDasharray={`${arc * 2 * Math.PI * R * 0.42} ${2 * Math.PI * R}`} markerEnd="url(#ah)" transform={`rotate(-60 ${cx} ${cy})`} />
          <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.red} strokeWidth={14} strokeDasharray={`${arc * 2 * Math.PI * R * 0.42} ${2 * Math.PI * R}`} markerEnd="url(#ah)" transform={`rotate(120 ${cx} ${cy})`} />
        </g>
        {/* mesin pengisi */}
        <g transform={`translate(${cx} ${cy - R}) scale(${kM})`}>
          <rect x={-130} y={-120} width={260} height={220} rx={14} fill={C.teal} stroke={C.ink} strokeWidth={7} />
          <rect x={-90} y={-80} width={110} height={80} rx={6} fill={C.white} stroke={C.ink} strokeWidth={5} />
          <circle cx={70} cy={-50} r={22} fill={C.red} stroke={C.ink} strokeWidth={5} />
          <rect x={-110} y={40} width={220} height={26} fill={C.ink} />
          {[0, 1, 2].map((k) => <rect key={k} x={-90 + ((k * 70 + f * 4) % 210)} y={14} width={34} height={26} fill={C.white} stroke={C.ink} strokeWidth={3} />)}
        </g>
        {/* gulungan bahan kemasan */}
        <g transform={`translate(${cx} ${cy + R}) scale(${kB})`}>
          <ellipse cx={-30} cy={0} rx={70} ry={110} fill={C.kraft} stroke={C.ink} strokeWidth={7} />
          <ellipse cx={-30} cy={0} rx={22} ry={36} fill={C.paper} stroke={C.ink} strokeWidth={5} />
          <path d={`M-30 -110 L120 -110 L120 110 L-30 110`} fill="none" stroke={C.ink} strokeWidth={7} />
          <rect x={30} y={-110} width={90} height={220} fill="#2C8796" opacity={0.9} />
          <ellipse cx={120} cy={0} rx={70} ry={110} fill={C.kraft} stroke={C.ink} strokeWidth={7} opacity={0} />
        </g>
      </svg>
      <div style={{ position: "absolute", top: cy - R + 130, width: 1080, textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 56, color: C.ink, transform: `scale(${kM})` }}>MESIN PENGISI</div>
      <div style={{ position: "absolute", top: cy + R - 200, width: 1080, textAlign: "center", fontFamily: HEAD, fontWeight: 700, fontSize: 56, color: C.ink, transform: `scale(${kB})` }}>BAHAN KEMASAN</div>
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
// titik potong kartu di tengah kalimat (kata)
const CUT: Record<string, string> = { s02: "bukan", s04: "harus", s09: "lalu", s11: "sampai", s13: "jadi" };
function shotsFor(id: string): Shot[] {
  const s = SHOTS[id], dur = SEG[id].dur;
  if (!CUT[id]) return s.map((x) => ({ ...x, to: dur }));
  const c = w(id, CUT[id]);
  return [{ ...s[0], from: 0, to: c }, { ...s[1], from: c, to: dur }];
}

const SCENES: Record<string, () => any> = {
  s01: () => <HookCarton id="s01" />,
  s02: () => <Footage id="s02" shots={shotsFor("s02")} />,
  s03: () => <Counter />,
  s04: () => <Footage id="s04" shots={shotsFor("s04")} />,
  s05: () => <Archive1951 />,
  s06: () => <Tetra />,
  s07: () => <ToBrick />,
  s08: () => <Layers />,
  s09: () => <Footage id="s09" shots={shotsFor("s09")} />,
  s10: () => <Months />,
  s11: () => <Footage id="s11" shots={shotsFor("s11")} />,
  s12: () => <Loop />,
  s13: () => <Footage id="s13" shots={shotsFor("s13")} />,
  s14: () => <HookCarton id="s14" cta />,
};

// ---------- SFX pada kata ----------
const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/fold.wav", at: () => at("s01", undefined, 2), db: -10 },
  { src: "sfx/pop.wav", at: () => at("s01", "tulisan"), db: -12 },
  { src: "sfx/paper.wav", at: () => at("s02"), db: -8 },
  { src: "sfx/pop.wav", at: () => at("s03", "miliar"), db: -12 },
  { src: "sfx/paper.wav", at: () => at("s04"), db: -8 },
  { src: "sfx/paper.wav", at: () => at("s04", "harus", -4), db: -10 },
  { src: "sfx/stamp.wav", at: () => at("s05", "1951"), db: -4 },
  { src: "sfx/fold.wav", at: () => at("s06", "limas"), db: -10 },
  { src: "sfx/stamp.wav", at: () => at("s07", "1963"), db: -6 },
  { src: "sfx/fold.wav", at: () => at("s07", "ditumpuk", 6), db: -10 },
  { src: "sfx/tick.wav", at: () => at("s08", "kertas"), db: -12 },
  { src: "sfx/tick.wav", at: () => at("s08", "plastik"), db: -12 },
  { src: "sfx/tick.wav", at: () => at("s08", "aluminium"), db: -12 },
  { src: "sfx/paper.wav", at: () => at("s09"), db: -8 },
  { src: "sfx/paper.wav", at: () => at("s11"), db: -8 },
  { src: "sfx/pop.wav", at: () => at("s12", "mesin"), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s12", "bahan"), db: -12 },
  { src: "sfx/paper.wav", at: () => at("s13"), db: -8 },
  { src: "sfx/pop.wav", at: () => at("s14", "jawab"), db: -10 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Paper />
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
          {SCENES[s.id]()}
        </Sequence>
      ))}
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => (
        <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>
      ))}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="tetrapak" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
