"""Draw pilgrim ghost frames and a skeleton corpse."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "pilgrim"
SIZE = 64


def put(px, x, y, color):
    if 0 <= x < SIZE and 0 <= y < SIZE:
        px[x, y] = color


def fill_ellipse(px, cx, cy, rx, ry, color):
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / max(1, rx)) ** 2 + ((y - cy) / max(1, ry)) ** 2 <= 1:
                put(px, x, y, color)


def draw_ghost(frame: int) -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = img.load()
    bob = (0, -1, -2, -1)[frame]
    sway = (0, 1, 0, -1)[frame]
    outline = (46, 72, 96, 255)
    body = (232, 242, 248, 255)
    shade = (176, 206, 222, 255)
    eye = (36, 52, 72, 255)
    cx = 32 + sway
    cy = 28 + bob

    fill_ellipse(px, cx, cy - 8, 11, 10, outline)
    fill_ellipse(px, cx, cy - 8, 9, 8, body)
    for y in range(cy - 2, cy + 16):
        half = 12 if y < cy + 8 else 11
        for x in range(cx - half, cx + half + 1):
            edge = x in (cx - half, cx + half)
            put(px, x, y, outline if edge else (body if x < cx + 4 else shade))

    put(px, cx - 4, cy - 9, eye)
    put(px, cx - 3, cy - 9, eye)
    put(px, cx + 3, cy - 9, eye)
    put(px, cx + 4, cy - 9, eye)

    arm_y = cy + 2
    for x in range(cx - 18, cx - 11):
        put(px, x, arm_y + (frame % 2), outline)
        put(px, x, arm_y + 1 + (frame % 2), body)
    for x in range(cx + 12, cx + 19):
        put(px, x, arm_y - (frame % 2), outline)
        put(px, x, arm_y + 1 - (frame % 2), body)

    tail = cy + 16
    for i, xoff in enumerate((-9, -4, 1, 6, 10)):
        length = 8 + ((frame + i) % 3)
        for y in range(tail, min(SIZE - 1, tail + length)):
            put(px, cx + xoff, y, outline if y == tail + length - 1 else shade)
            put(px, cx + xoff + 1, y, body)

    return img


def draw_skeleton() -> Image.Image:
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    px = img.load()
    bone = (246, 243, 232, 255)
    shade = (214, 208, 190, 255)
    outline = (62, 56, 48, 255)
    dark = (28, 26, 24, 255)

    def bone_line(x0, y0, x1, y1, thick=1):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(steps + 1):
            x = round(x0 + (x1 - x0) * i / steps)
            y = round(y0 + (y1 - y0) * i / steps)
            for oy in range(-thick - 1, thick + 2):
                for ox in range(-thick - 1, thick + 2):
                    if abs(ox) + abs(oy) <= thick + 1:
                        put(px, x + ox, y + oy, outline)
            for oy in range(-thick, thick + 1):
                for ox in range(-thick, thick + 1):
                    if abs(ox) + abs(oy) <= thick:
                        put(px, x + ox, y + oy, bone if ox <= 0 else shade)

    def joint(x, y):
        fill_ellipse(px, x, y, 2, 2, outline)
        fill_ellipse(px, x, y, 1, 1, bone)

    # Rounded skull from the drawing: wide cranium, short jaw.
    fill_ellipse(px, 14, 30, 11, 10, outline)
    fill_ellipse(px, 14, 29, 9, 8, bone)
    fill_ellipse(px, 14, 39, 5, 4, outline)
    fill_ellipse(px, 14, 39, 4, 3, bone)
    fill_ellipse(px, 10, 29, 2, 3, dark)
    fill_ellipse(px, 18, 29, 2, 3, dark)
    put(px, 14, 33, dark)
    put(px, 13, 34, dark)
    put(px, 15, 34, dark)
    put(px, 14, 35, dark)
    put(px, 12, 40, outline)
    put(px, 14, 40, outline)
    put(px, 16, 40, outline)

    # Spine, ribs, and pelvis in the white toy-skeleton style.
    bone_line(26, 32, 42, 32, 1)
    for x, reach in ((29, 5), (33, 6), (37, 6), (41, 5)):
        bone_line(x, 31, x, 31 - reach, 0)
        bone_line(x, 33, x, 33 + reach, 0)
    fill_ellipse(px, 45, 32, 4, 3, outline)
    fill_ellipse(px, 45, 32, 3, 2, bone)

    # Arms with round joints.
    joint(26, 26)
    bone_line(26, 26, 22, 18, 1)
    joint(22, 18)
    bone_line(22, 18, 18, 12, 1)
    joint(26, 38)
    bone_line(26, 38, 30, 46, 1)
    joint(30, 46)
    bone_line(30, 46, 34, 53, 1)

    # Legs with round joints.
    joint(46, 28)
    bone_line(46, 28, 52, 22, 1)
    joint(52, 22)
    bone_line(52, 22, 58, 18, 1)
    joint(46, 36)
    bone_line(46, 36, 53, 42, 1)
    joint(53, 42)
    bone_line(53, 42, 59, 47, 1)
    return img


def main() -> None:
    frames = []
    for i in range(4):
        frame = draw_ghost(i)
        path = OUT / f"ghost-{i}.png"
        frame.save(path)
        frames.append(frame)
        print(f"wrote {path}")

    sheet = Image.new("RGBA", (SIZE * 4, SIZE), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * SIZE, 0), frame)
    sheet_path = OUT / "ghost-sheet.png"
    sheet.save(sheet_path)
    print(f"wrote {sheet_path}")

    skeleton = draw_skeleton()
    skeleton_path = OUT / "skeleton.png"
    skeleton.save(skeleton_path)
    print(f"wrote {skeleton_path}")


if __name__ == "__main__":
    main()
