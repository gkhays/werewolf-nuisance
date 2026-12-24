"""Slice generated animation strips and assemble the 64x64 werewolf set."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

from convert_sprite import convert

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "werewolf"
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)
TMP = OUT / "_slices"
DIRECTIONS = ("down", "up", "left", "right")


def is_bg_rgb(rgb: np.ndarray) -> np.ndarray:
    mx = rgb.max(axis=-1)
    mn = rgb.min(axis=-1)
    return (mx >= 200) & ((mx - mn) <= 18)


def slice_strip(path: Path, count: int = 4) -> list[Image.Image]:
    im = Image.open(path).convert("RGB")
    arr = np.asarray(im)
    mask = ~is_bg_rgb(arr)
    cols = mask.any(axis=0)
    # Find contiguous content runs, then merge into `count` groups if needed.
    runs: list[tuple[int, int]] = []
    start = None
    for x, filled in enumerate(cols):
        if filled and start is None:
            start = x
        elif not filled and start is not None:
            runs.append((start, x - 1))
            start = None
    if start is not None:
        runs.append((start, len(cols) - 1))

    # Drop tiny noise runs.
    runs = [r for r in runs if r[1] - r[0] > 20]
    if len(runs) != count:
        # Fall back to equal columns.
        w = im.size[0]
        step = w // count
        runs = [(i * step, (i + 1) * step - 1) for i in range(count)]

    frames = []
    for x0, x1 in runs[:count]:
        pad = 8
        crop = im.crop((max(0, x0 - pad), 0, min(im.size[0], x1 + pad + 1), im.size[1]))
        frames.append(crop)
    return frames


def breath_from(src: Path, dst: Path) -> None:
    img = np.asarray(Image.open(src).convert("RGBA")).copy()
    feet = img[54:64].copy()
    body = img.copy()
    body[54:64] = (0, 0, 0, 0)
    out = np.zeros_like(img)
    out[0:63] = body[1:64]
    # Keep feet planted.
    feet_mask = feet[..., 3] > 0
    out[54:64][feet_mask] = feet[feet_mask]
    Image.fromarray(out, mode="RGBA").save(dst)


def pack_sheet() -> None:
    order = [("idle", i) for i in range(2)] + [("walk", i) for i in range(4)] + [
        ("attack", i) for i in range(4)
    ]
    sheet = Image.new("RGBA", (10 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (10 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.open(OUT / f"{anim}-{direction}-{index}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            big = tile.resize((192, 192), Image.Resampling.NEAREST)
            preview.paste(big, (col * 192, row * 192), big)
    sheet.save(OUT / "werewolf-sheet.png")
    preview.save(OUT / "werewolf-sheet-preview.png")


def convert_image(src: Path, dst: Path) -> None:
    convert(src, dst)


def main() -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)

    strips = {
        ("walk", "down"): GEN / "werewolf-walk-down-strip.jpg",
        ("attack", "down"): GEN / "werewolf-attack-down-strip.jpg",
        ("walk", "up"): GEN / "werewolf-walk-up-strip.jpg",
        ("attack", "up"): GEN / "werewolf-attack-up-strip-v2.jpg",
        ("attack", "right"): GEN / "werewolf-attack-right-strip.jpg",
        ("attack", "left"): GEN / "werewolf-attack-left-strip.jpg",
    }

    for (anim, direction), path in strips.items():
        frames = slice_strip(path)
        if len(frames) != 4:
            raise SystemExit(f"{path.name} sliced into {len(frames)} frames")
        for i, frame in enumerate(frames):
            slice_path = TMP / f"{anim}-{direction}-{i}.png"
            frame.save(slice_path)
            convert_image(slice_path, OUT / f"{anim}-{direction}-{i}.png")

    # Right walk: contact, pass, opposite contact, pass.
    right_walk_sources = [
        None,  # filled from strip below
        GEN / "werewolf-walk-right-pass.jpg",
        GEN / "werewolf-walk-right-contact-b.jpg",
        GEN / "werewolf-walk-right-pass.jpg",
    ]
    right_strip = slice_strip(GEN / "werewolf-walk-right-strip-v2.jpg")
    right_strip[0].save(TMP / "walk-right-0.png")
    convert_image(TMP / "walk-right-0.png", OUT / "walk-right-0.png")
    convert_image(right_walk_sources[1], OUT / "walk-right-1.png")
    convert_image(right_walk_sources[2], OUT / "walk-right-2.png")
    convert_image(right_walk_sources[3], OUT / "walk-right-3.png")

    # Left walk: mirror the right cycle so the stride actually alternates.
    for i in range(4):
        src = Image.open(OUT / f"walk-right-{i}.png").convert("RGBA")
        mirrored = src.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        mirrored.save(OUT / f"walk-left-{i}.png")

    # Idle frame 1: subtle breath, keep approved idle-down-0 unchanged.
    for direction in DIRECTIONS:
        breath_from(OUT / f"idle-{direction}-0.png", OUT / f"idle-{direction}-1.png")

    pack_sheet()
    print("assembled sprite set")


if __name__ == "__main__":
    main()
