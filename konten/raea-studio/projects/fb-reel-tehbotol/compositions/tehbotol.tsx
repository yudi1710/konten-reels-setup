import { AbsoluteFill, Audio, Composition, Img, Mix, Sequence, Video, registerRoot, staticFile, useCurrentFrame } from "raea";
import { SEGS, TOTAL } from "./timeline.gen";

// Gaya: "warung & papan seng". Dinding papan kayu hangat, papan seng enamel krem berbingkai hijau tosca
// yang digantung di paku dan berayun masuk, judul Rockwell yang dicat, plat nomor hitam untuk tahun,
// truk berpanci teh digambar, transisi rolling door seng warung, musik keroncong.
const K = { cream: "#F3E8CF", teal: "#1E5B58", red: "#C2352B", tea: "#D08A2C", tea2: "#F6C26B", ink: "#2A1B12", green: "#0F6B3A", kraft: "#C9A46B", steel: "#C9CFD1", dim: "rgba(243,232,207,0.8)" };
const HEAD = "Rockwell";
const HW = 800;
const BODY = "Rockwell";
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
// ayunan papan di paku: jatuh dari atas lalu berayun teredam
function hang(f: number, at: number, amp = 9) {
  const t = (f - at) / FPS;
  const s = spr(f, at, 0.5, 0.72);
  const r = t > 0 ? amp * Math.exp(-t * 2.6) * Math.cos(2 * Math.PI * 1.5 * t) + 0.5 * Math.sin(f * 0.04) : amp;
  return { s, r };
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

// ---------- dinding papan kayu ----------
const PLANK = ["#8C5E3D", "#845839", "#8F6140", "#80553A", "#8A5C3C", "#86593B"];
const GRAIN = PLANK.map((_, p) => Array.from({ length: 7 }, (_, i) => ({ x: 20 + ((i * 53 + p * 31) % 140), a: 0.08 + ((i + p) % 3) * 0.04, ph: i * 1.7 + p })));
function Wall() {
  const f = useCurrentFrame();
  const lx = 540 + Math.sin(f * 0.012) * 120;
  return (
    <AbsoluteFill style={{ background: "#4A2E1C", overflow: "hidden" }}>
      {PLANK.map((c, p) => (
        <div key={p} style={{ position: "absolute", left: p * 180 + 2, top: 0, width: 176, height: 1920, background: `linear-gradient(90deg, rgba(0,0,0,0.10), rgba(255,255,255,0.03) 40%, rgba(0,0,0,0.08)), ${c}` }}>
          <svg width={176} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
            {GRAIN[p].map((g, i) => (
              <path key={i} d={`M ${g.x} 0 C ${g.x + 14 * Math.sin(g.ph)} 480 ${g.x - 12} 960 ${g.x + 10 * Math.cos(g.ph)} 1440 S ${g.x} 1920 ${g.x + 4} 1920`} stroke={`rgba(45,25,10,${g.a})`} strokeWidth={2 + (i % 2)} fill="none" />
            ))}
            <ellipse cx={60 + (p * 37) % 70} cy={300 + (p * 577) % 1300} rx={10} ry={22} fill="none" stroke="rgba(45,25,10,0.22)" strokeWidth={3} />
            {[160, 1760].map((y) => <circle key={y} cx={88} cy={y} r={6} fill="rgba(40,22,10,0.45)" />)}
          </svg>
        </div>
      ))}
      <div style={{ position: "absolute", left: lx - 900, top: -500, width: 1800, height: 1800, borderRadius: 900, background: "radial-gradient(circle, rgba(255,214,150,0.20) 0%, rgba(255,214,150,0) 65%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(30,15,5,0.38) 100%)" }} />
    </AbsoluteFill>
  );
}

// ---------- papan seng enamel tergantung di paku ----------
interface SignP { x: number; y: number; w: number; h: number; at: number; out?: number; bg?: string; rim?: string; amp?: number; strings?: boolean; children?: any; pad?: number }
function Sign({ x, y, w: Wd, h: H, at, out, bg = K.cream, rim = K.teal, amp = 9, strings = true, children, pad = 14 }: SignP) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const { s, r } = hang(f, at, amp);
  const o = out === undefined ? 0 : ease(f, out, out + 10);
  if (o >= 1) return null;
  const drop = (1 - s) * -220 + o * o * 500;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: Wd, height: H, opacity: clamp01(s * 2.2) * (1 - o), transform: `translateY(${drop}px) rotate(${r + o * 14}deg)`, transformOrigin: `50% ${strings ? -70 : 0}px` }}>
      {strings && (
        <svg width={Wd} height={80} style={{ position: "absolute", left: 0, top: -78, overflow: "visible" }}>
          <path d={`M ${Wd * 0.18} 80 L ${Wd / 2} 8 L ${Wd * 0.82} 80`} stroke="#3A2414" strokeWidth={4} fill="none" />
          <circle cx={Wd / 2} cy={8} r={11} fill="#5B5F60" stroke="#2B2E2F" strokeWidth={3} />
        </svg>
      )}
      <div style={{ position: "absolute", left: 0, top: 0, width: Wd, height: H, borderRadius: 30, background: rim, boxShadow: "0 26px 44px rgba(35,18,6,0.5)" }}>
        <div style={{ position: "absolute", left: pad, top: pad, width: Wd - pad * 2, height: H - pad * 2, borderRadius: 20, background: bg, overflow: "hidden" }}>
          {children}
          <div style={{ position: "absolute", left: 0, top: 0, width: Wd, height: H * 0.4, background: "linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0))" }} />
        </div>
        {[[1, 1], [Wd - pad / 2 - 6, 1], [1, H - pad / 2 - 6], [Wd - pad / 2 - 6, H - pad / 2 - 6]].map(([rx, ry], i) => (
          <div key={i} style={{ position: "absolute", left: rx + pad / 2 - 6, top: ry + pad / 2 - 6, width: 12, height: 12, borderRadius: 6, background: "radial-gradient(circle at 35% 35%, #F2F2F2, #7C8284)" }} />
        ))}
      </div>
    </div>
  );
}
// foto/video di dalam papan seng + stiker label merah
function Plate({ src, x = 90, y, w: Wd = 900, h: H, at, out, tag, pos, ss = 1, gray, amp }: { src: string; x?: number; y: number; w?: number; h: number; at: number; out?: number; tag?: string; pos?: string; ss?: number; gray?: boolean; amp?: number }) {
  const f = useCurrentFrame();
  const z = 1.04 + 0.07 * clamp01((f - at) / 320);
  const vid = /\.mp4$/i.test(src);
  const iw = Wd - 28, ih = H - 28;
  const media = { position: "absolute", left: 0, top: 0, width: iw, height: ih, objectFit: "cover", objectPosition: pos ?? "50% 50%", transform: `scale(${z})`, filter: gray ? "grayscale(1) sepia(0.25) contrast(1.08)" : "saturate(0.92) sepia(0.12)" } as const;
  return (
    <Sign x={x} y={y} w={Wd} h={H} at={at} out={out} amp={amp ?? 6} bg={K.ink}>
      {vid ? <Video src={staticFile(src)} muted startFrom={Math.round(ss * FPS)} style={media} /> : <Img src={staticFile(src)} style={media} />}
      {tag && <div style={{ position: "absolute", left: 22, top: 22, padding: "8px 18px", borderRadius: 8, background: K.red, transform: "rotate(-1.5deg)" }}><span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: 25, letterSpacing: 1, color: "#FFFFFF" }}>{tag}</span></div>}
    </Sign>
  );
}

