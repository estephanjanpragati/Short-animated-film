# Repair single/short-run glitch frames in a cloud (swangle) render: a glitched frame is far from the temporal median of
# its +-4 neighbours (true cuts are not, since the median follows the majority side). Bad frames are replaced by the
# nearest good frame. usage: deglitch.py in.mp4 out.mp4 [threshold]
import sys, subprocess, numpy as np
src, dst = sys.argv[1], sys.argv[2]
TH = float(sys.argv[3]) if len(sys.argv) > 3 else 9.0
def probe(p):
    o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate", "-of", "csv=p=0", p], capture_output=True, text=True).stdout.strip().split(",")
    return int(o[0]), int(o[1]), o[2]
w, h, fr = probe(src)
sw, sh = 54, 96
small = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={sw}:{sh}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout, np.uint8).reshape(-1, sh, sw, 3).astype(np.float32)
n = len(small); K = 4
dist = np.zeros(n)
for i in range(n):
    a, b = max(0, i - K), min(n, i + K + 1)
    med = np.median(small[a:b], axis=0)
    dist[i] = np.abs(small[i] - med).mean()
bad = [i for i in range(n) if dist[i] > TH]
good = [i for i in range(n) if dist[i] <= TH]
print(f"{src}: {n} frames, bad {len(bad)}: {bad}  (max good dist {max(dist[good]):.2f}, min bad dist {min(dist[bad]) if bad else 0:.2f})")
rep = {}
for i in bad:
    rep[i] = min(good, key=lambda g: (abs(g - i), g > i))
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", fr, "-i", "-", "-c:v", "libx264", "-crf", "14", "-pix_fmt", "yuv420p", dst], stdin=subprocess.PIPE)
fs = w * h * 3
frames = {}
need = set(rep.values())
pending = []
for i in range(n):
    buf = dec.stdout.read(fs)
    if i in need: frames[i] = buf
    pending.append(i)
    # flush every pending frame whose source is available
    while pending:
        j = pending[0]
        s = rep.get(j, j)
        if s == j:
            out = buf if j == i else frames[j]
        elif s in frames:
            out = frames[s]
        else:
            break
        enc.stdin.write(out); pending.pop(0)
    if i not in need and i in frames: del frames[i]
enc.stdin.close(); enc.wait(); dec.wait()
print("wrote", dst)
