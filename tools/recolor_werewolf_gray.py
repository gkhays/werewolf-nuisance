"""Recolor the brown werewolf set into a matching cool-gray variant."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets" / "werewolf"
OUT = ROOT / "assets" / "werewolf-gray"
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)
DIRECTIONS = ("down", "up", "left", "right")
FRAME_NAMES = [
    f"{anim}-{direction}-{i}.png"
    for direction in DIRECTIONS
    for anim, count in (("idle", 2), ("walk", 4), ("attack", 4), ("death", 4))
    for i in range(count)
]


def _luma(rgb: np.ndarray) -> np.ndarray:
    rgb16 = rgb.astype(np.float32)
    return 0.299 * rgb16[..., 0] + 0.587 * rgb16[..., 1] + 0.114 * rgb16[..., 2]


def _sat(rgb: np.ndarray) -> np.ndarray:
    rgb16 = rgb.astype(np.int16)
    return rgb16.max(axis=-1) - rgb16.min(axis=-1)


def keep_feature_mask(rgb: np.ndarray, alpha: np.ndarray | None = None) -> np.ndarray:
    """Keep outlines, pupils, nose, eyes, teeth, and claws."""
    lum = _luma(rgb)
    sat = _sat(rgb)
    outline = (lum <= 28) & (sat <= 24)
    highlight = (lum >= 168) & (sat <= 42)
    keep = outline | highlight
    if alpha is not None:
        keep &= alpha > 0
    return keep


def recolor_rgb(rgb: np.ndarray, alpha: np.ndarray | None = None) -> np.ndarray:
    """Map brown fur and tan markings onto a cool gray ramp."""
    out = rgb.copy()
    lum = _luma(rgb)
    keep = keep_feature_mask(rgb, alpha)
    recolor = ~keep
    if alpha is not None:
        recolor &= alpha > 0
    else:
        # Leave near-white GEN backdrops alone.
        recolor &= ~((rgb[..., 0] >= 236) & (rgb[..., 1] >= 236) & (rgb[..., 2] >= 236))

    gray = np.clip(lum, 0, 255)
    mapped = np.stack(
        [
            np.clip(gray * 0.88, 0, 255),
            np.clip(gray * 0.93, 0, 255),
            np.clip(gray * 1.02 + 8, 0, 255),
        ],
        axis=-1,
    ).astype(np.uint8)
    out[recolor] = mapped[recolor]
    return out


def recolor_rgba_image(src: Path, dst: Path) -> None:
    img = np.asarray(Image.open(src).convert("RGBA"))
    out = img.copy()
    out[..., :3] = recolor_rgb(img[..., :3], img[..., 3])
    dst.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, mode="RGBA").save(dst)


def recolor_gen_image(src: Path, dst: Path) -> None:
    img = Image.open(src)
    rgb = np.asarray(img.convert("RGB"))
    out = recolor_rgb(rgb)
    dst.parent.mkdir(parents=True, exist_ok=True)
    suffix = src.suffix.lower()
    save_img = Image.fromarray(out, mode="RGB")
    if suffix in {".jpg", ".jpeg"}:
        save_img.save(dst, quality=95)
    else:
        save_img.save(dst)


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
            big = tile.resize((192, 192), Image.Resampling.NEAREST)
            preview.paste(big, (col * 192, row * 192), big)
    sheet.save(OUT / "werewolf-gray-sheet.png")
    preview.save(OUT / "werewolf-gray-sheet-preview.png")


def pack_death_sheet() -> None:
    sheet = Image.new("RGBA", (4 * 64, 4 * 64), (0, 0, 0, 0))
    preview = Image.new("RGBA", (4 * 64 * 3, 4 * 64 * 3), (20, 16, 14, 255))
    for row, direction in enumerate(DIRECTIONS):
        for col in range(4):
            tile = Image.open(OUT / f"death-{direction}-{col}.png").convert("RGBA")
            sheet.paste(tile, (col * 64, row * 64), tile)
            preview.paste(tile.resize((192, 192), Image.Resampling.NEAREST), (col * 192, row * 192))
    sheet.save(OUT / "werewolf-gray-death-sheet.png")
    preview.save(OUT / "werewolf-gray-death-sheet-preview.png")


def recolor_game_frames() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name in FRAME_NAMES:
        src = SRC / name
        if not src.exists():
            raise FileNotFoundError(f"Missing brown werewolf frame: {src}")
        recolor_rgba_image(src, OUT / name)
        print(f"recolored {name}")
    idle = Image.open(OUT / "idle-down-0.png").convert("RGBA")
    idle.resize((512, 512), Image.Resampling.NEAREST).save(OUT / "idle-down-0-preview.png")
    pack_main_sheet()
    pack_death_sheet()


def recolor_gen_sources() -> None:
    if not GEN.exists():
        print("GEN folder missing; skipped source recolor")
        return
    sources = sorted(GEN.glob("werewolf-*"))
    sources = [p for p in sources if not p.name.startswith("werewolf-gray-")]
    if not sources:
        print("no werewolf GEN sources found")
        return
    for src in sources:
        dst = GEN / src.name.replace("werewolf-", "werewolf-gray-", 1)
        recolor_gen_image(src, dst)
        print(f"GEN {src.name} -> {dst.name}")


def main() -> None:
    recolor_game_frames()
    recolor_gen_sources()
    print("gray werewolf set ready", OUT)


if __name__ == "__main__":
    main()
