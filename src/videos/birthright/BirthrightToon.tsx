import React from "react";
import { AbsoluteFill, Freeze, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { TOTAL } from "./story";
import { Overlays, useFonts } from "./Birthright";
import { SEGS, PAD, XFADE, srcLen } from "./toon";

// Reel 1, the regular way: our own animated scenes (clean renders of the Esau, Cain, Abraham, Abram and Bridge comps)
// cut to the Reel 1 narration, under the same Hindi captions, verse pills, lesson card and end card.
export const BIRTHRIGHT_TOON_FRAMES = TOTAL;

const Seg: React.FC<{ k: number }> = ({ k }) => {
  const f = useCurrentFrame(); // local to the sequence: 0 = PAD frames before the cut
  const s = SEGS[k];
  const a = k === 0 ? 1 : interpolate(f, [PAD - XFADE / 2, PAD + XFADE / 2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rate = s.rate ?? 1, n = srcLen(s);
  const first = Math.ceil((s.holdIn ?? 0) / rate), last = Math.floor((n - 1 - (s.holdOut ?? 0)) / rate);
  const video = <OffthreadVideo src={staticFile(`bt/${s.file}.mp4`)} muted playbackRate={rate} style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  return (
    <AbsoluteFill style={{ opacity: a }}>
      {f < first ? <Freeze frame={first}>{video}</Freeze> : f > last ? <Freeze frame={last}>{video}</Freeze> : video}
    </AbsoluteFill>
  );
};

export const BirthrightToonShort: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: "#0e0a06" }}>
      {SEGS.map((s, k) => (
        <Sequence key={k} from={s.a - PAD} durationInFrames={s.b - s.a + 2 * PAD} layout="none">
          <Seg k={k} />
        </Sequence>
      ))}
      {/* a soft lower-third shade so the captions read on the bright toon colours */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0) 14%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.42) 82%, rgba(0,0,0,0.3) 100%)" }} />
      <Overlays />
    </AbsoluteFill>
  );
};
