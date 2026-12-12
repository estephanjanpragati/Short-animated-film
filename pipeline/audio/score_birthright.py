# "Is the eldest son the true heir?" (birthright, photoreal stills): a question for the hook, a warm lyre for the old
# custom, stars for "God's choice", Cain and Abel in A minor turning bright when the offering is accepted, a firm stab for
# "my covenant with Isaac", a restless drum for the twins, a hush and a rising answer for "unfair? No!", a reverent hymn
# for Samuel and David, the hymn for the lesson, a light music box for the children's questions, and a suspense sting
# for the next reel.
import json
import os
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, make_ir, convolve_st, lp, hp
import instruments as I

HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.environ.get("TL", os.path.join(HERE, "timeline.json"))))
FPS = TL["fps"]
DUR = TL["total"] / FPS
N = ns(DUR)
C = TL.get("cues", {})
SH = {s["id"]: (s["a"] / FPS, s["b"] / FPS) for s in TL["shots"]}
F = I.m2f
BPM = 104.0
Q = 60.0 / BPM
R = rng(1214)


def rr():
    return rng(int(R.integers(1 << 30)))


class Band:
    def __init__(self):
        self.tr, self.send = {}, {}

    def add(self, name, x, t, p=0.0, g=1.0, send=0.18):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        if t >= DUR:
            return
        place(self.tr[name], pan(x, p) if np.ndim(x) == 1 else x, t, g)


B = Band()

# ---- harmony: G major with a Mixolydian lean (F natural) for the Mediterranean colour ----
CH = {"G": [43, 55, 59, 62], "C": [48, 55, 60, 64], "D": [50, 57, 62, 66], "Em": [40, 55, 59, 64], "Am": [45, 57, 60, 64],
      "F": [41, 57, 60, 65], "Bm": [47, 54, 59, 62], "Dsus": [50, 57, 62, 67], "Gm": [43, 55, 58, 62], "Eb": [39, 55, 58, 63]}
# theme (lyre / fife): (beat, length in beats, midi)
THEME = [(0, 0.5, 74), (0.5, 0.5, 76), (1, 1, 79), (2, 0.5, 78), (2.5, 0.5, 76), (3, 1, 74),
         (4, 0.5, 72), (4.5, 0.5, 74), (5, 1, 76), (6, 1, 71), (7, 1, 74),
         (8, 0.5, 74), (8.5, 0.5, 76), (9, 1, 79), (10, 0.5, 81), (10.5, 0.5, 79), (11, 1, 77),
         (12, 0.5, 76), (12.5, 0.5, 74), (13, 1, 72), (14, 2, 71)]
PROG = ["G", "C", "F", "D"]


def arp(t0, t1, prog, vel=0.45, every=0.5, bright=0.55, p=-0.25, octave=0, name="lyre"):
    """lyre broken chords, one chord per bar"""
    t, k = t0, 0
    pat = [0, 1, 2, 3, 2, 1, 3, 2]
    while t < t1 - 0.02:
        bar = int((t - t0) / (4 * Q))
        ch = CH[prog[bar % len(prog)]]
        m = ch[1:][pat[k % 8] % 3] + 12 * octave if pat[k % 8] else ch[1] + 12 * octave
        B.add(name, I.pluck(F(m), vel * (1.0 if k % 2 == 0 else 0.78), rr(), dur=0.8, bright=bright), t, p)
        if k % 8 == 0:
            B.add("bass", I.pluck(F(ch[0]), vel * 1.1, rr(), dur=1.4, bright=0.2), t, 0.0)
        t += every * Q
        k += 1


def melody(t0, t1, inst="fife", vel=0.55, transpose=0, p=0.15, name="melody"):
    t = t0
    while t < t1 - 0.2:
        for (b, d, m) in THEME:
            ts = t + b * Q
            if ts >= t1 - 0.1:
                return
            dd = min(d * Q, t1 - ts)
            f = F(m + transpose)
            if inst == "fife":
                x = I.fife(f, dd * 0.92, vel, rr())
            elif inst == "glock":
                x = I.glock(f * 2, vel, rr(), dur=1.4)
            elif inst == "musicbox":
                x = I.musicbox(f * 2, vel, rr(), dur=1.6)
            else:
                x = I.pluck(f, vel, rr(), dur=0.9, bright=0.7)
            B.add(name, x, ts, p)
        t += 16 * Q


def drum(t0, t1, vel=0.4, pat=(1, 0, 0.5, 0.6, 1, 0, 0.5, 0)):
    """frame drum (low tuned snare without snares) in eighths"""
    t, k = t0, 0
    while t < t1 - 0.02:
        v = pat[k % len(pat)]
        if v:
            B.add("drum", I.snare(vel * v, rr(), dur=0.3, tune=0.55, snappy=0.05), t, 0.1, send=0.12)
        t += Q / 2
        k += 1


