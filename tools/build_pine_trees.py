"""Draw pixel-art pine trees for the terrain tester."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "assets" / "trees"

W = 64
H = 96

PALETTES = [
    {
        "outline": (18, 36, 22, 255),
        "dark": (28, 68, 36, 255),
        "mid": (42, 98, 48, 255),
        "light": (68, 128, 62, 255),
        "trunk": (74, 50, 32, 255),
        "trunk_dark": (48, 32, 20, 255),
    },
    {
        "outline": (16, 32, 24, 255),
        "dark": (24, 62, 40, 255),
        "mid": (36, 90, 52, 255),
        "light": (58, 118, 64, 255),
        "trunk": (68, 46, 30, 255),
        "trunk_dark": (44, 30, 18, 255),
    },
    {
        "outline": (20, 34, 20, 255),
        "dark": (32, 72, 34, 255),
        "mid": (48, 104, 46, 255),
        "light": (78, 136, 58, 255),
        "trunk": (80, 54, 34, 255),
        "trunk_dark": (52, 34, 22, 255),
    },
]


def put(px, x, y, color):
    if 0 <= x < W and 0 <= y < H:
        px[x, y] = color


def fill_triangle(px, cx, top, bottom, half_bottom, color, outline):
    height = max(1, bottom - top)
    for y in range(top, bottom + 1):
        t = (y - top) / height
        half = max(1, int(round(half_bottom * t)))
        for x in range(cx - half, cx + half + 1):
            put(px, x, y, color)
        put(px, cx - half, y, outline)
        put(px, cx + half, y, outline)
    for x in range(cx - half_bottom, cx + half_bottom + 1):
        put(px, x, bottom, outline)


def draw_tree(palette, lean=0):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = img.load()
    cx = 32 + lean

    fill_triangle(px, cx, 6, 34, 16, palette["mid"], palette["outline"])
    fill_triangle(px, cx, 22, 54, 22, palette["dark"], palette["outline"])
    fill_triangle(px, cx, 40, 76, 28, palette["mid"], palette["outline"])

    for y, half in ((14, 6), (30, 10), (48, 14), (62, 18)):
        for x in range(cx - half, cx - half + 5):
            put(px, x, y, palette["light"])
        put(px, cx - 1, y + 2, palette["light"])

    for y in range(74, 92):
        for x in range(cx - 3, cx + 4):
            put(px, x, y, palette["trunk"] if x < cx + 2 else palette["trunk_dark"])
        put(px, cx - 3, y, palette["trunk_dark"])
        put(px, cx + 3, y, palette["outline"])

    for x in range(cx - 5, cx + 6):
        put(px, x, 91, palette["trunk_dark"])
    return img


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    leans = (0, -2, 2)
    for i, palette in enumerate(PALETTES):
        path = OUT_DIR / f"pine-{i}.png"
        draw_tree(palette, leans[i]).save(path)
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
