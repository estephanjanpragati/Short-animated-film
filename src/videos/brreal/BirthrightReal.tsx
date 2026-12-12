import React, { useState } from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CLIPS, TOTAL, END_CARD, wf } from "./story";
import { WORDS, LINES } from "./words";
import { CAPS, CAP_TEXT } from "./captions";

// Birthright, real-video cut: our toon scenes converted to live action, with the usual Hindi captions, verse pills and end card.
export const BIRTHRIGHT_REAL_FRAMES = TOTAL;
const W = 1080, H = 1920;

// ---------------- font: Noto Sans Devanagari, bundled (the cloud renderer has no Devanagari face of its own) ----------------
const FAMILY = "BSFY Devanagari";
const FACES: [string, string, string][] = [
  ["fonts/noto-sans-devanagari-devanagari-900-normal.woff2", "900", "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF"],
  ["fonts/noto-sans-devanagari-latin-900-normal.woff2", "900", "U+0000-00FF,U+2000-206F"],
  ["fonts/noto-sans-devanagari-devanagari-700-normal.woff2", "700", "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF"],
  ["fonts/noto-sans-devanagari-latin-700-normal.woff2", "700", "U+0000-00FF,U+2000-206F"],
];
let fontsReady: Promise<unknown> | null = null;
const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useState(() => {
    fontsReady ??= Promise.all(FACES.map(([src, weight, unicodeRange]) => {
      const face = new FontFace(FAMILY, `url(${staticFile(src)}) format("woff2")`, { weight, unicodeRange });
      return face.load().then(f => document.fonts.add(f));
    }));
    fontsReady.then(() => continueRender(handle), () => continueRender(handle));
    return 0;
  });
};
const FONT = `"${FAMILY}", "Noto Sans Devanagari", "Nirmala UI", "Noto Color Emoji", sans-serif`;

// ---------------- text (Hindi) ----------------
const TXT = {
  badge: "“कभी सोचा है?” · चौथा दिन", q: "बड़ा बेटा ही असली वारिस? 🤔", q2: "बाइबल कुछ और दिखाती है!",
  lesson1: "जन्म का क्रम नहीं,", lesson2: "परमेश्वर का मक़सद", next: "अगली रील ▶ माँ-बाप का लाडला",
  name: "Bible Stories For You", part: "हमारी सीरीज़ “कभी सोचा है?” · चौथा दिन", cta: "आप बड़े हैं या छोटे? कमेंट करें 👇",
};
// verse pills: [text, from word, to word]
const VERSES: [string, number, number][] = [
  ["उत्पत्ति 4:4", LINES[1], 24], ["इब्रानियों 11:4", 25, 29], ["उत्पत्ति 17:21", LINES[2], 44],
  ["उत्पत्ति 25:23", LINES[3], 57], ["1 शमूएल 16:7", LINES[4], 69],
];
const INK = "#15110d";
const pop = (f: number, a: number, b: number) => interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Big: React.FC<{ children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({ children, size, color = "#ffd23f", style }) => (
  <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.3, color, textAlign: "center", WebkitTextStroke: `${size * 0.08}px ${INK}`,
    paintOrder: "stroke fill", textShadow: `0 ${size * 0.06}px ${size * 0.12}px rgba(0,0,0,0.6)`, ...style }}>{children}</div>
);
const Pill: React.FC<{ children: React.ReactNode; size: number; style?: React.CSSProperties }> = ({ children, size, style }) => (
  <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: size, color: "#ffe9a8", background: "rgba(16,12,8,0.62)", border: `${Math.max(2, size * 0.06)}px solid rgba(255,210,63,0.85)`,
    borderRadius: size * 1.2, padding: `${size * 0.3}px ${size * 0.75}px`, backdropFilter: "blur(6px)", ...style }}>{children}</div>
);
/** word-by-word captions in the lower third: the spoken word in yellow, a small pop on each new chunk */
const Captions: React.FC<{ from: number; until: number }> = ({ from, until }) => {
  const f = useCurrentFrame(), t = f / 30;
  if (f < from || f >= until) return null;
  let ci = -1;
  for (let i = 0; i < CAPS.length; i++) { if (WORDS[CAPS[i][0]][1] - 0.05 <= t) ci = i; else break; }
  if (ci < 0) return null;
  const [a, b] = CAPS[ci], end = WORDS[b][2] + 0.25;
  const nextStart = CAPS[ci + 1] ? WORDS[CAPS[ci + 1][0]][1] - 0.05 : Infinity;
  if (t > end && t < nextStart) return null;
  const age = t - (WORDS[a][1] - 0.05), s = 0.88 + 0.12 * Math.min(1, age / 0.12);
  const words = [];
  for (let k = a; k <= b; k++) {
    const on = WORDS[k][1] - 0.03 <= t;
    words.push(<span key={k} style={{ color: on ? "#ffd23f" : "#ffffff", margin: "0 12px" }}>{CAP_TEXT[k].replace(/[।,:]$/, "")}</span>);
  }
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1360 }}>
      <div style={{ transform: `scale(${s})`, fontFamily: FONT, fontWeight: 900, fontSize: 88, lineHeight: 1.25, textAlign: "center", width: 980,
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 5px 14px rgba(0,0,0,0.7)" }}>{words}</div>
    </AbsoluteFill>
  );
};

