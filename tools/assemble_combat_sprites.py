"""Slice and convert pilgrim and death sprites into 64x64 frames."""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from assemble_sprite_set import slice_strip
from convert_character import flood_background
from convert_sprite import feature_downscale, neighbor_count

ROOT = Path(__file__).resolve().parents[1]
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)
PILGRIM = ROOT / "assets" / "pilgrim"
PILGRIM_FEMALE = ROOT / "assets" / "pilgrim-female"
WEREWOLF = ROOT / "assets" / "werewolf"
TMP = ROOT / "assets" / "_combat_slices"
DIRECTIONS = ("down", "up", "left", "right")


def convert_fit(src: Path, dst: Path, target_h: int = 56) -> None:
    # Remove the white backdrop at full resolution so thin outlines still
    # enclose white clothing. Shrinking first lets the flood fill eat stockings.
    rgb = np.asarray(Image.open(src).convert("RGB"))
    bg = flood_background(rgb)
    rgba = np.zeros((*rgb.shape[:2], 4), dtype=np.uint8)
    rgba[..., :3] = rgb
    rgba[..., 3] = np.where(bg, 0, 255)

    ys, xs = np.where(rgba[..., 3] > 0)
    if len(xs) == 0:
        raise ValueError(f"No sprite content in {src}")
    crop = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    ch, cw = crop.shape[:2]

    scale = min(60 / cw, target_h / ch)
    tw = max(1, round(cw * scale))
    th = max(1, round(ch * scale))
    small = feature_downscale(crop, tw, th)

    canvas = np.zeros((64, 64, 4), dtype=np.uint8)
    ox = (64 - tw) // 2
    oy = 64 - th - 2
    canvas[oy : oy + th, ox : ox + tw] = small

    mask = canvas[..., 3] > 0
    for y in range(64):
        for x in range(64):
            if mask[y, x] and neighbor_count(mask, y, x) <= 1:
                canvas[y, x] = (0, 0, 0, 0)

    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(canvas, mode="RGBA").save(dst)
    print(f"{src.name} -> {dst.name} ({tw}x{th})")


def breath_from(src: Path, dst: Path) -> None:
    img = np.asarray(Image.open(src).convert("RGBA")).copy()
    feet = img[54:64].copy()
    body = img.copy()
    body[54:64] = (0, 0, 0, 0)
    out = np.zeros_like(img)
    out[0:63] = body[1:64]
    feet_mask = feet[..., 3] > 0
    out[54:64][feet_mask] = feet[feet_mask]
    Image.fromarray(out, mode="RGBA").save(dst)


def save_strip(strip: Path, names: list[Path]) -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    frames = slice_strip(strip, count=len(names))
    for frame, dst in zip(frames, names):
        tmp = TMP / (dst.stem + "-src.png")
        frame.save(tmp)
        convert_fit(tmp, dst)


SHOE = (0, 0, 0, 255)
STOCKING = (242, 230, 218, 255)


def _is_replaceable_foot(px: np.ndarray) -> bool:
    r, g, b, a = (int(v) for v in px)
    if a == 0:
        return False
    if r < 55 and g < 55 and b < 55:
        return True
    if r > 160 and g > 150 and b > 140:
        return True
    return abs(r - g) < 22 and abs(g - b) < 22 and r > 55


def _clear_foot_box(img: np.ndarray, x0: int, x1: int, y0: int, y1: int) -> None:
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if _is_replaceable_foot(img[y, x]):
                img[y, x] = (0, 0, 0, 0)


def _paint_foot_map(img: np.ndarray, rows: dict[int, str], x0: int) -> None:
    for y, row in rows.items():
        for i, ch in enumerate(row):
            x = x0 + i
            if ch == "#":
                img[y, x] = SHOE
            elif ch == "W":
                img[y, x] = STOCKING


def _fill_stocking_holes(img: np.ndarray) -> None:
    def is_light(px: np.ndarray) -> bool:
        r, g, b, a = (int(v) for v in px)
        return a > 0 and r > 160 and g > 150 and b > 140

    for y in range(48, 56):
        for x in range(1, 63):
            if img[y, x, 3] != 0:
                continue
            left = is_light(img[y, x - 1])
            right = is_light(img[y, x + 1])
            up = is_light(img[y - 1, x])
            if (left and right) or (up and (left or right)):
                img[y, x] = STOCKING


