import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, interpolate, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: Swiss design. Putih tulang, hitam, merah. Tipografi raksasa yang muncul dari balik masker,
// kotak tajam tanpa sudut bulat, garis grid tipis, blok merah menyapu layar di momen kunci.
// Gerak tetap halus: pegas teredam, tanpa pantulan.
const C = { paper: "#F2F1EC", ink: "#111111", red: "#E4002B", mid: "#8A8A85", line: "rgba(17,17,17,0.10)", white: "#FFFFFF" };
const F = "Segoe UI Variable Display";
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pc = (x: number) => Math.min(99.5, Math.max(0, x)); // masker 100% tidak didukung renderer
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function spr(f: number, at: number, response = 0.5, damping = 0.88): number {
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
  for (const x of s.words) if (norm(x.text).startsWith(norm(prefix)) && ++n === occ) return x.from - s.from;
  throw new Error(`kata "${prefix}" tidak ada di ${id}`);
}

// ---------- latar: kertas + grid 6 kolom ----------
function Grid() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      {[1, 2, 3, 4, 5].map((i) => <div key={i} style={{ position: "absolute", left: i * 180, top: 0, width: 1, height: 1920, background: C.line }} />)}
      <div style={{ position: "absolute", left: 0, top: 230, width: 1080, height: 1, background: C.line }} />
      <div style={{ position: "absolute", left: 0, top: 1300, width: 1080, height: 1, background: C.line }} />
    </AbsoluteFill>
  );
}
function Index({ n }: { n: number }) {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 64, top: 246, fontFamily: F, fontWeight: 700, fontSize: 30, color: C.red, letterSpacing: 2, opacity: clamp01(spr(f, 0) * 1.4) }}>
      {String(n).padStart(2, "0")}<span style={{ color: C.mid }}> / 14</span>
    </div>
  );
}

// ---------- kata raksasa dari balik masker ----------
function Big({ text, at, x = 64, y, size = 230, color = C.ink, exitAt, align = "left" }: { text: string; at: number; x?: number; y: number; size?: number; color?: string; exitAt?: number; align?: "left" | "center" }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45);
  const out = exitAt != null ? ease(f, exitAt, exitAt + 8) : 0;
  return (
    <div style={{ position: "absolute", top: y, left: align === "center" ? 0 : x, width: align === "center" ? 1080 : undefined, textAlign: align, overflow: "hidden", height: size * 1.08 }}>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.045, color, transform: `translateY(${(1 - s) * 105 - out * 105}%)` }}>{text}</div>
    </div>
  );
}
function Label({ text, at, x = 64, y, color = C.ink, size = 40 }: { text: string; at: number; x?: number; y: number; color?: string; size?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.5);
  return <div style={{ position: "absolute", left: x, top: y, fontFamily: F, fontWeight: 600, fontSize: size, color, letterSpacing: 1, opacity: clamp01(s * 1.5), transform: `translateX(${(1 - s) * 30}px)` }}>{text}</div>;
}

