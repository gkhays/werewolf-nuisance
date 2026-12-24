"""Build the 64x64 down-facing idle werewolf from the generated source art."""

from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets\werewolf-idle-down-0-src.jpg"
)
OUT_DIR = Path(__file__).resolve().parents[1] / "assets" / "werewolf"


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
    # White / light gray JPEG background.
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


def main() -> None:
    rgb = np.asarray(Image.open(SRC).convert("RGB"))
    rec = recover_pixels(rgb, block=8)
    bg = is_background(rec)
    rgba = np.zeros((*rec.shape[:2], 4), dtype=np.uint8)
    rgba[..., :3] = rec
    rgba[..., 3] = np.where(bg, 0, 255)

    ys, xs = np.where(rgba[..., 3] > 0)
    crop = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    small = feature_downscale(crop, 40, 56)

    canvas = np.zeros((64, 64, 4), dtype=np.uint8)
    ox, oy = (64 - 40) // 2, 64 - 56 - 2
    canvas[oy : oy + 56, ox : ox + 40] = small

    mask = canvas[..., 3] > 0
    for y in range(64):
        for x in range(64):
            if mask[y, x] and neighbor_count(mask, y, x) <= 1:
                canvas[y, x] = (0, 0, 0, 0)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sprite = Image.fromarray(canvas, mode="RGBA")
    sprite.save(OUT_DIR / "idle-down-0.png")
    sprite.resize((512, 512), Image.Resampling.NEAREST).save(OUT_DIR / "idle-down-0-preview.png")
    print("opaque", int((canvas[..., 3] > 0).sum()))
    print("wrote", OUT_DIR / "idle-down-0.png")


if __name__ == "__main__":
    main()