def _drop_isolates(img: np.ndarray) -> None:
    mask = img[..., 3] > 0
    for y in range(64):
        for x in range(64):
            if mask[y, x] and neighbor_count(mask, y, x) <= 1:
                img[y, x] = (0, 0, 0, 0)


# Pointed right-facing shoe copied from the good walk-right-0 front shoe.
POINTED_RIGHT_SHOE = {
    54: "##WWW####.",
    55: "##WW######",
    56: ".##WW######",
    57: "..##WW#####",
    58: "...########",
    59: "...#######.",
    60: "....#####..",
    61: ".....###...",
}

# Trailing contact foot: outlined stocking continues the back leg, then the
# shoe points with the walk. Painting only the shoe left a snapped ankle.
TRAILING_RIGHT_FOOT = {
    52: ".#WWWW#.",
    53: ".#WWWW#.",
    54: "##WWW####.",
    55: "##WW######",
    56: ".##WW######",
    57: "..##WW#####",
    58: "...########",
    59: "...#######.",
    60: "....#####..",
    61: ".....###...",
}

FRONT_RIGHT_ANKLE = {
    53: ".#WW#.",
}


def _is_brown(px: np.ndarray) -> bool:
    r, g, b, a = (int(v) for v in px)
    if a == 0:
        return False
    return r > 70 and g > 40 and b < 110 and r >= g >= b


def _is_transplantable_foot(px: np.ndarray) -> bool:
    if px[3] == 0 or _is_brown(px):
        return False
    r, g, b = (int(v) for v in px[:3])
    if r < 55 and g < 55 and b < 55:
        return True
    return r > 150 and g > 140 and b > 130


def transplant_walk_down_feet(male_path: Path, female_path: Path) -> None:
    """Downscale drops front-view stride; borrow male shoe/stocking poses."""
    male = np.asarray(Image.open(male_path).convert("RGBA"))
    female = np.asarray(Image.open(female_path).convert("RGBA")).copy()
    for y in range(50, 64):
        for x in range(64):
            if _is_transplantable_foot(male[y, x]):
                female[y, x] = male[y, x]
            elif male[y, x, 3] == 0 and y >= 54 and female[y, x, 3] > 0:
                if int(female[y, x, 0]) > 150:
                    female[y, x] = (0, 0, 0, 0)
    _drop_isolates(female)
    Image.fromarray(female, mode="RGBA").save(female_path)


def _is_light_stocking(px: np.ndarray) -> bool:
    r, g, b, a = (int(v) for v in px)
    return a > 0 and r > 160 and g > 150 and b > 140


def _stocking_center(img: np.ndarray, y: int, x0: int, x1: int) -> float | None:
    xs = [x for x in range(x0, x1 + 1) if _is_light_stocking(img[y, x])]
    if not xs:
        return None
    return sum(xs) / len(xs)


def _aligned_stamp_x(center: float | None, stamp_center: float, fallback: int) -> int:
    if center is None:
        return fallback
    return int(round(center - stamp_center))


def repair_side_contact_shoes(path: Path, frame: int) -> None:
    """Redraw side-view contact feet so the trailing ankle stays straight."""
    img = np.asarray(Image.open(path).convert("RGBA")).copy()
    if frame not in (0, 2):
        return

    back_center = _stocking_center(img, 51, 8, 32)
    back_x = _aligned_stamp_x(back_center, 3.5, 16 if frame == 0 else 19)
    _clear_foot_box(img, 8, 32, 52, 61)
    _paint_foot_map(img, TRAILING_RIGHT_FOOT, x0=back_x)

    if frame == 2:
        front_center = _stocking_center(img, 52, 33, 56)
        front_x = _aligned_stamp_x(front_center, 3.0, 42)
        for x in range(34, 58):
            if _is_replaceable_foot(img[53, x]) and not _is_light_stocking(img[53, x]):
                img[53, x] = (0, 0, 0, 0)
        _clear_foot_box(img, 34, 58, 54, 61)
        _paint_foot_map(img, FRONT_RIGHT_ANKLE, x0=front_x)
        _paint_foot_map(img, POINTED_RIGHT_SHOE, x0=front_x)

    _fill_stocking_holes(img)
    _drop_isolates(img)
    Image.fromarray(img, mode="RGBA").save(path)


