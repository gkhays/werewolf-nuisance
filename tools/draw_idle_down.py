"""Draw a clean 64x64 down-facing werewolf idle sprite."""

from pathlib import Path

from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parents[1] / "assets" / "werewolf"

K = (16, 10, 8, 255)
D = (86, 42, 18, 255)
B = (122, 62, 26, 255)
H = (150, 82, 34, 255)
T = (186, 128, 84, 255)
M = (210, 160, 116, 255)
W = (245, 245, 245, 255)
N = (28, 22, 20, 255)
CLEAR = (0, 0, 0, 0)


def draw_body(draw: ImageDraw.ImageDraw) -> None:
    # Tail behind the hips.
    draw.polygon([(30, 46), (34, 46), (36, 54), (32, 57), (28, 53)], fill=B)

    # Legs.
    draw.polygon([(22, 42), (29, 42), (28, 56), (21, 56)], fill=B)
    draw.polygon([(35, 42), (42, 42), (43, 56), (36, 56)], fill=B)
    draw.polygon([(20, 55), (29, 55), (29, 59), (19, 59)], fill=T)
    draw.polygon([(35, 55), (44, 55), (45, 59), (35, 59)], fill=T)

    # Arms.
    draw.polygon([(14, 28), (22, 26), (21, 42), (13, 44), (11, 36)], fill=B)
    draw.polygon([(42, 26), (50, 28), (53, 36), (51, 44), (43, 42)], fill=B)
    draw.polygon([(11, 42), (21, 41), (20, 46), (12, 47)], fill=T)
    draw.polygon([(43, 41), (53, 42), (52, 47), (44, 46)], fill=T)

    # Torso and chest.
    draw.ellipse((18, 24, 46, 48), fill=B)
    draw.ellipse((23, 28, 41, 46), fill=M)

    # Head, seen from a raised camera.
    draw.ellipse((18, 8, 46, 30), fill=B)
    draw.polygon([(20, 12), (18, 4), (25, 10)], fill=B)
    draw.polygon([(44, 12), (46, 4), (39, 10)], fill=B)
    draw.polygon([(22, 16), (32, 14), (42, 16), (40, 26), (32, 29), (24, 26)], fill=H)
    draw.polygon([(26, 20), (32, 19), (38, 20), (37, 27), (32, 29), (27, 27)], fill=M)


def add_outline(img: Image.Image) -> None:
    px = img.load()
    opaque = [[px[x, y][3] > 0 for x in range(64)] for y in range(64)]
    for y in range(64):
        for x in range(64):
            if opaque[y][x]:
                continue
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < 64 and 0 <= xx < 64 and opaque[yy][xx]:
                    px[x, y] = K
                    break


def paint_details(img: Image.Image) -> None:
    px = img.load()

    def put(x: int, y: int, color: tuple[int, int, int, int]) -> None:
        if 0 <= x < 64 and 0 <= y < 64:
            px[x, y] = color

    # Inner ear.
    for x, y in ((21, 8), (22, 7), (22, 8), (42, 7), (42, 8), (43, 8)):
        put(x, y, H)

    # Eyes.
    for x, y in ((24, 16), (25, 16), (24, 17), (25, 17)):
        put(x, y, W)
    put(25, 17, K)
    for x, y in ((38, 16), (39, 16), (38, 17), (39, 17)):
        put(x, y, W)
    put(38, 17, K)

    # Nose, mouth, fangs.
    for x, y in ((31, 23), (32, 23), (33, 23), (31, 24), (32, 24), (33, 24)):
        put(x, y, N)
    put(30, 25, W)
    put(34, 25, W)
    put(32, 26, K)

    # Claws.
    for x, y in ((12, 46), (14, 47), (16, 47), (48, 47), (50, 47), (52, 46)):
        put(x, y, K)
    for x, y in ((20, 59), (22, 60), (24, 60), (27, 59), (37, 59), (39, 60), (41, 60), (43, 59)):
        put(x, y, K)

    # Shoulder and brow shading.
    for x in range(22, 42):
        if px[x, 12][3] and px[x, 12] != K:
            put(x, 12, D)


def main() -> None:
    img = Image.new("RGBA", (64, 64), CLEAR)
    draw = ImageDraw.Draw(img)
    draw_body(draw)
    add_outline(img)
    paint_details(img)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img.save(OUT_DIR / "idle-down-0.png")
    img.resize((512, 512), Image.Resampling.NEAREST).save(OUT_DIR / "idle-down-0-preview.png")
    print("wrote procedural idle-down-0")


if __name__ == "__main__":
    main()