// judul cat: tiap kata dicap masuk. [kata] = teh/amber, {kata} = merah
function Title({ text, at, x = 90, y, size = 96, width = 900, align = "left", gap = 2, font = HEAD, color = K.cream, weight = HW }: { text: string; at: number; x?: number; y: number; size?: number; width?: number; align?: "left" | "center"; gap?: number; font?: string; color?: string; weight?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const lines = text.split("|");
  let k = 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width, textAlign: align }}>
      {lines.map((ln, li) => (
        <div key={li} style={{ whiteSpace: "nowrap", lineHeight: 1.08 }}>
          {ln.split(" ").map((raw, j) => {
            const i = k++;
            const s = spr(f, at + i * gap, 0.42, 0.62);
            const acc = /^\[.*\]$/.test(raw) ? K.tea2 : /^\{.*\}$/.test(raw) ? "#FF6B5A" : color;
            const t = raw.replace(/^[[{]|[\]}]$/g, "");
            return <span key={j} style={{ display: "inline-block", marginRight: size * 0.24, fontFamily: font, fontWeight: weight, fontSize: size, color: acc, textShadow: "0 5px 0 rgba(40,20,6,0.55)", opacity: clamp01(s * 2), transform: `scale(${1.35 - 0.35 * s}) rotate(${(1 - s) * (i % 2 ? 6 : -6)}deg)` }}>{t}</span>;
          })}
        </div>
      ))}
    </div>
  );
}
// pita kecil bertuliskan label (cat krem di atas papan hijau)
function Tab({ text, at, x = 90, y, bg = K.teal, color = K.cream, size = 34, rot = -2 }: { text: string; at: number; x?: number; y: number; bg?: string; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.45, 0.6);
  return (
    <div style={{ position: "absolute", left: x, top: y, padding: "10px 24px", borderRadius: 10, background: bg, boxShadow: "0 10px 20px rgba(35,18,6,0.4)", opacity: clamp01(s * 2), transform: `scale(${1.3 - 0.3 * s}) rotate(${rot}deg)`, transformOrigin: "0% 50%" }}>
      <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: size, letterSpacing: 2, color }}>{text}</span>
    </div>
  );
}
// stempel miring
function Stamp({ text, at, x, y, color = K.red, size = 92, rot = -8 }: { text: string; at: number; x: number; y: number; color?: string; size?: number; rot?: number }) {
  const f = useCurrentFrame();
  if (f < at - 1) return null;
  const s = spr(f, at, 0.32, 0.55);
  return (
    <div style={{ position: "absolute", left: x, top: y, padding: "8px 30px", border: `8px solid ${color}`, borderRadius: 16, background: "rgba(243,232,207,0.92)", opacity: clamp01(s * 3), transform: `scale(${2 - s}) rotate(${rot}deg)`, boxShadow: "0 14px 30px rgba(35,18,6,0.35)" }}>
      <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: size, color, letterSpacing: 3 }}>{text}</span>
    </div>
  );
}

// ---------- plat nomor (tahun) di kiri atas ----------
const PLATE: { at: () => number; v: string }[] = [
  { at: () => -99, v: "TEH BOTOL" },
  { at: () => abs("s02", "1940"), v: "1940" },
  { at: () => abs("s04", "jakarta"), v: "JAKARTA" },
  { at: () => abs("s10", "1969"), v: "1969" },
  { at: () => abs("s12", "1974"), v: "1974" },
  { at: () => SEG.s13.from, v: "SEKARANG" },
];
function YearPlate() {
  const f = useCurrentFrame();
  let cur = 0;
  PLATE.forEach((c, i) => { if (f >= c.at() - 4) cur = i; });
  const t = PLATE[cur].at() - 4;
  const p = cur === 0 ? 1 : clamp01((f - t) / 8);
  const show = p < 0.5 && cur > 0 ? PLATE[cur - 1].v : PLATE[cur].v;
  const sy = Math.abs(Math.cos(p * Math.PI));
  return (
    <div style={{ position: "absolute", left: 90, top: 232, height: 78, padding: "0 26px", borderRadius: 10, background: "#141414", border: "4px solid #EDEDED", boxShadow: "0 0 0 4px #141414, 0 12px 24px rgba(35,18,6,0.45)", display: "flex", alignItems: "center", transform: `scaleY(${Math.max(0.04, sy)})` }}>
      <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: 40, letterSpacing: 4, color: "#F4F4F4", whiteSpace: "nowrap" }}>{show}</span>
    </div>
  );
}

