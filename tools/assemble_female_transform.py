"""Slice and convert the female pilgrim-to-werewolf transform strip."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from assemble_combat_sprites import TMP, pack_sheet
from assemble_sprite_set import slice_strip
from assemble_transform_sprites import convert_transform

ROOT = Path(__file__).resolve().parents[1]
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)
OUT = ROOT / "assets" / "pilgrim-female"


def main() -> None:
    TMP.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    frames = slice_strip(GEN / "pilgrim-female-transform-strip.jpg", count=4)
    names = []
    for i, frame in enumerate(frames):
        tmp = TMP / f"female-transform-{i}-src.png"
        dst = OUT / f"transform-{i}.png"
        frame.save(tmp)
        convert_transform(tmp, dst)
        names.append(dst.name)
    pack_sheet(OUT, names, "pilgrim-female-transform-sheet.png", 4, 1)
    print("done")


if __name__ == "__main__":
    main()
