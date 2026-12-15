"""Rig and play the seated guitar part in Blender, using the audio score's own clock.

The suit and hands have soft weights across the elbows, cuffs and knuckles.
String and fret coordinates are in millimetres in the plane of the guitar.
"""

from bisect import bisect_right
from math import cos, sin, tau, exp
import bpy
import numpy as np
from mathutils import Euler, Vector
from guitar_score import BARS, CUT, LENGTH, RATE, events

DURATION = LENGTH / RATE
FPS = 30
NOTES = [(t - CUT / RATE, string, fret, velocity, legato) for t, string, fret, velocity, legato in events()]
PICK = ("Thumb", "Index", "Middle", "Ring")
FRET = ("First", "Second", "Third", "Little")
FINGER_TIPS = [(460, -4), (445, -20), (422, -12), (398, -33)]
# Finger numbers for the six strings of each shape. A zero is an open
# string, or one that isn't played. Use the first finger across a barre.
GRIPS = {
    "000232": "000132",
    "x42220": "041230",
    "x20232": "010243",
    "5x0000": "400000",
    "400232": "400132",
    "220030": "120030",
    "5x0002": "400001",
    "x02230": "001230",
    "5x0003": "400002",
    "4x2222": "301111",
    "0x0775": "000231",
    "x70787": "010132",
    "x07655": "004211",
}


def xyz(x, y, z):
    return Vector((x, -z, y)) * 0.001


def along(x, y, z):
    c, s = cos(0.235), sin(0.235)
    return xyz(c * x - s * y, s * x + c * y, z)


def reach(fret):
    return 650 * 2 ** (-fret / 12) - 139


def fingering():
    """Only change the grip for an embellishment when its note is due."""
    changes = []
    notes = iter(NOTES)
    for _, grip, _, *beats in BARS:
        fingers = [int(i) - 1 for i in GRIPS[grip]]
        chord = [int(n) if n != "x" else 0 for n in grip]
        held = chord.copy()
        for token in beats:
            if token == "-":
                continue
            for _ in token.replace("/", "+").split("+"):
                time, string, fret, _, legato = next(notes)
                if held[string] != fret:
                    held[string] = fret
                    if fret == chord[string]:
                        fingers[string] = int(GRIPS[grip][string]) - 1
                    elif fret:
                        # A fourth-finger extension on the high E can
                        # release the earlier bass. Keep the barre down.
                        finger = 3 if fret > 3 else 2 if fret == 3 else 0
                        if string == 5 and fret == 3:
                            finger = 3 if 3 not in fingers[:5] else 1
                        if string == 3 and grip == "x07655":
                            finger = 1
                        for i, current in enumerate(fingers):
                            if current == finger and held[i] != fret:
                                held[i] = 0
                        fingers[string] = finger
                # A barre's tip rests on its lowest string. Fingers that
                # aren't pressing curl above the fingerboard.
                base = min((f for f in chord if f), default=2)
                if grip.startswith("5x") and base > 2:
                    base = 3
                active = {}
                for s in range(6):
                    if held[s] and fingers[s] >= 0:
                        active.setdefault(fingers[s], (s, held[s]))
                palm = reach(base) - reach(2)
                # The hand can travel a little further for an extended fourth finger.
                if 3 in active:
                    palm = min(palm, reach(active[3][1]) + 27 - 398)
                tips = []
                for i, (x, y) in enumerate(FINGER_TIPS):
                    if i in active:
                        s, n = active[i]
                        u = reach(n) + min([19, 8, 11, 6][i], 0.7 * (reach(n - 1) - reach(n)))
                        h = (2.5 - s) * (10.4 - 2.5 * (u + 139) / 650)
                        tips.append([u - x, h - y, 0.9])
                    else:
                        tips.append([palm, -8, 13 + 2 * i])
                shape = np.array([[palm, 0, 0], *tips], dtype=float)
                # Even a repeated chord pins the grip to the last attack.
                changes.append((time, shape, legato))
    return changes


SHAPES = fingering()
SHIFTS = [*SHAPES, (SHAPES[0][0] + DURATION, *SHAPES[0][1:])]


ATTACKS = [when for when, *_ in SHIFTS]


def left_hand(t):
    if t < ATTACKS[0]:
        t += DURATION
    i = bisect_right(ATTACKS, t)
    when, end, slur = SHIFTS[i]
    prev, start, _ = SHIFTS[i - 1]
    duration = min((when - prev) * 0.81, 0.07 if slur else 0.145 + abs(end[0, 0] - start[0, 0]) / 1250)
    a = max(0, 1 - (when - t) / duration)
    fingers = start + (end - start) * (a * a * (3 - 2 * a))
    # Release, move, press. Keep common notes down.
    fingers[1:, 2] += 12 * sin(a * tau * 0.5) * np.any(start[1:] != end[1:], axis=1)
    return fingers


