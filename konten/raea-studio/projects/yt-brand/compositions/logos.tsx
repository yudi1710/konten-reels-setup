import { AbsoluteFill, Composition, registerRoot, staticFile } from "raea";

// YouTube channel avatar options (800x800 each, shown side by side). YouTube crops the avatar to a circle,
// so every mark sits inside the central circle. Colours and Copperplate match the Reels series badge.
const C = { ink: "#1B1A17", cream: "#F3EAD3", gold: "#D9A441", goldD: "#9C7420", red: "#C0392B" };
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); }`;

// A: Hidden Whys — a cream question mark whose dot is a gold keyhole
function Keyhole() {
  return (
    <div style={{ position: "relative", width: 800, height: 800, background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 40, top: 40, width: 720, height: 720, borderRadius: "50%", border: `10px solid ${C.gold}` }} />
      <div style={{ position: "absolute", left: 0, top: 70, width: 800, textAlign: "center", fontFamily: "BC", fontSize: 560, lineHeight: 1, color: C.cream }}>?</div>
      <div style={{ position: "absolute", left: 400 - 66, top: 430, width: 132, height: 140, background: C.ink }} />
      <div style={{ position: "absolute", left: 400 - 54, top: 446, width: 108, height: 108, borderRadius: "50%", background: C.gold }} />
      <div style={{ position: "absolute", left: 400 - 32, top: 520, width: 64, height: 110, background: C.gold, clipPath: "polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%)" }} />
      <div style={{ position: "absolute", left: 400 - 19, top: 482, width: 38, height: 38, borderRadius: "50%", background: C.ink }} />
      <div style={{ position: "absolute", left: 400 - 9, top: 505, width: 18, height: 60, background: C.ink }} />
    </div>
  );
}
// B: the Reels series badge made square: black WHY block over a cream ? block
function Badge() {
  return (
    <div style={{ position: "relative", width: 800, height: 800, background: C.cream, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 800, height: 400, background: C.ink, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <span style={{ fontFamily: "CP", fontSize: 230, lineHeight: 1, color: C.cream, marginBottom: 30, letterSpacing: 6 }}>WHY</span>
      </div>
      <div style={{ position: "absolute", left: 0, top: 400, width: 800, height: 400, display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
        <span style={{ fontFamily: "CP", fontSize: 340, lineHeight: 1, color: C.ink, marginTop: 6 }}>?</span>
      </div>
      <div style={{ position: "absolute", left: 160, top: 388, width: 480, height: 24, background: C.red }} />
    </div>
  );
}
// C: a magnifying glass holding a red question mark, on cream
function Lens() {
  return (
    <div style={{ position: "relative", width: 800, height: 800, background: C.cream, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 480, top: 470, width: 70, height: 280, background: C.ink, borderRadius: 30, transform: "rotate(-45deg)", transformOrigin: "50% 0%" }} />
      <div style={{ position: "absolute", left: 150, top: 120, width: 440, height: 440, borderRadius: "50%", border: `46px solid ${C.ink}`, background: "#FFFFFF", boxShadow: "inset 0 0 0 12px #E4D8BC" }} />
      <div style={{ position: "absolute", left: 150, top: 190, width: 440, textAlign: "center", fontFamily: "BC", fontSize: 300, lineHeight: 1, color: C.red }}>?</div>
    </div>
  );
}
function Sheet() {
  return (
    <AbsoluteFill style={{ background: "#777", flexDirection: "row" }}>
      <style>{FONTCSS}</style>
      <Keyhole /><Badge /><Lens />
    </AbsoluteFill>
  );
}
registerRoot(() => <Composition id="logos" component={Sheet} width={2400} height={800} fps={30} durationInFrames={1} />);