const Overlays: React.FC = () => {
  const f = useCurrentFrame();
  const capFrom = wf(LINES[1], 0.2);
  const hook = pop(f, -10, capFrom + 4);
  const q2 = pop(f, wf(6), capFrom + 4);
  const lesson = pop(f, wf(LINES[5], 0.1), END_CARD + 4);
  const end = pop(f, END_CARD, TOTAL + 20);
  return (
    <>
      {hook > 0.01 && (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1270, opacity: hook }}>
          <Pill size={38} style={{ marginBottom: 26 }}>{TXT.badge}</Pill>
          <Big size={92} style={{ width: 1000, transform: `scale(${0.9 + 0.1 * hook})` }}>{TXT.q}</Big>
          <Big size={64} color="#ffffff" style={{ marginTop: 14, opacity: q2 }}>{TXT.q2}</Big>
        </AbsoluteFill>)}
      {VERSES.map(([v, a, b], i) => { const o = pop(f, wf(a), wf(b, -0.25)); return o > 0.01 ? (
        <AbsoluteFill key={i} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 190, opacity: o }}><Pill size={44}>{v}</Pill></AbsoluteFill>) : null; })}
      {lesson > 0.01 && (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170, opacity: lesson }}>
          <div style={{ background: "rgba(16,12,8,0.55)", borderRadius: 36, padding: "18px 40px", transform: `scale(${0.85 + 0.15 * lesson})` }}>
            <Big size={70} color="#ffffff">{TXT.lesson1}</Big>
            <Big size={92}>{TXT.lesson2}</Big>
          </div>
        </AbsoluteFill>)}
      <Captions from={capFrom} until={END_CARD} />
      {end > 0.01 && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: end, background: "rgba(14,10,6,0.62)" }}>
          <Img src={staticFile("cover/logo.png")} style={{ width: 340, height: 340, borderRadius: 170, border: "10px solid #ffd23f", boxShadow: "0 12px 40px rgba(0,0,0,0.6)" }} />
          <Big size={68} color="#ffffff" style={{ marginTop: 30 }}>{TXT.name}</Big>
          <Pill size={40} style={{ marginTop: 22 }}>{TXT.part}</Pill>
          <Big size={70} style={{ marginTop: 28, width: 1000 }}>{TXT.cta}</Big>
          <Pill size={44} style={{ marginTop: 40 }}>{TXT.next}</Pill>
        </AbsoluteFill>)}
    </>
  );
};

/** after the last clip runs out, its final frame holds (softly blurred) under the end card */
const LAST = "brreal/c5_last.jpg";

export const BirthrightRealShort: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const last = CLIPS[CLIPS.length - 1];
  const blur = interpolate(f, [END_CARD, END_CARD + 20], [0, 10], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#0e0a06" }}>
      <AbsoluteFill style={{ filter: blur > 0.05 ? `blur(${blur}px)` : undefined, transform: `scale(${1 + blur * 0.004})` }}>
        {CLIPS.map((c, k) => (
          <Sequence key={k} from={c.a} durationInFrames={c.b - c.a} layout="none">
            <AbsoluteFill>
              <OffthreadVideo src={staticFile(c.src)} muted playbackRate={c.srcFrames / (c.b - c.a)}
                style={{ width: W, height: H, objectFit: "cover" }} />
            </AbsoluteFill>
          </Sequence>
        ))}
        {f >= last.b && <Img src={staticFile(LAST)} style={{ width: W, height: H, objectFit: "cover" }} />}
      </AbsoluteFill>
      {/* grade: soft vignette, and a darker lower third so the captions read on any picture */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.34) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 16%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.5) 82%, rgba(0,0,0,0.35) 100%)" }} />
      <Overlays />
    </AbsoluteFill>
  );
};
