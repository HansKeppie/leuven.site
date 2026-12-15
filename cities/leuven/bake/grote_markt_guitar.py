# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.5", "scipy==1.18.1"]
# ///
"""Original solo guitar for the Grote Markt.

Run `uv run cities/leuven/bake/grote_markt_guitar.py` with FFmpeg (libmp3lame)
on PATH. The shipped mix was encoded with FFmpeg 8.1.

Drop D, no capo. Dotted quarter = 60. Each line is a two-second bar of 6/8.
The thumb alternates D, A and d. Index, middle and ring pick g, b, e.
The left hand starts each bar in the six-string grip shown, low string first.
The decimal after the grip sets the dynamic for that measure.
A number after a string sets its fret. A new string name with no number
returns to the grip. '+' rolls two or more strings together. '/' splits an
eighth. '!' brings out the tune, '~' is a hammer or pull, '-' lets it ring.
All sounds including the body response and square are synthesized here.
"""

import subprocess
from pathlib import Path

import numpy as np
from scipy import signal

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


def noise(rng, n, low, high):
    wave = rng.normal(size=n)
    wave = signal.sosfilt(signal.butter(2, (low, high), "bandpass", fs=RATE, output="sos"), wave)
    return wave / np.std(wave)


def pluck(rng, s, fret, velocity, legato, length):
    """Sum damped bridge forces from a displaced, slightly stiff string."""
    # Tuning offsets, and the extra stretch introduced by stopping at a fret.
    cents = (-1.9, 0.8, -0.4, 1.3, -1.7, 0.5)[s] + rng.normal(0, 0.48) + fret * 0.12
    pitch = 440 * 2 ** ((MIDI[s] - 69 + fret + cents / 100) / 12)
    shortening = 2 ** (fret / 12)
    stiffness = (87, 53, 38, 29, 22, 14)[s] * 1e-6 * shortening**2
    # Pluck distance from the bridge as a fraction of speaking length.
    point = (0.227 if s < 3 else 0.192) * shortening * rng.uniform(0.89, 1.13)
    if legato:
        point = 0.41
    n = round(RATE * length)
    t = np.arange(n) / RATE
    # A small pitch fall as the initial displacement dies away.
    stretched = t + 0.00019 * velocity**2 * (1 - np.exp(-13 * t))
    wave = np.zeros(n)
    if s > 2 and fret and length >= 0.43:
        # A small left-hand vibrato grows into held melody notes.
        warmth = np.clip((t - 0.13) / 0.16, 0, 1)
        stretched += warmth * rng.uniform(0.00004, 0.00012) * np.sin(t * rng.uniform(28, 35))
    for partial in range(1, int(14500 / pitch) + 1):
        hz = pitch * partial * np.sqrt((1 + stiffness * partial**2) / (1 + stiffness))
        if hz > 15500:
            break
        # The two polarizations lose energy to the soundboard at different rates.
        loss = (
            1.05 + 0.08 * s + 0.32 * bool(fret) + (2.43e-7 if s < 3 else 1.03e-7) * hz**2 + 0.00035 * hz
        ) * rng.uniform(0.81, 1.22)
        end = min(n, int(9 * RATE / loss))
        phase = 2 * np.pi * hz * stretched[:end] + rng.normal(0, 0.215)
        vib = 1 + rng.uniform(0.00035, 0.00168)
        vibration = 0.76 * np.cos(phase) * np.exp(-loss * t[:end])
        vibration += 0.24 * np.cos(phase * vib) * np.exp(-0.59 * loss * t[:end])
        amp = np.sin(np.pi * partial * point) / partial**1.25
        # The nail catches the higher modes more clearly on the lighter strings.
        amp *= 1 - 0.21 * np.exp(-(((hz - 814) / 441) ** 2))
        amp *= 1 + (0.64 if s < 3 else 1.04) * hz**2 / (hz**2 + 3100**2)
        cutoff = (2150 + 3800 * velocity) * (0.51 if legato else 0.6 if s < 3 else 1)
        wave[:end] += vibration * amp / (1 + (hz / cutoff) ** 2)
    wave *= (1 - np.exp(-t * rng.uniform(290, 760))) * (1 + 0.16 * np.exp(-t * 34))
    # Pad contact, a short release from the nail, and fret chatter.
    m = min(n, int(0.096 * RATE))
    a = t[:m]
    wave[:m] += 0.49 * noise(rng, m, 155, 443) * np.exp(-a * 141)
    nail = 0.036 if legato else 0.244 * velocity * rng.uniform(0.7, 1.3)
    wave[:m] += nail * noise(rng, m, 2700, 9900) * np.exp(-a * 131)
    if fret:
        wave[:m] += 0.018 * velocity * noise(rng, m, 900, 5200) * np.exp(-a * 65)
    damp = 0.015 if legato else rng.uniform(0.026, 0.054)
    wave *= np.minimum(1, (length - t) / damp) ** 2
    return wave * velocity * (0.8 if legato else 1)