// ---------- teks layar: papan seng krem, kata aktif merah + garis cat ----------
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
  const g = ALL[i], s = spr(f, g[0].from - 2, 0.4, 0.8);
  return (
    <div style={{ position: "absolute", left: 90, top: 1350, width: 900, display: "flex", justifyContent: "center" }}>
      <div data-raea-role="caption" style={{ padding: "12px 28px 16px", borderRadius: 16, background: K.cream, border: `6px solid ${K.teal}`, boxShadow: "0 14px 28px rgba(35,18,6,0.45)", opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 14}px) rotate(${(1 - s) * -2 - 0.6}deg)`, textAlign: "center" }}>
        {g.map((x, j) => {
          const now = f >= x.from && f < Math.max(x.to, x.from + 5);
          const u = now ? ease(f, x.from - 1, x.from + 5) : f >= x.from ? 1 : 0;
          return (
            <div key={j} style={{ position: "relative", display: "inline-block", marginRight: j < g.length - 1 ? 20 : 0 }}>
              <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: 54, lineHeight: 1.25, color: now ? K.red : f >= x.from ? K.ink : "rgba(42,27,18,0.45)" }}>{x.text.replace(/[,.]$/, "")}</span>
              {now && <div style={{ position: "absolute", left: 0, bottom: 2, width: `${u * 100}%`, height: 7, borderRadius: 4, background: K.red }} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- gambar-gambar ----------
// panci teh di bak truk
function Pot({ cx, base, level, tilt, wob }: { cx: number; base: number; level: number; tilt: number; wob: number }) {
  const pw = 128, ph = 104, top = base - ph;
  const sy = top + 14 + (1 - level) * (ph - 26);
  return (
    <g transform={`rotate(${tilt} ${cx} ${base})`}>
      <rect x={cx - pw / 2 - 16} y={top + 26} width={18} height={12} rx={5} fill="#8E979A" />
      <rect x={cx + pw / 2 - 2} y={top + 26} width={18} height={12} rx={5} fill="#8E979A" />
      <path d={`M ${cx - pw / 2} ${top} L ${cx + pw / 2} ${top} L ${cx + pw / 2 - 6} ${base - 8} Q ${cx + pw / 2 - 8} ${base} ${cx + pw / 2 - 18} ${base} L ${cx - pw / 2 + 18} ${base} Q ${cx - pw / 2 + 8} ${base} ${cx - pw / 2 + 6} ${base - 8} Z`} fill="url(#steel)" stroke="#5E676A" strokeWidth={3} />
      {level > 0.03 && <ellipse cx={cx} cy={Math.max(top + 10, sy - 8)} rx={pw / 2 - 8} ry={9 + wob} fill={K.tea} stroke="#A8661B" strokeWidth={2} />}
      <ellipse cx={cx} cy={top} rx={pw / 2} ry={10} fill="none" stroke="#E7ECEE" strokeWidth={5} />
      <path d={`M ${cx - pw / 2 + 16} ${top + 22} L ${cx - pw / 2 + 20} ${base - 16}`} stroke="rgba(255,255,255,0.6)" strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}
// botol kecil di peti (pengganti panci)
function MiniBottle({ cx, base }: { cx: number; base: number }) {
  return (
    <g>
      <path d={`M ${cx - 9} ${base - 112} L ${cx + 9} ${base - 112} L ${cx + 9} ${base - 80} Q ${cx + 22} ${base - 66} ${cx + 22} ${base - 50} L ${cx + 22} ${base - 4} Q ${cx + 22} ${base} ${cx + 18} ${base} L ${cx - 18} ${base} Q ${cx - 22} ${base} ${cx - 22} ${base - 4} L ${cx - 22} ${base - 50} Q ${cx - 22} ${base - 66} ${cx - 9} ${base - 80} Z`} fill={K.tea} stroke="#5B3A12" strokeWidth={3} />
      <rect x={cx - 11} y={base - 122} width={22} height={11} rx={3} fill={K.red} />
    </g>
  );
}
interface TruckP { x: number; y: number; at: number; k?: number; bounce?: number; spill?: number; level?: number; bottles?: boolean; drive?: number }
function Truck({ x, y, at, k = 1, bounce = 1, spill = 0, level = 1, bottles = false, drive = 0 }: TruckP) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.7, 0.8);
  if (s <= 0.001) return null;
  const dx = (1 - s) * -700 * (drive ? 1 : 0);
  const hop = bounce * Math.pow(Math.abs(Math.sin(f * 0.22)), 8) * 16;
  const tl = bounce * Math.sin(f * 0.22 + 0.6) * (bottles ? 0 : 7);
  const wob = Math.abs(Math.sin(f * 0.3)) * 3 * bounce;
  const road = (f * 14) % 120;
  const bedY = 300 - hop;
  const pots = [90, 250, 410];
  // tetesan teh yang terlempar ke belakang
  const drops = spill > 0 ? Array.from({ length: Math.round(28 * spill) }, (_, i) => {
    const per = 22, age = ((f + i * 7) % per) / per, src = pots[i % 3];
    const vx = -(5 + (i * 37) % 9) * 22, vy = 9 + ((i * 13) % 7) * 2.2;
    return { cx: src + vx * age * 0.6, cy: bedY - 104 - (vy * age * 18 - 260 * age * age), r: 6 + (i % 3) * 3, o: 1 - age };
  }) : [];
  return (
    <div style={{ position: "absolute", left: x + dx, top: y, width: 900 * k, height: 460 * k, opacity: clamp01(s * 2) }}>
      <svg width={900 * k} height={460 * k} viewBox="0 0 900 460" style={{ overflow: "visible" }}>
        <defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E9EDEE" /><stop offset="0.5" stopColor="#B7BFC2" /><stop offset="1" stopColor="#8E979A" /></linearGradient></defs>
        <rect x={-60} y={438} width={1020} height={10} fill="rgba(40,22,10,0.55)" rx={5} />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 120 - road - 40} y={452} width={60} height={6} rx={3} fill="rgba(243,232,207,0.55)" />)}
        <ellipse cx={420} cy={440} rx={430} ry={12} fill="rgba(20,10,4,0.35)" />
        {/* bak terbuka */}
        <g transform={`translate(0 ${-hop})`}>
          {bottles ? (
            <g>{Array.from({ length: 9 }, (_, i) => <MiniBottle key={i} cx={52 + i * 52} base={300} />)}</g>
          ) : (
            pots.map((cx, i) => <Pot key={i} cx={cx} base={300} level={level} tilt={tl * (i % 2 ? -1 : 1)} wob={wob} />)
          )}
          {bottles && <rect x={20} y={232} width={480} height={70} rx={6} fill="#9A6B3F" stroke="#5B3A1E" strokeWidth={4} />}
          {bottles && [0, 1, 2].map((i) => <line key={i} x1={20} y1={250 + i * 18} x2={500} y2={250 + i * 18} stroke="#5B3A1E" strokeWidth={3} />)}
          <rect x={10} y={300} width={510} height={50} rx={6} fill={K.teal} stroke="#123B39" strokeWidth={5} />
          <rect x={10} y={262} width={510} height={14} rx={4} fill="#2E7470" stroke="#123B39" strokeWidth={4} opacity={0.9} />
          {[60, 180, 300, 420].map((px) => <rect key={px} x={px} y={262} width={10} height={40} fill="#123B39" />)}
          {/* kabin */}
          <path d="M 520 350 L 520 170 Q 520 140 550 138 L 680 138 Q 702 138 712 160 L 748 240 L 850 252 Q 880 256 880 286 L 880 350 Z" fill={K.cream} stroke="#123B39" strokeWidth={5} strokeLinejoin="round" />
          <path d="M 548 160 L 676 160 L 712 236 L 548 236 Z" fill="#7FB3B0" stroke="#123B39" strokeWidth={4} />
          <path d="M 572 222 L 610 168 M 592 222 L 622 180" stroke="rgba(255,255,255,0.55)" strokeWidth={6} fill="none" strokeLinecap="round" />
          <rect x={520} y={300} width={360} height={14} fill={K.teal} />
          <circle cx={866} cy={278} r={12} fill="#FFE29A" stroke="#123B39" strokeWidth={3} />
          <rect x={590} y={256} width={34} height={8} rx={4} fill="#123B39" />
          {drops.map((d, i) => <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill={K.tea} opacity={d.o * 0.95} />)}
        </g>
        {[150, 700].map((cx) => (
          <g key={cx} transform={`translate(${cx} 380)`}>
            <circle r={62} fill="#1E1A17" />
            <circle r={30} fill="#B9C0C2" />
            <g transform={`rotate(${f * 14})`}>{[0, 60, 120].map((a) => <rect key={a} x={-4} y={-28} width={8} height={56} fill="#6B7375" transform={`rotate(${a})`} />)}</g>
            <circle r={8} fill="#333" />
          </g>
        ))}
      </svg>
    </div>
  );
}

// teko di atas anglo dengan uap
function Kettle({ x, y, at }: { x: number; y: number; at: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.55, 0.7);
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 340, height: 440, opacity: clamp01(s * 2), transform: `scale(${0.6 + 0.4 * s})`, transformOrigin: "50% 100%" }}>
      <svg width={340} height={440} viewBox="0 0 340 440" style={{ overflow: "visible" }}>
        {[0, 1, 2].map((i) => {
          const p = ((f * 0.9 + i * 30) % 90) / 90;
          return <path key={i} d={`M ${250 + i * 8} ${150 - p * 150} q 18 -20 0 -40 q -18 -20 0 -40`} stroke={K.cream} strokeWidth={8} strokeLinecap="round" fill="none" opacity={(1 - p) * 0.7} transform={`translate(${Math.sin(p * 6 + i) * 10} 0)`} />;
        })}
        <path d="M 230 220 Q 280 190 300 150" stroke={K.teal} strokeWidth={22} strokeLinecap="round" fill="none" />
        <path d="M 70 300 Q 60 200 170 190 Q 280 200 270 300 Z" fill={K.teal} stroke="#123B39" strokeWidth={5} />
        <path d="M 110 196 Q 170 120 230 196" stroke="#123B39" strokeWidth={10} fill="none" />
        <ellipse cx={170} cy={190} rx={40} ry={12} fill="#2E7470" stroke="#123B39" strokeWidth={4} />
        <path d="M 96 250 Q 100 220 130 214" stroke="rgba(255,255,255,0.5)" strokeWidth={9} strokeLinecap="round" fill="none" />
        <path d="M 60 300 L 280 300 L 250 430 L 90 430 Z" fill="#9C5A33" stroke="#5B2E14" strokeWidth={5} />
        <rect x={110} y={340} width={120} height={50} rx={10} fill="#3A1B0C" />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={128 + i * 28} cy={368} r={9} fill={`rgba(255,${120 + 60 * Math.abs(Math.sin(f * 0.15 + i))},40,0.95)`} />)}
      </svg>
    </div>
  );
}
// gelas kecil berisi teh (cicip)
function Cup({ x, y, at }: { x: number; y: number; at: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.4, 0.55);
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 90, height: 120, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * 50}px) scale(${0.6 + 0.4 * s})` }}>
      <svg width={90} height={120}><path d="M 6 6 L 84 6 L 74 112 L 16 112 Z" fill="rgba(243,232,207,0.25)" stroke={K.cream} strokeWidth={4} /><path d="M 13 40 L 77 40 L 74 108 L 16 108 Z" fill={K.tea} /></svg>
    </div>
  );
}
// jam dinding
function Clock({ x, y, at, r = 210 }: { x: number; y: number; at: number; r?: number }) {
  const f = useCurrentFrame();
  const { s, r: rot } = hang(f, at, 10);
  if (s <= 0.001) return null;
  const t = Math.max(0, f - at);
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * -200}px) rotate(${rot}deg)` }}>
      <svg width={r * 2} height={r * 2}>
        <circle cx={r} cy={r} r={r - 6} fill={K.cream} stroke={K.teal} strokeWidth={14} />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={r - 5} y={22} width={10} height={i % 3 ? 20 : 36} fill={K.ink} transform={`rotate(${i * 30} ${r} ${r})`} />)}
        <rect x={r - 7} y={r - r * 0.48} width={14} height={r * 0.5} rx={7} fill={K.ink} transform={`rotate(${t * 1.4} ${r} ${r})`} />
        <rect x={r - 4} y={r - r * 0.76} width={8} height={r * 0.78} rx={4} fill={K.red} transform={`rotate(${t * 16} ${r} ${r})`} />
        <circle cx={r} cy={r} r={14} fill={K.red} />
      </svg>
    </div>
  );
}
// orang (ikon) yang pergi
function Person({ x, y, at, leave, c }: { x: number; y: number; at: number; leave: number; c: string }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.65);
  if (s <= 0.001) return null;
  const l = ease(f, leave, leave + 22);
  if (l >= 1) return null;
  const walk = l > 0 ? Math.sin(f * 0.8) * 6 : 0;
  return (
    <div style={{ position: "absolute", left: x + l * 520, top: y + Math.abs(walk), opacity: clamp01(s * 2) * (1 - l), transform: `scale(${0.6 + 0.4 * s})` }}>
      <svg width={110} height={210}><circle cx={55} cy={40} r={34} fill={c} /><path d="M 10 210 L 10 130 Q 10 86 55 86 Q 100 86 100 130 L 100 210 Z" fill={c} /></svg>
    </div>
  );
}
// botol bekas: kecap (ramping, leher panjang) atau limun (pendek, gemuk)
function OldBottle({ x, y, at, kind, fill, capAt, wash }: { x: number; y: number; at: number; kind: "kecap" | "limun"; fill: number; capAt: number; wash: number }) {
  const f = useCurrentFrame();
  const { s, r } = hang(f, at, 5);
  if (s <= 0.001) return null;
  const P = kind === "kecap"
    ? "M 70 0 L 110 0 L 110 120 Q 112 160 150 190 Q 170 206 170 240 L 170 470 Q 170 490 150 490 L 30 490 Q 10 490 10 470 L 10 240 Q 10 206 30 190 Q 68 160 70 120 Z"
    : "M 66 40 L 114 40 L 114 90 Q 116 120 140 136 Q 190 170 190 230 L 190 460 Q 190 490 160 490 L 20 490 Q -10 490 -10 460 L -10 230 Q -10 170 40 136 Q 64 120 66 90 Z";
  const top = kind === "kecap" ? 0 : 40;
  const lvl = 490 - (490 - top - 60) * fill;
  const id = "ob" + kind;
  const cs = spr(f, capAt, 0.3, 0.5);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 180, height: 500, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * -180}px) rotate(${r * 0.4}deg)`, transformOrigin: "50% 100%" }}>
      <svg width={180} height={500} style={{ overflow: "visible" }}>
        <defs><clipPath id={id}><path d={P} /></clipPath></defs>
        <path d={P} fill={kind === "kecap" ? "rgba(60,40,25,0.35)" : "rgba(170,220,200,0.22)"} />
        {fill > 0.005 && <rect clipPath={`url(#${id})`} x={-20} y={lvl} width={220} height={500} fill={K.tea} opacity={0.92} />}
        {wash > 0 && wash < 1 && Array.from({ length: 10 }, (_, i) => {
          const p = (wash * 2 + i * 0.1) % 1;
          return <circle key={i} cx={30 + ((i * 47) % 120)} cy={470 - p * 380} r={6 + (i % 3) * 4} fill="none" stroke="#FFFFFF" strokeWidth={3} opacity={(1 - p) * 0.8} clipPath={`url(#${id})`} />;
        })}
        <path d={P} fill="none" stroke={K.cream} strokeWidth={6} strokeLinejoin="round" />
        <path d={`M 30 260 L 30 440`} stroke="rgba(255,255,255,0.55)" strokeWidth={10} strokeLinecap="round" />
        {cs > 0.001 && <rect x={62} y={top - 30 - (1 - cs) * 120} width={56} height={30} rx={6} fill={kind === "kecap" ? K.red : K.teal} stroke="#2A1B12" strokeWidth={3} opacity={clamp01(cs * 2)} />}
      </svg>
    </div>
  );
}
// bungkus teh kering (kertas)
function Packet({ x, y, at }: { x: number; y: number; at: number }) {
  const f = useCurrentFrame();
  const { s, r } = hang(f, at, 7);
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 340, height: 440, opacity: clamp01(s * 2), transform: `translateY(${(1 - s) * -200}px) rotate(${r * 0.6}deg)` }}>
      <svg width={340} height={440}>
        <path d="M 20 60 L 320 60 L 320 420 Q 320 436 304 436 L 36 436 Q 20 436 20 420 Z" fill={K.kraft} stroke="#6E4E24" strokeWidth={5} />
        <path d="M 20 60 L 170 6 L 320 60 Z" fill="#B48C52" stroke="#6E4E24" strokeWidth={5} strokeLinejoin="round" />
        <path d="M 40 100 L 40 400" stroke="rgba(110,78,36,0.25)" strokeWidth={3} />
        <ellipse cx={170} cy={250} rx={124} ry={120} fill={K.cream} stroke={K.teal} strokeWidth={8} />
        <text x={170} y={210} textAnchor="middle" fontFamily={HEAD} fontWeight={HW} fontSize={46} fill={K.teal}>TEH</text>
        <text x={170} y={262} textAnchor="middle" fontFamily={HEAD} fontWeight={HW} fontSize={30} fill={K.red}>CAP</text>
        <text x={170} y={310} textAnchor="middle" fontFamily={HEAD} fontWeight={HW} fontSize={44} fill={K.teal}>BOTOL</text>
      </svg>
    </div>
  );
}
// pabrik (atap gergaji + cerobong berasap)
function Factory({ x, y, at, k = 1 }: { x: number; y: number; at: number; k?: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.45, 0.6);
  if (s <= 0.001) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 200 * k, height: 200 * k, opacity: clamp01(s * 2), transform: `scale(${0.5 + 0.5 * s})`, transformOrigin: "50% 100%" }}>
      <svg width={200 * k} height={200 * k} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
        {[0, 1].map((i) => { const p = ((f * 0.8 + i * 40) % 80) / 80; return <circle key={i} cx={160 + p * 20} cy={40 - p * 60} r={12 + p * 14} fill={K.cream} opacity={(1 - p) * 0.6} />; })}
        <rect x={148} y={40} width={26} height={90} fill={K.red} stroke="#5B1712" strokeWidth={4} />
        <path d="M 10 190 L 10 110 L 55 80 L 55 110 L 100 80 L 100 110 L 145 80 L 145 110 L 190 110 L 190 190 Z" fill={K.cream} stroke={K.teal} strokeWidth={6} strokeLinejoin="round" />
        <rect x={80} y={140} width={40} height={50} fill={K.teal} />
      </svg>
    </div>
  );
}
// ikon makanan sederhana untuk slogan
function Food({ x, y, at, kind }: { x: number; y: number; at: number; kind: number }) {
  const f = useCurrentFrame();
  const s = spr(f, at, 0.4, 0.55);
  if (s <= 0.001) return null;
  const bob = Math.sin(f * 0.1 + kind) * 6;
  return (
    <div style={{ position: "absolute", left: x, top: y + bob, opacity: clamp01(s * 2), transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * 20}deg)` }}>
      <svg width={170} height={140} viewBox="0 0 170 140">
        {kind === 0 && <g><path d="M 10 60 Q 85 150 160 60 Z" fill={K.cream} stroke={K.teal} strokeWidth={6} /><path d="M 30 60 Q 50 20 85 26 Q 120 20 140 60 Z" fill="#FFFFFF" stroke="#D7CFBF" strokeWidth={4} /><circle cx={110} cy={40} r={14} fill={K.tea} /></g>}
        {kind === 1 && <g><line x1={10} y1={120} x2={160} y2={20} stroke="#9C6B3A" strokeWidth={7} strokeLinecap="round" />{[0, 1, 2, 3].map((i) => <rect key={i} x={40 + i * 28} y={78 - i * 19} width={26} height={26} rx={7} fill="#8A3B1C" transform={`rotate(-34 ${53 + i * 28} ${91 - i * 19})`} />)}</g>}
        {kind === 2 && <g><path d="M 14 56 L 156 56 Q 150 130 85 130 Q 20 130 14 56 Z" fill={K.red} stroke="#5B1712" strokeWidth={6} />{[0, 1, 2].map((i) => <circle key={i} cx={52 + i * 34} cy={50} r={16} fill="#B98A5E" stroke="#6E4E24" strokeWidth={3} />)}</g>}
        {kind === 3 && <g><path d="M 20 110 L 150 110 L 140 130 L 30 130 Z" fill={K.cream} stroke={K.teal} strokeWidth={5} /><path d="M 34 110 Q 40 40 85 36 Q 130 40 136 110 Z" fill="#E9B44C" stroke="#8A5A16" strokeWidth={5} /></g>}
      </svg>
    </div>
  );
}

// ---------- adegan ----------
function S01() {
  const id = "s01";
  return (
    <AbsoluteFill>
      <Title text="Teh Botol Sosro" at={-30} y={400} size={92} gap={0} />
      <Title text="lahir dari teh yang {tumpah}" at={w(id, "lahir") - 3} y={510} size={56} gap={1} weight={400} />
      <Truck x={90} y={760} k={0.98} at={-40} spill={1} level={0.7} bounce={1.2} />
      <Stamp text="DI ATAS TRUK" at={w(id, "atas") - 2} x={330} y={680} size={54} rot={-6} />
    </AbsoluteFill>
  );
}
function S02() {
  const id = "s02";
  return (
    <AbsoluteFill>
      <Title text="1940" at={w(id, "1940") - 3} y={380} size={190} />
      <Plate src="mk_11193.mp4" ss={2} y={640} h={440} at={w(id, "ceritanya")} tag="ILUSTRASI" />
      <Sign x={300} y={1150} w={480} h={150} at={w(id, "slawi") - 3} bg={K.green} rim="#F4F4F4" pad={10} amp={12}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 64, color: "#FFFFFF", letterSpacing: 4 }}>SLAWI</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 86, textAlign: "center", fontFamily: BODY, fontWeight: 700, fontSize: 30, color: "#FFFFFF", letterSpacing: 3 }}>JAWA TENGAH</div>
      </Sign>
    </AbsoluteFill>
  );
}
function S03() {
  const id = "s03", f = useCurrentFrame();
  const tb = w(id, "bukan") - 4, tm = w(id, "masih") - 4;
  const ph1 = ease(f, tb - 4, tb + 6);
  return (
    <AbsoluteFill>
      <Tab text="KELUARGA" at={w(id, "keluarga") - 3} y={390} />
      <Title text="Sosrodjojo" at={w(id, "sosrodjojo") - 3} y={460} size={110} />
      <div style={{ opacity: 1 - ph1 }}>
        <Title text="menjual teh seduh" at={w(id, "menjual") - 3} y={600} size={58} weight={400} />
        <Packet x={370} y={720} at={w(id, "merek") - 4} />
      </div>
      {f >= tb - 2 && (
        <AbsoluteFill>
          <div style={{ position: "absolute", left: 90, top: 620 }}><Plate src="mk_20824.mp4" ss={1} x={0} y={0} h={520} at={tb + 2} tag="ILUSTRASI" /></div>
          <Stamp text="BUKAN MINUMAN" at={w(id, "bukan") - 2} x={170} y={1030} size={58} rot={-5} />
          <Tab text="DAUN TEH KERING" at={w(id, "daun") - 3} x={300} y={600} bg={K.tea} color={K.ink} size={40} rot={2} />
        </AbsoluteFill>
      )}
      {tm < 0 && null}
    </AbsoluteFill>
  );
}
function S04() {
  const id = "s04";
  return (
    <AbsoluteFill>
      <Title text="Anak-anaknya ke" at={w(id, "anak") - 3} y={390} size={66} weight={400} />
      <Sign x={90} y={540} w={520} h={130} at={w(id, "jakarta") - 4} bg={K.green} rim="#F4F4F4" pad={10} amp={12}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 18, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 70, color: "#FFFFFF", letterSpacing: 4 }}>JAKARTA</div>
      </Sign>
      <Plate src="senen1.jpg" y={740} h={420} at={w(id, "membawa") - 2} tag="ARSIP · Pasar Senen, Djakarta" gray pos="50% 60%" />
      <Sign x={240} y={1150} w={740} h={150} at={w(id, "soegiharto") - 4} amp={7}>
        <div style={{ position: "absolute", left: 30, top: 14, fontFamily: BODY, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: K.red }}>SALAH SATUNYA</div>
        <div style={{ position: "absolute", left: 30, top: 48, fontFamily: HEAD, fontWeight: HW, fontSize: 54, color: K.ink, whiteSpace: "nowrap" }}>Soegiharto Sosrodjojo</div>
      </Sign>
    </AbsoluteFill>
  );
}
function S05() {
  const id = "s05", f = useCurrentFrame();
  const tj = w(id, "jadi") - 4;
  const ph = ease(f, tj - 4, tj + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph }}>
        <Title text="teh mereka|{belum} dikenal" at={w(id, "teh") - 3} y={420} size={92} />
        <Plate src="senen3.jpg" y={680} h={500} at={w(id, "di") - 2} tag="ARSIP · Pasar Senen, Djakarta" gray pos="50% 40%" />
      </div>
      {f >= tj - 2 && (
        <AbsoluteFill>
          <Title text="keliling [pasar]" at={w(id, "keliling") - 3} y={400} size={86} />
          <Plate src="senen3.jpg" x={90} y={540} w={430} h={330} at={w(id, "keliling") - 1} tag="ARSIP" gray pos="30% 40%" amp={5} />
          <Kettle x={600} y={500} at={w(id, "menyeduh") - 4} />
          <Tab text="DISEDUH DI TEMPAT" at={w(id, "tempat") - 4} x={140} y={990} size={40} />
          {[0, 1, 2, 3, 4].map((i) => <Cup key={i} x={190 + i * 150} y={1100} at={w(id, "mencicipi") - 4 + i * 2} />)}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S06() {
  const id = "s06", f = useCurrentFrame();
  const tp = w(id, "pergi") - 3;
  const cols = ["#E6C79C", "#D9A877", "#E3B98D", "#CF9C6A"];
  const grey = ease(f, w(id, "bosan") - 3, w(id, "bosan") + 6);
  return (
    <AbsoluteFill>
      <Title text="butuh waktu {lama}" at={w(id, "butuh") - 3} y={400} size={80} />
      <Clock x={540} y={760} at={w(id, "menyeduh") - 4} r={200} />
      {cols.map((c, i) => <Person key={i} x={150 + i * 200} y={1010} at={w(id, "orang") - 4 + i * 2} leave={tp + i * 4} c={grey > 0.5 ? "#B7A893" : c} />)}
      <Tab text="KEBURU BOSAN" at={w(id, "keburu") - 3} x={110} y={960} bg={K.red} size={40} />
      <Tab text="PERGI SEBELUM TEHNYA JADI" at={w(id, "sebelum") - 3} x={140} y={1250} bg={K.cream} color={K.ink} size={36} rot={1} />
    </AbsoluteFill>
  );
}
function S07() {
  const id = "s07", f = useCurrentFrame();
  const tt = w(id, "teh") - 4;
  const ph = ease(f, tt - 4, tt + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph }}>
        <Title text="ganti [cara]" at={w(id, "ganti") - 3} y={560} size={140} align="center" />
      </div>
      {f >= tt - 2 && (
        <AbsoluteFill>
          <Sign x={90} y={400} w={420} h={130} at={tt + 2} amp={8}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 6, textAlign: "center" }}><span style={{ padding: "2px 14px", borderRadius: 6, background: K.teal, fontFamily: BODY, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: K.cream }}>DISEDUH DI</span></div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 36, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 56, color: K.ink }}>KANTOR</div>
          </Sign>
          <Tab text="PANCI BESAR" at={w(id, "panci") - 3} x={560} y={460} bg={K.tea} color={K.ink} size={40} rot={3} />
          <Truck x={90} y={680} k={0.98} at={w(id, "dibawa") - 6} drive={1} bounce={0.5} level={0.95} />
          <Tab text="BAK TRUK TERBUKA" at={w(id, "bak") - 3} x={140} y={1180} size={40} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S08() {
  const id = "s08", f = useCurrentFrame();
  const lvl = lerp(0.95, 0.18, ease(f, w(id, "tumpah") - 4, w(id, "sedikit") + 6));
  const sp = clamp01((f - (w(id, "tumpah") - 6)) / 8);
  return (
    <AbsoluteFill>
      <Title text="tehnya {tumpah}" at={w(id, "tehnya") - 3} y={400} size={86} />
      <Truck x={90} y={600} k={0.98} at={-20} bounce={lerp(0.6, 1.6, sp)} spill={sp} level={lvl} />
      {f >= w(id, "yang") - 3 && (
        <div style={{ position: "absolute", left: 90, top: 1120, width: 900 }}>
          <Tab text="YANG SAMPAI KE PASAR" at={w(id, "yang") - 3} x={0} y={0} bg={K.cream} color={K.ink} size={32} rot={0} />
          <div style={{ position: "absolute", left: 0, top: 80, width: 600, height: 56, borderRadius: 14, background: "rgba(42,27,18,0.55)", border: `4px solid ${K.cream}`, overflow: "hidden" }}>
            <div style={{ width: `${lvl * 100}%`, height: "100%", background: K.tea }} />
          </div>
        </div>
      )}
      <Stamp text="RUGI" at={w(id, "rugi") - 3} x={640} y={1080} size={96} rot={-10} />
    </AbsoluteFill>
  );
}
function S09() {
  const id = "s09", f = useCurrentFrame();
  const tt = w(id, "tidak") - 5;
  const ph = ease(f, tt - 4, tt + 6);
  const wash = clamp01((f - (w(id, "dibersihkan") - 4)) / 30);
  const fill = ease(f, w(id, "dibersihkan") + 14, w(id, "dibersihkan") + 40);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph }}>
        <Title text="masuk ke [botol] bekas" at={w(id, "dimasukkan") - 3} y={400} size={62} />
        <OldBottle kind="kecap" x={230} y={600} at={w(id, "kecap") - 4} fill={fill} capAt={w(id, "dibersihkan") + 36} wash={wash} />
        <OldBottle kind="limun" x={640} y={600} at={w(id, "limun") - 4} fill={fill} capAt={w(id, "dibersihkan") + 40} wash={wash} />
        <Tab text="KECAP" at={w(id, "kecap") - 2} x={250} y={1140} bg={K.cream} color={K.ink} size={40} rot={-2} />
        <Tab text="LIMUN" at={w(id, "limun") - 2} x={650} y={1140} bg={K.cream} color={K.ink} size={40} rot={2} />
        <Tab text="DIBERSIHKAN" at={w(id, "dibersihkan") - 3} x={360} y={530} bg={K.teal} size={36} rot={0} />
      </div>
      {f >= tt - 2 && (
        <AbsoluteFill>
          <Truck x={90} y={640} k={0.98} at={tt} bottles bounce={1.4} />
          <Stamp text="TIDAK TUMPAH LAGI" at={w(id, "tumpah") - 3} x={130} y={440} color={K.green} size={54} rot={-4} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S10() {
  const id = "s10", f = useCurrentFrame();
  const ty = w(id, "tahun") - 4;
  const ph = ease(f, ty - 4, ty + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph }}>
        <Title text="teh [siap] [minum]" at={w(id, "teh") - 3} y={400} size={84} />
        <Plate src="mk_13196.mp4" ss={1} y={560} h={600} at={w(id, "dari")} tag="ILUSTRASI" />
        <Stamp text="DALAM BOTOL" at={w(id, "botol") - 3} x={420} y={1080} size={54} rot={-5} />
      </div>
      {f >= ty - 2 && (
        <AbsoluteFill>
          <Title text="1969" at={w(id, "1969") - 3} y={430} size={220} align="center" />
          <Sign x={140} y={800} w={800} h={300} at={w(id, "namanya") - 2} amp={11}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 22, textAlign: "center", fontFamily: BODY, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: K.red }}>NAMANYA</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 92, color: K.teal }}>Tehbotol</div>
            <div style={{ position: "absolute", left: 0, right: 0, top: 168, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 70, color: K.ink }}>Sosro</div>
          </Sign>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S11() {
  const id = "s11", f = useCurrentFrame();
  const tm = w(id, "sosrodjojo") + 12;
  const m = ease(f, tm, tm + 16);
  const piece = (txt: string, at: number, x0: number, y0: number, x1: number, y1: number, drop: boolean, color: string, size: number) => {
    if (f < at - 1) return null;
    const s = spr(f, at, 0.42, 0.62);
    const fall = drop ? ease(f, tm - 6, tm + 10) : 0;
    return <div style={{ position: "absolute", left: lerp(x0, x1, drop ? 0 : m), top: lerp(y0, y1, drop ? 0 : m) + fall * fall * 600, fontFamily: HEAD, fontWeight: HW, fontSize: size, color, textShadow: "0 5px 0 rgba(40,20,6,0.55)", whiteSpace: "nowrap", opacity: clamp01(s * 2) * (1 - fall), transform: `scale(${1.35 - 0.35 * s}) rotate(${fall * 30}deg)` }}>{txt}</div>;
  };
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - m }}><Tab text="MEREK LAMA" at={w(id, "merek") - 3} y={420} /></div>
      {piece("TEH", w(id, "teh") - 3, 90, 500, 140, 760, false, K.cream, 100)}
      {piece("CAP", w(id, "cap") - 3, 330, 500, 0, 0, true, K.tea2, 100)}
      {piece("BOTOL", w(id, "botol") - 3, 570, 500, 390, 760, false, K.cream, 100)}
      <div style={{ opacity: 1 - m }}><Tab text="NAMA KELUARGA" at={w(id, "nama") - 3} y={660} bg={K.red} /></div>
      {piece("SOSRO", w(id, "sosrodjojo") - 3, 90, 740, 330, 880, false, K.tea2, 100)}
      {piece("DJOJO", w(id, "sosrodjojo") + 2, 470, 740, 0, 0, true, K.cream, 100)}
      {m > 0.5 && <div style={{ position: "absolute", left: 90, top: 1050, width: 900, textAlign: "center", opacity: ease(f, tm + 8, tm + 16) }}><span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 44, color: K.cream }}>Teh Cap Botol + Sosrodjojo</span></div>}
    </AbsoluteFill>
  );
}
function S12() {
  const id = "s12", f = useCurrentFrame();
  const td = w(id, "desain") - 4;
  const ph = ease(f, td - 4, td + 6);
  const arrow = ease(f, w(id, "sampai") - 4, w(id, "sekarang") + 4);
  return (
    <AbsoluteFill>
      <Title text="1974" at={w(id, "1974") - 3} y={400} size={190} />
      <div style={{ opacity: 1 - ph }}>
        <Sign x={90} y={720} w={900} h={260} at={w(id, "pt") - 3} amp={9}>
          <div style={{ position: "absolute", left: 40, top: 40, fontFamily: BODY, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: K.red }}>BERDIRI</div>
          <div style={{ position: "absolute", left: 40, top: 88, fontFamily: HEAD, fontWeight: HW, fontSize: 92, color: K.teal, whiteSpace: "nowrap" }}>PT Sinar Sosro</div>
        </Sign>
        <Factory x={720} y={1000} at={w(id, "berdiri") - 3} k={1.1} />
      </div>
      {f >= td - 2 && (
        <AbsoluteFill>
          <Title text="desain [botolnya]" at={td + 2} y={640} size={70} weight={400} />
          <div style={{ position: "absolute", left: 120, top: 760 }}><OldBottle kind="limun" x={0} y={0} at={td + 4} fill={0.85} capAt={td + 10} wash={0} /></div>
          <div style={{ position: "absolute", left: 400, top: 960, display: "flex", alignItems: "center", gap: 18 }}>
            <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: 56, color: K.cream }}>1974</span>
            <svg width={130} height={40}><path d="M 4 20 L 116 20 M 96 6 L 120 20 L 96 34" stroke={K.tea2} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${arrow * 200} 220`} /></svg>
            {arrow > 0.6 && <span style={{ fontFamily: HEAD, fontWeight: HW, fontSize: 56, color: K.tea2 }}>sekarang</span>}
          </div>
          <Tab text="MASIH DIPAKAI" at={w(id, "masih") - 3} x={420} y={1090} bg={K.red} size={42} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S12b() {
  const id = "s12b", f = useCurrentFrame();
  const ta = w(id, "apa") - 6;
  const ph = ease(f, ta - 4, ta + 6);
  return (
    <AbsoluteFill>
      <div style={{ opacity: 1 - ph }}>
        <Tab text="SLOGAN" at={w(id, "slogan") - 3} y={480} bg={K.red} size={44} />
        <Title text="yang masih|[diingat] banyak|orang" at={w(id, "yang") - 3} y={580} size={96} />
      </div>
      {f >= ta - 2 && (
        <AbsoluteFill>
          <Sign x={90} y={460} w={900} h={460} at={ta} amp={10} rim={K.red}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 50, textAlign: "center", fontFamily: HEAD, fontWeight: HW, fontSize: 72, color: K.ink, lineHeight: 1.15 }}>
              <span style={{ opacity: f >= w(id, "apa") - 2 ? 1 : 0.15 }}>Apa pun</span><br />
              <span style={{ opacity: f >= w(id, "makanannya") - 2 ? 1 : 0.15 }}>makanannya</span><br />
              <span style={{ color: K.teal, opacity: f >= w(id, "minumnya") - 2 ? 1 : 0.15 }}>minumnya</span><br />
              <span style={{ color: K.red, opacity: f >= w(id, "teh") - 2 ? 1 : 0.15 }}>Teh Botol Sosro</span>
            </div>
          </Sign>
          {[0, 1, 2, 3].map((k) => <Food key={k} kind={k} x={110 + k * 225} y={1000} at={w(id, "makanannya") - 2 + k * 3} />)}
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
function S13() {
  const id = "s13", f = useCurrentFrame();
  const te = w(id, "diekspor") - 3;
  const arcs = [[180, 560], [360, 470], [560, 440], [760, 480], [920, 580]];
  return (
    <AbsoluteFill>
      <Plate src="mk_49323.mp4" ss={1} y={400} h={420} at={-6} out={te - 6} tag="ILUSTRASI" />
      <Tab text="BELASAN PABRIK" at={w(id, "belasan") - 3} y={870} bg={K.tea} color={K.ink} size={44} />
      {[0, 1, 2, 3, 4].map((i) => <Factory key={i} x={90 + i * 180} y={950} at={w(id, "belasan") + i * 2} k={0.8} />)}
      {f >= te && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          {arcs.map(([ex, ey], i) => {
            const p = ease(f, te + i * 3, te + i * 3 + 16);
            const d = `M 540 830 Q ${(540 + ex) / 2 + (ex - 540) * 0.3} ${ey - 90} ${ex} ${ey}`;
            return <g key={i}><path d={d} stroke={K.cream} strokeWidth={6} fill="none" strokeDasharray={`${p * 1200} 1400`} strokeLinecap="round" opacity={0.85} />{p > 0.95 && <circle cx={ex} cy={ey} r={14} fill={K.red} stroke={K.cream} strokeWidth={4} />}</g>;
          })}
        </svg>
      )}
      <Stamp text="DIEKSPOR" at={te} x={330} y={1160} size={58} rot={-4} color={K.teal} />
    </AbsoluteFill>
  );
}
function S14() {
  const id = "s14";
  return (
    <AbsoluteFill>
      <Title text="Semua berawal dari" at={w(id, "semua") - 3} y={400} size={70} weight={400} />
      <Title text="teh yang {tumpah}" at={w(id, "teh") - 3} y={490} size={86} />
      <Truck x={90} y={760} k={0.98} at={-6} spill={1} level={0.7} bounce={1.2} />
      <Stamp text="DI ATAS TRUK" at={w(id, "atas") - 2} x={330} y={680} size={54} rot={-6} />
    </AbsoluteFill>
  );
}
const SCENES: Record<string, () => any> = { s01: S01, s02: S02, s03: S03, s04: S04, s05: S05, s06: S06, s07: S07, s08: S08, s09: S09, s10: S10, s11: S11, s12: S12, s12b: S12b, s13: S13, s14: S14 };

// pergantian bab ditutup rolling door; yang lain: papan jatuh dari paku
const DOOR = ["s02", "s05", "s07", "s10", "s12", "s14"];
function Scene({ id, dur }: { id: string; dur: number }) {
  const f = useCurrentFrame();
  const Comp = SCENES[id];
  const next = SEGS[SEGS.findIndex((s) => s.id === id) + 1];
  const o = !next || DOOR.includes(next.id) ? 0 : ease(f, dur - 8, dur);
  return <AbsoluteFill style={{ opacity: 1 - o, transform: `translateY(${o * o * 120}px) rotate(${o * 1.5}deg)` }}><Comp /></AbsoluteFill>;
}
function Door() {
  const f = useCurrentFrame();
  const s = SEGS.find((x) => DOOR.includes(x.id) && f >= x.from - 9 && f < x.from + 12);
  if (!s) return null;
  const h = 1920 * Math.min(ease(f, s.from - 9, s.from - 1), 1 - ease(f, s.from + 2, s.from + 12));
  if (h < 1) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: h, overflow: "hidden", boxShadow: "0 18px 40px rgba(20,10,4,0.55)" }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 1920, background: "repeating-linear-gradient(180deg, #A9B1B3 0px, #DDE2E3 12px, #C3CACC 22px, #8F989B 30px)" }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 34, background: "#5E676A", borderTop: "4px solid #3B4244" }} />
      <div style={{ position: "absolute", left: 470, bottom: 8, width: 140, height: 16, borderRadius: 8, background: "#2B3032" }} />
    </div>
  );
}

