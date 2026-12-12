# Scan a render for glitch frames (no repair): distance of each 54x96 frame from the temporal median of its +-4
# neighbours; prints frames above the threshold. usage: glitch_scan.py in.mp4 [threshold=6]
import sys, subprocess, numpy as np
src = sys.argv[1]; TH = float(sys.argv[2]) if len(sys.argv) > 2 else 6.0
sw, sh = 54, 96
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={sw}:{sh}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
s = np.frombuffer(raw, np.uint8).reshape(-1, sh, sw, 3).astype(np.float32)
n = len(s); d = np.zeros(n)
for i in range(n):
    a, b = max(0, i - 4), min(n, i + 5)
    d[i] = np.abs(s[i] - np.median(s[a:b], axis=0)).mean()
bad = [(i, round(float(d[i]), 1)) for i in range(n) if d[i] > TH]
print(f"{src}: {n} frames, max {d.max():.1f}, above {TH}: {bad}")
