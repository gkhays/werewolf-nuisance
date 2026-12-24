"""Fix breath frames and remove detached leftovers from the werewolf set."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "assets" / "werewolf"
DIRECTIONS = ("down", "up", "left", "right")


def components(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    visited = np.zeros_like(mask)
    comps: list[list[tuple[int, int]]] = []
    h, w = mask.shape
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not visited[y, x]:
                stack = [(y, x)]
                visited[y, x] = True
                pts: list[tuple[int, int]] = []
                while stack:
                    cy, cx = stack.pop()
                    pts.append((cy, cx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                                visited[ny, nx] = True
                                stack.append((ny, nx))
                comps.append(pts)
    return comps


def drop_small_islands(img: np.ndarray, min_size: int = 20) -> np.ndarray:
    mask = img[..., 3] > 0
    comps = components(mask)
    if not comps:
        return img
    keep = max(comps, key=len)
    out = np.zeros_like(img)
    for y, x in keep:
        out[y, x] = img[y, x]
    # Also keep any other reasonably large part, just in case.
    for comp in comps:
        if comp is keep:
            continue
        if len(comp) >= min_size and len(comp) > len(keep) * 0.35:
            for y, x in comp:
                out[y, x] = img[y, x]
    return out


def breath(src: np.ndarray) -> np.ndarray:
    """Lift the upper body one pixel and keep the legs connected."""
    out = src.copy()
    waist = 48
    out[0 : waist - 1] = src[1:waist]
    out[waist - 1] = src[waist]
    # If the lifted torso left a hole, fill from the planted waist row.
    for x in range(64):
        if out[waist - 1, x, 3] == 0 and src[waist, x, 3] > 0:
            out[waist - 1, x] = src[waist, x]
    return out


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


def main() -> None:
    for direction in DIRECTIONS:
        base = np.asarray(Image.open(OUT / f"idle-{direction}-0.png").convert("RGBA"))
        Image.fromarray(breath(base), mode="RGBA").save(OUT / f"idle-{direction}-1.png")

    for path in sorted(OUT.glob("*.png")):
        if path.name.endswith("-preview.png") or path.name == "werewolf-sheet.png":
            continue
        if path.name == "idle-down-0.png":
            continue
        img = np.asarray(Image.open(path).convert("RGBA"))
        cleaned = drop_small_islands(img)
        Image.fromarray(cleaned, mode="RGBA").save(path)

    pack_sheet()
    print("fixed sprite set")


if __name__ == "__main__":
    main()