def padc(t0, t1, chords, vel=0.3, per=4):
    t, k = t0, 0
    while t < t1 - 0.05:
        d = min(per * Q, t1 - t)
        B.add("pad", I.pad([F(m) for m in CH[chords[k % len(chords)]][1:]], d, vel, rr(), att=0.4, rel=0.8), t)
        t += per * Q
        k += 1


def stab(t, chord, vel=0.6):
    for i, m in enumerate(CH[chord][1:]):
        B.add("brass", I.brass(F(m), 0.22, vel, rr(), "horn", scoop=-18), t + 0.004 * i, 0.3 - 0.2 * i)
    B.add("brass", I.brass(F(CH[chord][0]), 0.3, vel, rr(), "tuba"), t, -0.1)


def sec(a, b):
    return SH[a][0], SH[b][1] if b else DUR


# Hindi word cues
WD, LN = TL["words"], TL["lines"]
def Lt(n, k=0):
    return WD[LN[n - 1] + k][1]
def timp(t, m=43, v=0.7):
    B.add("timp", I.timpani(F(m), v, rr(), dur=2.0), t, 0.0, send=0.25)
def cym(t, v=0.45):
    B.add("cym", I.cymbal(v, rr(), dur=2.2), t, 0.2, send=0.3)
# the hymn of the jail (slow, in G): (beat, beats, midi)
HYMN = [(0, 1, 67), (1, 1, 71), (2, 1, 74), (3, 1, 72), (4, 2, 71), (6, 2, 69), (8, 1, 67), (9, 1, 69), (10, 1, 71), (11, 1, 74), (12, 3, 72), (15, 1, 71),
        (16, 1, 69), (17, 1, 71), (18, 2, 72), (20, 1, 74), (21, 1, 72), (22, 2, 71), (24, 2, 69), (26, 2, 66), (28, 4, 67)]
def hymn(t0, t1, vel=0.3, inst="musicbox", per=0.75, transpose=0, name="hymnmel"):
    t = t0
    while t < t1 - 0.2:
        for (b, d, m) in HYMN:
            ts = t + b * per
            if ts >= t1 - 0.1:
                return
            f = F(m + transpose)
            x = I.musicbox(f * 2, vel, rr(), dur=1.8) if inst == "musicbox" else I.glock(f * 2, vel, rr(), dur=1.6) if inst == "glock" else I.fife(f, min(d * per, t1 - ts) * 0.95, vel, rr())
            B.add(name, x, ts, 0.1)
        t += 32 * per
def hymnpad(t0, t1, vel=0.26):
    padc(t0, t1, ["G", "Em", "C", "D"], vel, per=3)
W = lambda i: WD[i][1]
# 1 hook: is the eldest son the true heir? is it God's rule? the Bible shows something else
padc(0, W(18), ["Em", "C", "Am", "Bm"], 0.26, per=2)
arp(0.1, W(12), ["Em", "C"], 0.26, bright=0.5)
timp(W(5), 40, 0.5)
for i, note in enumerate([71, 74, 76, 79]):
    B.add("glock", I.glock(F(note), 0.2, rr()), W(6) + i * 0.16)
stab(W(12), "G", 0.45); cym(W(12) - 0.25, 0.3)
for i, note in enumerate([67, 71, 74, 79]):
    B.add("glock", I.glock(F(note), 0.24, rr()), W(16) + i * 0.12)
# 2 the custom: a double portion and the father's blessing
arp(W(18), W(33), ["G", "C", "Em", "D"], 0.32, bright=0.6)
padc(W(18), W(33), ["G", "C", "Em", "D"], 0.22, per=2)
melody(W(20), W(33), "fife", 0.22)
# 3 but God's choice was never bound to birth order (stars)
padc(W(33), W(45), ["Em", "C", "G", "D"], 0.3, per=2)
for i, note in enumerate([79, 83, 86, 91, 86, 83]):
    B.add("glock", I.glock(F(note), 0.16, rr(), dur=2.2), W(33) + i * 0.32)
timp(W(43), 43, 0.45)
# 4-5 Cain and Abel; God accepted Abel's offering, given in faith
stab(W(45), "Am", 0.42); timp(W(45), 45, 0.55)
arp(W(45), W(58), ["Am", "F", "Am", "Em"], 0.3, bright=0.45)
padc(W(45), W(58), ["Am", "F"], 0.26, per=2)
stab(W(58), "C", 0.45); cym(W(58) - 0.3, 0.35)
for i, note in enumerate([67, 72, 76, 79, 84]):
    B.add("glock", I.glock(F(note), 0.26, rr()), W(58) + i * 0.1)
