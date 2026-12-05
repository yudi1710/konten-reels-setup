import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, interpolate, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: pameran museum. Hijau tua, emas, krem. Judul serif, bingkai emas tipis, plakat keterangan,
// rel garis waktu di kiri yang bergulir ke tahun yang sedang diceritakan. Gerak pegas halus.
const C = { bg0: "#0B231B", bg1: "#123327", gold: "#C9A24A", gold2: "#E6CB83", cream: "#F3EBD8", dim: "rgba(243,235,216,0.45)", rust: "#C2562B", line: "rgba(201,162,74,0.35)" };
const SERIF = "Georgia";
const SANS = "Segoe UI Variable Display";
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pc = (x: number) => Math.min(99.5, Math.max(0, x));
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function spr(f: number, at: number, response = 0.6, damping = 0.88): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
function ease(f: number, a: number, b: number) {
  const x = clamp01((f - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function enter(f: number, at: number, dy = 30, resp = 0.6) {
  const s = spr(f, at, resp);
  return { opacity: clamp01(s * 1.5), transform: `translateY(${(1 - s) * dy}px)`, filter: s < 0.99 ? `blur(${((1 - s) * 10).toFixed(2)}px)` : undefined } as const;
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
const abs = (id: string, prefix: string, occ = 1) => SEG[id].from + w(id, prefix, occ);

// ---------- latar museum ----------
function Room() {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 60% 35%, ${C.bg1} 0%, ${C.bg0} 75%)` }}>
      {/* sorot lampu galeri yang bergeser pelan */}
      <div style={{ position: "absolute", left: 300 + Math.sin(f / 200) * 80, top: -200, width: 900, height: 1300, background: "radial-gradient(ellipse at center, rgba(230,203,131,0.10) 0%, rgba(230,203,131,0) 60%)" }} />
      <div style={{ position: "absolute", left: 0, top: 1640, width: 1080, height: 280, background: "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.35) 100%)" }} />
    </AbsoluteFill>
  );
}

// ---------- rel garis waktu (kiri) ----------
const NODES = [
  { label: "Abad 15", at: () => abs("s02", "abad") },
  { label: "1696", at: () => abs("s04", "1696") },
  { label: "1699", at: () => abs("s05", "1699") },
  { label: "1711", at: () => abs("s06", "1711") },
  { label: "1830", at: () => abs("s09", "1830") },
  { label: "1860", at: () => abs("s10", "1860") },
  { label: "1870-an", at: () => abs("s11", "1870-an") },
  { label: "1900", at: () => abs("s12", "1900") },
  { label: "Kini", at: () => abs("s13", "jadi") },
];
function Rail() {
  const f = useCurrentFrame();
  const ts = NODES.map((n) => n.at());
  // posisi gulir: ke node aktif, halus
  let pos = 0;
  ts.forEach((t, i) => { if (i > 0) pos += ease(f, t - 8, t + 12); });
  const GAP = 150, CY = 760;
  const show = clamp01(spr(f, ts[0] - 20, 0.8) * 1.4);
  const out = ease(f, SEG.s14.from, SEG.s14.from + 15);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 200, height: 1920, opacity: show * (1 - out) }}>
      <div style={{ position: "absolute", left: 62, top: 300, width: 2, height: 1000, background: `linear-gradient(180deg, rgba(201,162,74,0) 0%, ${C.gold} 25%, ${C.gold} 75%, rgba(201,162,74,0) 100%)`, opacity: 0.6 }} />
      {NODES.map((n, i) => {
        const y = CY + (i - pos) * GAP;
        if (y < 260 || y > 1300) return null;
        const active = f >= ts[i] - 8 && (i === NODES.length - 1 || f < ts[i + 1] - 8);
        const past = f >= ts[i] - 8;
        const k = clamp01(1 - Math.abs(y - CY) / 520);
        return (
          <div key={i} style={{ position: "absolute", left: 50, top: y - 13, display: "flex", alignItems: "center", gap: 14, opacity: 0.25 + 0.75 * k }}>
            <div style={{ width: 26, height: 26, borderRadius: 13, border: `3px solid ${C.gold}`, background: active ? C.gold : past ? "rgba(201,162,74,0.35)" : C.bg0, boxShadow: active ? "0 0 24px rgba(230,203,131,0.7)" : undefined }} />
            <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: active ? 40 : 30, color: active ? C.gold2 : past ? C.cream : C.dim, whiteSpace: "nowrap" }}>{n.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- bingkai pameran + plakat ----------
interface Ex { src: string; ss?: number; fit?: "cover" | "contain"; pos?: string; plate?: string; from?: number; to?: number; box?: [number, number, number, number] }
function Exhibit({ ex, dur }: { ex: Ex; dur: number }) {
  const f = useCurrentFrame();
  const a = ex.from ?? 0, b = ex.to ?? dur;
  if (f < a - 1 || f > b + 12) return null;
  const s = spr(f, a, 0.65);
  const out = b < dur ? ease(f, b - 2, b + 10) : 0;
  const [x, y, wd, ht] = ex.box ?? [250, 300, 740, 900];
  const z = interpolate(f - a, [0, b - a + 12], [1.0, 1.08], cl);
  const isImg = /\.(jpg|png)$/i.test(ex.src);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: wd, opacity: clamp01(s * 1.5) * (1 - out), transform: `translateY(${(1 - s) * 40 - out * 30}px) scale(${0.97 + 0.03 * s})`, filter: s < 0.99 || out > 0.01 ? `blur(${Math.max((1 - s) * 12, out * 10).toFixed(2)}px)` : undefined }}>
      <div style={{ width: wd, height: ht, padding: 10, background: `linear-gradient(135deg, ${C.gold2}, ${C.gold} 40%, #8E6E2A)`, boxShadow: "0 40px 80px rgba(0,0,0,0.55)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#1a1a14" }}>
          {isImg ? (
            <>
              {ex.fit === "contain" && <Img src={staticFile(ex.src)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.3)", filter: "blur(34px) brightness(0.45) sepia(0.4)" }} />}
              <Img src={staticFile(ex.src)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: ex.fit ?? "cover", objectPosition: ex.pos ?? "50% 50%", transform: `scale(${z})` }} />
            </>
          ) : (
            <Video src={staticFile(ex.src)} muted startFrom={Math.round((ex.ss ?? 1) * FPS)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: ex.pos ?? "50% 50%", transform: `scale(${z})` }} />
          )}
        </div>
      </div>
      {ex.plate && (
        <div style={{ marginTop: 18, marginLeft: 10, display: "inline-block", background: C.cream, color: "#2A2418", padding: "10px 18px", fontFamily: SANS, fontWeight: 600, fontSize: 28, borderLeft: `6px solid ${C.gold}`, ...enter(f, a + 10, 12) }}>{ex.plate}</div>
      )}
    </div>
  );
}

// ---------- teks museum ----------
function Year({ text, at, y = 250, x = 250, size = 200, color = C.gold2 }: { text: string; at: number; y?: number; x?: number; size?: number; color?: string }) {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", left: x, top: y, fontFamily: SERIF, fontWeight: 700, fontSize: size, color, letterSpacing: -4, lineHeight: 1, textShadow: "0 10px 40px rgba(0,0,0,0.5)", ...enter(f, at - 3, 50) }}>{text}</div>;
}
function Title({ text, at, y, x = 250, size = 76, color = C.cream, italic }: { text: string; at: number; y: number; x?: number; size?: number; color?: string; italic?: boolean }) {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", left: x, top: y, width: 780, fontFamily: SERIF, fontStyle: italic ? "italic" : "normal", fontWeight: 700, fontSize: size, color, lineHeight: 1.1, ...enter(f, at - 3, 24) }}>{text}</div>;
}

// ---------- caption museum ----------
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
  const i = ALL.findIndex((g, n) => f >= g[0].from - 2 && f < Math.min((ALL[n + 1]?.[0].from ?? 1e9) - 2, g[g.length - 1].to + 12));
  if (i < 0) return null;
  const g = ALL[i];
  const s = spr(f, g[0].from - 2, 0.4);
  if (s < 0.005) return null;
  return (
    <div style={{ position: "absolute", top: 1345, left: 250, width: 720 }}>
      <div data-raea-role="caption" style={{ display: "inline-block", background: "rgba(8,26,20,0.92)", borderLeft: `8px solid ${C.gold}`, padding: "16px 26px 20px", opacity: clamp01(s * 1.5), transform: `translateY(${(1 - s) * 14}px)` }}>
        <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 60, lineHeight: 1.15, letterSpacing: -0.5 }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            return <span key={j} style={{ color: now ? C.gold2 : f >= x.from - 1 ? C.cream : "rgba(243,235,216,0.35)" }}>{x.text.replace(/[,.]$/, "")}{j < g.length - 1 ? " " : ""}</span>;
          })}
        </span>
      </div>
    </div>
  );
}

