"""Convert generated werewolf art into a cleaned 64x64 game sprite."""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


def recover_pixels(rgb: np.ndarray, block: int = 8) -> np.ndarray:
    h, w, _ = rgb.shape
    rows, cols = h // block, w // block
    rec = np.zeros((rows, cols, 3), dtype=np.uint8)
    for y in range(rows):
        for x in range(cols):
            patch = rgb[y * block : (y + 1) * block, x * block : (x + 1) * block]
            rec[y, x] = np.median(patch.reshape(-1, 3), axis=0)
    return rec


def is_background(rgb: np.ndarray) -> np.ndarray:
    rgb16 = rgb.astype(np.int16)
    mx = rgb16.max(axis=-1)
    mn = rgb16.min(axis=-1)
    return (mx >= 200) & ((mx - mn) <= 18)


def feature_downscale(img: np.ndarray, tw: int, th: int) -> np.ndarray:
    sh, sw = img.shape[:2]
    out = np.zeros((th, tw, 4), dtype=np.uint8)
    for y in range(th):
        y0 = int(y * sh / th)
        y1 = max(y0 + 1, int((y + 1) * sh / th))
        for x in range(tw):
            x0 = int(x * sw / tw)
            x1 = max(x0 + 1, int((x + 1) * sw / tw))
            patch = img[y0:y1, x0:x1].reshape(-1, 4)
            opaque = patch[patch[:, 3] > 0]
            if len(opaque) == 0:
                continue
            lum = opaque[:, :3].astype(np.int16).sum(axis=1)
            if np.any(lum < 90) and (lum < 90).mean() > 0.2:
                dark = opaque[lum < 90]
                chosen = dark[np.argmin(dark[:, :3].sum(axis=1))]
            elif np.any(lum > 620) and (lum > 620).mean() > 0.1:
                chosen = opaque[np.argmax(lum)]
            else:
                chosen = np.median(opaque, axis=0).astype(np.uint8)
                chosen[3] = 255
            out[y, x] = chosen
    return out


def neighbor_count(mask: np.ndarray, y: int, x: int) -> int:
    h, w = mask.shape
    count = 0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy == 0 and dx == 0:
                continue
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and mask[yy, xx]:
                count += 1
    return count


def is_gray(pixel: np.ndarray) -> bool:
    r, g, b, a = [int(v) for v in pixel]
    return a > 0 and abs(r - g) < 14 and abs(g - b) < 14 and r > 80


def convert(src: Path, dst: Path, preview: Path | None = None) -> None:
    rgb = np.asarray(Image.open(src).convert("RGB"))
    rec = recover_pixels(rgb, block=8)
    bg = is_background(rec)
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

    small = feature_downscale(crop, tw, th)
    canvas = np.zeros((64, 64, 4), dtype=np.uint8)
    ox = (64 - tw) // 2
    oy = 64 - th - 2
    canvas[oy : oy + th, ox : ox + tw] = small

    for y in range(64):
        for x in range(64):
            if is_gray(canvas[y, x]):
                canvas[y, x] = (0, 0, 0, 0)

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
