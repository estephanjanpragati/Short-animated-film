// The 2D finishing pass for the Dec-12 study reels: the clean three.js render (picture only, rendered in chunks at
// concurrency 1) under the Hindi text: hook, word-by-word captions, verse pills, lesson card, next-reel pill, end card.
// Layout as the toon cut of Reel 1: hook and lesson card high in the sky, verse pills at the top, captions in the
// lower third, all clear of the characters' faces.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame } from "remotion";
import { useFonts } from "../birthright/Birthright";

export type Word = [string, number, number];
export type StudyCfg = {
  video: string; // public path of the clean render
  words: Word[]; caps: [number, number][]; capText: string[];
  badge: string; q: string; q2?: string; q2At?: number; capFromWord: number;
  verses: [string, number, number][]; // [text, from word, to word]
  lesson?: { l1: string; l2: string; from: number; to: number };
  next?: { text: string; from: number };
  part: string; cta: string;
};
const FPS = 30;
const FAMILY = '"BSFY Devanagari", "Noto Sans Devanagari", "Nirmala UI", "Noto Color Emoji", sans-serif';
const INK = "#15110d";
export const studyTiming = (words: Word[]) => {
  const endCard = Math.round((words[words.length - 1][2] + 0.2) * FPS);
  return { endCard, total: endCard + Math.round(2.7 * FPS) };
};
const pop = (f: number, a: number, b: number) => interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Big: React.FC<{ children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({ children, size, color = "#ffd23f", style }) => (
  <div style={{ fontFamily: FAMILY, fontWeight: 900, fontSize: size, lineHeight: 1.3, color, textAlign: "center", WebkitTextStroke: `${size * 0.08}px ${INK}`,
    paintOrder: "stroke fill", textShadow: `0 ${size * 0.06}px ${size * 0.12}px rgba(0,0,0,0.6)`, ...style }}>{children}</div>
);
const Pill: React.FC<{ children: React.ReactNode; size: number; style?: React.CSSProperties }> = ({ children, size, style }) => (
  <div style={{ fontFamily: FAMILY, fontWeight: 700, fontSize: size, color: "#ffe9a8", background: "rgba(16,12,8,0.62)", border: `${Math.max(2, size * 0.06)}px solid rgba(255,210,63,0.85)`,
    borderRadius: size * 1.2, padding: `${size * 0.3}px ${size * 0.75}px`, ...style }}>{children}</div>
);
const Captions: React.FC<{ c: StudyCfg; from: number; until: number }> = ({ c, from, until }) => {
  const f = useCurrentFrame(), t = f / FPS, W = c.words, CAPS = c.caps;
  if (f < from || f >= until) return null;
  let ci = -1;
  for (let i = 0; i < CAPS.length; i++) { if (W[CAPS[i][0]][1] - 0.05 <= t) ci = i; else break; }
  if (ci < 0) return null;
  const [a, b] = CAPS[ci], end = W[b][2] + 0.25;
  const nextStart = CAPS[ci + 1] ? W[CAPS[ci + 1][0]][1] - 0.05 : Infinity;
  if (t > end && t < nextStart) return null;
  const age = t - (W[a][1] - 0.05), s = 0.88 + 0.12 * Math.min(1, age / 0.12);
  const out = [];
  for (let k = a; k <= b; k++) {
    const on = W[k][1] - 0.03 <= t;
    out.push(<span key={k} style={{ color: on ? "#ffd23f" : "#ffffff", margin: "0 12px" }}>{c.capText[k].replace(/[।,:]$/, "")}</span>);
  }
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1360 }}>
      <div style={{ transform: `scale(${s})`, fontFamily: FAMILY, fontWeight: 900, fontSize: 88, lineHeight: 1.25, textAlign: "center", width: 980,
        WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke fill", textShadow: "0 5px 14px rgba(0,0,0,0.7)" }}>{out}</div>
    </AbsoluteFill>
  );
};
export const makeStudyFinal = (c: StudyCfg): React.FC => {
  const { endCard, total } = studyTiming(c.words);
  const wf = (i: number, lead = 0.12) => Math.round((c.words[i][1] - lead) * FPS);
  return () => {
    useFonts();
    const f = useCurrentFrame();
    const capFrom = wf(c.capFromWord, 0.2);
    const hook = pop(f, -10, capFrom + 4);
    const q2 = c.q2 ? pop(f, wf(c.q2At ?? 0), capFrom + 4) : 0;
    const lesson = c.lesson ? pop(f, wf(c.lesson.from), wf(c.lesson.to, 0.2)) : 0;
    const next = c.next ? pop(f, wf(c.next.from), endCard + 6) : 0;
    const end = pop(f, endCard, total + 20);
    return (
      <AbsoluteFill style={{ background: "#0e0a06" }}>
        <OffthreadVideo src={staticFile(c.video)} muted style={{ width: 1080, height: 1920 }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 14%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.42) 82%, rgba(0,0,0,0.3) 100%)" }} />
        {hook > 0.01 && (
          <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 150, opacity: hook }}>
            <Pill size={38} style={{ marginBottom: 26 }}>{c.badge}</Pill>
            <Big size={88} style={{ width: 1000, transform: `scale(${0.9 + 0.1 * hook})` }}>{c.q}</Big>
            {c.q2 && <Big size={62} color="#ffffff" style={{ marginTop: 14, opacity: q2 }}>{c.q2}</Big>}
          </AbsoluteFill>)}
        {c.verses.map(([v, a, b], i) => { const o = pop(f, wf(a), wf(b, 0.2)); return o > 0.01 ? (
          <AbsoluteFill key={i} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 190, opacity: o }}><Pill size={44}>{v}</Pill></AbsoluteFill>) : null; })}
        {c.lesson && lesson > 0.01 && (
          <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 200, opacity: lesson }}>
            <div style={{ background: "rgba(16,12,8,0.55)", borderRadius: 36, padding: "18px 40px", transform: `scale(${0.85 + 0.15 * lesson})` }}>
              <Big size={70} color="#ffffff">{c.lesson.l1}</Big>
              <Big size={92}>{c.lesson.l2}</Big>
            </div>
          </AbsoluteFill>)}
        {c.next && next > 0.01 && (
          <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 190, opacity: next }}><Pill size={48}>{c.next.text}</Pill></AbsoluteFill>)}
        <Captions c={c} from={capFrom} until={endCard} />
        {end > 0.01 && (
          <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: end, background: "rgba(14,10,6,0.66)" }}>
            <Img src={staticFile("cover/logo.png")} style={{ width: 360, height: 360, borderRadius: 180, border: "10px solid #ffd23f", boxShadow: "0 12px 40px rgba(0,0,0,0.6)" }} />
            <Big size={68} color="#ffffff" style={{ marginTop: 34 }}>Bible Stories For You</Big>
            <Pill size={42} style={{ marginTop: 26 }}>{c.part}</Pill>
            <Big size={70} style={{ marginTop: 30, width: 1000 }}>{c.cta}</Big>
          </AbsoluteFill>)}
      </AbsoluteFill>
    );
  };
};
