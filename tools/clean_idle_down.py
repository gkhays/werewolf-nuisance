"""Clean speckles and restore eyes on the down-facing idle sprite."""

from pathlib import Path

import numpy as np
from PIL import Image

SPRITE = Path(__file__).resolve().parents[1] / "assets" / "werewolf" / "idle-down-0.png"
PREVIEW = SPRITE.with_name("idle-down-0-preview.png")

K = (16, 10, 8, 255)
B = (122, 62, 26, 255)
W = (245, 245, 245, 255)


def is_gray(pixel: np.ndarray) -> bool:
    r, g, b, a = [int(v) for v in pixel]
    return a > 0 and abs(r - g) < 14 and abs(g - b) < 14 and r > 80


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
    img = np.asarray(Image.open(SPRITE).convert("RGBA")).copy()

    # Remove leftover gray background crumbs.
    for y in range(64):
        for x in range(64):
            if is_gray(img[y, x]):
                img[y, x] = (0, 0, 0, 0)

    mask = img[..., 3] > 0
    for y in range(64):
        for x in range(64):
            if mask[y, x] and neighbor_count(mask, y, x) <= 1:
                img[y, x] = (0, 0, 0, 0)

    # Restore readable white eyes with black pupils.
    for y, x in ((17, 27), (17, 28), (18, 27), (18, 28)):
        img[y, x] = W
    img[18, 28] = K
    for y, x in ((17, 35), (17, 36), (18, 35), (18, 36)):
        img[y, x] = W
    img[18, 35] = K

    # Dark nose so the snout reads at 64x64.
    for y, x in ((22, 31), (22, 32), (22, 33), (23, 31), (23, 32), (23, 33)):
        if img[y, x, 3]:
            img[y, x] = K

    out = Image.fromarray(img, mode="RGBA")
    out.save(SPRITE)
    out.resize((512, 512), Image.Resampling.NEAREST).save(PREVIEW)
    print("cleaned", SPRITE)


if __name__ == "__main__":
    main()
