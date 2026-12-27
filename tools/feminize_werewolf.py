"""Derive a female werewolf set from the male 64x64 frames.

Keeps the male animation poses, palette, and outline weight. Adds a longer
mane, slightly narrower shoulders, and a modest hip flare so the creature
reads as female at game scale.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "werewolf"
OUT = ROOT / "assets" / "werewolf-female"
DIRECTIONS = ("down", "up", "left", "right")
FRAME_NAMES = [
    f"{anim}-{direction}-{i}.png"
    for direction in DIRECTIONS
    for anim, count in (("idle", 2), ("walk", 4), ("attack", 4), ("death", 4))
    for i in range(count)
]

OUTLINE = np.array([2, 1, 0, 255], dtype=np.uint8)
HAIR_DARK = np.array([72, 32, 8, 255], dtype=np.uint8)
HAIR_MID = np.array([112, 52, 12, 255], dtype=np.uint8)
HAIR_LIGHT = np.array([148, 78, 28, 255], dtype=np.uint8)
FUR = np.array([98, 46, 9, 255], dtype=np.uint8)


def _luma(px: np.ndarray) -> float:
    return 0.299 * float(px[0]) + 0.587 * float(px[1]) + 0.114 * float(px[2])


def _opaque(px: np.ndarray) -> bool:
    return int(px[3]) > 0


def _is_outline(px: np.ndarray) -> bool:
    return _opaque(px) and _luma(px) <= 28


def _is_feature(px: np.ndarray) -> bool:
    """Eyes, teeth, claws, nose highlights stay untouched."""
    if not _opaque(px):
        return False
    lum = _luma(px)
    sat = int(px[:3].max()) - int(px[:3].min())
    return lum >= 168 or (lum <= 28 and sat <= 24)


def _bbox(alpha: np.ndarray) -> tuple[int, int, int, int] | None:
    ys, xs = np.where(alpha > 0)
    if len(xs) == 0:
        return None
    return int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())


def _row_span(alpha: np.ndarray, y: int) -> tuple[int, int] | None:
    xs = np.where(alpha[y] > 0)[0]
    if len(xs) == 0:
        return None
    return int(xs.min()), int(xs.max())


def _put(img: np.ndarray, y: int, x: int, color: np.ndarray) -> None:
    if 0 <= y < 64 and 0 <= x < 64:
        img[y, x] = color


def _paint_hair_column(img: np.ndarray, x: int, y0: int, y1: int, shade: np.ndarray) -> None:
    for y in range(y0, y1 + 1):
        if not (0 <= y < 64 and 0 <= x < 64):
            continue
        if img[y, x, 3] == 0:
            img[y, x] = shade if (y + x) % 3 else HAIR_DARK
        elif not _is_feature(img[y, x]) and _luma(img[y, x]) > 40:
            img[y, x, :3] = (img[y, x, :3].astype(np.int16) * 0.55 + shade[:3] * 0.45).astype(
                np.uint8
            )


def _outline_new_pixels(img: np.ndarray, before: np.ndarray) -> None:
    grown = (img[..., 3] > 0) & (before[..., 3] == 0)
    h, w = grown.shape
    for y in range(h):
        for x in range(w):
            if not grown[y, x]:
                continue
            edge = False
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                yy, xx = y + dy, x + dx
                if not (0 <= yy < h and 0 <= xx < w) or img[yy, xx, 3] == 0:
                    edge = True
                    break
            if edge:
                img[y, x] = OUTLINE


def _head_box(alpha: np.ndarray) -> tuple[int, int, int, int] | None:
    box = _bbox(alpha)
    if box is None:
        return None
    y0, y1, x0, x1 = box
    width = x1 - x0 + 1
    height = y1 - y0 + 1
    if width > height + 4:
        # Lying death pose: head is the taller end of the body.
        left_mass = int((alpha[y0 : y1 + 1, x0 : x0 + max(4, width // 3)] > 0).sum())
        right_mass = int((alpha[y0 : y1 + 1, x1 - max(4, width // 3) + 1 : x1 + 1] > 0).sum())
        if left_mass >= right_mass:
            return y0, y1, x0, min(x1, x0 + max(10, width // 2))
        return y0, y1, max(x0, x1 - max(10, width // 2)), x1
    head_end = y0 + max(8, int(height * 0.46))
    return y0, min(y1, head_end), x0, x1


def _add_mane(img: np.ndarray, direction: str) -> None:
    alpha = img[..., 3]
    box = _bbox(alpha)
    head = _head_box(alpha)
    if box is None or head is None:
        return
    y0, y1, _x0, _x1 = box
    hy0, hy1, hx0, hx1 = head
    height = y1 - y0 + 1
    lying = (box[3] - box[2] + 1) > height + 4
    hang_end = hy1 if lying else min(63, y0 + int(height * 0.72))
    head_end = hy1

    if direction == "down" or lying:
        for y in range(hy0 + 1, hang_end + 1):
            span = _row_span(img[..., 3], y)
            if span is None:
                continue
            left, right = span
            if lying:
                left = max(left, hx0 - 1)
                right = min(right, hx1 + 1)
            hang = 4 if y <= head_end else 3
            for i in range(1, hang + 1):
                shade = HAIR_MID if i < hang else HAIR_DARK
                _paint_hair_column(img, left - i, y, y, shade)
                _paint_hair_column(img, right + i, y, y, shade)
        if not lying:
            brow = y0 + max(3, int(height * 0.16))
            span = _row_span(img[..., 3], brow)
            if span:
                left, right = span
                mid = (left + right) // 2
                for x in range(left + 2, right - 1):
                    if abs(x - mid) <= 2:
                        continue
                    if img[brow, x, 3] and not _is_feature(img[brow, x]):
                        img[brow, x, :3] = HAIR_DARK[:3]
    elif direction == "up":
        back_end = min(63, y0 + int(height * 0.68))
        for y in range(y0 + 1, back_end + 1):
            span = _row_span(alpha, y)
            if span is None:
                continue
            left, right = span
            width = 4 if y < head_end else 3
            for i in range(0, width):
                shade = HAIR_LIGHT if i == 0 else HAIR_MID
                for x in range(left + 1 + i, right - i):
                    if img[y, x, 3] and not _is_feature(img[y, x]) and _luma(img[y, x]) > 36:
                        img[y, x, :3] = (
                            img[y, x, :3].astype(np.int16) * 0.35 + shade[:3] * 0.65
                        ).astype(np.uint8)
            _paint_hair_column(img, left - 2, y, y, HAIR_DARK)
            _paint_hair_column(img, left - 1, y, y, HAIR_MID)
            _paint_hair_column(img, right + 1, y, y, HAIR_MID)
            _paint_hair_column(img, right + 2, y, y, HAIR_DARK)
        span = _row_span(alpha, min(63, head_end))
        if span:
            left, right = span
            for y in range(head_end, back_end + 1):
                for x in range(left + 1, right):
                    if img[y, x, 3] == 0:
                        img[y, x] = HAIR_MID if (x + y) % 2 == 0 else HAIR_DARK
    elif direction in ("left", "right"):
        # A side mane has to stay on the back of the head. Extending every
        # body row by several diagonal pixels reads as strands flying off.
        outward = 1 if direction == "left" else -1
        neck_end = min(63, hy0 + max(hy1 - hy0, int(height * 0.42)))
        back_xs = []
        for y in range(hy0, min(63, head_end) + 1):
            span = _row_span(alpha, y)
            if span is None:
                continue
            left, right = span
            if right < hx0 or left > hx1:
                continue
            back_xs.append(right if direction == "left" else left)
        if not back_xs:
            return
        back_x = max(back_xs) if direction == "left" else min(back_xs)
        for y in range(hy0 + 1, neck_end + 1):
            for i in range(1, 3):
                x = back_x + outward * i
                toward = x - outward
                if not (0 <= x < 64 and 0 <= toward < 64):
                    continue
                if img[y, toward, 3] == 0:
                    continue
                shade = HAIR_MID if i == 1 else HAIR_DARK
                if img[y, x, 3] == 0:
                    img[y, x] = shade


def _reshape_body(img: np.ndarray) -> None:
    alpha = img[..., 3]
    box = _bbox(alpha)
    if box is None:
        return
    y0, y1, _x0, _x1 = box
    height = y1 - y0 + 1
    shoulder0 = y0 + int(height * 0.38)
    shoulder1 = y0 + int(height * 0.52)
    hip0 = y0 + int(height * 0.55)
    hip1 = y0 + int(height * 0.74)

    for y in range(shoulder0, shoulder1 + 1):
        span = _row_span(img[..., 3], y)
        if span is None:
            continue
        left, right = span
        if right - left < 10:
            continue
        for x in (left, right):
            if img[y, x, 3] and not _is_feature(img[y, x]) and not _is_outline(img[y, x]):
                img[y, x] = (0, 0, 0, 0)
        # Restore a dark edge after the trim.
        span = _row_span(img[..., 3], y)
        if span:
            left, right = span
            if img[y, left, 3]:
                img[y, left] = OUTLINE
            if img[y, right, 3]:
                img[y, right] = OUTLINE

    for y in range(hip0, hip1 + 1):
        span = _row_span(img[..., 3], y)
        if span is None:
            continue
        left, right = span
        if right - left < 8:
            continue
        for x, outward in ((left, -1), (right, 1)):
            nx = x + outward
            nx2 = x + outward * 2
            if 0 <= nx < 64 and img[y, nx, 3] == 0:
                img[y, x] = FUR if not _is_feature(img[y, x]) else img[y, x]
                img[y, nx] = FUR
            if 0 <= nx2 < 64 and img[y, nx2, 3] == 0 and img[y, nx, 3]:
                img[y, nx2] = OUTLINE
            elif 0 <= nx < 64 and img[y, nx, 3]:
                img[y, nx] = OUTLINE


def feminize_frame(src: Path, dst: Path, direction: str) -> None:
    img = np.asarray(Image.open(src).convert("RGBA")).copy()
    before = img.copy()
    box = _bbox(img[..., 3])
    lying = False
    if box is not None:
        lying = (box[3] - box[2] + 1) > (box[1] - box[0] + 5)
    if not lying:
        _reshape_body(img)
    _add_mane(img, direction)
    _outline_new_pixels(img, before)
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, mode="RGBA").save(dst)


def pack_main_sheet() -> None:
    order = [("idle", i) for i in range(2)] + [("walk", i) for i in range(4)] + [
        ("attack", i) for i in range(4)
    ]
    sheet = Image.new("RGBA", (10 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (10 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.open(OUT / f"{anim}-{direction}-{index}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(OUT / "werewolf-female-sheet.png")
    preview.save(OUT / "werewolf-female-sheet-preview.png")


def pack_death_sheet() -> None:
    sheet = Image.new("RGBA", (4 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (4 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col in range(4):
            tile = Image.open(OUT / f"death-{direction}-{col}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(OUT / "werewolf-female-death-sheet.png")
    preview.save(OUT / "werewolf-female-death-sheet-preview.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in FRAME_NAMES:
        src = SRC / name
        if not src.exists():
            raise FileNotFoundError(f"Missing male werewolf frame: {src}")
        direction = name.split("-")[1]
        feminize_frame(src, OUT / name, direction)
        print(f"feminized {name}")
    idle = Image.open(OUT / "idle-down-0.png").convert("RGBA")
    idle.resize((512, 512), Image.Resampling.NEAREST).save(OUT / "idle-down-0-preview.png")
    pack_main_sheet()
    pack_death_sheet()
    print("female werewolf set ready", OUT)


if __name__ == "__main__":
    main()
