"""Convert generated werewolf art into a clean 64x64 pixel sprite."""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


PALETTE = np.array(
    [
        (0, 0, 0),
        (28, 14, 8),
        (62, 30, 14),
        (92, 44, 18),
        (122, 60, 24),
        (148, 78, 32),
        (176, 112, 68),
        (198, 142, 98),
        (220, 176, 132),
        (48, 48, 48),
        (220, 220, 220),
        (255, 255, 255),
        (120, 24, 24),
        (168, 40, 40),
    ],
    dtype=np.int16,
)


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.int16)


def is_background(rgb: np.ndarray, thresh: int = 242) -> np.ndarray:
    return np.all(rgb >= thresh, axis=-1)


def content_bbox(rgb: np.ndarray) -> tuple[int, int, int, int]:
    mask = ~is_background(rgb)
    ys, xs = np.where(mask)
    if len(xs) == 0:
        raise ValueError("No sprite content found")
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def edge_alignment_score(rgb: np.ndarray, block: int, ox: int, oy: int) -> float:
    """Prefer grids whose lines sit on color changes, and whose cells are flat."""
    gray = rgb.astype(np.float32).mean(axis=2)
    h, w = gray.shape
    dx = np.abs(np.diff(gray, axis=1))
    dy = np.abs(np.diff(gray, axis=0))

    v_lines = np.arange(ox, w - 1, block)
    h_lines = np.arange(oy, h - 1, block)
    if len(v_lines) == 0 or len(h_lines) == 0:
        return -1e9

    v_energy = float(dx[:, np.clip(v_lines, 0, dx.shape[1] - 1)].mean())
    h_energy = float(dy[np.clip(h_lines, 0, dy.shape[0] - 1), :].mean())

    # Interior samples should be stable inside each cell.
    ys = np.arange(oy + block // 2, h - 1, block)
    xs = np.arange(ox + block // 2, w - 1, block)
    if len(ys) == 0 or len(xs) == 0:
        return -1e9
    c = gray[ys[:, None], xs[None, :]]
    n = gray[np.clip(ys[:, None] + 1, 0, h - 1), xs[None, :]]
    interior = float(np.abs(c - n).mean())
    return (v_energy + h_energy) - 2.5 * interior


def detect_grid(rgb: np.ndarray) -> tuple[int, int, int]:
    best = (-1e9, 8, 0, 0)
    for block in range(6, 17):
        for ox in range(block):
            for oy in range(block):
                score = edge_alignment_score(rgb, block, ox, oy)
                # Slightly prefer larger pixels when scores are close.
                score += block * 0.15
                if score > best[0]:
                    best = (score, block, ox, oy)
    return best[1], best[2], best[3]


def recover_pixels(rgb: np.ndarray, block: int, ox: int, oy: int) -> np.ndarray:
    h, w, _ = rgb.shape
    cols = max(1, (w - ox) // block)
    rows = max(1, (h - oy) // block)
    out = np.zeros((rows, cols, 3), dtype=np.int16)
    for y in range(rows):
        y0 = oy + y * block
        y1 = min(h, y0 + block)
        for x in range(cols):
            x0 = ox + x * block
            x1 = min(w, x0 + block)
            patch = rgb[y0:y1, x0:x1].reshape(-1, 3)
            out[y, x] = np.median(patch, axis=0)
    return out


def quantize(rgb: np.ndarray, bg_mask: np.ndarray) -> np.ndarray:
    flat = rgb.reshape(-1, 3).astype(np.int16)
    dist = ((flat[:, None, :] - PALETTE[None, :, :]) ** 2).sum(axis=2)
    idx = dist.argmin(axis=1)
    quant = PALETTE[idx].reshape(rgb.shape).astype(np.uint8)
    rgba = np.zeros((*rgb.shape[:2], 4), dtype=np.uint8)
    rgba[..., :3] = quant
    rgba[..., 3] = np.where(bg_mask, 0, 255)
    return rgba


def fit_to_canvas(rgba: np.ndarray, canvas_size: int = 64, target_h: int = 56) -> Image.Image:
    alpha = rgba[..., 3] > 0
    ys, xs = np.where(alpha)
    if len(xs) == 0:
        raise ValueError("Recovered sprite is empty")
    cropped = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ch, cw = cropped.shape[:2]
    scale = target_h / ch
    tw = max(1, round(cw * scale))
    th = target_h
    if tw > canvas_size - 4:
        scale = (canvas_size - 4) / cw
        tw = canvas_size - 4
        th = max(1, round(ch * scale))
    sprite = Image.fromarray(cropped, mode="RGBA").resize((tw, th), Image.Resampling.NEAREST)
    canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    ox = (canvas_size - tw) // 2
    oy = canvas_size - th - 2
    canvas.paste(sprite, (ox, oy), sprite)
    return canvas


def convert(src: Path, dst: Path, preview: Path | None = None) -> None:
    rgb = load_rgb(src)
    block, ox, oy = detect_grid(rgb)
    recovered = recover_pixels(rgb, block, ox, oy)
    bg = is_background(recovered, thresh=235)
    rgba = quantize(recovered, bg)
    canvas = fit_to_canvas(rgba)
    dst.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst)
    if preview is not None:
        canvas.resize((512, 512), Image.Resampling.NEAREST).save(preview)
    print(f"grid block={block} offset=({ox},{oy}) -> {dst}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("src")
    parser.add_argument("dst")
    parser.add_argument("--preview")
    args = parser.parse_args()
    convert(Path(args.src), Path(args.dst), Path(args.preview) if args.preview else None)


if __name__ == "__main__":
    main()
