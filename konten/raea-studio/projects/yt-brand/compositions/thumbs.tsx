import { AbsoluteFill, Composition, Img, registerRoot, staticFile } from "raea";

// Hidden Whys Shorts thumbnails, 1080x1920. Text sits in the upper-middle so YouTube's title/buttons at the bottom
// and right never cover it. Same mark, colours and Copperplate as the channel art and the Reels series badge.
const C = { ink: "#1B1A17", cream: "#F3EAD3", gold: "#D9A441", goldD: "#9C7420", red: "#C0392B" };
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); }`;

type T = { n: number; bg: string; top: string; key: string; keyBg: string; keyFg: string; stamp: string; y?: number };
const LIST: T[] = [
  { n: 1, bg: "e1.jpg", top: "WHY IS THE STATUE", key: "GREEN?", keyBg: "#2E7D5B", keyFg: C.cream, stamp: "IT WAS COPPER" },
  { n: 2, bg: "e2.jpg", top: "WHY ARE SCHOOL BUSES", key: "YELLOW?", keyBg: "#F2B705", keyFg: C.ink, stamp: "ONE MAN DECIDED" },
  { n: 3, bg: "e3.jpg", top: "WHY DO STOP SIGNS HAVE", key: "8 SIDES?", keyBg: C.red, keyFg: C.cream, stamp: "THEY WERE YELLOW" },
  { n: 4, bg: "e4.jpg", top: "WHY IS THE WHITE HOUSE", key: "WHITE?", keyBg: C.cream, keyFg: C.ink, stamp: "NOT THE FIRE" },
  { n: 5, bg: "e5.jpg", top: "WHY DO WE SAY", key: "OK?", keyBg: C.ink, keyFg: C.gold, stamp: "IT WAS A JOKE" },
  { n: 6, bg: "e6.jpg", top: "WHY THE RED & WHITE", key: "POLE?", keyBg: C.red, keyFg: C.cream, stamp: "IT'S ABOUT BLOOD" },
  { n: 7, bg: "e7.jpg", top: "WHY ARE PENCILS", key: "YELLOW?", keyBg: "#F2B705", keyFg: C.ink, stamp: "BLAME 1890" },
  { n: 8, bg: "e8.jpg", top: "WHY DO WE SAY", key: "HELLO?", keyBg: C.ink, keyFg: C.gold, stamp: "NOT BELL'S IDEA" },
  { n: 9, bg: "e9.jpg", top: "WHY DOES SANTA", key: "WEAR RED?", keyBg: C.red, keyFg: C.cream, stamp: "NOT COCA-COLA" },
  { n: 10, bg: "e10.jpg", top: "WHY DO WE WRITE", key: "XMAS?", keyBg: C.ink, keyFg: C.gold, stamp: "IT'S GREEK" },
  { n: 13, bg: "e13.jpg", top: "WHY IS JINGLE BELLS", key: "FOR XMAS?", keyBg: C.ink, keyFg: C.gold, stamp: "IT NEVER SAYS IT" },
];

function Mark({ s }: { s: number }) {
  const p = (v: number) => v * s;
  return (
    <div style={{ position: "relative", width: p(800), height: p(800), borderRadius: "50%", background: C.ink }}>
      <div style={{ position: "absolute", left: p(40), top: p(40), width: p(720), height: p(720), borderRadius: "50%", border: `${p(14)}px solid ${C.gold}` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: p(800), height: p(428), overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: p(70), width: p(800), textAlign: "center", fontFamily: "BC", fontSize: p(560), lineHeight: 1, color: C.cream }}>?</div>
      </div>
      <div style={{ position: "absolute", left: p(346), top: p(446), width: p(108), height: p(108), borderRadius: "50%", background: C.gold }} />
      <div style={{ position: "absolute", left: p(368), top: p(520), width: p(64), height: p(110), background: C.gold, clipPath: "polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%)" }} />
      <div style={{ position: "absolute", left: p(381), top: p(482), width: p(38), height: p(38), borderRadius: "50%", background: C.ink }} />
      <div style={{ position: "absolute", left: p(391), top: p(505), width: p(18), height: p(60), background: C.ink }} />
    </div>
  );
}
function Thumb({ t }: { t: T }) {
  const sh = "0 6px 0 rgba(0,0,0,0.6), 0 0 34px rgba(0,0,0,0.65)";
  const keySize = Math.min(200, 1180 / t.key.length);
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <style>{FONTCSS}</style>
      <Img src={staticFile(`thumb/${t.bg}`)} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", transform: "scale(1.04)" }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(20,18,16,0.55) 0%, rgba(20,18,16,0.15) 38%, rgba(20,18,16,0.1) 60%, rgba(20,18,16,0.55) 100%)" }} />
      {/* brand */}
      <div style={{ position: "absolute", left: 60, top: 150, display: "flex", alignItems: "center", gap: 18 }}>
        <Mark s={0.15} />
        <span style={{ fontFamily: "CP", fontSize: 46, color: C.cream, textShadow: sh, letterSpacing: 2 }}>HIDDEN WHYS</span>
      </div>
      {/* question */}
      <div style={{ position: "absolute", left: 70, top: 520, width: 940, textAlign: "center" }}>
        <div style={{ fontFamily: "CP", fontSize: t.top.length > 18 ? 74 : 92, lineHeight: 1.05, color: C.cream, textShadow: sh }}>{t.top}</div>
        <div style={{ display: "inline-block", marginTop: 22, padding: "8px 40px 0", background: t.keyBg, border: t.keyBg === C.cream ? `6px solid ${C.ink}` : "none", transform: "rotate(-2deg)", boxShadow: "0 18px 36px rgba(0,0,0,0.5)" }}>
          <span style={{ fontFamily: "CP", fontSize: keySize, lineHeight: 1.05, color: t.keyFg, whiteSpace: "nowrap" }}>{t.key}</span>
        </div>
        <div style={{ marginTop: 40 }}>
          <div style={{ display: "inline-block", padding: "12px 34px 6px", border: `7px solid ${C.cream}`, background: "rgba(192,57,43,0.95)", transform: "rotate(-4deg)", boxShadow: "0 14px 28px rgba(0,0,0,0.5)" }}>
            <span style={{ fontFamily: "BC", fontSize: 96, color: C.cream, whiteSpace: "nowrap", letterSpacing: 2 }}>{t.stamp}</span>
          </div>
        </div>
      </div>
      {/* series badge */}
      <div style={{ position: "absolute", left: 0, top: 1400, width: 1080, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", boxShadow: "0 10px 24px rgba(0,0,0,0.5)" }}>
          <div style={{ padding: "10px 22px 5px", background: C.ink }}><span style={{ fontFamily: "CP", fontSize: 46, color: C.cream, whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span></div>
          <div style={{ padding: "10px 20px 5px", background: C.cream }}><span style={{ fontFamily: "CP", fontSize: 46, color: C.ink }}>#{t.n}</span></div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <>
    {LIST.map((t) => <Composition key={t.n} id={`thumb${t.n}`} component={() => <Thumb t={t} />} width={1080} height={1920} fps={30} durationInFrames={1} />)}
  </>
));
