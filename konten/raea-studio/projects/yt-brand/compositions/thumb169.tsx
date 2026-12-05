import { AbsoluteFill, Composition, Img, registerRoot, staticFile } from "raea";

// 1280x720 thumbnail for the long-form compilation: four episode images as slanted strips, big text on the left.
const C = { ink: "#1B1A17", cream: "#F3EAD3", gold: "#D9A441", red: "#C0392B" };
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); }`;
const STRIPS = ["e9.jpg", "e4.jpg", "e7.jpg", "e1.jpg"];
function Thumb() {
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <style>{FONTCSS}</style>
      {STRIPS.map((s, i) => (
        <div key={i} style={{ position: "absolute", left: 560 + i * 190, top: -40, width: 230, height: 800, overflow: "hidden", transform: "skewX(-8deg)", borderLeft: `6px solid ${C.ink}` }}>
          <Img src={staticFile(`thumb/${s}`)} style={{ position: "absolute", left: -120, top: 0, width: 450, height: 800, objectFit: "cover", transform: "skewX(8deg)" }} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, top: 0, width: 720, height: 720, background: `linear-gradient(90deg, ${C.ink} 0%, ${C.ink} 78%, rgba(27,26,23,0) 100%)` }} />
      <div style={{ position: "absolute", left: 60, top: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 70, height: 70, borderRadius: 35, border: `4px solid ${C.gold}`, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontFamily: "BC", fontSize: 54, color: C.cream, lineHeight: 1 }}>?</span></div>
          <span style={{ fontFamily: "CP", fontSize: 34, color: C.cream, letterSpacing: 2 }}>HIDDEN WHYS</span>
        </div>
        <div style={{ fontFamily: "CP", fontSize: 190, lineHeight: 0.95, color: C.gold, marginTop: 40 }}>9</div>
        <div style={{ fontFamily: "CP", fontSize: 72, lineHeight: 1.05, color: C.cream }}>EVERYDAY<br />THINGS</div>
        <div style={{ display: "inline-block", marginTop: 22, padding: "10px 24px 4px", background: C.red, transform: "rotate(-2deg)" }}>
          <span style={{ fontFamily: "CP", fontSize: 50, color: C.cream, whiteSpace: "nowrap" }}>SECRET ORIGINS</span>
        </div>
      </div>
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="thumb169" component={Thumb} width={1280} height={720} fps={30} durationInFrames={1} />);
