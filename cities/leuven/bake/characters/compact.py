"""Remove baked animation channels whose values always equal the bind pose."""

import json
import struct
import numpy as np


def compact(path, share_vertex_streams=False):
    raw = path.read_bytes()
    json_bytes = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20 : 20 + json_bytes])
    blob = raw[28 + json_bytes :]
    defaults = {"translation": [0, 0, 0], "scale": [1, 1, 1], "rotation": [0, 0, 0, 1]}

    def constant(accessor, target):
        entry = doc["accessors"][accessor]
        view = doc["bufferViews"][entry["bufferView"]]
        n = len(target)
        if entry["componentType"] != 5126 or view.get("byteStride", 4 * n) != 4 * n:
            return False
        start = view.get("byteOffset", 0) + entry.get("byteOffset", 0)
        data = np.frombuffer(
            blob, "<f4", count=entry["count"] * n, offset=start
        ).reshape(-1, n)
        difference = np.max(np.abs(data - target))
        return difference < 1e-5 or (n == 4 and np.max(np.abs(data + target)) < 1e-5)

    for clip in doc["animations"]:
        samplers, channels = [], []
        for channel in clip["channels"]:
            target = channel["target"]
            sampler = clip["samplers"][channel["sampler"]]
            key = target["path"]
            if key in defaults and constant(
                sampler["output"], doc["nodes"][target["node"]].get(key, defaults[key])
            ):
                continue
            channel["sampler"] = len(samplers)
            samplers.append(sampler)
            channels.append(channel)
        clip["channels"] = channels
        clip["samplers"] = samplers

    # Compact only the accessors and buffer views left unreachable above.
    refs = []
    for mesh in doc["meshes"]:
        for primitive in mesh["primitives"]:
            if "indices" in primitive:
                refs.append((primitive, "indices"))
            for attrs in [primitive["attributes"], *primitive.get("targets", [])]:
                refs.extend((attrs, key) for key in attrs)
    refs.extend((skin, "inverseBindMatrices") for skin in doc["skins"])
    for clip in doc["animations"]:
        for sampler in clip["samplers"]:
            refs.extend([(sampler, "input"), (sampler, "output")])

    def retain(field, refs):
        original = doc[field]
        used = sorted({obj[key] for obj, key in refs})
        remap = {old: new for new, old in enumerate(used)}
        doc[field] = [original[i] for i in used]
        for obj, key in refs:
            obj[key] = remap[obj[key]]

    if share_vertex_streams:
        # Blender copies joint weights and charts when a sculpt duplicates a
        # skinned mesh. Identical accessors can use a single GPU attribute too.
        shared = {}
        for mesh in doc["meshes"]:
            for primitive in mesh["primitives"]:
                attrs = primitive["attributes"]
                for key, index in attrs.items():
                    entry = doc["accessors"][index]
                    view = doc["bufferViews"][entry["bufferView"]]
                    start = view.get("byteOffset", 0)
                    signature = (
                        json.dumps(
                            {k: v for k, v in entry.items() if k != "bufferView"},
                            sort_keys=True,
                        ),
                        json.dumps(
                            {k: v for k, v in view.items() if k != "byteOffset"},
                            sort_keys=True,
                        ),
                        memoryview(blob)[start : start + view["byteLength"]],
                    )
                    attrs[key] = shared.setdefault(signature, index)

    retain("accessors", refs)
    retain(
        "bufferViews",
        [
            (obj, "bufferView")
            for obj in [*doc["accessors"], *doc["images"]]
            if "bufferView" in obj
        ],
    )
    buffer = bytearray()
    for view in doc["bufferViews"]:
        start = view.get("byteOffset", 0)
        view["byteOffset"] = len(buffer)
        buffer.extend(blob[start : start + view["byteLength"]])
        buffer.extend(bytes(-len(buffer) % 4))
    doc["buffers"][0]["byteLength"] = len(buffer)
    header = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode()
    header += b" " * (-len(header) % 4)
    output = struct.pack("<4sII", b"glTF", 2, 28 + len(header) + len(buffer))
    output += struct.pack("<I4s", len(header), b"JSON") + header
    output += struct.pack("<I4s", len(buffer), b"BIN\0") + buffer
    path.write_bytes(output)
    print(
        f"{len(raw):,} to {len(output):,} bytes; {sum(len(c['channels']) for c in doc['animations'])} active animation channels."
    )
