"""Make werewolf sprite outlines a consistent moderate black weight."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WEREWOLF = ROOT / "assets" / "werewolf"
PILGRIM = ROOT / "assets" / "pilgrim"
OUTLINE_MAX = 48
EDGE_DARKEN_MAX = 78
OUTLINE_COLOR = np.array([8, 6, 4, 255], dtype=np.uint8)
TARGET_RATIO = 0.52
DIRECTIONS = ("down", "up", "left", "right")


def opaque_mask(img: np.ndarray) -> np.ndarray:
    return img[..., 3] > 0


def is_outline_pixel(px: np.ndarray) -> bool:
    return (
        int(px[3]) > 0
        and int(px[0]) <= OUTLINE_MAX
        and int(px[1]) <= OUTLINE_MAX
        and int(px[2]) <= OUTLINE_MAX
    )


def outline_mask(img: np.ndarray) -> np.ndarray:
    mask = opaque_mask(img)
    return (
        mask
        & (img[..., 0] <= OUTLINE_MAX)
        & (img[..., 1] <= OUTLINE_MAX)
        & (img[..., 2] <= OUTLINE_MAX)
    )


def ring_map(mask: np.ndarray) -> np.ndarray:
    h, w = mask.shape
    ring = np.zeros((h, w), dtype=np.int16)
    for y in range(h):
        for x in range(w):
            if not mask[y, x]:
                continue
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                yy, xx = y + dy, x + dx
                if not (0 <= yy < h and 0 <= xx < w) or not mask[yy, xx]:
                    ring[y, x] = 1
                    break
    for level in range(2, 8):
        grew = False
        for y in range(h):
            for x in range(w):
                if not mask[y, x] or ring[y, x]:
                    continue
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and ring[yy, xx] == level - 1:
                        ring[y, x] = level
                        grew = True
                        break
        if not grew:
            break
    return ring


def edge_stats(img: np.ndarray) -> tuple[float, float]:
    mask = opaque_mask(img)
    ring = ring_map(mask)
    edge = ring == 1
    outline = outline_mask(img)
    edge_count = max(int(edge.sum()), 1)
    ratio = int((edge & outline).sum()) / edge_count
    lum = float(img[edge][:, :3].astype(np.int16).sum(axis=1).mean()) if edge.any() else 0.0
    return ratio, lum


def ring_ratio(img: np.ndarray) -> float:
    mask = opaque_mask(img)
    ring = ring_map(mask)
    outline = outline_mask(img)
    r1 = int(((ring == 1) & outline).sum())
    r2 = int(((ring == 2) & outline).sum())
    r3 = int(((ring == 3) & outline).sum())
    return (r2 + r3) / max(r1, 1)


def neighbor_fur(img: np.ndarray, mask: np.ndarray, y: int, x: int) -> np.ndarray | None:
    colors = []
    h, w = mask.shape
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy == 0 and dx == 0:
                continue
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not is_outline_pixel(img[yy, xx]):
                colors.append(img[yy, xx])
    if not colors:
        return None
    med = np.median(np.stack(colors), axis=0).astype(np.uint8)
    med[3] = 255
    return med


def darken_edges(img: np.ndarray) -> np.ndarray:
    out = img.copy()
    mask = opaque_mask(out)
    ring = ring_map(mask)
    h, w = mask.shape
    for y in range(h):
        for x in range(w):
            if ring[y, x] != 1:
                continue
            lum = int(out[y, x, :3].astype(np.int16).sum())
            if lum <= EDGE_DARKEN_MAX * 3:
                out[y, x] = OUTLINE_COLOR
    return out


def outline_neighbors(outline: np.ndarray, y: int, x: int) -> int:
    h, w = outline.shape
    count = 0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy == 0 and dx == 0:
                continue
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and outline[yy, xx]:
                count += 1
    return count


def thin_heavy_outline(img: np.ndarray) -> np.ndarray:
    out = img.copy()
    # Only thin the outer outline band. Deeper black pixels are facial lines and fur shading.
    for target_ring in (4, 3, 2):
        guard = 0
        while ring_ratio(out) > TARGET_RATIO and guard < 8:
            guard += 1
            mask = opaque_mask(out)
            ring = ring_map(mask)
            outline = outline_mask(out)
            h, w = mask.shape
            candidates: list[tuple[int, int, int]] = []
            for y in range(h):
                for x in range(w):
                    if not outline[y, x] or ring[y, x] != target_ring:
                        continue
                    touches_outer = False
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = y + dy, x + dx
                            if (
                                0 <= yy < h
                                and 0 <= xx < w
                                and outline[yy, xx]
                                and 1 <= int(ring[yy, xx]) < target_ring
                            ):
                                touches_outer = True
                    if touches_outer:
                        candidates.append((outline_neighbors(outline, y, x), y, x))
            if not candidates:
                break
            candidates.sort(reverse=True)
            changed = False
            for _score, y, x in candidates:
                if ring_ratio(out) <= TARGET_RATIO:
                    return out
                fur = neighbor_fur(out, mask, y, x)
                if fur is None:
                    continue
                out[y, x] = fur
                changed = True
            if not changed:
                break
            if target_ring >= 3 and ring_ratio(out) > TARGET_RATIO:
                # One pass per outer ring is enough before moving inward.
                break
    return out


def normalize(img: np.ndarray) -> np.ndarray:
    out = img.copy()
    edge_ratio, edge_lum = edge_stats(out)
    if edge_ratio < 0.92 or edge_lum > 40:
        out = darken_edges(out)
    if ring_ratio(out) > 0.58:
        out = thin_heavy_outline(out)
    return out


def normalize_file(path: Path) -> None:
    img = np.asarray(Image.open(path).convert("RGBA"))
    Image.fromarray(normalize(img), mode="RGBA").save(path)
    print(f"normalized {path.name}")


def pack_main_sheet() -> None:
    order = [("idle", i) for i in range(2)] + [("walk", i) for i in range(4)] + [
        ("attack", i) for i in range(4)
    ]
    sheet = Image.new("RGBA", (10 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (10 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col, (anim, index) in enumerate(order):
            tile = Image.open(WEREWOLF / f"{anim}-{direction}-{index}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(WEREWOLF / "werewolf-sheet.png")
    preview.save(WEREWOLF / "werewolf-sheet-preview.png")


def pack_death_sheet() -> None:
    sheet = Image.new("RGBA", (4 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (4 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col in range(4):
            tile = Image.open(WEREWOLF / f"death-{direction}-{col}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(WEREWOLF / "werewolf-death-sheet.png")
    preview.save(WEREWOLF / "werewolf-death-sheet-preview.png")


def main() -> None:
    for direction in DIRECTIONS:
        for anim, count in (("idle", 2), ("walk", 4), ("attack", 4), ("death", 4)):
            for i in range(count):
                normalize_file(WEREWOLF / f"{anim}-{direction}-{i}.png")
    normalize_file(PILGRIM / "transform-3.png")
    pack_main_sheet()
    pack_death_sheet()
    print("packed werewolf sheets")


if __name__ == "__main__":
    main()
