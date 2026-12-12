# "Papa's favourite one, mummy's the other" (Genesis 25:27-28, toon): a bouncy two-team tune for the hook that breaks
# on "broke", a march for Esau the hunter and a soft lyre for quiet Jacob, warm chords with a glock "heart" for each
# parent's love, a hush and a hit on "always wrong", a restless drum for the rivalry, a bright chord when God speaks to
# Rebekah, three rising notes for Abraham-Isaac-Jacob, nervous minor for Isaac's secret plan, the hymn for the lesson
# and a thud on "wall", and a sly stab to tease the next reel.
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
R = rng(1216)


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
# 1 hook: papa's favourite, mummy's favourite... a home that broke inside
arp(0.1, W(9), ["G", "C", "G", "D"], 0.3, bright=0.7)
drum(0.1, W(9), 0.22, (1, 0, 0.6, 0, 1, 0, 0.6, 0.4))
bell(W(0) + 0.3, [79, 83]); bell(W(5) + 0.3, [76, 79])
padc(W(9), W(18), ["Em", "C", "Am", "B"], 0.26, per=2)
stab(W(16), "Em", 0.5); timp(W(16), 38, 0.65); cym(W(16) - 0.25, 0.3)
# 2 Esau the hunter (march), Jacob the quiet one at the tents
drum(W(18), W(25), 0.3, (1, 0, 1, 0, 1, 0.5, 1, 0))
padc(W(18), W(25), ["G", "D", "Em", "C"], 0.24, per=2)
arp(W(25), W(31), ["C", "G"], 0.24, bright=0.4)
hymn(W(25), W(31), 0.16, "musicbox")
# 3 Isaac loved Esau (he liked the game); but Rebekah loved Jacob
padc(W(31), W(55), ["G", "C", "D", "G"], 0.24, per=2)
arp(W(31), W(55), ["G", "C", "D", "G"], 0.26, bright=0.55)
bell(W(38), [79, 83, 86]); bell(W(52), [76, 79, 83])
# 4 the Bible records it honestly, it does not approve it; favouritism is always wrong
padc(W(55), W(73), ["Am", "F", "C", "E"], 0.22, per=2)
stab(W(66), "Am", 0.45); timp(W(66), 40, 0.5)
stab(W(71), "Em", 0.5); timp(W(71), 38, 0.6)
# 5 result: two teams in one home, rivalry, secrets, distrust
drum(W(78), W(85), 0.32, (1, 0, 1, 0.6, 1, 0, 1, 0.6))
padc(W(73), W(85), ["Am", "E", "Am", "E"], 0.26, per=2)
stab(W(80), "Am", 0.45); timp(W(84), 38, 0.5)
# 6 a big question: God told Rebekah, the elder will serve the younger
padc(W(85), W(107), ["Em", "C", "Am", "B"], 0.24, per=2)
stab(W(89), "C", 0.5); cym(W(89) - 0.25, 0.35)
arp(W(89), W(100), ["C", "G", "Am", "G"], 0.26, bright=0.7)
timp(W(100), 40, 0.4)
# 7 many teachers believe: yes, she told him; the promise: Abraham, Isaac, Jacob
padc(W(107), W(126), ["Em", "C", "G", "D"], 0.24, per=2)
stab(W(117), "G", 0.45)
for i, n in ((123, 74), (124, 78), (125, 81)):
    B.add("glock", I.glock(F(n), 0.26, rr()), W(i))
# 8 yet old Isaac secretly set out to bless Esau, his liking above God's word
padc(W(126), W(146), ["Am", "F", "Dm", "E"], 0.26, per=2)
arp(W(126), W(141), ["Am", "Dm"], 0.2, bright=0.4)
timp(W(130), 40, 0.4)
stab(W(141), "Em", 0.45); timp(W(145), 38, 0.5)
# 9 lesson: love your children equally; favouritism builds a wall
hymnpad(W(146), W(154)); hymn(W(146), W(154), 0.24, "musicbox")
padc(W(154), W(165), ["Am", "F", "C", "E"], 0.24, per=2)
timp(W(160), 36, 0.7); stab(W(160), "Am", 0.4)
# 10 have you felt it at home? comment; next: Rebekah's plan
padc(W(165), DUR, ["G", "C", "Em", "D"], 0.24, per=2)
bell(W(174), [74, 76, 79], 0.22, 0.25)
stab(W(177), "Am", 0.42); timp(W(179), 40, 0.5)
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
