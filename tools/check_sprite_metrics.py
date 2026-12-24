from PIL import Image
from pathlib import Path
import numpy as np

d = Path(r"D:\Users\ghays\poc\werewolf-poc\assets\werewolf")
sheet = np.array(Image.open(d / "werewolf-sheet.png"))
print("sheet", sheet.shape, sheet.dtype)

layout = []
for direction in ["down", "up", "left", "right"]:
    for anim, n in [("idle", 2), ("walk", 4), ("attack", 4)]:
        for i in range(n):
            layout.append(f"{anim}-{direction}-{i}.png")

mismatches = []
empty = []
for idx, name in enumerate(layout):
    r, c = divmod(idx, 10)
    cell = sheet[r * 64 : (r + 1) * 64, c * 64 : (c + 1) * 64]
    frame = np.array(Image.open(d / name))
    if not np.array_equal(cell, frame):
        mismatches.append(name)
    if (frame[:, :, 3] > 0).sum() == 0:
        empty.append(name)

print("mismatches", mismatches)
print("empty", empty)
print()
print(f"{'frame':22} {'opaque':>6} {'x0':>3} {'y0':>3} {'x1':>3} {'y1':>3} {'cx':>5} {'feet':>4} {'h':>3}")

groups = {}
for name in layout:
    a = np.array(Image.open(d / name))
    mask = a[:, :, 3] > 0
    ys, xs = np.where(mask)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    cx = (x0 + x1) / 2
    print(f"{name:22} {int(mask.sum()):6d} {x0:3d} {y0:3d} {x1:3d} {y1:3d} {cx:5.1f} {y1:4d} {y1 - y0 + 1:3d}")
    key = name.rsplit("-", 1)[0]
    groups.setdefault(key, []).append((y1, cx, y0, mask.sum()))

print()
print("animation jitter (feet y range, center x range, top y range):")
for key, vals in groups.items():
    feet = [v[0] for v in vals]
    cx = [v[1] for v in vals]
    top = [v[2] for v in vals]
    print(
        f"{key:16} feet {min(feet)}-{max(feet)} (d={max(feet)-min(feet)})  "
        f"cx {min(cx):.1f}-{max(cx):.1f} (d={max(cx)-min(cx):.1f})  "
        f"top {min(top)}-{max(top)} (d={max(top)-min(top)})"
    )
