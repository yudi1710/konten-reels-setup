import { AbsoluteFill, Composition, Img, registerRoot, staticFile } from "raea";

// Hidden Whys channel art: avatar 800x800 (YouTube crops it to a circle) and banner 2560x1440
// (text kept inside the 1546x423 centre area every device shows). Mark = cream question mark whose dot is a gold keyhole.
const C = { ink: "#1B1A17", inkL: "#2A2723", cream: "#F3EAD3", gold: "#D9A441", goldD: "#9C7420", red: "#C0392B" };
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); }`;

// the mark drawn in an 800x800 box, scaled by s
function Mark({ s = 1, ring = true }: { s?: number; ring?: boolean }) {
  const p = (v: number) => v * s;
  return (
    <div style={{ position: "relative", width: p(800), height: p(800) }}>
      {ring && <div style={{ position: "absolute", left: p(40), top: p(40), width: p(720), height: p(720), borderRadius: "50%", border: `${p(10)}px solid ${C.gold}` }} />}
      <div style={{ position: "absolute", left: 0, top: 0, width: p(800), height: p(428), overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: p(70), width: p(800), textAlign: "center", fontFamily: "BC", fontSize: p(560), lineHeight: 1, color: C.cream }}>?</div>
      </div>
      <div style={{ position: "absolute", left: p(346), top: p(446), width: p(108), height: p(108), borderRadius: "50%", background: `radial-gradient(circle at 40% 35%, #F0C46A, ${C.gold} 60%, ${C.goldD})` }} />
      <div style={{ position: "absolute", left: p(368), top: p(520), width: p(64), height: p(110), background: `linear-gradient(180deg, ${C.gold}, ${C.goldD})`, clipPath: "polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%)" }} />
      <div style={{ position: "absolute", left: p(381), top: p(482), width: p(38), height: p(38), borderRadius: "50%", background: C.ink }} />
      <div style={{ position: "absolute", left: p(391), top: p(505), width: p(18), height: p(60), background: C.ink }} />
    </div>
  );
}
function Avatar() {
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${C.inkL} 0%, ${C.ink} 70%)` }}>
      <style>{FONTCSS}</style>
      <Mark />
    </AbsoluteFill>
  );
}
function Banner() {
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, ${C.inkL} 0%, ${C.ink} 75%)`, overflow: "hidden" }}>
      <style>{FONTCSS}</style>
      {/* faint scattered question marks across the full width (TV view) */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 397) % 2560, y = (i * 263) % 1440, sz = 90 + ((i * 53) % 140);
        return <div key={i} style={{ position: "absolute", left: x, top: y, fontFamily: "BC", fontSize: sz, color: C.cream, opacity: 0.05, transform: `rotate(${((i * 37) % 50) - 25}deg)` }}>?</div>;
      })}
      <div style={{ position: "absolute", left: 0, top: 640, width: 2560, height: 4, background: `linear-gradient(90deg, transparent, ${C.goldD} 30%, ${C.goldD} 70%, transparent)`, opacity: 0.6 }} />
      {/* centre safe area 1546x423 at (507, 508) */}
      <div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423, display: "flex", alignItems: "center", gap: 44 }}>
        <div style={{ width: 380, height: 380, flex: "0 0 380px", borderRadius: "50%", background: C.ink, boxShadow: "0 0 0 6px rgba(217,164,65,0.25)" }}><Mark s={0.475} /></div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "CP", fontSize: 118, lineHeight: 1, color: C.cream, letterSpacing: 4, whiteSpace: "nowrap" }}>HIDDEN WHYS</div>
          <div style={{ width: 640, height: 9, background: C.red, margin: "18px 0 18px" }} />
          <div style={{ fontFamily: "CP", fontSize: 46, lineHeight: 1.2, color: C.gold, letterSpacing: 2, whiteSpace: "nowrap" }}>THE SURPRISING STORIES<br />BEHIND EVERYDAY THINGS</div>
          <div style={{ display: "flex", marginTop: 22 }}>
            <div style={{ padding: "8px 18px 4px", background: C.cream }}><span style={{ fontFamily: "CP", fontSize: 36, color: C.ink, whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span></div>
            <div style={{ padding: "8px 16px 4px", background: C.red }}><span style={{ fontFamily: "CP", fontSize: 36, color: C.cream }}>SERIES</span></div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <>
    <Composition id="avatar" component={Avatar} width={800} height={800} fps={30} durationInFrames={1} />
    <Composition id="banner" component={Banner} width={2560} height={1440} fps={30} durationInFrames={1} />
  </>
));
