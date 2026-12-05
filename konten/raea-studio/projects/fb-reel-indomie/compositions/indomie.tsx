import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: koran retro Indonesia 70-an. Kertas koran, tinta hitam, satu warna spot merah.
// Kepala koran fiktif "KABAR MI" dengan tahun edisi yang bergulir, foto = kliping yang ditaruh di meja,
// teks layar gaya mesin ketik dengan garis merah di bawah kata aktif. Gerak pegas lembut.
const N = { paper: "#EEE6D3", paper2: "#E3D7BD", card: "#FBF7EC", ink: "#1B1915", ink2: "rgba(27,25,21,0.62)", ink3: "rgba(27,25,21,0.14)", red: "#B21F16", mustard: "#D99A22" };
const TIMES = "Times New Roman";
const TYPE = "Courier New";
const HEAD = "Impact";
const FPS = 30;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function spr(f: number, at: number, response = 0.6, damping = 0.86): number {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = (2 * Math.PI) / response, z = damping, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}
function ease(f: number, a: number, b: number) {
  const x = clamp01((f - a) / (b - a));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function enter(f: number, at: number, dy = 26, resp = 0.6) {
  const s = spr(f, at, resp);
  return { opacity: clamp01(s * 1.6), transform: `translateY(${(1 - s) * dy}px)`, filter: s < 0.99 ? `blur(${((1 - s) * 8).toFixed(2)}px)` : undefined } as const;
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

// ---------- meja kertas koran ----------
function Desk() {
  const f = useCurrentFrame();
  // kolom teks samar di latar (tidak terbaca, hanya tekstur koran)
  const cols = [90, 400, 710];
  return (
    <AbsoluteFill style={{ background: N.paper }}>
      <Img src={staticFile("paper.png")} style={{ position: "absolute", width: 1080, height: 1920 }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${-((f * 0.25) % 40)}px)`, opacity: 0.55 }}>
        {cols.map((x, c) => Array.from({ length: 44 }, (_, i) => {
          const len = 220 + ((i * 37 + c * 53) % 60);
          return <div key={c + "-" + i} style={{ position: "absolute", left: x, top: 400 + i * 40, width: i % 9 === 8 ? len * 0.5 : len, height: 9, borderRadius: 2, background: N.ink3 }} />;
        }))}
      </div>
    </AbsoluteFill>
  );
}

// ---------- kepala koran + tahun edisi bergulir ----------
const EDITION: { at: () => number; v: string }[] = [
  { at: () => -99, v: "EDISI KHUSUS" },
  { at: () => abs("s02", "1968"), v: "1968" },
  { at: () => abs("s03", "1972"), v: "1972" },
  { at: () => abs("s06", "1984"), v: "1984" },
  { at: () => abs("s07", "awal"), v: "1980-AN" },
  { at: () => abs("s08", "awal"), v: "1990-AN" },
  { at: () => abs("s09", "1994"), v: "1994" },
  { at: () => abs("s10", "1988"), v: "1988" },
  { at: () => abs("s10", "pertengahan"), v: "1990-AN" },
  { at: () => abs("s12", "2024"), v: "2024" },
  { at: () => abs("s13", "1972"), v: "1972" },
  { at: () => SEG.s14.from, v: "HARI INI" },
];
function Masthead() {
  const f = useCurrentFrame();
  let pos = 0;
  EDITION.forEach((e, i) => { if (i > 0) { const t = e.at(); pos += spr(f, t - 4, 0.55, 0.9); } });
  return (
    <div style={{ position: "absolute", left: 90, top: 232, width: 900, height: 160 }}>
      <div style={{ position: "absolute", left: 0, top: 10, fontFamily: TYPE, fontWeight: 700, fontSize: 24, letterSpacing: 2, color: N.ink2 }}>SEJARAH BARANG SEHARI-HARI</div>
      {EDITION.map((e, i) => {
        const d = i - pos;
        if (Math.abs(d) > 0.6) return null;
        return <div key={i} style={{ position: "absolute", right: 0, top: d * 30, opacity: clamp01(1 - Math.abs(d) * 1.8), textAlign: "right", fontFamily: HEAD, fontSize: 40, lineHeight: "44px", color: N.red, letterSpacing: 1, whiteSpace: "nowrap" }}>{e.v}</div>;
      })}
      <div style={{ position: "absolute", left: 0, top: 48, width: 900, height: 3, background: N.ink }} />
      <div style={{ position: "absolute", left: 0, top: 55, width: 900, height: 1, background: N.ink }} />
      <div style={{ position: "absolute", left: 0, top: 60, width: 900, textAlign: "center", fontFamily: TIMES, fontWeight: 700, fontSize: 84, letterSpacing: 6, color: N.ink, lineHeight: 1.05 }}>KABAR MI</div>
      <div style={{ position: "absolute", left: 0, top: 152, width: 900, height: 1, background: N.ink }} />
      <div style={{ position: "absolute", left: 0, top: 156, width: 900, height: 3, background: N.ink }} />
    </div>
  );
}

// ---------- kliping foto ----------
interface ClipP { src: string; box: [number, number, number, number]; rot?: number; at?: number; tag?: string; fit?: "cover" | "contain"; pos?: string; ss?: number; dir?: number; raw?: boolean; out?: number }
function Clip({ src, box: [x, y, W, H], rot = 0, at = 0, tag, fit = "cover", pos, ss = 1, dir = 1, raw, out }: ClipP) {
  const f = useCurrentFrame();
  if (f < at) return null;
  const s = spr(f, at, 0.75, 0.8);
  const o = out === undefined ? 0 : ease(f, out, out + 12);
  if (o >= 1) return null;
  const z = 1 + 0.06 * clamp01((f - at) / 300);
  const vid = /\.mp4$/i.test(src);
  const media = { position: "absolute", left: 0, top: 0, width: W - 28, height: H - 28, objectFit: fit, objectPosition: pos ?? "50% 50%", transform: `scale(${z})`, filter: raw ? undefined : "saturate(0.8) contrast(1.06) sepia(0.14)" } as const;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: W, height: H, opacity: clamp01(s * 2) * (1 - o),
      transform: `translateY(${(1 - s) * 140 - o * 60}px) rotate(${rot + (1 - s) * dir * 7}deg) scale(${0.95 + 0.05 * s})`,
      background: N.card, padding: 14, boxShadow: `0 ${10 + 14 * s}px ${30 + 20 * s}px rgba(60,40,10,${0.16 + 0.12 * s})` }}>
      <div style={{ position: "relative", width: W - 28, height: H - 28, overflow: "hidden", background: N.ink }}>
        {fit === "contain" && <Img src={staticFile(src)} style={{ ...media, objectFit: "cover", transform: "scale(1.3)", filter: "blur(30px) brightness(0.6) sepia(0.3)" }} />}
        {vid ? <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={media} /> : <Img src={staticFile(src)} style={media} />}
      </div>
      {tag && <div style={{ position: "absolute", left: 14, bottom: 14, background: N.ink, padding: "6px 12px" }}><span style={{ color: "#FFFFFF", fontFamily: TYPE, fontWeight: 700, fontSize: 25, letterSpacing: 0.5 }}>{tag}</span></div>}
    </div>
  );
}

// judul koran: tiap baris naik dari balik masker
function Headline({ lines, at, x = 90, y, size = 96, font = TIMES, color = N.ink, red = [] as number[], width = 900, align = "left" as "left" | "center", gap = 4 }: { lines: string[]; at: number; x?: number; y: number; size?: number; font?: string; color?: string; red?: number[]; width?: number; align?: "left" | "center"; gap?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const lh = size * 1.08;
  return (
    <div style={{ position: "absolute", left: x, top: y, width }}>
      {lines.map((t, i) => {
        const s = spr(f, at + i * gap, 0.55, 0.88);
        return (
          <div key={i} style={{ height: lh, overflow: "hidden", textAlign: align }}>
            <div style={{ transform: `translateY(${(1 - s) * lh}px)`, fontFamily: font, fontWeight: 700, fontSize: size, lineHeight: `${lh}px`, color: red.includes(i) ? N.red : color, whiteSpace: "nowrap" }}>{t}</div>
          </div>
        );
      })}
    </div>
  );
}
function Kicker({ text, at, x = 90, y, color = N.red }: { text: string; at: number; x?: number; y: number; color?: string }) {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 14);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 14, opacity: clamp01(p * 2) }}>
      <div style={{ width: 60 * p, height: 6, background: color }} />
      <div style={{ fontFamily: TYPE, fontWeight: 700, fontSize: 30, letterSpacing: 3, color, transform: `translateX(${(1 - p) * -16}px)` }}>{text}</div>
    </div>
  );
}
// angka tahun besar, dicetak (tinta melebar dari blur)
function Year({ text, at, x = 90, y, size = 240, color = N.red, band }: { text: string; at: number; x?: number; y: number; size?: number; color?: string; band?: boolean }) {
  const f = useCurrentFrame();
  const s = spr(f, at - 2, 0.5, 0.8);
  if (s <= 0.001) return null;
  return <div style={{ position: "absolute", left: x, top: y, fontFamily: HEAD, fontSize: size, lineHeight: 1, color, letterSpacing: 2, ...(band ? { background: N.card, padding: "6px 18px 2px", boxShadow: "0 10px 24px rgba(60,40,10,0.25)" } : {}), opacity: clamp01(s * 1.8), transform: `scale(${1.25 - 0.25 * s})`, transformOrigin: "left center", filter: s < 0.99 ? `blur(${((1 - s) * 14).toFixed(2)}px)` : undefined }}>{text}</div>;
}
// garis spidol merah yang tergambar
function Mark({ x, y, wd, at, h = 10, color = N.red }: { x: number; y: number; wd: number; at: number; h?: number; color?: string }) {
  const f = useCurrentFrame();
  const p = ease(f, at, at + 10);
  if (p <= 0) return null;
  return <div style={{ position: "absolute", left: x, top: y, width: wd * p, height: h, background: color, borderRadius: h / 2, transform: "rotate(-1deg)" }} />;
}

// ---------- teks layar mesin ketik ----------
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
  return (
    <div style={{ position: "absolute", left: 90, top: 1338, width: 900 }}>
      <div style={{ width: 900, height: 3, background: N.ink }} />
      {i >= 0 && (
        <div data-raea-role="caption" style={{ marginTop: 22, fontFamily: TYPE, fontWeight: 700, fontSize: 56, lineHeight: 1.22, color: N.ink }}>
          {ALL[i].map((x, j) => {
            const typed = clamp01((f - (x.from - 2)) / 3);
            const now = f >= x.from && f < Math.max(x.to, x.from + 5);
            const u = now ? ease(f, x.from, x.from + 5) : 0;
            return (
              <div key={j} style={{ position: "relative", display: "inline-block", marginRight: j < ALL[i].length - 1 ? 30 : 0, opacity: typed, color: now ? N.red : N.ink }}>
                {x.text.replace(/[,.]$/, "")}
                {u > 0 && <div style={{ position: "absolute", left: 0, bottom: 2, width: `${u * 100}%`, height: 7, background: N.red, borderRadius: 3 }} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------- komponen adegan ----------
function ShareBar({ y, a, labelA, labelB, at, note }: { y: number; a: number; labelA: string; labelB: string; at: number; note?: { text: string; at: number } }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.7, 0.9);
  if (s <= 0.001) return null;
  const W = 900 * s, aw = W * a;
  return (
    <div style={{ position: "absolute", left: 90, top: y, width: 900, height: 330, opacity: clamp01(s * 2) }}>
      <div style={{ fontFamily: TYPE, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: N.ink2 }}>PEMBAGIAN SAHAM</div>
      <div style={{ position: "absolute", left: 0, top: 50, width: W, height: 120, border: `4px solid ${N.ink}`, background: N.card }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: Math.max(0, aw - 4), height: 112, background: N.ink }} />
        <div style={{ position: "absolute", left: aw, top: 0, width: Math.max(0, W - aw - 8), height: 112, background: N.red }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 190, fontFamily: TIMES, fontWeight: 700, fontSize: 50, color: N.ink, opacity: clamp01(a * 6), whiteSpace: "nowrap" }}>{labelA}</div>
      <div style={{ position: "absolute", right: 0, top: 190, fontFamily: TIMES, fontWeight: 700, fontSize: 50, color: N.red, textAlign: "right", whiteSpace: "nowrap" }}>{labelB}</div>
      {note && f >= note.at && <div style={{ position: "absolute", left: 0, top: 256, fontFamily: TYPE, fontWeight: 700, fontSize: 32, color: N.ink, background: N.mustard, padding: "4px 12px", ...enter(f, note.at, 14) }}>{note.text}</div>}
    </div>
  );
}

function Pack({ x, y, label, at, color = N.ink, w0 = 250 }: { x: number; y: number; label: string; at: number; color?: string; w0?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.55, 0.78);
  if (s <= 0.001) return null;
  // bungkus mi generik: kotak dengan tepi bergerigi atas-bawah
  const H = 170, teeth = Array.from({ length: 12 }, (_, i) => i);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w0, height: H + 24, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 60}px) scale(${0.85 + 0.15 * s})` }}>
      <svg width={w0} height={H + 24} style={{ position: "absolute" }}>
        <path d={`M 0 12 ${teeth.map((i) => `L ${(i + 0.5) * (w0 / 12)} 0 L ${(i + 1) * (w0 / 12)} 12`).join(" ")} L ${w0} ${H + 12} ${teeth.map((i) => `L ${w0 - (i + 0.5) * (w0 / 12)} ${H + 24} L ${w0 - (i + 1) * (w0 / 12)} ${H + 12}`).join(" ")} Z`} fill={N.card} stroke={color} strokeWidth={5} strokeLinejoin="round" />
        <path d={`M 26 ${H - 30} q ${w0 / 8} -24 ${w0 / 4} 0 t ${w0 / 4} 0 t ${w0 / 4} 0`} stroke={color} strokeWidth={4} fill="none" opacity={0.6} />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 56, width: w0, textAlign: "center", fontFamily: TIMES, fontWeight: 700, fontSize: w0 > 230 ? 46 : 40, color }}>{label}</div>
    </div>
  );
}

