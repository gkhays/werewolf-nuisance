"""Convert the cleaned pilgrim ghost into 64x64 animation frames."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "pilgrim-ghost.png"
OUT = ROOT / "assets" / "pilgrim"
SIZE = 64


def fit_sprite(src: Image.Image) -> Image.Image:
    bbox = src.getbbox()
    crop = src.crop(bbox)
    cw, ch = crop.size
    scale = min(28 / cw, 58 / ch)
    tw = max(1, round(cw * scale))
    th = max(1, round(ch * scale))
    small = crop.resize((tw, th), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    ox = (SIZE - tw) // 2
    oy = SIZE - th - 2
    canvas.paste(small, (ox, oy), small)
    return canvas


def frame_from_base(base: Image.Image, frame: int) -> Image.Image:
    bob = (0, -1, -2, -1)[frame]
    sway = (0, 1, 0, -1)[frame]
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(base, (sway, bob), base)
    return canvas


def main() -> None:
    base = fit_sprite(Image.open(SRC).convert("RGBA"))
    frames = []
    for i in range(4):
        frame = frame_from_base(base, i)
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


if __name__ == "__main__":
    main()
