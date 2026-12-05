import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, interpolate, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: iOS dark mode. Hitam pekat, kartu abu gelap, aksen hijau (nostalgia layar HP lama) + biru.
// Transisi geser ke samping seperti pindah halaman di iPhone. Gerak pegas halus, blur ke tajam.
const C = { bg0: "#000000", bg1: "#111114", card: "#1C1C1E", card2: "#2C2C2E", ink: "#FFFFFF", sub: "#8E8E93", green: "#30D158", blue: "#0A84FF", lcd: "#A7C46A", lcdDark: "#2F3A1C", line: "rgba(255,255,255,0.08)" };
const F = "Segoe UI Variable Display";
const FPS = 30, OVER = 10;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function spr(f: number, at: number, response = 0.55, damping = 0.86): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
function ease(f: number, a: number, b: number) {
  const x = clamp01((f - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
/** masuk dari samping kanan (gaya geser), atau dari bawah kalau dir = "up" */
function enter(f: number, at: number, opt: { dx?: number; dy?: number; scale?: number; blur?: number; resp?: number } = {}) {
  const s = spr(f, at, opt.resp ?? 0.55);
  const dx = opt.dx ?? 60, dy = opt.dy ?? 0, sc = opt.scale ?? 0.95, bl = opt.blur ?? 14;
  return {
    opacity: clamp01(s * 1.6),
    transform: `translate(${(1 - s) * dx}px, ${(1 - s) * dy}px) scale(${sc + (1 - sc) * s})`,
    filter: s < 0.995 ? `blur(${Math.max(0, (1 - s) * bl).toFixed(2)}px)` : undefined,
  } as const;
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

// ---------- latar ----------
function Backdrop() {
  const f = useCurrentFrame(), a = f / 260;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bg0} 0%, ${C.bg1} 100%)` }}>
      <div style={{ position: "absolute", left: 540 + Math.cos(a) * 240 - 420, top: 420 + Math.sin(a * 1.2) * 150 - 420, width: 840, height: 840, borderRadius: 420, background: "rgba(48,209,88,0.10)", filter: "blur(130px)" }} />
      <div style={{ position: "absolute", left: 540 + Math.cos(a + 2.6) * 260 - 400, top: 1300 + Math.sin(a + 1) * 170 - 400, width: 800, height: 800, borderRadius: 400, background: "rgba(10,132,255,0.12)", filter: "blur(130px)" }} />
    </AbsoluteFill>
  );
}

// ---------- adegan: masuk dari kanan, keluar ke kiri ----------
function Scene({ dur, children, first }: { dur: number; children: any; first?: boolean }) {
  const f = useCurrentFrame();
  const inn = first ? 1 : spr(f, 0, 0.6);
  const out = ease(f, dur - 1, dur + OVER - 1);
  const x = (1 - inn) * 160 - out * 160;
  const bl = Math.max((1 - inn) * 14, out * 14);
  return (
    <AbsoluteFill style={{ opacity: clamp01(inn * 1.4) * (1 - out), transform: `translateX(${x}px) scale(${1 - 0.03 * out})`, filter: bl > 0.05 ? `blur(${bl.toFixed(2)}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
}

// ---------- komponen UI ----------
function Chip({ text, at, dot = C.green, y, size = 46 }: { text: string; at: number; dot?: string; y: number; size?: number }) {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, left: 0, width: 1080, display: "flex", justifyContent: "center" }}>
      <div style={{ ...enter(f, at, { dx: 0, dy: 16, scale: 0.9, resp: 0.5 }), display: "flex", alignItems: "center", gap: 16, background: "rgba(44,44,46,0.92)", border: `1px solid ${C.line}`, borderRadius: 999, padding: `${size * 0.32}px ${size * 0.62}px` }}>
        <div style={{ width: size * 0.34, height: size * 0.34, borderRadius: 99, background: dot, boxShadow: `0 0 18px ${dot}` }} />
        <span style={{ fontFamily: F, fontWeight: 600, fontSize: size, color: C.ink, letterSpacing: -0.5 }}>{text}</span>
      </div>
    </div>
  );
}
function BigYear({ text, at, y = 250, color = C.ink, size = 170 }: { text: string; at: number; y?: number; color?: string; size?: number }) {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: y, width: 1080, display: "flex", justifyContent: "center", gap: 2 }}>
      {text.split("").map((d, i) => (
        <span key={i} style={{ fontFamily: F, fontWeight: 700, fontSize: size, color, letterSpacing: -6, display: "inline-block", ...enter(f, at - 3 + i * 2, { dx: 0, dy: 60, blur: 18, resp: 0.5 }) }}>{d}</span>
      ))}
    </div>
  );
}