def soundboard(rng):
    """Short resonant impulse from the air cavity, plates and higher wood modes."""
    t = np.arange(round(0.34 * RATE)) / RATE
    response = np.zeros(len(t))
    modes = [
        (103, 1.15, 11),
        (183, 1.08, 21),
        (212, -0.57, 19),
        (262, 0.74, 16),
        (321, 0.54, 18),
        (383, 0.61, 20),
        (449, 0.39, 14),
        (512, 0.25, 28),
        (572, -0.37, 31),
        (642, 0.22, 26),
        (747, 0.24, 31),
        (832, 0.42, 34),
        (941, 0.41, 27),
        (1010, -0.26, 22),
    ]
    for hz in np.arange(1090, 9500, 97):
        gain = rng.choice([-1, 1]) * rng.uniform(0.10, 0.41) / (1 + (hz / 4200) ** 2)
        modes.append((hz + rng.normal(0, 27), gain, rng.uniform(17, 40)))
    for hz, gain, q in modes:
        loss = np.pi * hz / q
        response += gain * (2 * loss / RATE) * np.cos(2 * np.pi * hz * t) * np.exp(-loss * t)
    response[0] += 0.29
    return response


def convolve_loop(samples, impulse):
    wet = signal.fftconvolve(samples, impulse)
    wet[: len(impulse) - 1] += wet[LENGTH:]
    return wet[:LENGTH]


