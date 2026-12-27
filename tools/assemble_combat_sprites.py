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

    print("done")


if __name__ == "__main__":
    main()