hymn(W(58), W(68), 0.26, "musicbox", transpose=5)
padc(W(58), W(68), ["C", "F", "G", "C"], 0.26, per=2)
# 6 Ishmael was the first son; yet God said: my covenant will be with Isaac
arp(W(68), W(74), ["Em", "Bm"], 0.28, bright=0.5)
padc(W(68), W(74), ["Em", "Bm"], 0.24, per=2)
stab(W(74), "D", 0.5); timp(W(74), 38, 0.6)
padc(W(74), W(85), ["D", "G", "D", "G"], 0.28, per=2)
for i, note in enumerate([74, 78, 81, 86]):
    B.add("glock", I.glock(F(note), 0.24, rr()), W(81) + i * 0.12)
# 7-8 the twins struggled in Rebekah's womb; the older will serve the younger
padc(W(85), W(98), ["Am", "Em", "F", "Em"], 0.28, per=2)
drum(W(91), W(98), 0.3, (1, 0, 1, 0.6, 1, 0, 1, 0.6))
stab(W(101), "Em", 0.5); timp(W(101), 40, 0.65); cym(W(101) - 0.2, 0.3)
padc(W(98), W(106), ["Em", "C", "Am", "Bm"], 0.28, per=2)
# 9 is it unfair? no! God knows from beginning to end
padc(W(106), W(110), ["Am"], 0.22, per=2)
stab(W(110), "G", 0.6); cym(W(110) - 0.2, 0.45); timp(W(110), 43, 0.7)
for i, note in enumerate([67, 71, 74, 79, 83, 86]):
    B.add("glock", I.glock(F(note), 0.3, rr()), W(110) + i * 0.1)
arp(W(110), W(119), ["G", "D", "Em", "C"], 0.34, bright=0.7)
padc(W(110), W(119), ["G", "D", "Em", "C"], 0.28, per=2)
# 10 Lord over all and fully just; man looks at the outside, God looks at the heart
hymnpad(W(119), W(141))
hymn(W(119), W(141), 0.24, "musicbox")
for i, note in enumerate([79, 83, 86]):
    B.add("glock", I.glock(F(note), 0.24, rr()), W(137) + i * 0.16)
# 11 the lesson; 12 the Bible is not afraid of questions
stab(W(141), "G", 0.45); cym(W(141) - 0.25, 0.35)
hymnpad(W(141), W(184)); hymn(W(141), W(160), 0.28, "glock", name="glockmel")
melody(W(160), W(184), "musicbox", 0.24, name="mboxmel")
# 13 your turn; next reel: when parents each have a favourite
padc(W(184), W(195), ["G", "C", "Em", "D"], 0.26, per=2)
stab(W(195), "Em", 0.5); timp(W(195), 40, 0.6)
padc(W(195), DUR, ["Em", "C", "Am", "Bm"], 0.26, per=2)
for i, note in enumerate([76, 74, 71]):
    B.add("glock", I.glock(F(note), 0.22, rr()), W(198) + i * 0.25)
timp(W(202), 40, 0.5)
B.add("triangle", I.triangle(0.26, rr(), dur=1.1), TL["endCard"] / FPS)
# ---------------- bus: small hall, gentle glue ----------------
LEVEL = {"lyre": 0.9, "lyre2": 0.6, "bass": 0.8, "melody": 0.75, "glockmel": 0.6, "hymnmel": 0.8, "hymnfife": 0.55, "mboxmel": 0.7, "pad": 0.55, "drum": 0.7, "brush": 0.45,
         "timp": 0.8, "brass": 0.65, "snare": 0.5, "cym": 0.35, "glock": 0.6, "mbox": 0.7, "whistle": 0.7, "triangle": 0.5}


def render():
    dry = np.zeros((2, N))
    wet_in = np.zeros((2, N))
    for k, x in B.tr.items():
        g = LEVEL.get(k, 0.7)
        dry += x * g
        wet_in += x * g * B.send[k]
    ir = make_ir(1.6, 7, hf=0.6)
    wet = convolve_st(wet_in, ir)[:, :N]
    out = hp(dry + wet * 0.9, 35)
    return fades(out, 0.005, 0.05)


if __name__ == "__main__":
    from dsp import write_wav
    x = render()
    write_wav(os.path.join(os.environ.get("OUTDIR", HERE), "music.wav"), x / max(1e-9, np.abs(x).max()) * 0.8)
    print("music", x.shape, round(DUR, 3))