def render():
    rng = np.random.default_rng(5917)
    notes = list(events())
    dry = np.zeros(LENGTH)
    board = soundboard(rng)
    # The next attack on each string cuts its predecessor short, even
    # across the loop boundary. Work backwards to find those times.
    stops = [0.0] * len(notes)
    following = [LENGTH / RATE + next(t for t, j, *_ in notes if j == s) for s in range(6)]
    for i in reversed(range(len(notes))):
        start, s, *_ = notes[i]
        stops[i], following[s] = following[s] - 0.002, start
    for (start, s, fret, velocity, slur), stop in zip(notes, stops, strict=True):
        # One vibrating length per string. Stop fretted notes at changes of grip.
        end = start + (1.67 if fret else 2.45)
        boundary = int(start / 2) + 1
        next_grip = BARS[boundary % len(BARS)][1]
        if (fret or s < 2) and str(fret) != next_grip[s]:
            end = min(end, 2 * boundary + rng.uniform(-0.028, 0.046))
        end = min(end, stop)
        force = pluck(rng, s, fret, velocity, slur, end - start)
        sound = signal.fftconvolve(force, board)
        # A player listens and lightens the touch on the strongest body resonances.
        weight = np.sqrt(np.mean(sound[:7200] ** 2)) / velocity
        sound *= (0.26 / weight) ** 0.82 * (1.22 if s < 2 else 1.0)
        # The pad touches an instant before a pluck. A brushed note gives
        # less of that little scuff, a hammer or pull has no new contact.
        p = round(start * RATE)
        if not slur:
            n = round(0.041 * RATE)
            scuff = noise(rng, n, 1350, 5650) + 1.53 * noise(rng, n, 176, 605)
            dry[p - n : p] += 0.008 * velocity * np.sin(np.linspace(0, np.pi, n)) ** 2 * scuff
        remain = min(len(sound), LENGTH - p)
        dry[p : p + remain] += sound[:remain]
        dry[: len(sound) - remain] += sound[remain:]
    # Very quiet rubs on the wound strings as the hand travels up and back.
    for when, duration, level in [
        (1.954, 0.068, 0.034),
        (5.934, 0.104, 0.048),
        (9.921, 0.098, 0.031),
        (15.60, 0.064, 0.047),
        (17.91, 0.104, 0.044),
        (23.925, 0.105, 0.035),
        (29.93, 0.092, 0.04),
        (35.93, 0.084, 0.048),
        (41.89, 0.087, 0.046),
        (45.89, 0.107, 0.053),
        (47.79, 0.13, 0.048),
        (53.955, 0.123, 0.033),
        (63.86, 0.112, 0.046),
        (67.949, 0.107, 0.041),
    ]:
        n = round(duration * RATE)
        t = np.arange(n) / RATE
        pressure = np.sin(np.pi * t / duration) ** 2
        ridge = rng.uniform(1160, 1740) * (0.41 + t / duration) + 87 * noise(rng, n, 30, 170)
        phase = np.cumsum(ridge) * (2 * np.pi / RATE)
        rub = 0.41 * np.sin(phase) + 0.19 * np.sin(2 * phase) + 0.39 * noise(rng, n, 900, 5200)
        start = round(when * RATE)
        dry[start : start + n] += level * pressure * rub
    # A little sympathetic ringing in the open strings, tuned to the
    # instrument. The bass D has two strong matching octaves.
    ringing = np.zeros(round(RATE * 1.4))
    t = np.arange(len(ringing)) / RATE
    for s in [0, 1, 2, 4, 5]:
        hz = 440 * 2 ** ((MIDI[s] - 69) / 12)
        for partial in (1, 2, 3):
            ringing += 0.000047 * np.cos(2 * np.pi * hz * partial * t) * np.exp(-5.4 * t) / partial
    dry += convolve_loop(dry, ringing)
    # Circular convolution retains the ringing open E across the repeat.
    reflections = np.zeros(round(RATE * 1.54))
    reflections[0] = 1
    for delay, amount in [
        (0.0114, 0.152),
        (0.021, -0.109),
        (0.034, 0.13),
        (0.058, 0.093),
        (0.068, -0.058),
        (0.106, 0.061),
    ]:
        reflections[round(RATE * delay)] += amount
    t = np.arange(len(reflections)) / RATE
    reflections += 0.0052 * noise(rng, len(t), 93, 6340) * np.exp(-5.41 * t) * (t > 0.021)
    return convolve_loop(dry, reflections)


def main():
    out = Path(__file__).resolve().parents[1] / "static/game/GroteMarkt.mp3"
    # Move the cut 30.25 ms later, to a quiet point in the ringing E
    # that joins cleanly after MP3 decoding at 48 and 44.1 kHz.
    audio = np.roll(render(), -1452)
    audio *= 0.85 / np.max(np.abs(audio))
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(RATE),
            "-ac",
            "1",
            "-i",
            "-",
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "96k",
            "-write_xing",
            "1",
            str(out),
        ],
        input=audio.astype("<f4").tobytes(),
        check=True,
    )

    # Check the encoded file, including the encoder delay and padding tag.
    decoded = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(out), "-f", "f32le", "-"])
    samples = np.frombuffer(decoded, dtype="<f4")
    assert len(samples) == LENGTH, "wrong decoded duration"
    assert np.max(np.abs(samples)) < 1, "clipped peak"
    nearby = np.diff(np.r_[samples[-960:], samples[:960]])
    assert abs(samples[0] - samples[-1]) < 2 * np.sqrt(np.mean(nearby**2)), "check the loop join"


if __name__ == "__main__":
    main()