// ikon garis gaya SF Symbols (stroke membulat)
const ICON: Record<string, (c: string) => any> = {
  kertas: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round"><path d="M30 14 H70 L86 30 V90 H30 Z" /><path d="M70 14 V30 H86" /><path d="M42 50 H74 M42 64 H74 M42 78 H62" /></g>,
  sepatu: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round"><path d="M36 12 H60 V58 C72 60 86 66 88 80 V88 H24 V40 Z" /><path d="M24 76 H88" /></g>,
  ban: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinecap="round"><circle cx={56} cy={52} r={38} /><circle cx={56} cy={52} r={14} />{Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283; return <line key={i} x1={56 + Math.cos(a) * 26} y1={52 + Math.sin(a) * 26} x2={56 + Math.cos(a) * 34} y2={52 + Math.sin(a) * 34} />; })}</g>,
  kabel: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M14 80 C34 80 34 30 56 30 C78 30 74 62 86 62" /><rect x={84} y={50} width={14} height={24} rx={4} /><path d="M98 56 H106 M98 68 H106" /></g>,
  hp: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinejoin="round"><rect x={36} y={8} width={40} height={88} rx={12} /><rect x={44} y={20} width={24} height={22} rx={3} /><path d="M46 56 H66 M46 68 H66 M46 80 H66" strokeLinecap="round" /></g>,
  sinyal: (c) => <g fill="none" stroke={c} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"><path d="M56 40 L42 96 M56 40 L70 96 M46 78 H66" /><circle cx={56} cy={34} r={6} fill={c} /><path d="M38 20 A26 26 0 0 0 38 48 M74 20 A26 26 0 0 1 74 48 M26 10 A42 42 0 0 0 26 58 M86 10 A42 42 0 0 1 86 58" /></g>,
};
function AppIcon({ kind, at, label, x, y, size = 220, color = C.green }: { kind: string; at: number; label: string; x: number; y: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y, width: size, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...enter(f, at, { dx: 0, dy: 40, scale: 0.8, resp: 0.5 }) }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.24, background: `linear-gradient(160deg, ${C.card2}, ${C.card})`, border: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 24px 50px rgba(0,0,0,0.5)" }}>
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 112 104">{ICON[kind](color)}</svg>
      </div>
      <span style={{ fontFamily: F, fontWeight: 600, fontSize: 48, color: C.ink }}>{label}</span>
    </div>
  );
}

// ---------- HP klasik (generik, tanpa logo) ----------
function ClassicPhone({ cx, cy, s = 1, f, screen }: { cx: number; cy: number; s?: number; f: number; screen?: "bars" | "kertas" | "sinyal" }) {
  const W = 300 * s, H = 660 * s, x = cx - W / 2, y = cy - H / 2;
  const keys = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) keys.push(<rect key={`${r}${c}`} x={x + W * (0.16 + c * 0.25)} y={y + H * (0.62 + r * 0.085)} width={W * 0.18} height={H * 0.06} rx={H * 0.025} fill="#3A3A3E" />);
  const sx = x + W * 0.14, sy = y + H * 0.13, sw = W * 0.72, sh = H * 0.3;
  return (
    <g>
      <defs><linearGradient id="body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4A4D57" /><stop offset="1" stopColor="#24252B" /></linearGradient></defs>
      <rect x={x} y={y} width={W} height={H} rx={W * 0.28} fill="url(#body)" />
      <rect x={x + 3} y={y + 3} width={W - 6} height={H * 0.4} rx={W * 0.26} fill="rgba(255,255,255,0.05)" />
      <rect x={x + W * 0.38} y={y + H * 0.06} width={W * 0.24} height={H * 0.012} rx={4} fill="#15161A" />
      <rect x={sx} y={sy} width={sw} height={sh} rx={W * 0.05} fill={C.lcd} />
      {screen === "bars" && <g fill={C.lcdDark}>{[0, 1, 2, 3].map((i) => <rect key={i} x={sx + sw * 0.08 + i * sw * 0.07} y={sy + sh * (0.38 - i * 0.08)} width={sw * 0.045} height={sh * (0.12 + i * 0.08)} />)}
        <rect x={sx + sw * 0.72} y={sy + sh * 0.12} width={sw * 0.18} height={sh * 0.12} fill="none" stroke={C.lcdDark} strokeWidth={4 * s} /><rect x={sx + sw * 0.74} y={sy + sh * 0.14} width={sw * 0.12 * (0.5 + 0.5 * Math.sin(f / 20) ** 2)} height={sh * 0.08} />
        <rect x={sx + sw * 0.2} y={sy + sh * 0.66} width={sw * 0.6} height={sh * 0.06} rx={3} /></g>}
      {screen === "kertas" && <g transform={`translate(${sx + sw / 2 - 40 * s} ${sy + sh / 2 - 40 * s}) scale(${0.75 * s})`}>{ICON.kertas(C.lcdDark)}</g>}
      {screen === "sinyal" && <g transform={`translate(${sx + sw / 2 - 42 * s} ${sy + sh / 2 - 40 * s}) scale(${0.75 * s})`}>{ICON.sinyal(C.lcdDark)}</g>}
      <rect x={x + W * 0.3} y={y + H * 0.5} width={W * 0.4} height={H * 0.07} rx={H * 0.035} fill="#55585F" />
      {keys}
    </g>
  );
}