const at = (id: string, word?: string, off = 0) => SEG[id].from + (word ? w(id, word) : 0) + off;
const SLEN: Record<string, number> = { "sfx/clank.wav": 18, "sfx/shutter.wav": 27, "sfx/truck.wav": 72, "sfx/bump.wav": 18, "sfx/splash.wav": 30, "sfx/pour.wav": 36, "sfx/cap.wav": 15, "sfx/bell.wav": 48, "sfx/tick.wav": 4, "sfx/stamp.wav": 15, "sfx/swing.wav": 15 };
const SFX: { src: string; at: () => number; db: number }[] = [
  ...DOOR.map((d) => ({ src: "sfx/shutter.wav", at: () => SEG[d].from - 9, db: -17 })),
  ...SEGS.slice(1).filter((s) => !DOOR.includes(s.id)).map((s) => ({ src: "sfx/swing.wav", at: () => s.from - 7, db: -22 })),
  ...PLATE.slice(1).map((c) => ({ src: "sfx/tick.wav", at: () => c.at() - 4, db: -16 })),
  { src: "sfx/truck.wav", at: () => 0, db: -18 },
  { src: "sfx/splash.wav", at: () => at("s01", "tumpah", -4), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s01", "atas", -2), db: -13 },
  { src: "sfx/clank.wav", at: () => at("s02", "slawi", -3), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s03", "merek", -4), db: -18 },
  { src: "sfx/stamp.wav", at: () => at("s03", "bukan", -2), db: -13 },
  { src: "sfx/clank.wav", at: () => at("s04", "jakarta", -4), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s04", "soegiharto", -4), db: -18 },
  { src: "sfx/bell.wav", at: () => at("s05", "keliling", -4), db: -19 },
  { src: "sfx/pour.wav", at: () => at("s05", "mencicipi", -4), db: -18 },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ src: "sfx/tick.wav", at: () => at("s06", "menyeduh", 6 + i * 9), db: -16 })),
  { src: "sfx/truck.wav", at: () => at("s07", "dibawa", -6), db: -18 },
  { src: "sfx/bump.wav", at: () => at("s08", "tumpah", -6), db: -12 },
  { src: "sfx/splash.wav", at: () => at("s08", "tumpah", -4), db: -12 },
  { src: "sfx/stamp.wav", at: () => at("s08", "rugi", -3), db: -11 },
  { src: "sfx/pour.wav", at: () => at("s09", "dibersihkan", 14), db: -16 },
  { src: "sfx/cap.wav", at: () => at("s09", "dibersihkan", 37), db: -15 },
  { src: "sfx/cap.wav", at: () => at("s09", "dibersihkan", 41), db: -15 },
  { src: "sfx/bump.wav", at: () => at("s09", "tidak", -2), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s09", "tumpah", -3), db: -12 },
  { src: "sfx/stamp.wav", at: () => at("s10", "botol", -3), db: -14 },
  { src: "sfx/clank.wav", at: () => at("s10", "namanya", -2), db: -15 },
  { src: "sfx/clank.wav", at: () => at("s11", "sosrodjojo", 12), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s12", "pt", -3), db: -16 },
  { src: "sfx/cap.wav", at: () => at("s12", "desain", 10), db: -17 },
  { src: "sfx/clank.wav", at: () => at("s12b", "apa", -6), db: -15 },
  { src: "sfx/stamp.wav", at: () => at("s13", "diekspor", -3), db: -14 },
  { src: "sfx/truck.wav", at: () => at("s14", "semua", -3), db: -19 },
  { src: "sfx/splash.wav", at: () => at("s14", "tumpah", -4), db: -14 },
  { src: "sfx/stamp.wav", at: () => at("s14", "atas", -2), db: -13 },
];

function Reel() {
  return (
    <AbsoluteFill style={{ background: "#4A2E1C" }}>
      <Wall />
      {SEGS.map((s) => (
        <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}><Scene id={s.id} dur={s.dur} /></Sequence>
      ))}
      <Door />
      <Img src={staticFile("grain.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: 0.05 }} />
      <YearPlate />
      <Captions />
      <Sequence from={0} layout="none" name="vo"><Audio src={staticFile("vo.wav")} gainDb={0} /></Sequence>
      <Sequence from={0} layout="none" name="musik"><Audio src={staticFile("music.wav")} gainDb={-20} fadeOut={1.5} /></Sequence>
      {SFX.map((x, i) => <Sequence key={i} from={Math.max(0, x.at())} durationInFrames={SLEN[x.src]} layout="none" name={`sfx${i}`}><Audio src={staticFile(x.src)} gainDb={x.db} /></Sequence>)}
      <Mix lufs={-14} ceiling={-1.5} />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="tehbotol" component={Reel} width={1080} height={1920} fps={30} durationInFrames={TOTAL} />);
