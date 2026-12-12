# Tight TTS take -> add air at line ends. Gaps after the last word of each line (from lines.txt) are widened to GAP
# by inserting silence in the middle of the existing gap; no tempo change.
# usage: voice_pad.py raw_words.json take.mp3 lines.txt outdir [gap_s]
import json, sys, subprocess, os, re
raw, take, lines, out = sys.argv[1:5]
GAP = float(sys.argv[5]) if len(sys.argv) > 5 else 0.34
LEAD = 0.12
os.makedirs(out, exist_ok=True)
d = json.load(open(raw)); d = d["words"] if isinstance(d, dict) else d
W = [(w["text"], w["start"], w["end"]) for w in d if w.get("type", "word") == "word" and not w["text"].startswith("[") and re.search(r"\w", w["text"])]
counts = [len(l.split()) for l in open(lines, encoding="utf-8").read().splitlines() if l.strip()]
assert sum(counts) == len(W), (sum(counts), len(W))
ends, k = set(), 0
for c in counts[:-1]: k += c; ends.add(k - 1)
segs, pads, s0 = [], [], 0.0
for i in sorted(ends):
    e, n = W[i][2], W[i + 1][1]
    if n - e < GAP:
        m = (e + n) / 2; segs.append((s0, m)); pads.append(GAP - (n - e)); s0 = m
segs.append((s0, W[-1][2] + 0.4)); pads.append(0.0)
def mapt(t):
    acc = 0.0
    for (a, b), p in zip(segs, pads):
        if t <= b: return acc + (t - a) + LEAD
        acc += (b - a) + p
    return acc + LEAD
words = [{"w": w, "s": round(mapt(s), 3), "e": round(mapt(e), 3)} for w, s, e in W]
json.dump(words, open(f"{out}/words.json", "w"), ensure_ascii=False, indent=0)
json.dump({"segs": segs, "pads": pads, "lead": LEAD, "line_end_words": sorted(ends)}, open(f"{out}/edit_plan.json", "w"), indent=0)
parts = "".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,apad=pad_dur={p:.4f}[s{i}];" for i, ((a, b), p) in enumerate(zip(segs, pads)))
cat = "".join(f"[s{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=0:a=1[c];[c]adelay={int(LEAD*1000)}|{int(LEAD*1000)},aresample=48000[o]"
subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", take, "-filter_complex", parts + cat, "-map", "[o]", "-ac", "2", "-c:a", "pcm_s24le", f"{out}/voice.wav"], check=True)
print(f"{out}: {len(W)} words, {len(segs)} segments, added {sum(pads):.2f}s, last word end {words[-1]['e']:.2f}s")