// ---------- kartu footage (geser masuk dari kanan) ----------
interface Shot { src: string; ss?: number; pos?: string; fit?: "contain" | "cover"; tag?: string; from?: number; to?: number; badge?: { text: string; word: string } }
function Card({ id, shot, dur, first }: { id: string; shot: Shot; dur: number; first: boolean }) {
  const f = useCurrentFrame();
  const a = shot.from ?? 0, b = shot.to ?? dur;
  if (f < a - 1 || f > b + 14) return null;
  const s = first ? 1 : spr(f, a, 0.55);
  const leave = b < dur ? spr(f, b, 0.5) : 0;
  const x = (1 - s) * 1000 - leave * 260;
  const sc = (first ? 1 : 0.94 + 0.06 * s) * (1 - 0.08 * leave);
  const op = (first ? 1 : clamp01(s * 1.5)) * (1 - leave);
  const blur = Math.max(first ? 0 : (1 - s) * 14, leave * 14);
  const z = interpolate(f - a, [0, b - a + 14], [1.1, 1.0], cl);
  const bAt = shot.badge ? w(id, shot.badge.word) : 0;
  return (
    <div style={{ position: "absolute", left: 60, top: 250, width: 960, height: 1030, borderRadius: 56, overflow: "hidden", opacity: op, transform: `translateX(${x}px) scale(${sc})`,
      filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined, boxShadow: "0 40px 90px rgba(0,0,0,0.6)", border: `1px solid ${C.line}`, background: "#111" }}>
      {/\.(jpg|png)$/i.test(shot.src) ? (
        <>
          <Img src={staticFile(shot.src)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.25)", filter: "blur(40px) brightness(0.55)" }} />
          <Img src={staticFile(shot.src)} style={{ position: "absolute", left: 40, top: 40, width: 880, height: 950, objectFit: shot.fit ?? "contain", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${0.96 + (z - 1) * 0.8})` }} />
        </>
      ) : (
        <Video src={staticFile(shot.src)} muted startFrom={Math.round((shot.ss ?? 1) * FPS)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${z})` }} />
      )}
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35) 100%)" }} />
      {shot.tag && <div style={{ position: "absolute", top: 34, left: 34, background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: F, fontWeight: 600, fontSize: 30, letterSpacing: 1.5, padding: "10px 22px", borderRadius: 999 }}>{shot.tag}</div>}
      {shot.badge && (
        <div style={{ position: "absolute", left: 0, bottom: 60, width: "100%", display: "flex", justifyContent: "center" }}>
          <div style={{ ...enter(f, bAt - 2, { dx: 0, dy: 20, scale: 0.9 }), background: "rgba(28,28,30,0.78)", border: `1px solid ${C.line}`, borderRadius: 999, padding: "16px 34px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 16, height: 16, borderRadius: 9, background: C.green, boxShadow: `0 0 14px ${C.green}` }} />
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 56, color: "#fff", letterSpacing: -1 }}>{shot.badge.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
const SHOTS: Record<string, Shot[]> = {
  s02: [{ src: "arc_fredrik_idestam.png", tag: "ARSIP · Fredrik Idestam", badge: { text: "1865", word: "1865" } }, { src: "mk_9944.mp4", ss: 1, tag: "ILUSTRASI", badge: { text: "Finlandia", word: "finlandia" } }],
  s03: [{ src: "arc_nokianvirta_1.jpg", tag: "Sungai Nokianvirta, kota Nokia", fit: "cover", badge: { text: "Nokia", word: "nokia" } }, { src: "arc_mill_today.jpg", tag: "Pabrik kertas di kota Nokia, sekarang", fit: "cover" }],
  s06: [{ src: "arc_cable.jpg", tag: "Bekas pabrik kabel Nokia, Helsinki", fit: "cover" }, { src: "mk_47050.mp4", ss: 1, tag: "ILUSTRASI" }],
  s08: [{ src: "mk_39774.mp4", ss: 1, tag: "ILUSTRASI" }],
  s10: [{ src: "arc_nsn.jpg", tag: "Kantor jaringan Nokia, Espoo", fit: "cover" }, { src: "mk_1643.mp4", ss: 1, tag: "ILUSTRASI" }],
  s13: [{ src: "arc_nokia_3310_blue.jpg", tag: "Nokia 3310" }],
};
const CUT: Record<string, string> = { s02: "pabrik", s03: "dari", s06: "telekomunikasi", s10: "alat-alat" };
function shotsFor(id: string): Shot[] {
  const s = SHOTS[id], dur = SEG[id].dur;
  if (s.length === 1) return [{ ...s[0], from: 0, to: dur }];
  const c = w(id, CUT[id]) - 3;
  return [{ ...s[0], from: 0, to: c }, { ...s[1], from: c, to: dur }];
}
function Footage({ id }: { id: string }) {
  const dur = SEG[id].dur;
  return <AbsoluteFill>{shotsFor(id).map((s, i) => <Card key={i} id={id} shot={s} dur={dur} first={i === 0} />)}</AbsoluteFill>;
}

// ---------- caption gelap ----------
function groups(words: Seg["words"]) {
  const out: (typeof words)[number][][] = [];
  for (const x of words) {
    const g = out[out.length - 1], prev = g?.[g.length - 1];
    if (!g || g.length >= 4 || /[.,?!:]$/.test(prev!.text) || x.from - prev!.to > 8) out.push([x]);
    else g.push(x);
  }
  return out;
}
const ALL = SEGS.flatMap((s) => groups(s.words));
function Captions() {
  const f = useCurrentFrame();
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 14));
  if (i < 0) return null;
  const g = ALL[i];
  return (
    <div style={{ position: "absolute", top: 1345, left: 0, width: 1080, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ ...enter(f, g[0].from - 2, { dx: 0, dy: 14, scale: 0.97, blur: 8, resp: 0.4 }), background: "rgba(28,28,30,0.92)", border: `1px solid ${C.line}`, borderRadius: 40, padding: "20px 38px 24px", maxWidth: 940, textAlign: "center", boxShadow: "0 18px 44px rgba(0,0,0,0.5)" }}>
        <span style={{ fontFamily: F, fontWeight: 700, fontSize: 70, lineHeight: 1.12, letterSpacing: -1 }}>
          {g.map((x, j) => {
            const on = clamp01((f - x.from + 2) / 4);
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return <span key={j} style={{ color: now ? C.green : `rgba(255,255,255,${0.3 + 0.7 * on})` }}>{x.text.replace(/[,.]$/, "")}{j < g.length - 1 ? " " : ""}</span>;
          })}
        </span>
      </div>
    </div>
  );
}

// ---------- adegan MG ----------
function Hook({ id, cta }: { id: string; cta?: boolean }) {
  const f = useCurrentFrame();
  const kAt = cta ? 1e9 : w(id, "kertas");
  const pop = spr(f, cta ? 0 : -8, 0.7);
  const swap = ease(f, kAt - 6, kAt + 14);
  const float = Math.sin(f / 24) * 12;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: clamp01(pop * 1.4) * (1 - swap), transform: `translateX(${-swap * 300}px) scale(${0.88 + 0.12 * pop})`, filter: swap > 0.01 || pop < 0.99 ? `blur(${Math.max(swap, 1 - pop) * 14}px)` : undefined }}>
        <ellipse cx={540} cy={1230} rx={190} ry={22} fill="rgba(0,0,0,0.6)" />
        <g transform={`rotate(${-6 + Math.sin(f / 40) * 2} 540 760)`}><ClassicPhone cx={540} cy={760 + float} s={1.25} f={f} screen="bars" /></g>
      </svg>
      {!cta && swap > 0 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1300, opacity: swap, transform: `translateX(${(1 - swap) * 300}px)` }}>
          {[0, 1, 2].map((k) => (
            <div key={k} style={{ position: "absolute", left: 300 + k * 18, top: 360 + k * 26, width: 480, height: 640, borderRadius: 24, background: k === 2 ? "#F5F3EE" : k === 1 ? "#E6E3DC" : "#D6D2CA",
              transform: `rotate(${(k - 1) * 5 * swap}deg)`, boxShadow: "0 30px 60px rgba(0,0,0,0.5)" }}>
              {k === 2 && [0, 1, 2, 3, 4, 5].map((r) => <div key={r} style={{ position: "absolute", left: 60, top: 110 + r * 70, width: r === 5 ? 200 : 360, height: 14, borderRadius: 7, background: "#C9C4BA" }} />)}
            </div>
          ))}
        </div>
      )}
      {cta && <Chip text="Tulis di komentar" at={w(id, "tulis") - 2} y={250} size={56} />}
    </AbsoluteFill>
  );
}
function Merge() {
  const id = "s04", f = useCurrentFrame();
  const kr = w(id, "karet"), kb = w(id, "kabel"), yr = w(id, "1967");
  const m = ease(f, yr - 4, yr + 16);
  const items = [{ k: "kertas", l: "Nokia", at: 2 }, { k: "sepatu", l: "Karet", at: kr - 3 }, { k: "kabel", l: "Kabel", at: kb - 3 }];
  const size = 230 - 70 * m;
  return (
    <AbsoluteFill>
      <BigYear text="1967" at={yr} y={260} color={C.green} />
      {/* kartu wadah yang muncul saat bergabung */}
      <div style={{ position: "absolute", left: 140, top: 560, width: 800, height: 420, borderRadius: 60, background: C.card, border: "1px solid rgba(48,209,88,0.35)", opacity: m, transform: `scale(${0.92 + 0.08 * m})`, boxShadow: `0 0 60px rgba(48,209,88,${0.18 * m})` }} />
      {items.map((it, i) => {
        const xA = 230 + i * 310, xB = 340 + i * 200, x = xA + (xB - xA) * m;
        const y = 600 + 40 * m;
        const st = enter(f, it.at, { dx: 0, dy: 40, scale: 0.8, resp: 0.5 });
        return (
          <div key={i} style={{ position: "absolute", left: x - size / 2, top: y, width: size, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...st }}>
            <div style={{ width: size, height: size, borderRadius: size * 0.24, background: `linear-gradient(160deg, ${C.card2}, ${C.card})`, border: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 112 104">{ICON[it.k](C.green)}</svg>
            </div>
            <span style={{ fontFamily: F, fontWeight: 600, fontSize: 48, color: C.ink, opacity: 1 - m }}>{it.l}</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 880, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 60, color: C.ink, letterSpacing: -1, ...enter(f, yr + 8, { dx: 0, dy: 20 }) }}>Satu perusahaan</div>
    </AbsoluteFill>
  );
}
function Products() {
  const id = "s05", f = useCurrentFrame();
  const P = [{ k: "kertas", l: "Kertas", wd: "kertas" }, { k: "sepatu", l: "Sepatu bot", wd: "sepatu" }, { k: "ban", l: "Ban", wd: "ban" }, { k: "kabel", l: "Kabel", wd: "kabel" }];
  return (
    <AbsoluteFill>
      <Chip text="Produknya" at={0} y={250} />
      {P.map((p, i) => {
        const on = spr(f, w(id, p.wd) - 3, 0.45);
        const x = i % 2 ? 750 : 330, y = 440 + Math.floor(i / 2) * 420, size = 250;
        return (
          <div key={i} style={{ position: "absolute", left: x - size / 2, top: y, width: size, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, ...enter(f, 2 + i * 3, { dx: 0, dy: 40, scale: 0.85, resp: 0.5 }) }}>
            <div style={{ width: size, height: size, borderRadius: size * 0.24, background: `linear-gradient(160deg, ${C.card2}, ${C.card})`, display: "flex", alignItems: "center", justifyContent: "center",
              border: `1px solid rgba(48,209,88,${0.08 + 0.5 * clamp01(on)})`, boxShadow: `0 0 50px rgba(48,209,88,${0.25 * clamp01(on)})`, transform: `scale(${1 + 0.06 * Math.sin(Math.PI * clamp01(on))})` }}>
              <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 112 104">{ICON[p.k](on > 0.5 ? C.green : "rgba(255,255,255,0.35)")}</svg>
            </div>
            <span style={{ fontFamily: F, fontWeight: 600, fontSize: 48, color: on > 0.5 ? C.ink : C.sub }}>{p.l}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
}
function Peak() {
  const id = "s07", f = useCurrentFrame();
  const yr = w(id, "1998"), terb = w(id, "terbesar"), dek = w(id, "dekade");
  const bar = ease(f, dek - 14, dek + 10);
  return (
    <AbsoluteFill>
      <BigYear text="1998" at={yr} y={260} />
      <div style={{ position: "absolute", top: 520, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 68, color: C.ink, letterSpacing: -1, ...enter(f, terb - 6, { dx: 0, dy: 20 }) }}>Penjual HP terbesar</div>
      <div style={{ position: "absolute", top: 610, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 54, color: C.sub, ...enter(f, terb, { dx: 0, dy: 20 }) }}>di dunia</div>
      <div style={{ position: "absolute", left: 140, top: 860, width: 800, height: 220, borderRadius: 44, background: C.card, border: `1px solid ${C.line}`, ...enter(f, dek - 16, { dx: 0, dy: 40 }) }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: 70, height: 18, borderRadius: 9, background: C.card2 }} />
        <div style={{ position: "absolute", left: 60, top: 70, width: 680 * bar, height: 18, borderRadius: 9, background: `linear-gradient(90deg, ${C.green}, ${C.blue})`, boxShadow: `0 0 24px rgba(48,209,88,0.5)` }} />
        <div style={{ position: "absolute", left: 60, right: 60, top: 120, display: "flex", justifyContent: "center", fontFamily: F, fontWeight: 600, fontSize: 44, color: C.ink }}>sekitar satu dekade</div>
      </div>
    </AbsoluteFill>
  );
}
function Sold() {
  const id = "s09", f = useCurrentFrame();
  const yr = w(id, "2014"), ms = w(id, "microsoft");
  const move = ease(f, ms - 10, ms + 10);
  const card = (x: number, title: string, at: number, active: number) => (
    <div style={{ position: "absolute", left: x, top: 640, width: 400, height: 420, borderRadius: 50, background: C.card, border: `1px solid ${active > 0.5 ? "rgba(48,209,88,0.5)" : C.line}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", paddingBottom: 44, ...enter(f, at, { dx: 0, dy: 40 }) }}>
      <span style={{ fontFamily: F, fontWeight: 700, fontSize: 58, color: C.ink, letterSpacing: -1 }}>{title}</span>
    </div>
  );
  const px = 300 + (780 - 300) * move;
  return (
    <AbsoluteFill>
      <BigYear text="2014" at={yr} y={300} />
      {card(100, "Nokia", 0, 1 - move)}
      {card(580, "Microsoft", ms - 8, move)}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <path d="M470 850 L610 850" stroke={C.sub} strokeWidth={6} strokeLinecap="round" strokeDasharray="4 16" opacity={0.6} />
        <g transform={`translate(${px - 56} ${700 - Math.sin(move * Math.PI) * 60})`}>{ICON.hp(C.green)}</g>
      </svg>
      <div style={{ position: "absolute", top: 1110, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 50, color: C.sub, ...enter(f, ms, { dx: 0, dy: 16 }) }}>bisnis HP dijual</div>
    </AbsoluteFill>
  );
}
function Signal() {
  const id = "s11", f = useCurrentFrame();
  const sy = w(id, "sinyal"), nk = w(id, "nokia");
  const tx = 300, ty = 760, px = 790, py = 820;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", ...enter(f, 0, { dx: 80 }) }}>
        <g transform={`translate(${tx - 160} ${ty - 200}) scale(2.9)`}>{ICON.sinyal(C.green)}</g>
        {[0, 1, 2, 3].map((k) => {
          const p = ((f - sy + 6 + k * 9) % 36) / 36;
          if (f < sy - 6) return null;
          const x = tx + (px - tx) * p, y = ty - 110 + (py - ty + 60) * p;
          return <circle key={k} cx={x} cy={y} r={14} fill={C.green} opacity={Math.sin(p * Math.PI)} />;
        })}
        <g transform={`translate(${px} ${py}) rotate(8)`}><ClassicPhone cx={0} cy={0} s={0.7} f={f} screen="sinyal" /></g>
      </svg>
      <Chip text="Alat jaringan buatan Nokia" at={nk - 6} y={1150} dot={C.blue} size={44} />
    </AbsoluteFill>
  );
}
function Recap() {
  const id = "s12", f = useCurrentFrame();
  const steps = [{ k: "kertas", l: "Kertas", wd: "kertas" }, { k: "sepatu", l: "Sepatu bot", wd: "sepatu" }, { k: "hp", l: "HP", wd: "hp" }, { k: "sinyal", l: "Sinyal", wd: "sinyal" }];
  const bt = w(id, "bertahan");
  return (
    <AbsoluteFill>
      {steps.map((s, i) => {
        const at = w(id, s.wd) - 3, on = spr(f, at, 0.5);
        const y = 330 + i * 230;
        return (
          <div key={i} style={{ position: "absolute", left: 170, top: y, display: "flex", alignItems: "center", gap: 40, ...enter(f, at, { dx: 80 }) }}>
            <div style={{ width: 170, height: 170, borderRadius: 42, background: C.card, border: `1px solid ${i === 3 ? "rgba(48,209,88,0.6)" : C.line}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: i === 3 ? `0 0 40px rgba(48,209,88,${0.35 * on})` : undefined }}>
              <svg width={104} height={96} viewBox="0 0 112 104">{ICON[s.k](i === 3 ? C.green : C.ink)}</svg>
            </div>
            <span style={{ fontFamily: F, fontWeight: 700, fontSize: 68, color: C.ink, letterSpacing: -1 }}>{s.l}</span>
          </div>
        );
      })}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[0, 1, 2].map((i) => { const p = ease(f, w(id, steps[i + 1].wd) - 8, w(id, steps[i + 1].wd)); return <line key={i} x1={255} y1={330 + i * 230 + 180} x2={255} y2={330 + i * 230 + 180 + 40 * p} stroke={C.sub} strokeWidth={6} strokeLinecap="round" />; })}
      </svg>
      <Chip text="masih bertahan" at={bt - 4} y={1230 - 30} />
    </AbsoluteFill>
  );
}

const SCENES: Record<string, () => any> = {
  s01: () => <Hook id="s01" />, s02: () => <Footage id="s02" />, s03: () => <Footage id="s03" />, s04: () => <Merge />, s05: () => <Products />,
  s06: () => <Footage id="s06" />, s07: () => <Peak />, s08: () => <Footage id="s08" />, s09: () => <Sold />, s10: () => <Footage id="s10" />,
  s11: () => <Signal />, s12: () => <Recap />, s13: () => <><Footage id="s13" /><Chip text="Tulis di komentar" at={w("s13", "tulis") - 2} y={1150} size={52} /></>,
};

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/swoosh.wav", at: () => 0, db: -14 },
  { src: "sfx/swoosh.wav", at: () => at("s01", "kertas", -6), db: -14 },
  ...SEGS.slice(1).map((s) => ({ src: "sfx/swoosh.wav", at: () => s.from - 2, db: -19 })),
  { src: "sfx/chime.wav", at: () => at("s02", "1865"), db: -13 },
  { src: "sfx/tap.wav", at: () => at("s04", "karet"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s04", "kabel"), db: -12 },
  { src: "sfx/chime.wav", at: () => at("s04", "1967"), db: -13 },
  ...["kertas", "sepatu", "ban", "kabel"].map((wd) => ({ src: "sfx/tap.wav", at: () => at("s05", wd), db: -12 })),
  { src: "sfx/chime.wav", at: () => at("s07", "1998"), db: -13 },
  { src: "sfx/chime.wav", at: () => at("s09", "2014"), db: -13 },
  ...["kertas", "sepatu", "hp", "sinyal"].map((wd) => ({ src: "sfx/tap.wav", at: () => at("s12", wd), db: -12 })),
  { src: "sfx/chime.wav", at: () => at("s13", "tulis"), db: -11 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Backdrop />
      {SEGS.map((s, i) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur + OVER} name={s.id}>
          <Scene dur={s.id === "s13" ? s.dur + 99 : s.dur} first={i === 0}>{SCENES[s.id]()}</Scene>
        </Sequence>
      ))}
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-22} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="nokia-v2" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