def right_hand(t, notes):
    # The wrist describes an oval over the rosette. The thumb moves down,
    # treble fingers curl upwards and toward the palm after each attack.
    beat = t * tau
    wrist = np.array([13 * sin(beat - 0.8), 21 * cos(beat + 0.38), 5 + 4 * sin(beat - 0.3)])
    fingers = np.tile(wrist + [0, 0, 9], (4, 1))
    for time, string, _, velocity, legato in notes:
        dt = t - time
        if legato or not -0.145 < dt < 0.185:
            continue
        i = max(0, string - 2)
        direction = -1 if i == 0 else 1
        strength = min(1.25, velocity + 0.25)
        stroke = sin(tau * (dt + 0.015) / 0.31) * exp(-((dt / 0.095) ** 2))
        wrist[1] += 17 * direction * strength * stroke
        wrist[0] -= 9 * strength * stroke
        pressure = exp(-((dt / (0.054 if dt < 0 else 0.03)) ** 2))
        offset = (2.5 - string) * 9.87 - [24, -4, -12, -20][i]
        fingers[i] += pressure * (np.array([wrist[0], offset, 1.3 - i * 0.8]) - fingers[i])
        if dt > 0:
            pull = strength * sin(tau * dt / 0.37) ** 2 * (1 - dt / 0.185)
            fingers[i] += np.array([-17, direction * 31, 26]) * pull
    return [wrist, *fingers]


def play(t):
    # A two-beat sway about the thigh keeps the guitar on the knee while
    # the shoes, stool and case remain planted. Look down at the big shift.
    beat, phrase = t * tau, t * tau / 8
    look = exp(-(((t - 44) / 2.8) ** 2)) + 0.42 * (1 - cos(phrase + 0.32))
    bend = 0.022 * sin(beat - 0.52) + 0.029 * sin(phrase * 2 + 0.6)
    roll = 0.039 * sin(phrase * 2 - 0.5) + 0.012 * cos(beat * 0.5)
    body = Euler((-bend, -roll, 0.032 * sin(phrase))).to_quaternion()
    head = Euler(
        (
            0.069 + 0.214 * look + 0.064 * sin(beat + 0.75),
            0.054 * sin(phrase + 0.57),
            0.075 + 0.27 * look + 0.104 * sin(phrase),
        )
    ).to_quaternion()
    yield "Phrase", body
    yield "Gaze", head
    for names, poses in [(("Fret", *FRET), left_hand(t)), (("Pick", *PICK), right_hand(t, NEAR[round(t * FPS)]))]:
        for name, shift in zip(names, poses):
            yield name, along(*shift)


LAST = round(DURATION * FPS)
NEAR = [[] for _ in range(LAST + 1)]
for time, *note in NOTES:
    for marker in (time - DURATION, time, time + DURATION):
        centre = round(marker * FPS)
        for k in range(max(0, centre - 5), min(LAST + 1, centre + 7)):
            NEAR[k].append((marker, *note))


def simplify(times, values, tolerance):
    # Linear track reduction in metres or unit quaternions.
    keep = {0, len(times) - 1}
    stack = [(0, len(times) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        w = (times[a + 1 : b, None] - times[a]) / (times[b] - times[a])
        diff = values[a + 1 : b] - (values[a] + (values[b] - values[a]) * w)
        error = (diff**2).sum(axis=1)
        j = error.argmax()
        if error[j] > tolerance**2:
            index = a + 1 + j
            keep.add(index)
            stack.extend([(a, index), (index, b)])
    return sorted(keep)


def rig(bindings):
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start, scene.frame_end = 0, LAST
    data = bpy.data.armatures.new("Fingerstyle")
    player = bpy.data.objects.new("Musician", data)
    bpy.context.collection.objects.link(player)
    bpy.context.view_layer.objects.active = player
    player.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(name, pt, parent=None):
        b = data.edit_bones.new(name)
        b.head = pt
        b.tail = pt + Vector((0, 0.042, 0))
        if parent:
            b.parent = data.edit_bones[parent]

    bone("Seat", xyz(0, 449, 0))
    bone("Phrase", xyz(-126, 577, 210), "Seat")
    bone("Gaze", xyz(0, 1124, 67), "Phrase")
    bone("Pick", xyz(-224, 832, 369), "Phrase")
    bone("Fret", xyz(282, 778, 255), "Phrase")
    for i, name in enumerate(PICK):
        bone(name, xyz(-125, 774, 324) + along([10, -6, -21, -36][i], [24, -4, -12, -20][i], 18), "Phrase")
    for i, name in enumerate(FRET):
        bone(name, xyz(-125, 774, 324) + along(*FINGER_TIPS[i], 17), "Phrase")
    bpy.ops.object.mode_set(mode="OBJECT")
    for mesh, ranges in bindings.items():
        obj = bpy.data.objects[mesh]
        obj.parent = player
        mod = obj.modifiers.new("Fingerstyle", "ARMATURE")
        mod.object = player
        groups = {}
        for start, end, one, two, weight in ranges:
            for name, value in [(one, 1 - weight), (two, weight)]:
                if value:
                    if name not in groups:
                        groups[name] = obj.vertex_groups.new(name=name)
                    groups[name].add(list(range(start, end)), value, "REPLACE")
        assert all(v.groups for v in obj.data.vertices), mesh
    tracks = {}
    # Include the exact instant of each note, even between video frames.
    times = np.array(sorted({k / FPS for k in range(LAST + 1)} | {note[0] for note in NOTES}))
    for t in times:
        for name, v in play(t % DURATION):
            tracks.setdefault(name, []).append(tuple(v))
    for name, values in tracks.items():
        bone = player.pose.bones[name]
        rotating = len(values[0]) == 4
        field = "rotation_quaternion" if rotating else "location"
        for frame in simplify(times, np.array(values), 0.00038 if rotating else 0.00065):
            setattr(bone, field, values[frame])
            bone.keyframe_insert(data_path=field, frame=times[frame] * FPS, group=name)
    action = player.animation_data.action
    action.name = "GroteMarkt"
    for channel in action.layers[0].strips[0].channelbags[0].fcurves:
        for point in channel.keyframe_points:
            point.interpolation = "LINEAR"
    scene.frame_set(0)
