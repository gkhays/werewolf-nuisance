"""Build distinct hunter sprites from the pilgrim frames."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DIRECTIONS = ("down", "up", "left", "right")
SETS = (
    (ROOT / "assets" / "pilgrim", ROOT / "assets" / "hunter", "hunter"),
    (ROOT / "assets" / "pilgrim-female", ROOT / "assets" / "hunter-female", "hunter-female"),
)


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA")).copy()


def save_rgba(path: Path, pixels: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(pixels, mode="RGBA").save(path)


def recolor_hunter(pixels: np.ndarray, female: bool) -> np.ndarray:
    out = pixels.copy()
    rgb = out[..., :3].astype(np.int16)
    alpha = out[..., 3]
    luma = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    skin = (
        (alpha > 0)
        & (rgb[..., 0] > 140)
        & (rgb[..., 1] > 90)
        & (rgb[..., 2] > 70)
        & (rgb[..., 0] > rgb[..., 2])
        & (luma < 230)
    )
    cloth = (alpha > 0) & (luma > 28) & ~skin
    leather = np.array([46, 62, 38] if not female else [58, 42, 48], dtype=np.int16)
    shade = np.clip(luma / 180.0, 0.35, 1.15)
    for channel in range(3):
        painted = np.clip(leather[channel] * shade, 0, 255)
        rgb[..., channel] = np.where(cloth, painted, rgb[..., channel])
    out[..., :3] = rgb.astype(np.uint8)
    return out


def add_hat(pixels: np.ndarray, female: bool) -> np.ndarray:
    out = pixels.copy()
    alpha = out[..., 3]
    ys, xs = np.where(alpha > 0)
    if len(xs) == 0:
        return out
    top = int(ys.min())
    cx = int(np.median(xs))
    brim_y = min(62, top + 3)
    brim = (92, 28, 24, 255) if not female else (72, 36, 58, 255)
    crown = (48, 22, 20, 255) if not female else (40, 24, 36, 255)
    for x in range(max(0, cx - 11), min(64, cx + 12)):
        if 0 <= brim_y < 64:
            out[brim_y, x] = brim
        if 0 <= brim_y + 1 < 64:
            out[brim_y + 1, x] = brim
    for y in range(max(0, brim_y - 5), brim_y):
        for x in range(max(0, cx - 6), min(64, cx + 7)):
            out[y, x] = crown
    return out


def flash_hurt(pixels: np.ndarray) -> np.ndarray:
    out = pixels.copy()
    mask = out[..., 3] > 0
    out[..., 0] = np.where(mask, np.clip(out[..., 0].astype(np.int16) + 70, 0, 255), out[..., 0])
    out[..., 1] = np.where(mask, (out[..., 1] * 0.55).astype(np.uint8), out[..., 1])
    out[..., 2] = np.where(mask, (out[..., 2] * 0.55).astype(np.uint8), out[..., 2])
    return out


def pack_sheet(folder: Path, prefix: str) -> None:
    order = (
        [("idle", i) for i in range(2)]
        + [("walk", i) for i in range(4)]
        + [("attack", i) for i in range(4)]
        + [("shoot", i) for i in range(4)]
    )
    sheet = Image.new("RGBA", (14 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (14 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.open(folder / f"{anim}-{direction}-{index}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(folder / f"{prefix}-sheet.png")
    preview.save(folder / f"{prefix}-sheet-preview.png")

    death = Image.new("RGBA", (4 * 64, 4 * 64), (0, 0, 0, 0))
    death_preview = Image.new("RGBA", (4 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col in range(4):
            tile = Image.open(folder / f"death-{direction}-{col}.png").convert("RGBA")
            death.paste(tile, (col * 64, row * 64), tile)
            death_preview.paste(
                tile.resize((192, 192), Image.Resampling.NEAREST),
                (col * 192, row * 192),
            )
    death.save(folder / f"{prefix}-death-sheet.png")
    death_preview.save(folder / f"{prefix}-death-sheet-preview.png")


def build_set(src: Path, dst: Path, prefix: str) -> None:
    female = "female" in prefix
    dst.mkdir(parents=True, exist_ok=True)
    for direction in DIRECTIONS:
        for index in range(2):
            idle = add_hat(recolor_hunter(load_rgba(src / f"idle-{direction}-{index}.png"), female), female)
            save_rgba(dst / f"idle-{direction}-{index}.png", idle)
            save_rgba(dst / f"hurt-{direction}-{index}.png", flash_hurt(idle))
        for index in range(4):
            walk = add_hat(recolor_hunter(load_rgba(src / f"walk-{direction}-{index}.png"), female), female)
            shoot = add_hat(recolor_hunter(load_rgba(src / f"shoot-{direction}-{index}.png"), female), female)
            save_rgba(dst / f"walk-{direction}-{index}.png", walk)
            save_rgba(dst / f"shoot-{direction}-{index}.png", shoot)
            save_rgba(dst / f"attack-{direction}-{index}.png", shoot)
        for index in range(4):
            death_src = src / f"death-{index}.png"
            death = recolor_hunter(load_rgba(death_src), female)
            save_rgba(dst / f"death-{direction}-{index}.png", death)
    idle = Image.open(dst / "idle-down-0.png").convert("RGBA")
    idle.resize((512, 512), Image.Resampling.NEAREST).save(dst / "idle-down-0-preview.png")
    pack_sheet(dst, prefix)
    print(f"hunter set ready {dst}")


def main() -> None:
    for src, dst, prefix in SETS:
        build_set(src, dst, prefix)


if __name__ == "__main__":
    main()
