"""Convert generated character art into a 64x64 sprite, keeping white clothing."""

from __future__ import annotations

import argparse
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

from convert_sprite import neighbor_count, recover_pixels


def is_near_white(rgb: np.ndarray) -> np.ndarray:
    rgb16 = rgb.astype(np.int16)
    mx = rgb16.max(axis=-1)
    mn = rgb16.min(axis=-1)
    return (mx >= 200) & ((mx - mn) <= 22)


def flood_background(rgb: np.ndarray) -> np.ndarray:
    """Treat near-white pixels connected to the image edge as background."""
    candidate = is_near_white(rgb)
    h, w = candidate.shape
    bg = np.zeros((h, w), dtype=bool)
    queue: deque[tuple[int, int]] = deque()

    def try_push(y: int, x: int) -> None:
        if 0 <= y < h and 0 <= x < w and candidate[y, x] and not bg[y, x]:
            bg[y, x] = True
            queue.append((y, x))

    for x in range(w):
        try_push(0, x)
        try_push(h - 1, x)
    for y in range(h):
        try_push(y, 0)
        try_push(y, w - 1)

    while queue:
        y, x = queue.popleft()
        try_push(y - 1, x)
        try_push(y + 1, x)
        try_push(y, x - 1)
        try_push(y, x + 1)
    return bg


def convert(src: Path, dst: Path, preview: Path | None = None) -> None:
    rgb = np.asarray(Image.open(src).convert("RGB"))
    rec = recover_pixels(rgb, block=8)
    bg = flood_background(rec)
    rgba = np.zeros((*rec.shape[:2], 4), dtype=np.uint8)
    rgba[..., :3] = rec
    rgba[..., 3] = np.where(bg, 0, 255)

    ys, xs = np.where(rgba[..., 3] > 0)
    if len(xs) == 0:
        raise ValueError(f"No sprite content in {src}")
    crop = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]

    ch, cw = crop.shape[:2]
    target_h = 56
    scale = target_h / ch
    tw = max(1, round(cw * scale))
    th = target_h
    if tw > 60:
        scale = 60 / cw
        tw = 60
        th = max(1, round(ch * scale))

    small = np.asarray(
        Image.fromarray(crop, mode="RGBA").resize((tw, th), Image.Resampling.NEAREST)
    )
    canvas = np.zeros((64, 64, 4), dtype=np.uint8)
    ox = (64 - tw) // 2
    oy = 64 - th - 2
    canvas[oy : oy + th, ox : ox + tw] = small

    mask = canvas[..., 3] > 0
    for y in range(64):
        for x in range(64):
            if mask[y, x] and neighbor_count(mask, y, x) <= 1:
                canvas[y, x] = (0, 0, 0, 0)

    dst.parent.mkdir(parents=True, exist_ok=True)
    sprite = Image.fromarray(canvas, mode="RGBA")
    sprite.save(dst)
    if preview is not None:
        sprite.resize((512, 512), Image.Resampling.NEAREST).save(preview)
    print(f"{src.name} -> {dst.name} ({tw}x{th} at {ox},{oy})")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("src")
    parser.add_argument("dst")
    parser.add_argument("--preview")
    args = parser.parse_args()
    convert(Path(args.src), Path(args.dst), Path(args.preview) if args.preview else None)


if __name__ == "__main__":
    main()
