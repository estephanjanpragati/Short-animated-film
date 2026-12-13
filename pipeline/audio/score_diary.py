# "The diary of your life and heaven's scales" (toon): awe and bells for heaven and the judgment seat, bright bells
# for the green marks, low minor hits for the red ones, a tense drum and a deep hit for the verdict, a hush and a
# hopeful turn for "paid in full", a rising line as Jesus stands, solemn chords for the cross and a burst of joy for
# "he rose again", a warm hymn for the wiped-out marks, firm stabs for love and justice, and a bright close.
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
R = rng(1223)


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
      "F": [41, 57, 60, 65], "Bm": [47, 54, 59, 62], "Dsus": [50, 57, 62, 67], "Gm": [43, 55, 58, 62], "Eb": [39, 55, 58, 63],
      "E": [40, 56, 59, 64], "Dm": [38, 57, 62, 65], "B": [47, 54, 59, 63]}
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
def bell(t, notes, vel=0.22, gap=0.18):
    for i, n in enumerate(notes):
        B.add("glock", I.glock(F(n), vel, rr()), t + i * gap)
# 1 imagine: you stand in heaven; before you on the judgment seat sits Jesus
padc(0, W(15), ["G", "Em", "C", "D"], 0.24, per=2)
arp(0.3, W(15), ["G", "Em", "C", "D"], 0.22, bright=0.65)
bell(W(3), [79, 83, 86, 91], 0.2, 0.14)
stab(W(12), "D", 0.42); cym(W(12) - 0.25, 0.28)
# 2 a diary in your hand: your whole life
padc(W(15), W(25), ["G", "C"], 0.22, per=2)
arp(W(15), W(25), ["G", "C"], 0.22, bright=0.6)
timp(W(19), 43, 0.35)
# 3 green marks
padc(W(25), W(36), ["G", "D", "C", "G"], 0.22, per=2)
arp(W(25), W(36), ["G", "D", "C", "G"], 0.28, bright=0.75)
for i, n in ((27, 79), (30, 83), (33, 86), (34, 91)):
    B.add("glock", I.glock(F(n), 0.24, rr()), W(i))
# 4 red marks: fights, hurt, wrongs... and every evil thought
padc(W(36), W(54), ["Am", "F", "Dm", "E"], 0.26, per=2)
for i in (40, 43, 47):
    timp(W(i), 38, 0.5)
stab(W(48), "Em", 0.45); timp(W(52), 33, 0.6)
# 5 onto the scales: the red marks are heavier; the verdict: eternal punishment
drum(W(54), W(66), 0.28, (1, 0, 0, 0.5, 1, 0, 0.6, 0))
padc(W(54), W(66), ["Am", "E", "Am", "E"], 0.26, per=2)
stab(W(62), "Am", 0.5); timp(W(62), 36, 0.6)
stab(W(66), "Em", 0.62); timp(W(66), 31, 0.9); cym(W(66) - 0.3, 0.4)
padc(W(66), W(69), ["Em"], 0.24, per=3)
# 6 but the last page: its full price has been paid
padc(W(69) + 0.2, W(84), ["C", "G", "Am", "G"], 0.22, per=2)
bell(W(70), [74])
hymn(W(76), W(84), 0.18, "glock")
stab(W(80), "G", 0.42); bell(W(80), [79, 83, 86])
# 7 Jesus rises and stands on the other pan
timp(W(84), 40, 0.5)
padc(W(84), W(97), ["G", "D", "Em", "C"], 0.26, per=2)
arp(W(84), W(97), ["G", "D", "Em", "C"], 0.3, bright=0.7)
stab(W(93), "D", 0.55); cym(W(93) - 0.25, 0.35)
# 8 the sinless God became man: whipped, crucified, died... and rose again
padc(W(97), W(107), ["Em", "C", "Am", "B"], 0.28, per=2)
for i in (102, 104, 106):
    timp(W(i), 33, 0.65)
stab(W(107), "G", 0.65); cym(W(107) - 0.3, 0.45); timp(W(109), 43, 0.6)
bell(W(108), [79, 83, 86, 91], 0.24, 0.12)
padc(W(107), W(111), ["G", "D"], 0.28, per=2)
# 9 confess and repent: the red marks are wiped away, and Jesus stands in our place
hymnpad(W(111), W(138), 0.24)
hymn(W(111), W(138), 0.2, "musicbox")
bell(W(127), [86, 91])
stab(W(134), "C", 0.4)
# 10 God's love and his justice, both fulfilled on the cross
padc(W(138), W(149), ["G", "D", "C", "G"], 0.28, per=2)
stab(W(140), "G", 0.5); stab(W(143), "D", 0.55); timp(W(143), 38, 0.6)
cym(W(145) - 0.2, 0.4); stab(W(146), "C", 0.5)
# 11 does your diary say "paid in full"? write "Amen"
padc(W(149), DUR, ["G", "C", "D", "G"], 0.26, per=2)
arp(W(149), DUR - 1.0, ["G", "C", "D", "G"], 0.28, bright=0.75)
bell(W(155), [79, 83]); bell(W(161), [79, 83, 86])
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