// ---------- adegan ----------
function S01() {
  const id = "s01", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="mk_49017.mp4" ss={1} box={[90, 430, 900, 540]} rot={-1.2} at={-30} tag="ILUSTRASI" />
      <Headline lines={["Mi instan pertama", "di Indonesia:"]} at={-20} y={1020} size={66} gap={0} />
      <Headline lines={["Bukan Indomie."]} at={w(id, "bukan") - 2} y={1170} size={104} red={[0]} />
      <Mark x={90} y={1288} wd={700} at={w(id, "indomie") + 4} h={8} color={N.ink} />
    </AbsoluteFill>
  );
}
function S02() {
  const id = "s02";
  return (
    <AbsoluteFill>
      <Year text="1968" at={w(id, "1968")} y={420} />
      <Kicker text="PERUSAHAAN PATUNGAN" at={w(id, "patungan") - 4} y={690} />
      <Pack x={90} y={770} label="Indonesia" at={w(id, "patungan")} w0={290} />
      <div style={{ position: "absolute", left: 405, top: 820, fontFamily: HEAD, fontSize: 90, color: N.red, ...enter(useCurrentFrame(), w(id, "mitra"), 20) }}>×</div>
      <Pack x={480} y={770} label="Jepang" at={w(id, "jepang")} w0={250} />
      <Headline lines={["Lahirlah Supermi."]} at={w(id, "supermi") - 3} y={1060} size={98} />
      <Mark x={410} y={1162} wd={470} at={w(id, "supermi") + 4} />
    </AbsoluteFill>
  );
}
function S03() {
  const id = "s03", f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Clip src="ht_jkt1972.png" box={[90, 420, 900, 560]} rot={1} at={0} tag="ARSIP · Kereta listrik, Jakarta 1972" raw />
      <Year text="1972" at={w(id, "1972")} x={620} y={800} size={150} band />
      <Headline lines={["Djajadi Djaja"]} at={w(id, "djajadi") - 3} y={1020} size={92} />
      <div style={{ position: "absolute", left: 90, top: 1130, fontFamily: TIMES, fontStyle: "italic", fontSize: 46, color: N.ink2, ...enter(f, w(id, "rekan") - 3, 16) }}>dan rekan-rekannya, Sanmaru Food</div>
      <Kicker text="MEREK BARU" at={w(id, "merek") - 3} y={1210} />
    </AbsoluteFill>
  );
}
function S04() {
  const id = "s04", f = useCurrentFrame();
  const tSing = w(id, "indonesia") - 2, tRasa = w(id, "rasa") - 3;
  const ph1 = 1 - ease(f, tRasa - 6, tRasa + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: ph1 }}>
        <Headline lines={["INDOMIE"]} at={w(id, "indomie") - 3} y={460} size={200} font={HEAD} align="center" />
        {f >= tSing && (
          <div style={{ position: "absolute", left: 90, top: 720, width: 900, textAlign: "center", fontFamily: TIMES, fontWeight: 700, fontSize: 96, ...enter(f, tSing, 24) }}>
            <span style={{ color: N.red }}>Indo</span><span style={{ color: N.ink2 }}>nesia </span><span style={{ color: N.red }}>Mie</span>
          </div>
        )}
      </div>
      <Clip src="kuah.png" box={[90, 430, 900, 600]} rot={-1} at={tRasa} tag="ILUSTRASI · mi kuah" />
      <Kicker text="RASA PERTAMA" at={tRasa + 4} y={1080} />
      <Headline lines={["Kuah kaldu ayam"]} at={w(id, "kuah") - 3} y={1130} size={96} />
    </AbsoluteFill>
  );
}
function S05() {
  const id = "s05", f = useCurrentFrame();
  const tm = w(id, "murah") - 3;
  const s = spr(f, tm, 0.5, 0.7);
  return (
    <AbsoluteFill>
      <Kicker text="PEMAIN BESAR DATANG" at={w(id, "pemain") - 3} y={430} />
      <Headline lines={["Grup Salim"]} at={w(id, "grup") - 3} y={480} size={120} />
      <div style={{ position: "absolute", left: 90, top: 620, fontFamily: TIMES, fontStyle: "italic", fontSize: 50, color: N.ink2, ...enter(f, w(id, "liem") - 3, 16) }}>milik Liem Sioe Liong</div>
      <Clip src="sarimi.jpg" box={[90, 720, 900, 520]} rot={1.2} at={w(id, "sarimi") - 4} tag="FOTO · Sarimi" pos="50% 50%" />
      {s > 0.001 && (
        <div style={{ position: "absolute", left: 640, top: 760, width: 330, padding: "16px 0", background: N.red, color: N.card, textAlign: "center", fontFamily: HEAD, fontSize: 64, letterSpacing: 1,
          opacity: clamp01(s * 2), transform: `rotate(${-6 + (1 - s) * 20}deg) scale(${0.6 + 0.4 * s})`, boxShadow: "0 12px 26px rgba(60,20,10,0.35)" }}>LEBIH MURAH</div>
      )}
    </AbsoluteFill>
  );
}
function S06() {
  const id = "s06", f = useCurrentFrame();
  const tStrike = w(id, "1984") - 3;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 90, top: 430, ...enter(f, -6, 20), opacity: 1 - 0.55 * ease(f, tStrike, tStrike + 10) }}>
        <div style={{ fontFamily: HEAD, fontSize: 110, color: N.ink, lineHeight: 1.05 }}>PERANG HARGA?</div>
      </div>
      <Mark x={80} y={490} wd={720} at={tStrike} h={12} />
      <Year text="1984" at={w(id, "1984")} y={590} size={200} />
      <Kicker text="PERUSAHAAN PATUNGAN" at={w(id, "patungan") - 3} y={810} color={N.ink} />
      <ShareBar y={880} a={0.575} labelA="Djajadi" labelB="Salim" at={w(id, "saham") - 3} note={{ text: "SAHAM TERBESAR", at: w(id, "terbesarnya") }} />
    </AbsoluteFill>
  );
}
function Bowl({ at, drain }: { at: number; drain: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.6, 0.85);
  if (s <= 0.001) return null;
  const d = ease(f, drain, drain + 30);
  const noodles = Array.from({ length: 6 }, (_, i) => i);
  return (
    <div style={{ position: "absolute", left: 240, top: 640, width: 600, height: 420, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 50}px)` }}>
      <div style={{ position: "absolute", left: 0, top: 60, width: 600, height: 300, borderRadius: "0 0 300px 300px", border: `6px solid ${N.ink}`, borderTop: "none", background: N.card, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 20 + d * 260, width: 600, height: 300, background: "#D9A441", opacity: 0.85 * (1 - d * 0.6) }} />
        <svg width={600} height={300} style={{ position: "absolute", left: 0, top: 0 }}>
          {noodles.map((i) => <path key={i} d={`M ${70 + i * 12} ${90 + i * 26 + d * 60} q 40 -26 80 0 t 80 0 t 80 0 t 80 0 t 80 0`} stroke={d > 0.5 ? "#B8712A" : "#F0D58A"} strokeWidth={9} fill="none" strokeLinecap="round" />)}
        </svg>
      </div>
      <div style={{ position: "absolute", left: -20, top: 52, width: 640, height: 12, borderRadius: 6, background: N.ink }} />
      <div style={{ position: "absolute", left: 220, top: 360, width: 160, height: 30, borderRadius: "0 0 20px 20px", background: N.ink }} />
    </div>
  );
}
function S07() {
  const id = "s07", f = useCurrentFrame();
  const tIns = w(id, "terinspirasi") - 3;
  const ph1 = 1 - ease(f, tIns - 6, tIns + 6);
  return (
    <AbsoluteFill>
      <Kicker text="AWAL 1980-AN" at={0} y={430} />
      <div style={{ opacity: 1 - ease(f, w(id, "mi") - 8, w(id, "mi")) }}><Headline lines={["Varian yang", "mengubah segalanya"]} at={w(id, "varian") - 3} y={520} size={80} /></div>
      <Headline lines={["MI GORENG"]} at={w(id, "mi") - 3} y={480} size={170} font={HEAD} red={[0]} />
      <div style={{ opacity: ph1 }}>
        <Bowl at={w(id, "mi") + 2} drain={w(id, "tanpa") - 2} />
        {f >= w(id, "tanpa") && <div style={{ position: "absolute", left: 300, top: 1100, width: 480, textAlign: "center", fontFamily: HEAD, fontSize: 80, color: N.red, ...enter(f, w(id, "tanpa"), 20) }}>TANPA KUAH</div>}
      </div>
      <Clip src="goreng.jpg" box={[90, 690, 900, 590]} rot={-1.4} at={tIns} tag="FOTO · mi goreng" pos="70% 50%" />
    </AbsoluteFill>
  );
}
function S08() {
  const id = "s08";
  const tl = w(id, "lepas") - 2;
  const a = lerp(0.575, 0, ease(useCurrentFrame(), tl, tl + 26));
  return (
    <AbsoluteFill>
      <Kicker text="AWAL 1990-AN" at={0} y={430} />
      <Headline lines={["Masalah", "keuangan"]} at={w(id, "masalah") - 3} y={480} size={120} />
      <ShareBar y={800} a={a} labelA="Djajadi" labelB="Grup Salim" at={w(id, "pihak") - 2} note={{ text: "KENDALI PINDAH", at: w(id, "kendali") }} />
    </AbsoluteFill>
  );
}
function S09() {
  const id = "s09", f = useCurrentFrame();
  const tj = w(id, "satu") - 2;
  const g = ease(f, tj, tj + 20);
  const roof = ease(f, tj - 4, tj + 16);
  const xs = [[90, 120], [395, 415], [700, 710]];
  return (
    <AbsoluteFill>
      <Year text="1994" at={w(id, "1994")} y={420} size={190} />
      <Headline lines={["INDOFOOD"]} at={w(id, "indofood") - 3} x={90} y={620} size={130} font={HEAD} red={[0]} />
      {roof > 0 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <path d="M 110 980 L 540 800 L 970 980" stroke={N.ink} strokeWidth={10} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={`${roof * 960} 2000`} />
        </svg>
      )}
      <Pack x={lerp(xs[0][0], xs[0][1], g)} y={1020} label="Supermi" at={w(id, "supermi") - 2} w0={260} />
      <Pack x={lerp(xs[1][0], xs[1][1], g)} y={1020} label="Indomie" at={w(id, "indomie") - 2} color={N.red} w0={260} />
      <Pack x={lerp(xs[2][0], xs[2][1], g)} y={1020} label="Sarimi" at={w(id, "sarimi") - 2} w0={260} />
    </AbsoluteFill>
  );
}
function S10() {
  const id = "s10", f = useCurrentFrame();
  const show = spr(f, 0, 0.7);
  const t88 = w(id, "1988") - 3, tp = w(id, "pabriknya") - 3;
  const p = ease(f, t88, t88 + 36);
  const A = [700, 370], B = [220, 330], Cc = [460, 60];
  const q = (t: number) => [(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * Cc[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * Cc[1] + t * t * B[1]];
  const [px, py] = q(p);
  const fs = spr(f, tp, 0.5, 0.75);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 90, top: 420, width: 900, height: 560, opacity: clamp01(show * 2), transform: `translateY(${(1 - show) * 40}px)`, background: N.card, boxShadow: "0 18px 40px rgba(60,40,10,0.22)" }}>
        <svg width={900} height={560} style={{ position: "absolute", left: 0, top: 0 }}>
          {[120, 220, 320, 420].map((y) => <line key={y} x1={30} x2={870} y1={y} y2={y} stroke={N.ink3} strokeWidth={2} strokeDasharray="6 10" />)}
          <text x={40} y={312} fontFamily={TYPE} fontWeight={700} fontSize={20} fill={N.ink2}>KHATULISTIWA</text>
          <path d={`M ${A[0]} ${A[1]} Q ${Cc[0]} ${Cc[1]} ${B[0]} ${B[1]}`} stroke={N.red} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${p * 760} 2000`} opacity={p > 0 ? 1 : 0} />
          {[[A, "INDONESIA", 1], [B, "NIGERIA", 0]].map(([pt, name, right], i) => {
            const [x, y] = pt as number[];
            return (
              <g key={i}>
                <circle cx={x} cy={y} r={16} fill={i === 0 ? N.red : N.ink} />
                <circle cx={x} cy={y} r={30} fill="none" stroke={i === 0 ? N.red : N.ink} strokeWidth={3} opacity={0.5} />
                <text x={x} y={y + 74} textAnchor="middle" fontFamily={TIMES} fontWeight={700} fontSize={46} fill={N.ink}>{name as string}</text>
              </g>
            );
          })}
        </svg>
        {p > 0 && p < 1 && <div style={{ position: "absolute", left: px - 20, top: py - 14, width: 40, height: 28, background: N.mustard, border: `3px solid ${N.ink}` }} />}
        {p > 0.2 && <div style={{ position: "absolute", left: 330, top: 100, fontFamily: HEAD, fontSize: 56, color: N.red, ...enter(f, t88 + 8, 16) }}>1988</div>}
        {fs > 0.001 && (
          <div style={{ position: "absolute", left: 150, top: 430, display: "flex", alignItems: "center", gap: 14, opacity: clamp01(fs * 2), transform: `scale(${0.7 + 0.3 * fs})`, transformOrigin: "left center" }}>
            <svg width={90} height={70}><path d="M 4 66 L 4 30 L 26 42 L 26 30 L 48 42 L 48 30 L 70 42 L 70 8 L 84 8 L 84 66 Z" fill={N.ink} /></svg>
            <span style={{ fontFamily: TYPE, fontWeight: 700, fontSize: 30, color: N.ink }}>PABRIK · 1990-AN</span>
          </div>
        )}
      </div>
      <Headline lines={["Menyeberang jauh"]} at={w(id, "menyeberang") - 3} y={1030} size={96} />
      <Kicker text="INDONESIA → NIGERIA" at={w(id, "nigeria") - 3} y={1150} />
    </AbsoluteFill>
  );
}
function S11() {
  const id = "s11";
  return (
    <AbsoluteFill>
      <Clip src="ng_advert.jpg" box={[90, 420, 560, 520]} rot={-2.5} at={-4} tag="FOTO · Abia, Nigeria" />
      <Clip src="ng_seller.jpg" box={[610, 580, 380, 600]} rot={2.2} at={w(id, "banyak") - 2} tag="FOTO · Nigeria" pos="50% 40%" dir={-1} />
      <Headline lines={["Dikira", "makanan asli"]} at={w(id, "mengira") - 3} y={1000} size={76} red={[1]} width={500} />
    </AbsoluteFill>
  );
}
function S12() {
  const id = "s12", f = useCurrentFrame();
  const t = w(id, "empat") - 2;
  const v = 14.7 * ease(f, t, t + 34);
  const show = f >= t - 2;
  return (
    <AbsoluteFill>
      <Kicker text="ASOSIASI MI INSTAN DUNIA" at={0} y={430} color={N.ink} />
      {show && <div style={{ position: "absolute", left: 90, top: 480, fontFamily: HEAD, fontSize: 280, lineHeight: 1, color: N.ink, ...enter(f, t, 30) }}>{v.toFixed(1).replace(".", ",")}</div>}
      {show && <div style={{ position: "absolute", left: 90, top: 780, fontFamily: TIMES, fontWeight: 700, fontSize: 80, color: N.ink, ...enter(f, w(id, "miliar") - 2, 20) }}>miliar porsi</div>}
      {f >= w(id, "2024") - 3 && <div style={{ position: "absolute", left: 90, top: 880, fontFamily: TYPE, fontWeight: 700, fontSize: 36, color: N.ink2, ...enter(f, w(id, "2024") - 3, 14) }}>mi instan · Indonesia · 2024</div>}
      {(() => {
        const s = spr(f, w(id, "terbanyak") - 3, 0.5, 0.7);
        if (s <= 0.001) return null;
        return (
          <div style={{ position: "absolute", left: 560, top: 960, width: 400, height: 260, border: `8px solid ${N.red}`, borderRadius: 18, color: N.red, textAlign: "center", opacity: clamp01(s * 2), transform: `rotate(${-7 + (1 - s) * 14}deg) scale(${1.4 - 0.4 * s})` }}>
            <div style={{ fontFamily: HEAD, fontSize: 130, lineHeight: "150px" }}>NO. 2</div>
            <div style={{ fontFamily: TYPE, fontWeight: 700, fontSize: 34 }}>DI DUNIA</div>
          </div>
        );
      })()}
      <div style={{ position: "absolute", left: 90, top: 1250, fontFamily: TYPE, fontSize: 22, color: N.ink2, ...enter(f, t + 10, 0) }}>Sumber: World Instant Noodles Association</div>
    </AbsoluteFill>
  );
}
function S13() {
  const id = "s13";
  return (
    <AbsoluteFill>
      <Clip src="mk_49017.mp4" ss={3} box={[90, 430, 900, 560]} rot={1} at={0} tag="ILUSTRASI" />
      <Headline lines={["Sebungkus mi", "kuah ayam"]} at={w(id, "sebungkus") - 3} y={1030} size={88} />
      <Year text="1972" at={w(id, "1972")} x={660} y={1110} size={150} />
    </AbsoluteFill>
  );
}
function S14() {
  const id = "s14", f = useCurrentFrame();
  const opt = (label: string, at: number, x: number, red: boolean) => {
    const s = spr(f, at, 0.55, 0.78);
    if (s <= 0.001) return null;
    return (
      <div style={{ position: "absolute", left: x, top: 760, width: 420, height: 300, background: red ? N.red : N.ink, color: N.card, textAlign: "center", opacity: clamp01(s * 2),
        transform: `translateY(${(1 - s) * 80}px) rotate(${(red ? 2 : -2) * s}deg)`, boxShadow: "0 18px 36px rgba(60,40,10,0.3)" }}>
        <div style={{ fontFamily: TYPE, fontWeight: 700, fontSize: 34, marginTop: 52, letterSpacing: 3 }}>TIM</div>
        <div style={{ fontFamily: HEAD, fontSize: 120, lineHeight: 1.1 }}>{label}</div>
      </div>
    );
  };
  return (
    <AbsoluteFill>
      <Headline lines={["Kamu tim apa?"]} at={-6} y={460} size={110} />
      {opt("KUAH", w(id, "kuah") - 3, 90, false)}
      {opt("GORENG", w(id, "goreng") - 3, 570, true)}
      {f >= w(id, "jawab") - 3 && <div style={{ position: "absolute", left: 90, top: 1130, width: 900, textAlign: "center", fontFamily: HEAD, fontSize: 64, color: N.ink, ...enter(f, w(id, "jawab") - 3, 16) }}>Jawab di komentar</div>}
    </AbsoluteFill>
  );
}
const SCENES: Record<string, () => any> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s13: S13, s14: S14 };

