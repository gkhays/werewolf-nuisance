"""Slice and convert the pilgrim-to-werewolf transform strip."""

from __future__ import annotations

import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from assemble_combat_sprites import TMP, pack_sheet
from assemble_sprite_set import slice_strip
from convert_sprite import neighbor_count

ROOT = Path(__file__).resolve().parents[1]
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)
PILGRIM = ROOT / "assets" / "pilgrim"


def is_backdrop(rgb: np.ndarray) -> np.ndarray:
    rgb16 = rgb.astype(np.int16)
    mx = rgb16.max(axis=-1)
    mn = rgb16.min(axis=-1)
    near_white = (mx >= 228) & ((mx - mn) <= 18)
    light_gray = (mx >= 168) & (mn >= 150) & ((mx - mn) <= 16)
    return near_white | light_gray


def flood_backdrop(rgb: np.ndarray) -> np.ndarray:
    candidate = is_backdrop(rgb)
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


def convert_transform(src: Path, dst: Path) -> None:
    rgb = np.asarray(Image.open(src).convert("RGB"))
    bg = flood_backdrop(rgb)
    rgba = np.zeros((*rgb.shape[:2], 4), dtype=np.uint8)
    rgba[..., :3] = rgb
    rgba[..., 3] = np.where(bg, 0, 255)

    ys, xs = np.where(rgba[..., 3] > 0)
    if len(xs) == 0:
        raise ValueError(f"No sprite content in {src}")
    crop = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ch, cw = crop.shape[:2]
    scale = min(60 / cw, 56 / ch)
    tw = max(1, round(cw * scale))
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
    Image.fromarray(canvas, mode="RGBA").save(dst)
    print(f"{src.name} -> {dst.name} ({tw}x{th})")


def main() -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    frames = slice_strip(GEN / "pilgrim-transform-strip.jpg", count=4)
    names = []
    for i, frame in enumerate(frames):
        tmp = TMP / f"transform-{i}-src.png"
        dst = PILGRIM / f"transform-{i}.png"
        frame.save(tmp)
        convert_transform(tmp, dst)
        names.append(dst.name)
    pack_sheet(PILGRIM, names, "pilgrim-transform-sheet.png", 4, 1)
    print("done")


if __name__ == "__main__":
    main()