def mirror_frames(src_names: list[Path], dst_names: list[Path]) -> None:
    for src, dst in zip(src_names, dst_names):
        img = Image.open(src).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        img.save(dst)


def pack_sheet(folder: Path, order: list[str], out_name: str, cols: int, rows: int) -> None:
    sheet = Image.new("RGBA", (cols * 64, rows * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (cols * 64 * 3, rows * 64 * 3), (20, 16, 14, 255))
    for i, name in enumerate(order):
        frame = Image.open(folder / name).convert("RGBA")
        r, c = divmod(i, cols)
        sheet.paste(frame, (c * 64, r * 64), frame)
        preview.paste(
            frame.resize((192, 192), Image.Resampling.NEAREST),
            (c * 192, r * 192),
            frame.resize((192, 192), Image.Resampling.NEAREST),
        )
    sheet.save(folder / out_name)
    preview.save(folder / out_name.replace(".png", "-preview.png"))
    print("packed", folder / out_name, sheet.size)


def build_pilgrim_female() -> None:
    PILGRIM_FEMALE.mkdir(parents=True, exist_ok=True)

    convert_fit(GEN / "pilgrim-female-idle-down-0-src.jpg", PILGRIM_FEMALE / "idle-down-0.png")
    convert_fit(GEN / "pilgrim-female-idle-up-0-src-2.jpg", PILGRIM_FEMALE / "idle-up-0.png")
    convert_fit(GEN / "pilgrim-female-idle-left-0-src-2.jpg", PILGRIM_FEMALE / "idle-left-0.png")
    convert_fit(GEN / "pilgrim-female-idle-right-0-src-2.jpg", PILGRIM_FEMALE / "idle-right-0.png")
    for direction in DIRECTIONS:
        breath_from(PILGRIM_FEMALE / f"idle-{direction}-0.png", PILGRIM_FEMALE / f"idle-{direction}-1.png")

    walk_sources = {
        "down": [
            GEN / "pilgrim-female-walk-down-0-src-2.jpg",
            GEN / "pilgrim-female-walk-down-1-src.jpg",
            GEN / "pilgrim-female-walk-down-2-src-2.jpg",
            GEN / "pilgrim-female-walk-down-3-src.jpg",
        ],
        "up": [
            GEN / "pilgrim-female-walk-up-0-src-2.jpg",
            GEN / "pilgrim-female-walk-up-1-src.jpg",
            GEN / "pilgrim-female-walk-up-2-src.jpg",
            GEN / "pilgrim-female-walk-up-3-src.jpg",
        ],
        "right": [
            GEN / "pilgrim-female-walk-right-0-src.jpg",
            GEN / "pilgrim-female-walk-right-1-src-2.jpg",
            GEN / "pilgrim-female-walk-right-2-src.jpg",
            GEN / "pilgrim-female-walk-right-3-src-2.jpg",
        ],
    }
    for direction, sources in walk_sources.items():
        for i, src in enumerate(sources):
            convert_fit(src, PILGRIM_FEMALE / f"walk-{direction}-{i}.png")
    for i in (0, 2):
        transplant_walk_down_feet(
            PILGRIM / f"walk-down-{i}.png",
            PILGRIM_FEMALE / f"walk-down-{i}.png",
        )
    mirror_frames(
        [PILGRIM_FEMALE / f"walk-right-{i}.png" for i in range(4)],
        [PILGRIM_FEMALE / f"walk-left-{i}.png" for i in range(4)],
    )

    shoot_strips = {
        "down": "pilgrim-female-shoot-down-strip-v3.jpg",
        "up": "pilgrim-female-shoot-up-strip-2.jpg",
        "left": "pilgrim-female-shoot-left-strip-2.jpg",
        "right": "pilgrim-female-shoot-right-strip-2.jpg",
    }
    for direction, strip_name in shoot_strips.items():
        save_strip(
            GEN / strip_name,
            [PILGRIM_FEMALE / f"shoot-{direction}-{i}.png" for i in range(4)],
        )

    save_strip(
        GEN / "pilgrim-female-death-strip-2.jpg",
        [PILGRIM_FEMALE / f"death-{i}.png" for i in range(4)],
    )

    pilgrim_order = []
    for direction in DIRECTIONS:
        for anim, count in (("idle", 2), ("walk", 4), ("shoot", 4)):
            for i in range(count):
                pilgrim_order.append(f"{anim}-{direction}-{i}.png")
    pack_sheet(PILGRIM_FEMALE, pilgrim_order, "pilgrim-female-sheet.png", 10, 4)


def main() -> None:
    PILGRIM.mkdir(parents=True, exist_ok=True)

    convert_fit(GEN / "pilgrim-idle-down-0-src-v2.jpg", PILGRIM / "idle-down-0.png")
    convert_fit(GEN / "pilgrim-idle-up-0-src.jpg", PILGRIM / "idle-up-0.png")
    convert_fit(GEN / "pilgrim-idle-left-0-src.jpg", PILGRIM / "idle-left-0.png")
    convert_fit(GEN / "pilgrim-idle-right-0-src.jpg", PILGRIM / "idle-right-0.png")
    for direction in DIRECTIONS:
        breath_from(PILGRIM / f"idle-{direction}-0.png", PILGRIM / f"idle-{direction}-1.png")

    walk_sources = {
        "down": [
            GEN / "pilgrim-walk-down-0-src.jpg",
            GEN / "pilgrim-walk-down-1-src-v2.jpg",
            GEN / "pilgrim-walk-down-2-src.jpg",
            GEN / "pilgrim-walk-down-3-src-v2.jpg",
        ],
        "up": [
            GEN / "pilgrim-walk-up-0-src.jpg",
            GEN / "pilgrim-walk-up-1-src-v2.jpg",
            GEN / "pilgrim-walk-up-2-src-v7.jpg",
            GEN / "pilgrim-walk-up-3-src-v2.jpg",
        ],
        "right": [
            GEN / "pilgrim-walk-right-0-src.jpg",
            GEN / "pilgrim-walk-right-1-src.jpg",
            GEN / "pilgrim-walk-right-2-src.jpg",
            GEN / "pilgrim-walk-right-3-src.jpg",
        ],
    }
    for direction, sources in walk_sources.items():
        for i, src in enumerate(sources):
            convert_fit(src, PILGRIM / f"walk-{direction}-{i}.png")
    repair_side_contact_shoes(PILGRIM / "walk-right-0.png", 0)
    repair_side_contact_shoes(PILGRIM / "walk-right-2.png", 2)
    mirror_frames(
        [PILGRIM / f"walk-right-{i}.png" for i in range(4)],
        [PILGRIM / f"walk-left-{i}.png" for i in range(4)],
    )

    for direction in DIRECTIONS:
        save_strip(
            GEN / f"pilgrim-shoot-{direction}-strip.jpg",
            [PILGRIM / f"shoot-{direction}-{i}.png" for i in range(4)],
        )

    save_strip(
        GEN / "pilgrim-death-strip.jpg",
        [PILGRIM / f"death-{i}.png" for i in range(4)],
    )

    for direction in DIRECTIONS:
        save_strip(
            GEN / f"werewolf-death-{direction}-strip.jpg",
            [WEREWOLF / f"death-{direction}-{i}.png" for i in range(4)],
        )

    pilgrim_order = []
    for direction in DIRECTIONS:
        for anim, count in (("idle", 2), ("walk", 4), ("shoot", 4)):
            for i in range(count):
                pilgrim_order.append(f"{anim}-{direction}-{i}.png")
    pack_sheet(PILGRIM, pilgrim_order, "pilgrim-sheet.png", 10, 4)

    death_order = [f"death-{direction}-{i}.png" for direction in DIRECTIONS for i in range(4)]
    pack_sheet(WEREWOLF, death_order, "werewolf-death-sheet.png", 4, 4)

    build_pilgrim_female()

    print("done")


if __name__ == "__main__":
    main()