// ---------- peta skematis rute kopi ----------
const PLACES: Record<string, [number, number, string]> = {
  amsterdam: [330, 380, "Amsterdam"], etiopia: [400, 900, "Etiopia"], yaman: [520, 800, "Yaman · Mokha"], india: [700, 820, "India"], batavia: [900, 1060, "Batavia"],
};
function RouteMap({ legs, nodes, title }: { legs: { a: string; b: string; at: number }[]; nodes: { k: string; at: number; pulse?: boolean }[]; title?: string }) {
  const f = useCurrentFrame();
  const show = spr(f, 0, 0.7);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: clamp01(show * 1.5) }}>
      <div style={{ position: "absolute", left: 250, top: 300, width: 740, height: 900, border: `2px solid ${C.line}`, background: "rgba(0,0,0,0.18)" }} />
      <div style={{ position: "absolute", left: 270, top: 316, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: C.gold }}>PETA SKEMATIS{title ? " · " + title : ""}</div>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {legs.map((l, i) => {
          const [x1, y1] = PLACES[l.a], [x2, y2] = PLACES[l.b];
          const p = ease(f, l.at - 4, l.at + 22);
          const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 120;
          const len = 900;
          return <path key={i} d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`} stroke={C.gold2} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${p * len} ${len * 2}`} />;
        })}
        {nodes.map((n, i) => {
          const [x, y] = PLACES[n.k];
          const s = spr(f, n.at - 3, 0.5);
          const pulse = n.pulse ? (f - n.at) % 30 / 30 : 0;
          return (
            <g key={i} opacity={clamp01(s * 1.5)}>
              {n.pulse && f > n.at && <circle cx={x} cy={y} r={14 + 40 * pulse} fill="none" stroke={C.gold2} strokeWidth={3} opacity={1 - pulse} />}
              <circle cx={x} cy={y} r={14 * s} fill={C.gold2} />
            </g>
          );
        })}
      </svg>
      {nodes.map((n, i) => {
        const [x, y, label] = PLACES[n.k];
        const right = x > 760;
        return <div key={i} style={{ position: "absolute", top: y + 22, left: right ? undefined : x - 20, right: right ? 1080 - x - 30 : undefined, fontFamily: SERIF, fontWeight: 700, fontSize: 40, color: C.cream, ...enter(f, n.at, 14) }}>{label}</div>;
      })}
    </div>
  );
}

