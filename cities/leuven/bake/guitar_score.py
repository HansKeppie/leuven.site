"""Grote Markt score and performance timing for the audio and Blender rig.

Drop D, no capo. Dotted quarter = 60. Each line is a two-second bar of 6/8.
The thumb alternates D, A and d. Index, middle and ring pick g, b, e.
The left hand starts each bar in the six-string grip shown, low string first.
The decimal after the grip sets the dynamic for that measure.
A number after a string sets its fret. A new string name with no number
returns to the grip. '+' rolls two or more strings together. '/' splits an
eighth. '!' brings out the tune, '~' is a hammer or pull, '-' lets it ring.
"""

import numpy as np

RATE = 48000
STRINGS = "DAdgbe"
MIDI = np.array([38, 45, 50, 55, 59, 64])
SCORE = """
# 00:00   First statement
D       000232  .83   D+!e     g     b/!e5   d        !e      !e0/!b
A/C#    x42220  .76   A+!e     g     !b/~b3  d        !b      !b0/!g
Bm7     x20232  .81   A+!b     d     g/b     d        !e      !e3/~e
G6      5x0000  .68   D+!e     b     g       d        b/!b3   !b
D/F#    400232  .73   D+!g     d     b       A+!e     g       !e0/~e
Em7     220030  .79   D+!e     g     !b      A        d/g     !b0
Gmaj7   5x0002  .80   D+!b     d     !b3/e0  g        !e      !e3
Asus4-A x02230  .71   A+!e     g     !b      d+g+!b2  -       !b/!e
# 00:16   Second statement
D       000232  .89   D+b+!e   g     !e5     d        !e/~e0  !b
A/C#    x42220  .80   A+!e     g     !b/d    g+!b3    !b      !e
Bm7     x20232  .84   A        !b    g/!e    d        !e3     !e/~e0
G       5x0003  .76   D+!b3    g     !b      d        !g      !b
D/F#    400232  .78   D+!g     d     b       A+!e     g       !e5
Em7     220030  .81   D+!e3    g     !e      d        !b      !b0/g
Asus4-A x02230  .72   A+g+!b   g     !e      d        !b/~b2  g
D       000232  .68   D+!b     g     d       A+g+b    -       D4
# 00:32   Rising middle eight
G       5x0003  .72   D+!b     d     g       b/!b3    !e      !e2
Em7     220030  .76   D+!e     b     g/b     d        !b0     !b
F#m7    4x2222  .78   D+!b     d     g       !e       b       !e0
Bm7     x20232  .80   A+!b     g     !e      d+!b     -       !g
Gadd9   5x0003  .84   D+!b     g     !b3     d+!e     b       !e5
D       0x0775  .91   D+!e     g     !b      d        !e      ~e7
Em7     x70787  .96   A+g+!e   b     !e10    g        !e      !b
Asus4-A x07655  .84   A+!e     d     !b      g7+b     !g      !e0
# 00:48   Return
D       000232  .96   D+g+b+!e g     b/!e5   d        !e      !e0/!b
A/C#    x42220  .85   A+!e     g     !b/~b3  d+g+!b   !b0     !g
Bm7     x20232  .87   A+!b     d     g/b     d+!e     !e3     !e5
G       5x0003  .80   D+b+!e   -     !e2     d+!e0    b       !b3
D/F#    400232  .79   D+!g     d     b       A+!e     g/b     !e5
Em7     220030  .73   D+!e3    b     !e      A        g       !b0
Asus4-A x02230  .72   A+!b     g     !e      d+g+!b   !b2     g
D       000232  .65   D+g+!b   d     A       g        !b      !e
# 01:04   Quiet turnaround
Gmaj7   5x0002  .67   D+!e     b     g       d+!e0    b       !b3
D/F#    400232  .61   D+!g     d     b       A+g+!e   -       !e0
Em7     220030  .63   D+!b     g     d       A+!b0    g       d
Asus4-A x02230  .69   A+g+!b   g     !b2     d        !b      !e
"""


BARS = [line.split() for line in SCORE.splitlines() if line and not line.startswith("#")]
LENGTH = 2 * len(BARS) * RATE


def events():
    rng = np.random.default_rng(815)
    assert len(BARS) == 36
    for bar, (chord, grip, intensity, *beats) in enumerate(BARS):
        assert len(beats) == 6 and len(grip) == 6, chord
        for beat, group in enumerate(beats):
            parts = group.split("/")
            for part, notes in enumerate(parts):
                if notes == "-":
                    continue
                eighth = beat + (part * 0.53)
                # The player leans into the third eighth, then stretches
                # the pickup a little at the ends of the phrases.
                push = -0.017 * np.sin(np.pi * eighth / 3)
                if bar in (7, 15, 23, 31, 35):
                    push += 0.055 * np.sin(np.pi * eighth / 6)
                arc = -0.029 * np.sin(np.pi * (bar + eighth / 6) / 2)
                time = bar * 2 + eighth / 3 + 0.064 + push + arc + rng.normal(0, 0.011)
                for i, note in enumerate(notes.split("+")):
                    lead, slur = note.startswith("!"), note.startswith("~")
                    s = STRINGS.index(note.lstrip("!~")[0])
                    fret = int(note.lstrip("!~")[1:] or grip[s])
                    if i:
                        time += rng.uniform(0.01, 0.027)
                    if lead or slur:
                        strength = 1.15 if lead else 0.99
                    elif beat == 0:
                        strength = 1.01 if s < 2 else 0.8
                    else:
                        strength = 0.73 if s < 3 else 0.6
                    velocity = float(intensity) * strength * rng.uniform(0.90, 1.105)
                    yield time, s, fret, velocity, slur


# Circular edit to a quiet point in the ringing E across the repeat.
CUT = 1452