// ---------- bingkai media tajam, terbuka dari kiri ----------
interface Shot { src: string; ss?: number; pos?: string; fit?: "contain" | "cover"; tag?: string; from?: number; to?: number; box?: [number, number, number, number] }
function Frame({ shot, dur, first }: { shot: Shot; dur: number; first?: boolean }) {
  const f = useCurrentFrame();
  const a = shot.from ?? 0, b = shot.to ?? dur;
  if (f < a - 1 || f > b + 10) return null;
  const [x, y, wd, ht] = shot.box ?? [64, 300, 952, 960];
  const open = first ? 1 : spr(f, a, 0.5);
  const close = b < dur ? ease(f, b - 2, b + 8) : 0;
  const z = interpolate(f - a, [0, b - a + 10], [1.12, 1.0], cl);
  if (open < 0.005) return null;
  const isImg = /\.(jpg|png)$/i.test(shot.src);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: wd, height: ht, overflow: "hidden", background: C.ink,
      clipPath: `inset(0 ${pc((1 - open) * 100)}% 0 ${pc(close * 100)}%)` }}>
      {isImg ? (
        <>
          {shot.fit === "contain" && <Img src={staticFile(shot.src)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.3)", filter: "blur(36px) brightness(0.5)" }} />}
          <Img src={staticFile(shot.src)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: shot.fit ?? "cover", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${z})` }} />
        </>
      ) : (
        <Video src={staticFile(shot.src)} muted startFrom={Math.round((shot.ss ?? 1) * FPS)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: shot.pos ?? "50% 50%", transform: `scale(${z})` }} />
      )}
      {shot.tag && <div style={{ position: "absolute", left: 0, top: 0, background: C.ink, color: C.white, fontFamily: F, fontWeight: 700, fontSize: 28, letterSpacing: 2, padding: "12px 20px" }}>{shot.tag}</div>}
    </div>
  );
}

// ---------- blok merah menyapu (transisi di momen kunci) ----------
function Sweep({ at }: { at: number }) {
  const f = useCurrentFrame();
  const a = ease(f, at, at + 9), b = ease(f, at + 9, at + 18);
  if (a <= 0 || b >= 1) return null;
  // naik menutup dari bawah, lalu terbuka ke atas
  return <div style={{ position: "absolute", left: 0, top: (1 - a) * 1920, width: 1080, height: Math.max(0, 1920 * (a - b)), background: C.red }} />;
}

// ---------- caption: pita hitam, kata aktif berlatar merah ----------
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
  const s = spr(f, g[0].from - 2, 0.35);
  if (s < 0.005) return null;
  return (
    <div style={{ position: "absolute", top: 1350, left: 64, width: 900 }}>
      <div data-raea-role="caption" style={{ display: "inline-block", background: C.ink, padding: "18px 26px 22px", clipPath: `inset(0 ${pc((1 - s) * 100)}% 0 0)` }}>
        <span style={{ fontFamily: F, fontWeight: 700, fontSize: 68, lineHeight: 1.15, letterSpacing: -1 }}>
          {g.map((x, j) => {
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            const on = f >= x.from - 1;
            return <span key={j} style={{ color: on ? C.white : "rgba(255,255,255,0.35)", background: now ? C.red : "transparent", padding: "0 6px", margin: "0 -6px" }}>{x.text.replace(/[,.]$/, "")}{j < g.length - 1 ? " " : ""}</span>;
          })}
        </span>
      </div>
    </div>
  );
}

// ---------- gambar: kait dan simpul ----------
function hookPath(x: number, y: number, h: number, flip = false) {
  const s = flip ? -1 : 1;
  return `M ${x} ${y} L ${x} ${y - h} C ${x} ${y - h - 28} ${x + 34 * s} ${y - h - 28} ${x + 34 * s} ${y - h + 6}`;
}
function loopPath(x: number, y: number, r: number) {
  return `M ${x - r} ${y} C ${x - r} ${y + r * 2.2} ${x + r} ${y + r * 2.2} ${x + r} ${y}`;
}

// ---------- adegan ----------
function S01() {
  const id = "s01", f = useCurrentFrame();
  const nasa = w(id, "nasa"), sal = w(id, "salah");
  const red = ease(f, sal - 3, sal + 6);
  return (
    <AbsoluteFill>
      <Frame shot={{ src: SH.shoes, fit: "cover", box: [64, 300, 952, 960] }} dur={999} first />
      <Big text="NASA?" at={nasa - 3} y={980} size={250} color={C.white} />
      {red > 0.001 && <div style={{ position: "absolute", left: 0, top: (1 - red) * 1920, width: 1080, height: 1920 * red + 2, background: C.red }} />}
      {red > 0 && <Big text="SALAH." at={sal - 1} y={720} size={270} color={C.white} align="center" />}
    </AbsoluteFill>
  );
}
function S02() {
  const id = "s02", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Frame shot={{ src: "mk_4283.mp4", ss: 1, tag: "ILUSTRASI", box: [64, 300, 952, 700] }} dur={SEG[id].dur} />
      <Big text="1941" at={w(id, "1941") - 3} y={1010} size={260} color={C.red} />
      <Label text="ALPEN — SWISS" at={w(id, "alpen") - 2} x={600} y={1110} size={44} />
    </AbsoluteFill>
  );
}
function S03() {
  const id = "s03", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Frame shot={{ src: "mk_15123.mp4", ss: 1, tag: "ILUSTRASI", box: [64, 300, 952, 760] }} dur={SEG[id].dur} />
      <Big text="George" at={w(id, "george") - 3} y={1070} size={120} />
      <Big text="de Mestral" at={w(id, "george") + 1} y={1180} size={120} color={C.red} exitAt={999} />
      <Label text="INSINYUR" at={w(id, "insinyur") - 2} x={760} y={1095} size={40} color={C.mid} />
    </AbsoluteFill>
  );
}
function S04() {
  const id = "s04", f = useCurrentFrame();
  const nem = w(id, "nempel");
  // biji berduri melayang lalu menempel
  const burrs = Array.from({ length: 9 }, (_, i) => ({ x: 140 + ((i * 271) % 800), y: 420 + ((i * 337) % 640), r: 34 + (i % 3) * 10 }));
  return (
    <AbsoluteFill>
      <Frame shot={{ src: SH.burrs, fit: "cover", tag: "FOTO ASLI · BIJI BURDOCK", box: [64, 300, 952, 960] }} dur={SEG[id].dur} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {burrs.map((b, i) => {
          const s = spr(f, nem - 6 + i * 2, 0.4);
          if (s <= 0) return null;
          return (
            <g key={i} transform={`translate(${b.x} ${b.y}) scale(${s})`} opacity={0.95}>
              <circle r={b.r} fill={C.red} />
              {Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * 6.283; return <path key={k} d={`M ${Math.cos(a) * b.r} ${Math.sin(a) * b.r} L ${Math.cos(a) * (b.r + 18)} ${Math.sin(a) * (b.r + 18)} l ${Math.cos(a + 1.6) * 8} ${Math.sin(a + 1.6) * 8}`} stroke={C.red} strokeWidth={5} fill="none" strokeLinecap="round" />; })}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
}
function S05() {
  const id = "s05", f = useCurrentFrame();
  const mk = w(id, "mikroskop");
  const zoom = ease(f, mk + 4, SEG[id].dur + 6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${1 + zoom * 2.4})`, transformOrigin: "540px 700px", opacity: 1 - zoom * 0.9 }}>
        <Frame shot={{ src: "mk_4773.mp4", ss: 2, tag: zoom < 0.05 ? "ILUSTRASI" : undefined, box: [64, 300, 952, 960] }} dur={999} />
      </div>
      {/* lingkaran lensa membesar = zoom tembus */}
      <div style={{ position: "absolute", left: 540 - 60 - zoom * 900, top: 700 - 60 - zoom * 900, width: 120 + zoom * 1800, height: 120 + zoom * 1800, borderRadius: 9999, background: C.ink, opacity: clamp01(zoom * 3) }} />
    </AbsoluteFill>
  );
}
function S06() {
  const id = "s06", f = useCurrentFrame();
  const kait = w(id, "kait"), simpul = w(id, "simpul"), nyang = w(id, "nyangkut");
  // tampilan mikroskop: latar hitam, satu kait raksasa masuk ke simpul
  const appear = spr(f, 0, 0.6);
  const hook = ease(f, 0, kait + 4);
  const catchP = ease(f, nyang - 6, nyang + 10);
  const loopIn = spr(f, simpul - 8, 0.5);
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <circle cx={540} cy={760} r={470} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={3} />
        {[-1, 0, 1].map((k) => <line key={k} x1={540 + k * 160} y1={300} x2={540 + k * 160} y2={1220} stroke="rgba(255,255,255,0.05)" strokeWidth={2} />)}
        {/* serat simpul (loop) */}
        <g opacity={clamp01(loopIn * 1.5)} transform={`translate(0 ${(1 - loopIn) * 60})`}>
          <path d={loopPath(600, 700 - 70 * catchP, 90)} stroke={C.white} strokeWidth={22} fill="none" strokeLinecap="round" />
          <path d="M 300 700 C 420 690 470 700 510 700 M 690 700 C 760 700 820 690 900 700" stroke={C.white} strokeWidth={22} fill="none" strokeLinecap="round" opacity={0.85} />
        </g>
        {/* kait: tergambar, lalu naik mengait */}
        <path d={`M 470 1180 L 470 ${880 - 150 * catchP} C 470 ${770 - 150 * catchP} 610 ${770 - 150 * catchP} 610 ${870 - 150 * catchP}`} stroke={C.red} strokeWidth={30} fill="none" strokeLinecap="round"
          strokeDasharray={`${hook * 1000} 1200`} opacity={appear} />
      </svg>
      <Big text="KAIT" at={kait - 3} y={260} size={150} color={C.red} />
      <Big text="SIMPUL" at={simpul - 3} y={1110} x={560} size={120} color={C.white} />
      <Frame shot={{ src: SH.micro, fit: "cover", tag: "FOTO MIKROSKOP", box: [64, 1060, 400, 260], from: nyang + 2 }} dur={SEG[id].dur} />
    </AbsoluteFill>
  );
}
function S07() {
  const id = "s07", f = useCurrentFrame();
  const satu = w(id, "satu"), lain = w(id, "lain");
  const press = ease(f, lain + 2, lain + 12);
  const topY = 520 + press * 150, botY = 960 - press * 150;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {/* strip kait */}
        <g opacity={clamp01(spr(f, satu - 4) * 1.5)} transform={`translate(${(1 - spr(f, satu - 4)) * -200} 0)`}>
          <rect x={90} y={topY - 70} width={900} height={70} fill={C.red} />
          {Array.from({ length: 14 }, (_, i) => <path key={i} d={hookPath(130 + i * 62, topY + 10, -40, i % 2 === 1).replace(/L ([\d.]+) ([\d.-]+)/, (_, a, b) => `L ${a} ${topY + 40}`)} stroke={C.red} strokeWidth={8} fill="none" strokeLinecap="round" />)}
        </g>
        {/* strip simpul */}
        <g opacity={clamp01(spr(f, lain - 4) * 1.5)} transform={`translate(${(1 - spr(f, lain - 4)) * 200} 0)`}>
          <rect x={90} y={botY} width={900} height={70} fill={C.ink} />
          {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M ${110 + i * 60} ${botY} C ${110 + i * 60} ${botY - 60} ${150 + i * 60} ${botY - 60} ${150 + i * 60} ${botY}`} stroke={C.ink} strokeWidth={7} fill="none" />)}
        </g>
      </svg>
      <Label text="KAIT" at={satu} x={90} y={topY - 140} size={52} color={C.red} />
      <Label text="SIMPUL" at={lain} x={90} y={botY + 90} size={52} />
      {press > 0.95 && <Big text="KLIK." at={lain + 11} y={1050} x={640} size={140} color={C.red} />}
    </AbsoluteFill>
  );
}
function S08() {
  const id = "s08", f = useCurrentFrame();
  const th = w(id, "bertahun-tahun"), nil = w(id, "nilon");
  return (
    <AbsoluteFill>
      <Frame shot={{ src: "mk_45527.mp4", ss: 1, tag: "ILUSTRASI", box: [64, 300, 952, 700], to: nil - 3 }} dur={SEG[id].dur} />
      <Frame shot={{ src: "mk_35387.mp4", ss: 1, tag: "ILUSTRASI", box: [64, 300, 952, 700], from: nil - 3 }} dur={SEG[id].dur} />
      <Big text="Bertahun-tahun" at={th - 3} y={1030} size={118} exitAt={nil - 6} />
      <Big text="NILON" at={nil - 2} y={1010} size={250} color={C.red} />
    </AbsoluteFill>
  );
}
function S09() {
  const id = "s09", f = useCurrentFrame();
  const yr = w(id, "1955"), nm = w(id, "velcro"), vl = w(id, "velours"), cr = w(id, "crochet"), bel = w(id, "beludru"), ka = w(id, "kait");
  const join = ease(f, ka + 6, ka + 24);
  const word = (full: string, part: number, at: number, y: number, mean: string, mAt: number) => {
    const s = spr(f, at - 3, 0.45);
    return (
      <div style={{ position: "absolute", left: 64, top: y, opacity: 1 - join }}>
        <div style={{ overflow: "hidden", height: 170 }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: 160, lineHeight: 1, letterSpacing: -7, transform: `translateY(${(1 - s) * 105}%)` }}>
            <span style={{ color: C.red }}>{full.slice(0, part)}</span><span style={{ color: C.ink }}>{full.slice(part)}</span>
          </div>
        </div>
        <div style={{ fontFamily: F, fontWeight: 600, fontSize: 46, color: C.mid, opacity: clamp01(spr(f, mAt - 2) * 1.5), marginTop: 6 }}>= {mean}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <Big text="1955" at={yr - 3} y={290} size={200} color={C.ink} exitAt={vl - 8} />
      <Label text="DIPATENKAN" at={yr + 6} x={600} y={360} size={44} color={C.red} />
      {f >= vl - 6 && word("velours", 3, vl, 520, "beludru", bel)}
      {f >= cr - 6 && word("crochet", 3, cr, 820, "kait", ka)}
      {join > 0 && (
        <div style={{ position: "absolute", top: 640, width: 1080, textAlign: "center", fontFamily: F, fontWeight: 800, fontSize: 230, letterSpacing: -11, transform: `scale(${0.9 + 0.1 * join})`, opacity: join }}>
          <span style={{ color: C.red }}>VEL</span><span style={{ color: C.ink }}>CRO</span>
        </div>
      )}
      {f < vl - 6 && f >= nm - 4 && <Big text="Velcro" at={nm - 3} y={620} size={200} color={C.red} />}
    </AbsoluteFill>
  );
}
function S10() {
  const id = "s10", f = useCurrentFrame();
  const sepi = w(id, "sepi"), nasa = w(id, "nasa"), apo = w(id, "apollo"), mel = w(id, "melayang");
  return (
    <AbsoluteFill>
      <Big text="sepi." at={sepi - 3} y={600} size={220} color={C.mid} exitAt={nasa - 6} />
      <Frame shot={{ src: SH.apollo, fit: "cover", tag: "ARSIP NASA · APOLLO 11", box: [64, 300, 952, 960], from: nasa - 4, to: mel - 4 }} dur={SEG[id].dur} />
      <Frame shot={{ src: "mk_44888.mp4", ss: 2, tag: "ILUSTRASI", box: [64, 300, 952, 960], from: mel - 4 }} dur={SEG[id].dur} />
      <Big text="APOLLO" at={apo - 3} y={1060} size={150} color={C.red} />
    </AbsoluteFill>
  );
}
function S11() {
  const id = "s11", f = useCurrentFrame();
  const yr = w(id, "1978"), pab = w(id, "pabrik");
  const cells = 8 * 7;
  return (
    <AbsoluteFill>
      <Big text="1978" at={yr - 3} y={290} size={230} color={C.ink} />
      <Label text="PATEN HABIS" at={yr + 4} x={620} y={380} size={44} color={C.red} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: cells }, (_, i) => {
          const c = i % 8, r = Math.floor(i / 8);
          const order = (c * 7 + r * 13) % cells;
          const s = spr(f, pab - 4 + order * 0.6, 0.35);
          return <rect key={i} x={84 + c * 116} y={600 + r * 96} width={96 * s} height={64} fill={i % 5 === 0 ? C.red : C.ink} opacity={0.15 + 0.85 * clamp01(s)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
}
function S12() {
  const id = "s12", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Frame shot={{ src: SH.hooks, fit: "cover", tag: "PEREKAT, DARI DEKAT", box: [64, 300, 952, 560] }} dur={SEG[id].dur} />
      <Big text={"“velcro”"} at={w(id, "velcro") - 3} y={930} size={200} color={C.red} />
    </AbsoluteFill>
  );
}
function S13() {
  const id = "s13", f = useCurrentFrame();
  const jadi = w(id, "jadi");
  return (
    <AbsoluteFill>
      <Frame shot={{ src: SH.burr2, fit: "cover", tag: "BIJI BERDURI", box: [64, 300, 466, 960] }} dur={SEG[id].dur} />
      <Frame shot={{ src: SH.kid, fit: "cover", tag: "SEPATU KITA", box: [550, 300, 466, 960], from: jadi - 3 }} dur={SEG[id].dur} />
    </AbsoluteFill>
  );
}
function S14() {
  const id = "s14", f = useCurrentFrame();
  const jw = w(id, "jawab");
  const s = spr(f, jw - 3, 0.45);
  return (
    <AbsoluteFill>
      <Frame shot={{ src: SH.shoes, fit: "cover", box: [64, 300, 952, 960] }} dur={999} />
      <div style={{ position: "absolute", left: 64, top: 1130, background: C.red, color: C.white, fontFamily: F, fontWeight: 800, fontSize: 64, padding: "22px 34px", letterSpacing: -1, clipPath: `inset(0 ${pc((1 - s) * 100)}% 0 0)`, opacity: s > 0.005 ? 1 : 0 }}>JAWAB DI KOMENTAR</div>
    </AbsoluteFill>
  );
}

// berkas arsip (diisi sesuai yang berhasil diunduh)
const SH = { shoes: "shoes2.jpg", kid: "shoes.jpg", burrs: "bur_macro.jpg", burr2: "bur_macro.jpg", micro: "micrograph.jpg", apollo: "apollo11.jpg", hooks: "hooks.jpg" };

const SCENES: Record<string, () => any> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };
const SWEEP_AT = ["s02", "s06", "s09", "s11", "s13"]; // blok merah menyapu di awal adegan ini

const at = (id: string, word?: string, off = 0, occ = 1) => SEG[id].from + (word ? w(id, word, occ) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  { src: "sfx/rip.wav", at: () => 0, db: -9 },
  { src: "sfx/tap.wav", at: () => at("s01", "nasa", -2), db: -10 },
  { src: "sfx/rip.wav", at: () => at("s01", "salah", -3), db: -6 },
  ...SWEEP_AT.map((id) => ({ src: "sfx/swoosh.wav", at: () => SEG[id].from - 4, db: -13 })),
  { src: "sfx/press.wav", at: () => at("s02", "1941", -1), db: -8 },
  { src: "sfx/tap.wav", at: () => at("s04", "nempel"), db: -10 },
  { src: "sfx/swoosh.wav", at: () => at("s05", "mikroskop", 4), db: -10 },
  { src: "sfx/tap.wav", at: () => at("s06", "kait"), db: -10 },
  { src: "sfx/rip.wav", at: () => at("s06", "nyangkut", 2), db: -10 },
  { src: "sfx/press.wav", at: () => at("s07", "lain", 10), db: -6 },
  { src: "sfx/rip.wav", at: () => at("s07", "lain", 20), db: -11 },
  { src: "sfx/press.wav", at: () => at("s08", "nilon", -1), db: -8 },
  { src: "sfx/press.wav", at: () => at("s09", "1955", -1), db: -8 },
  { src: "sfx/chime.wav", at: () => at("s09", "kait", 10), db: -11 },
  { src: "sfx/tap.wav", at: () => at("s10", "apollo"), db: -10 },
  { src: "sfx/press.wav", at: () => at("s11", "1978", -1), db: -8 },
  { src: "sfx/rip.wav", at: () => at("s14", "jawab", -3), db: -8 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: C.paper }}>
      <Grid />
      {SEGS.map((s, i) => {
        const Comp = SCENES[s.id];
        return (
          <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
            <Comp />
            {i > 0 && <Index n={i + 1} />}
          </Sequence>
        );
      })}
      {SWEEP_AT.map((id) => (
        <Sequence key={"sw" + id} from={SEG[id].from - 9} durationInFrames={20} name={"sweep " + id}><Sweep at={0} /></Sequence>
      ))}
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="velcro" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
