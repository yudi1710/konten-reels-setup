import { AbsoluteFill, Composition, registerRoot, staticFile } from "raea";

// 16:9 frames for the long-form compilation. Each episode's vertical video (608x1080) is laid over the centre hole by ffmpeg;
// the side panels carry the brand (left) and the chapter number and question (right). Plus an intro and an outro card.
const C = { ink: "#1B1A17", inkL: "#2A2723", cream: "#F3EAD3", gold: "#D9A441", red: "#C0392B" };
const FONTCSS = `@font-face { font-family: "CP"; src: url(${staticFile("fonts/copper.ttf")}); }
@font-face { font-family: "BC"; src: url(${staticFile("fonts/BERNHC.TTF")}); }`;
const EPS = [
  { n: 4, q: ["WHY IS THE", "WHITE HOUSE", "WHITE?"] },
  { n: 9, q: ["WHY DOES", "SANTA", "WEAR RED?"] },
  { n: 8, q: ["WHY DO WE", "SAY HELLO", "ON THE PHONE?"] },
  { n: 2, q: ["WHY ARE", "SCHOOL BUSES", "YELLOW?"] },
  { n: 7, q: ["WHY ARE", "PENCILS", "YELLOW?"] },
  { n: 1, q: ["WHY IS THE", "STATUE OF LIBERTY", "GREEN?"] },
  { n: 6, q: ["WHY DO BARBERS", "HAVE STRIPED", "POLES?"] },
  { n: 3, q: ["WHY ARE", "STOP SIGNS", "OCTAGONS?"] },
  { n: 5, q: ["WHY DO", "WE SAY", "OK?"] },
];
function Mark({ s }: { s: number }) {
  const p = (v: number) => v * s;
  return (
    <div style={{ position: "relative", width: p(800), height: p(800), borderRadius: "50%", background: C.ink }}>
      <div style={{ position: "absolute", left: p(40), top: p(40), width: p(720), height: p(720), borderRadius: "50%", border: `${p(12)}px solid ${C.gold}` }} />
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
function Back({ children }: { children?: any }) {
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, ${C.inkL} 0%, ${C.ink} 75%)`, overflow: "hidden" }}>
      <style>{FONTCSS}</style>
      {Array.from({ length: 22 }, (_, i) => {
        const x = (i * 331) % 1920, y = (i * 197) % 1080, sz = 70 + ((i * 53) % 110);
        return <div key={i} style={{ position: "absolute", left: x, top: y, fontFamily: "BC", fontSize: sz, color: C.cream, opacity: 0.045, transform: `rotate(${((i * 37) % 50) - 25}deg)` }}>?</div>;
      })}
      {children}
    </AbsoluteFill>
  );
}
function Panel({ e }: { e: (typeof EPS)[number] }) {
  return (
    <Back>
      <div style={{ position: "absolute", left: 0, top: 0, width: 656, height: 1080, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
        <Mark s={0.36} />
        <div style={{ fontFamily: "CP", fontSize: 58, color: C.cream, letterSpacing: 3 }}>HIDDEN WHYS</div>
        <div style={{ width: 300, height: 6, background: C.red }} />
        <div style={{ fontFamily: "CP", fontSize: 26, color: C.gold, letterSpacing: 2, textAlign: "center", lineHeight: 1.35 }}>THE SURPRISING STORIES<br />BEHIND EVERYDAY THINGS</div>
      </div>
      <div style={{ position: "absolute", left: 656, top: 0, width: 608, height: 1080, background: "#000" }} />
      <div style={{ position: "absolute", left: 1264, top: 0, width: 656, height: 1080, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", boxShadow: "0 10px 24px rgba(0,0,0,0.4)" }}>
          <div style={{ padding: "8px 16px 3px", background: C.cream }}><span style={{ fontFamily: "CP", fontSize: 30, color: C.ink, whiteSpace: "nowrap" }}>WHY IS IT LIKE THAT?</span></div>
          <div style={{ padding: "8px 14px 3px", background: C.red }}><span style={{ fontFamily: "CP", fontSize: 30, color: C.cream }}>#{e.n}</span></div>
        </div>
        <div style={{ marginTop: 40, textAlign: "center" }}>
          {e.q.map((l, i) => (
            <div key={i} style={{ fontFamily: "CP", fontSize: i === 2 ? Math.min(84, 860 / l.length) : Math.min(60, 800 / l.length), lineHeight: 1.15, color: i === 2 ? C.gold : C.cream, whiteSpace: "nowrap" }}>{l}</div>
          ))}
        </div>
      </div>
    </Back>
  );
}
function Intro() {
  return (
    <Back>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, display: "flex", alignItems: "center", justifyContent: "center", gap: 60 }}>
        <Mark s={0.5} />
        <div>
          <div style={{ fontFamily: "CP", fontSize: 128, color: C.cream, letterSpacing: 5 }}>HIDDEN WHYS</div>
          <div style={{ width: 640, height: 9, background: C.red, margin: "18px 0" }} />
          <div style={{ fontFamily: "CP", fontSize: 60, color: C.gold, lineHeight: 1.2 }}>9 EVERYDAY THINGS<br />WITH SURPRISING ORIGINS</div>
        </div>
      </div>
    </Back>
  );
}
function Outro() {
  return (
    <Back>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 36 }}>
        <Mark s={0.42} />
        <div style={{ fontFamily: "CP", fontSize: 76, color: C.cream, textAlign: "center", lineHeight: 1.2 }}>WHICH ONE SURPRISED YOU MOST?</div>
        <div style={{ fontFamily: "CP", fontSize: 44, color: C.gold }}>TELL ME IN THE COMMENTS</div>
        <div style={{ marginTop: 10, padding: "16px 54px 8px", background: C.red, borderRadius: 12 }}>
          <span style={{ fontFamily: "CP", fontSize: 58, color: C.cream, letterSpacing: 3 }}>SUBSCRIBE FOR MORE HIDDEN WHYS</span>
        </div>
      </div>
    </Back>
  );
}
registerRoot(() => (
  <>
    {EPS.map((e) => <Composition key={e.n} id={`panel${e.n}`} component={() => <Panel e={e} />} width={1920} height={1080} fps={30} durationInFrames={1} />)}
    <Composition id="intro" component={Intro} width={1920} height={1080} fps={30} durationInFrames={1} />
    <Composition id="outro" component={Outro} width={1920} height={1080} fps={30} durationInFrames={1} />
  </>
));