// ---------- adegan ----------
const PH = {
  ethiopia: "ethiopia.jpg", preanger: "kebun_preanger.jpg", voc: "voc_huis.jpg", drogen: "drogen.jpg", ships: "voc_ships.jpg", amsterdam: "wegen.jpg",
  multatuli: "multatuli.jpg", rust1911: "rust_leaf.jpg", rustleaf: "rust_leaf.jpg", robusta: "robusta.jpg", robusta1912: "kebun_preanger.jpg", wegen: "wegen.jpg",
};
function S01() {
  const id = "s01", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: "mk_7983.mp4", ss: 1, box: [250, 300, 740, 760] }} dur={999} />
      <Title text="Java" at={w(id, "java")} y={1090} size={170} color={C.gold2} italic />
      <Title text="= Pulau Jawa" at={w(id, "pulau")} y={1170} x={630} size={50} color={C.cream} />
    </AbsoluteFill>
  );
}
function S02() {
  const id = "s02", f = useCurrentFrame(), ya = w(id, "yaman");
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: PH.ethiopia, fit: "cover", plate: "Biji kopi Harar, Etiopia", to: ya - 14 }} dur={SEG[id].dur} />
      {f >= ya - 16 && <Sequence from={ya - 16} layout="none"><RouteMap title="ASAL KOPI" nodes={[{ k: "etiopia", at: 0 }, { k: "yaman", at: 16 }]} legs={[{ a: "etiopia", b: "yaman", at: 14 }]} /></Sequence>}
    </AbsoluteFill>
  );
}
function S03() {
  const id = "s03", mk = w(id, "mokha");
  return <RouteMap title="ASAL KOPI" nodes={[{ k: "etiopia", at: -30 }, { k: "yaman", at: mk - 4, pulse: true }]} legs={[{ a: "etiopia", b: "yaman", at: -40 }]} />;
}
function S04() {
  const id = "s04", f = useCurrentFrame();
  const ind = w(id, "india"), ban = w(id, "banjir");
  const flood = ease(f, ban - 2, ban + 20);
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: PH.ships, fit: "cover", plate: "Kapal-kapal VOC, lukisan sekitar 1702", to: ind - 6 }} dur={SEG[id].dur} />
      {f >= ind - 8 && <Sequence from={ind - 8} layout="none"><RouteMap title="BIBIT PERTAMA" nodes={[{ k: "india", at: 0 }, { k: "batavia", at: 30 }]} legs={[{ a: "india", b: "batavia", at: 22 }]} /></Sequence>}
      {flood > 0 && (
        <>
          <div style={{ position: "absolute", left: 260, top: 1190 - 880 * flood * 0.55, width: 720, height: 898 * flood * 0.55, background: "linear-gradient(180deg, rgba(60,110,140,0.75), rgba(25,60,85,0.9))" }} />
          <div style={{ position: "absolute", left: 250, top: 640, width: 740, textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 120, color: C.cream, ...enter(f, ban + 4, 30) }}>Gagal.</div>
        </>
      )}
    </AbsoluteFill>
  );
}
function S05() {
  const id = "s05", f = useCurrentFrame(), tb = w(id, "tumbuh");
  const g = ease(f, tb - 6, tb + 26);
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: PH.preanger, fit: "cover", plate: "Kebun kopi di Priangan, Jawa · arsip KITLV", box: [250, 520, 740, 680] }} dur={SEG[id].dur} />
      <Year text="1699" at={w(id, "1699")} y={290} />
      <svg width={300} height={260} style={{ position: "absolute", left: 720, top: 250 }}>
        <path d={`M 150 240 L 150 ${240 - 150 * g}`} stroke={C.gold2} strokeWidth={10} strokeLinecap="round" />
        <path d={`M 150 ${200 - 80 * g} C ${150 - 80 * g} ${180 - 110 * g} ${150 - 100 * g} ${140 - 90 * g} ${150 - 40 * g} ${130 - 100 * g} C 150 ${150 - 100 * g} 150 ${170 - 90 * g} 150 ${200 - 80 * g} Z`} fill={C.gold} opacity={g} />
        <path d={`M 150 ${170 - 70 * g} C ${150 + 80 * g} ${150 - 100 * g} ${150 + 100 * g} ${110 - 80 * g} ${150 + 40 * g} ${100 - 90 * g} C 150 ${120 - 90 * g} 150 ${140 - 80 * g} 150 ${170 - 70 * g} Z`} fill={C.gold2} opacity={g} />
      </svg>
    </AbsoluteFill>
  );
}
function S06() {
  const id = "s06", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: PH.voc, fit: "cover", plate: "Oost-Indisch Huis, kantor VOC di Amsterdam · gravur 1663", box: [250, 520, 740, 680] }} dur={SEG[id].dur} />
      <Year text="1711" at={w(id, "1711")} y={290} />
      <Title text="lelang pertama" at={w(id, "dilelang")} y={400} x={640} size={44} color={C.gold} italic />
    </AbsoluteFill>
  );
}
function S07() {
  const id = "s07", f = useCurrentFrame(), sb = w(id, "sebagian");
  const p = ease(f, sb - 6, sb + 22);
  const R = 150, cx = 830, cy = 400, a0 = Math.PI, a1 = Math.PI + Math.PI * 0.9 * p;
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: PH.wegen, fit: "cover", plate: "Penimbangan panen kopi di Klaten · arsip KITLV", box: [250, 560, 740, 640] }} dur={SEG[id].dur} />
      <Title text="Laku keras" at={w(id, "laku")} y={300} size={90} />
      <svg width={1080} height={600} style={{ position: "absolute", top: 0, ...enter(f, sb - 8, 20) }}>
        <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`} stroke="rgba(243,235,216,0.15)" strokeWidth={26} fill="none" />
        <path d={`M ${cx + Math.cos(a0) * R} ${cy + Math.sin(a0) * R} A ${R} ${R} 0 0 1 ${cx + Math.cos(a1) * R} ${cy + Math.sin(a1) * R}`} stroke={C.gold2} strokeWidth={26} fill="none" strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", left: 680, top: 420, width: 300, textAlign: "center", fontFamily: SANS, fontWeight: 600, fontSize: 32, color: C.cream, lineHeight: 1.2, ...enter(f, sb, 14) }}>sebagian besar pasar Amsterdam</div>
    </AbsoluteFill>
  );
}
function S08() {
  const id = "s08", f = useCurrentFrame(), jv = w(id, "java");
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: "mk_43944.mp4", ss: 1, box: [250, 300, 740, 760] }} dur={SEG[id].dur} />
      <Title text="“a cup of Java”" at={jv - 2} y={1100} size={84} color={C.gold2} italic />
    </AbsoluteFill>
  );
}
function S09() {
  const id = "s09", f = useCurrentFrame(), yr = w(id, "1830"), tp = w(id, "tanam"), pet = w(id, "petani");
  return (
    <AbsoluteFill>
      <Title text="Sisi gelap" at={w(id, "sisi")} y={290} size={64} color={C.dim} italic />
      <Year text="1830" at={yr} y={360} size={170} color={C.cream} />
      <Title text="TANAM PAKSA" at={tp} y={545} x={250} size={54} color={C.rust} />
      <Exhibit ex={{ src: PH.drogen, fit: "cover", plate: "Pengeringan kopi di Banyuwangi · arsip KITLV", box: [250, 640, 740, 560] }} dur={SEG[id].dur} />
          </AbsoluteFill>
  );
}
function S10() {
  const id = "s10", f = useCurrentFrame(), mh = w(id, "max"), mt = w(id, "multatuli");
  const bs = spr(f, mh - 4, 0.6);
  return (
    <AbsoluteFill>
      <Year text="1860" at={w(id, "1860")} y={290} size={170} />
      {/* sampul buku (digambar) */}
      <div style={{ position: "absolute", left: 250, top: 560, width: 360, height: 520, background: "linear-gradient(135deg, #5B1F1A, #3A1310)", boxShadow: "0 30px 60px rgba(0,0,0,0.6)", border: `3px solid ${C.gold}`, opacity: clamp01(bs * 1.5), transform: `translateY(${(1 - bs) * 40}px) rotate(${-4 + 4 * bs}deg)` }}>
        <div style={{ position: "absolute", inset: 18, border: `1px solid ${C.gold}` }} />
        <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", fontFamily: SERIF, fontWeight: 700, fontSize: 58, color: C.gold2, lineHeight: 1.05 }}>Max<br />Havelaar</div>
        <div style={{ position: "absolute", bottom: 70, width: "100%", textAlign: "center", fontFamily: SERIF, fontStyle: "italic", fontSize: 34, color: C.gold }}>Multatuli</div>
      </div>
      <Exhibit ex={{ src: PH.multatuli, fit: "cover", pos: "50% 25%", plate: "Multatuli · lukisan 1874", box: [640, 560, 350, 520], from: mt - 4 }} dur={SEG[id].dur} />
    </AbsoluteFill>
  );
}
function S11() {
  const id = "s11", f = useCurrentFrame(), kd = w(id, "karat"), hc = w(id, "hancur");
  const spots = Array.from({ length: 16 }, (_, i) => ({ x: 200 + ((i * 97) % 380), y: 120 + ((i * 151) % 360), r: 14 + (i % 4) * 7 }));
  return (
    <AbsoluteFill>
            <Exhibit ex={{ src: PH.rustleaf, fit: "cover", plate: "Daun kopi terserang karat", box: [250, 300, 740, 760] }} dur={SEG[id].dur} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {f >= hc - 6 && spots.map((s, i) => { const k = spr(f, hc - 6 + i * 2, 0.5); return <circle key={i} cx={250 + s.x} cy={300 + s.y} r={s.r * k} fill={C.rust} opacity={0.55 * clamp01(k)} />; })}
      </svg>
      <Title text="karat daun" at={kd} y={1185} size={80} color={C.rust} italic />
    </AbsoluteFill>
  );
}
function S12() {
  const id = "s12", f = useCurrentFrame(), rb = w(id, "robusta"), tah = w(id, "tahan"), dom = w(id, "didominasi");
  return (
    <AbsoluteFill>
      <Year text="1900" at={w(id, "1900")} y={290} size={170} />
      <Title text="Robusta" at={rb} y={330} x={680} size={70} color={C.gold2} italic />
            <Exhibit ex={{ src: PH.robusta, fit: "cover", plate: "Buah kopi robusta", box: [250, 560, 740, 640] }} dur={SEG[id].dur} />
      <Title text="lebih tahan penyakit" at={tah} y={430} x={680} size={36} color={C.cream} />
    </AbsoluteFill>
  );
}
function S13() {
  const id = "s13", f = useCurrentFrame(), tr = w(id, "tiga");
  const yr = Math.round(interpolate(ease(f, tr - 20, tr + 14), [0, 1], [1696, 2026]));
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: "mk_24762.mp4", ss: 1, box: [250, 520, 740, 680] }} dur={SEG[id].dur} />
      <div style={{ position: "absolute", left: 250, top: 290, fontFamily: SERIF, fontWeight: 700, fontSize: 150, color: C.gold2, letterSpacing: -3, ...enter(f, tr - 22, 30) }}>1696 → {yr}</div>
    </AbsoluteFill>
  );
}
function S14() {
  const id = "s14", f = useCurrentFrame();
  const opts = [["Robusta", "robusta"], ["Arabika", "arabika"], ["Kopi sachet", "sachet"]] as const;
  return (
    <AbsoluteFill>
      <Exhibit ex={{ src: "mk_4982.mp4", ss: 1, box: [140, 300, 800, 620] }} dur={999} />
      {opts.map(([t, k], i) => (
        <div key={i} style={{ position: "absolute", left: 140 + i * 0, top: 990 + i * 110, display: "flex", alignItems: "center", gap: 18, ...enter(f, w(id, k) - 3, 20) }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: C.gold2 }} />
          <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 64, color: C.cream }}>{t}</span>
        </div>
      ))}
      <div style={{ position: "absolute", left: 540, top: 1100, background: C.gold, color: C.bg0, fontFamily: SANS, fontWeight: 800, fontSize: 46, padding: "16px 28px", ...enter(f, w(id, "jawab") - 3, 20) }}>Jawab di komentar</div>
    </AbsoluteFill>
  );
}
const SCENES: Record<string, () => any> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SEGS.slice(1).map((s) => ({ src: "sfx/swoosh.wav", at: () => s.from - 3, db: -20 })),
  ...NODES.map((n) => ({ src: "sfx/chime.wav", at: () => n.at(), db: -15 })),
  { src: "sfx/press.wav", at: () => at("s04", "banjir", 2), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s01", "java"), db: -11 },
  { src: "sfx/tap.wav", at: () => at("s14", "jawab"), db: -10 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.bg0 }}>
      <Room />
      {SEGS.map((s) => {
        const Comp = SCENES[s.id];
        return <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Comp /></Sequence>;
      })}
      <Rail />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-21} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="kopi" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