// keluar adegan: naik sedikit + pudar (lembut, bukan potong kasar)
function Scene({ id, dur }: { id: string; dur: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const o = id === "s14" ? 0 : ease(f, dur - 7, dur);
  return <AbsoluteFill style={{ opacity: 1 - o, transform: `translateY(${-o * 40}px)`, filter: o > 0.01 ? `blur(${(o * 6).toFixed(2)}px)` : undefined }}><Comp /></AbsoluteFill>;
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SFX: { src: string; at: () => number; db: number }[] = [
  ...SEGS.slice(1).map((s) => ({ src: "sfx/paper.wav", at: () => s.from - 2, db: -19 })),
  ...EDITION.slice(1).map((e) => ({ src: "sfx/tick.wav", at: () => e.at() - 3, db: -17 })),
  { src: "sfx/press.wav", at: () => at("s02", "1968"), db: -13 },
  { src: "sfx/press.wav", at: () => at("s06", "1984"), db: -13 },
  { src: "sfx/press.wav", at: () => at("s09", "1994"), db: -13 },
  { src: "sfx/press.wav", at: () => at("s12", "terbanyak"), db: -12 },
  { src: "sfx/pop.wav", at: () => at("s05", "murah"), db: -14 },
  { src: "sfx/swoosh.wav", at: () => at("s10", "1988"), db: -16 },
  { src: "sfx/tap.wav", at: () => at("s14", "kuah"), db: -12 },
  { src: "sfx/tap.wav", at: () => at("s14", "goreng"), db: -12 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: N.paper }}>
      <Desk />
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} dur={s.dur} /></Sequence>
      ))}
      <Masthead />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-22} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="indomie" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
