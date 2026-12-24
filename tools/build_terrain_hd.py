"""Build a higher-resolution terrain from the 250x200 source map."""

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "terrain.png"
DST = ROOT / "assets" / "terrain-hd.png"
PREVIEW = ROOT / "assets" / "terrain-hd-preview.png"

OUT_W = 2560
OUT_H = 2048
SCALE = OUT_W / 250


def grass_mask(rgb: np.ndarray) -> np.ndarray:
    r = rgb[:, :, 0].astype(np.int16)
    g = rgb[:, :, 1].astype(np.int16)
    b = rgb[:, :, 2].astype(np.int16)
    return (g > r + 8) & (g > b + 8)


def value_noise(h: int, w: int, cell: int, rng: np.random.Generator) -> np.ndarray:
    gh = h // cell + 3
    gw = w // cell + 3
    grid = rng.random((gh, gw), dtype=np.float32)
    ys = np.linspace(0, gh - 2, h, dtype=np.float32)
    xs = np.linspace(0, gw - 2, w, dtype=np.float32)
    y0 = np.floor(ys).astype(np.int32)
    x0 = np.floor(xs).astype(np.int32)
    fy = (ys - y0)[:, None]
    fx = (xs - x0)[None, :]
    fy = fy * fy * (3 - 2 * fy)
    fx = fx * fx * (3 - 2 * fx)
    n00 = grid[y0[:, None], x0[None, :]]
    n10 = grid[y0[:, None], x0[None, :] + 1]
    n01 = grid[y0[:, None] + 1, x0[None, :]]
    n11 = grid[y0[:, None] + 1, x0[None, :] + 1]
    return (n00 * (1 - fx) + n10 * fx) * (1 - fy) + (n01 * (1 - fx) + n11 * fx) * fy


def cobble_texture(h: int, w: int, rng: np.random.Generator) -> np.ndarray:
    cell = 18
    jitter = 7
    cols = w // cell + 4
    rows = h // cell + 4
    centers_x = np.zeros((rows, cols), dtype=np.float32)
    centers_y = np.zeros((rows, cols), dtype=np.float32)
    tones = np.zeros((rows, cols), dtype=np.float32)
    for row in range(rows):
        for col in range(cols):
            centers_x[row, col] = col * cell + cell * 0.5 + rng.uniform(-jitter, jitter)
            centers_y[row, col] = row * cell + cell * 0.5 + rng.uniform(-jitter, jitter)
            tones[row, col] = rng.uniform(0.78, 1.12)

    yy, xx = np.mgrid[0:h, 0:w]
    cell_x = np.clip((xx / cell).astype(np.int32), 0, cols - 1)
    cell_y = np.clip((yy / cell).astype(np.int32), 0, rows - 1)
    best = np.full((h, w), 1e9, dtype=np.float32)
    second = np.full((h, w), 1e9, dtype=np.float32)
    shade = np.ones((h, w), dtype=np.float32)

    for oy in range(-1, 2):
        for ox in range(-1, 2):
            ny = np.clip(cell_y + oy, 0, rows - 1)
            nx = np.clip(cell_x + ox, 0, cols - 1)
            dist = (xx - centers_x[ny, nx]) ** 2 + (yy - centers_y[ny, nx]) ** 2
            closer = dist < best
            second = np.where(closer, best, np.minimum(second, dist))
            shade = np.where(closer, tones[ny, nx], shade)
            best = np.where(closer, dist, best)

    edge = np.sqrt(second) - np.sqrt(best)
    mortar = np.clip(1.0 - edge / 2.4, 0.0, 1.0)
    grain = value_noise(h, w, 3, rng)
    highlight = np.clip(1.15 - np.sqrt(best) / 16.0, 0.82, 1.12)

    base = np.array([148, 152, 150], dtype=np.float32)
    mortar_color = np.array([78, 80, 76], dtype=np.float32)
    rgb = base * (shade * highlight)[:, :, None]
    rgb *= 0.92 + 0.16 * grain[:, :, None]
    rgb = rgb * (1.0 - 0.72 * mortar[:, :, None]) + mortar_color * (0.72 * mortar[:, :, None])
    return np.clip(rgb, 0, 255)


def grass_texture(h: int, w: int, rng: np.random.Generator) -> np.ndarray:
    n1 = value_noise(h, w, 10, rng)
    n2 = value_noise(h, w, 4, rng)
    n3 = value_noise(h, w, 2, rng)
    mix = 0.55 * n1 + 0.30 * n2 + 0.15 * n3
    dark = np.array([92, 112, 28], dtype=np.float32)
    light = np.array([138, 154, 42], dtype=np.float32)
    rgb = dark + (light - dark) * mix[:, :, None]
    blades = (n3 > 0.62).astype(np.float32) * 10
    rgb[:, :, 1] += blades
    return np.clip(rgb, 0, 255)


def smooth_mask(mask: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    img = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    img = img.resize(size, Image.Resampling.LANCZOS)
    img = img.filter(ImageFilter.GaussianBlur(radius=1.1))
    return np.array(img).astype(np.float32) / 255.0


def main() -> None:
    src = np.array(Image.open(SRC).convert("RGB"))
    mask = grass_mask(src)
    rng = np.random.default_rng(17)

    grass = grass_texture(OUT_H, OUT_W, rng)
    stone = cobble_texture(OUT_H, OUT_W, rng)
    alpha = smooth_mask(mask, (OUT_W, OUT_H))[:, :, None]
    composed = grass * alpha + stone * (1.0 - alpha)

    guide = np.array(
        Image.fromarray(src).resize((OUT_W, OUT_H), Image.Resampling.LANCZOS)
    ).astype(np.float32)
    composed = composed * 0.82 + guide * 0.18

    out = Image.fromarray(np.clip(composed, 0, 255).astype(np.uint8), mode="RGB")
    out = out.filter(ImageFilter.UnsharpMask(radius=1.2, percent=80, threshold=2))
    out.save(DST)
    out.resize((640, 512), Image.Resampling.LANCZOS).save(PREVIEW)
    print(f"wrote {DST} {out.size}")


if __name__ == "__main__":
    main()
