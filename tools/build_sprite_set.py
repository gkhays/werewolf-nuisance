"""Build the werewolf idle/walk/attack set from the approved directional idles."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "werewolf"
DIRECTIONS = ("down", "up", "left", "right")
ANIMS = {
    "idle": 2,
    "walk": 4,
    "attack": 4,
}


def load_rgba(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert("RGBA")).copy()


def save_rgba(img: np.ndarray, path: Path) -> None:
    Image.fromarray(img, mode="RGBA").save(path)


def blank() -> np.ndarray:
    return np.zeros((64, 64, 4), dtype=np.uint8)


def blit(dst: np.ndarray, src: np.ndarray, dx: int = 0, dy: int = 0, mask: np.ndarray | None = None) -> None:
    opaque = src[..., 3] > 0
    if mask is not None:
        opaque = opaque & mask
    ys, xs = np.where(opaque)
    for y, x in zip(ys, xs):
        ny, nx = y + dy, x + dx
        if 0 <= ny < 64 and 0 <= nx < 64:
            dst[ny, nx] = src[y, x]


def region_mask(img: np.ndarray, x0: int, y0: int, x1: int, y1: int) -> np.ndarray:
    mask = np.zeros((64, 64), dtype=bool)
    mask[y0:y1, x0:x1] = img[y0:y1, x0:x1, 3] > 0
    return mask


def compose(base: np.ndarray, layers: list[tuple[np.ndarray, int, int]]) -> np.ndarray:
    out = blank()
    blit(out, base)
    # Later layers overwrite; callers pass moved parts after clearing originals.
    return out


def extract_and_clear(img: np.ndarray, mask: np.ndarray) -> np.ndarray:
    part = blank()
    part[mask] = img[mask]
    img[mask] = (0, 0, 0, 0)
    return part


def breath(base: np.ndarray) -> np.ndarray:
    """Idle frame 1: lift the body one pixel, keep the feet planted."""
    img = base.copy()
    feet = region_mask(img, 0, 54, 64, 64)
    body = (img[..., 3] > 0) & ~feet
    part = extract_and_clear(img, body)
    blit(img, part, dy=-1)
    # Restore feet on top so the baseline stays put.
    blit(img, base, mask=feet)
    return img


def walk_frame(base: np.ndarray, direction: str, frame: int) -> np.ndarray:
    img = base.copy()
    # Passing frames bob the body up.
    if frame in (1, 3):
        img = breath(img)

    if direction in ("down", "up"):
        left_leg = region_mask(base, 0, 46, 32, 64)
        right_leg = region_mask(base, 32, 46, 64, 64)
        left_arm = region_mask(base, 0, 22, 22, 48)
        right_arm = region_mask(base, 42, 22, 64, 48)
        if frame == 0:
            moves = ((left_leg, 0, 1), (right_leg, 0, -1), (left_arm, 0, -1), (right_arm, 0, 1))
        elif frame == 2:
            moves = ((left_leg, 0, -1), (right_leg, 0, 1), (left_arm, 0, 1), (right_arm, 0, -1))
        else:
            moves = ((left_leg, -1 if frame == 1 else 1, 0), (right_leg, 1 if frame == 1 else -1, 0))
    elif direction == "right":
        front_leg = region_mask(base, 24, 48, 64, 64)
        back_leg = region_mask(base, 0, 48, 32, 64)
        arm = region_mask(base, 20, 24, 48, 50)
        if frame == 0:
            moves = ((front_leg, 2, 0), (back_leg, -1, 0), (arm, -1, 0))
        elif frame == 2:
            moves = ((front_leg, -1, 0), (back_leg, 2, 0), (arm, 1, 0))
        else:
            moves = ((front_leg, 1, 0), (back_leg, 0, 0), (arm, 0, 0))
    else:  # left
        front_leg = region_mask(base, 0, 48, 40, 64)
        back_leg = region_mask(base, 32, 48, 64, 64)
        arm = region_mask(base, 16, 24, 44, 50)
        if frame == 0:
            moves = ((front_leg, -2, 0), (back_leg, 1, 0), (arm, 1, 0))
        elif frame == 2:
            moves = ((front_leg, 1, 0), (back_leg, -2, 0), (arm, -1, 0))
        else:
            moves = ((front_leg, -1, 0), (back_leg, 0, 0), (arm, 0, 0))

    work = base.copy()
    parts = []
    for mask, dx, dy in moves:
        parts.append((extract_and_clear(work, mask), dx, dy))
    # Keep unmoved body, then overlay moved parts.
    out = work
    if frame in (1, 3):
        # Re-apply bob to the remaining body after limb extraction from the original.
        bobbed = breath(base)
        out = bobbed
        # Clear the same limb regions on the bobbed sprite, then place moved limbs.
        for mask, dx, dy in moves:
            bob_mask = mask.copy()
            # Breath lifted the body; feet stayed. Approximate by using original mask.
            out[bob_mask] = (0, 0, 0, 0)
        for (part, dx, dy), (mask, _, _) in zip(parts, moves):
            blit(out, part, dx=dx, dy=dy)
        return out

    for part, dx, dy in parts:
        blit(out, part, dx=dx, dy=dy)
    return out


def attack_frame(base: np.ndarray, direction: str, frame: int) -> np.ndarray:
    img = base.copy()
    if direction == "down":
        arm = region_mask(base, 40, 22, 64, 50)
        offsets = ((-1, -2), (3, 2), (4, 3), (1, 1))
    elif direction == "up":
        arm = region_mask(base, 40, 22, 64, 50)
        offsets = ((-1, -2), (3, -2), (4, -1), (1, 0))
    elif direction == "right":
        arm = region_mask(base, 24, 24, 56, 50)
        offsets = ((-2, -1), (3, 1), (4, 2), (1, 0))
    else:
        arm = region_mask(base, 8, 24, 40, 50)
        offsets = ((2, -1), (-3, 1), (-4, 2), (-1, 0))

    dx, dy = offsets[frame]
    part = extract_and_clear(img, arm)
    blit(img, part, dx=dx, dy=dy)

    # Small body lean into the strike.
    if frame in (1, 2):
        lean = 1 if direction == "right" else -1 if direction == "left" else 0
        lean_y = 1 if direction == "down" else -1 if direction == "up" else 0
        body = img[..., 3] > 0
        moved = blank()
        blit(moved, img, dx=lean, dy=lean_y, mask=body)
        img = moved
    return img


def pack_sheet(frames: dict[tuple[str, str, int], np.ndarray]) -> Image.Image:
    cols = 10
    rows = 4
    sheet = Image.new("RGBA", (cols * 64, rows * 64), (0, 0, 0, 0))
    order = [("idle", i) for i in range(2)] + [("walk", i) for i in range(4)] + [("attack", i) for i in range(4)]
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.fromarray(frames[(direction, anim, index)], mode="RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
    return sheet


def contact_sheet(frames: dict[tuple[str, str, int], np.ndarray], scale: int = 3) -> Image.Image:
    cols = 10
    rows = 4
    sheet = Image.new("RGBA", (cols * 64 * scale, rows * 64 * scale), (20, 16, 14, 255))
    order = [("idle", i) for i in range(2)] + [("walk", i) for i in range(4)] + [("attack", i) for i in range(4)]
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.fromarray(frames[(direction, anim, index)], mode="RGBA")
            tile = tile.resize((64 * scale, 64 * scale), Image.Resampling.NEAREST)
            sheet.paste(tile, (col * 64 * scale, row * 64 * scale), tile)
    return sheet


def main() -> None:
    bases = {direction: load_rgba(OUT / f"idle-{direction}-0.png") for direction in DIRECTIONS}
    frames: dict[tuple[str, str, int], np.ndarray] = {}

    for direction in DIRECTIONS:
        base = bases[direction]
        frames[(direction, "idle", 0)] = base
        frames[(direction, "idle", 1)] = breath(base)
        for i in range(4):
            frames[(direction, "walk", i)] = walk_frame(base, direction, i)
            frames[(direction, "attack", i)] = attack_frame(base, direction, i)

    for direction in DIRECTIONS:
        for anim, count in ANIMS.items():
            for i in range(count):
                save_rgba(frames[(direction, anim, i)], OUT / f"{anim}-{direction}-{i}.png")

    sheet = pack_sheet(frames)
    sheet.save(OUT / "werewolf-sheet.png")
    contact_sheet(frames).save(OUT / "werewolf-sheet-preview.png")
    print(f"wrote {len(frames)} frames and sprite sheet")


if __name__ == "__main__":
    main()
