"""Derive female pilgrim art from male sources (coif, skirt, apron cues)."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

COIF = np.array([245, 242, 235], dtype=np.uint8)
APRON = np.array([252, 250, 246], dtype=np.uint8)
SKIRT = np.array([58, 48, 42], dtype=np.uint8)
BODICE = np.array([42, 34, 30], dtype=np.uint8)


def _luma(px: np.ndarray) -> float:
    return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]


def _sprite_bbox(alpha: np.ndarray) -> tuple[int, int, int, int] | None:
    ys, xs = np.where(alpha > 32)
    if len(xs) == 0:
        return None
    return int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())


def feminize_rgb(rgb: np.ndarray) -> np.ndarray:
    """Paint bonnet, bodice, skirt flare, and apron on a white-background RGB source."""
    h, w = rgb.shape[:2]
    out = rgb.copy()

    flat = out.reshape(-1, 3)
    bg = np.array([255, 255, 255], dtype=np.uint8)
    on_sprite = np.any(np.abs(flat.astype(np.int16) - bg) > 18, axis=1).reshape(h, w)
    bbox = _sprite_bbox(on_sprite.astype(np.uint8) * 255)
    if bbox is None:
        return out

    y0, y1, x0, x1 = bbox
    sh = y1 - y0 + 1
    sw = x1 - x0 + 1
    cx = (x0 + x1) // 2

    head_end = y0 + max(2, int(sh * 0.22))
    waist = y0 + int(sh * 0.48)
    hem = y0 + int(sh * 0.88)

    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if not on_sprite[y, x]:
                continue
            px = out[y, x]
            lum = _luma(px)

            if y <= head_end:
                if lum < 120 or (lum < 180 and abs(int(px[0]) - int(px[1])) < 25):
                    blend = COIF if y <= y0 + int(sh * 0.12) else (COIF * 0.65 + px * 0.35).astype(np.uint8)
                    out[y, x] = blend
            elif y < waist:
                if lum < 100:
                    out[y, x] = BODICE
            elif y >= waist:
                rel = (y - waist) / max(1, hem - waist)
                flare = int(rel * max(2, sw // 14))
                if x < x0 + flare or x > x1 - flare:
                    if lum > 140:
                        out[y, x] = APRON
                    else:
                        out[y, x] = SKIRT
                if abs(x - cx) <= max(1, sw // 16) and y < hem and lum > 130:
                    out[y, x] = APRON

    # Slight horizontal widen at hem for skirt silhouette.
    row_copy = out.copy()
    for y in range(waist, y1 + 1):
        rel = (y - waist) / max(1, y1 - waist)
        spread = int(1 + rel * max(1, sw // 20))
        for x in range(x0, x1 + 1):
            if not on_sprite[y, x]:
                continue
            for dx in (-spread, spread):
                nx = x + dx
                if x0 <= nx <= x1 and not on_sprite[y, nx] and row_copy[y, x, 0] < 250:
                    on_sprite[y, nx] = True
                    out[y, nx] = row_copy[y, x]

    return out


def feminize_file(src: Path, dst: Path) -> None:
    img = Image.open(src).convert("RGB")
    out = feminize_rgb(np.asarray(img))
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, mode="RGB").save(dst, quality=95)
    print(f"feminized {src.name} -> {dst.name}")