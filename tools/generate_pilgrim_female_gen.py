"""Build pilgrim-female GEN JPEGs from the male pilgrim GEN sources."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from feminize_pilgrim_art import feminize_file

ROOT = Path(__file__).resolve().parents[1]
GEN = Path(
    r"C:\Users\ghays.DESKTOP-9HCUMET\.grok\agent-host-daemon\projects"
    r"\D-Users-ghays-poc-werewolf-poc\assets"
)

COPY_MAP = [
    ("pilgrim-idle-down-0-src-v2.jpg", "pilgrim-female-idle-down-0-src-v2.jpg"),
    ("pilgrim-idle-up-0-src.jpg", "pilgrim-female-idle-up-0-src.jpg"),
    ("pilgrim-idle-left-0-src.jpg", "pilgrim-female-idle-left-0-src.jpg"),
    ("pilgrim-idle-right-0-src.jpg", "pilgrim-female-idle-right-0-src.jpg"),
    ("pilgrim-walk-down-0-src.jpg", "pilgrim-female-walk-down-0-src.jpg"),
    ("pilgrim-walk-down-1-src-v2.jpg", "pilgrim-female-walk-down-1-src-v2.jpg"),
    ("pilgrim-walk-down-2-src.jpg", "pilgrim-female-walk-down-2-src.jpg"),
    ("pilgrim-walk-down-3-src-v2.jpg", "pilgrim-female-walk-down-3-src-v2.jpg"),
    ("pilgrim-walk-up-0-src.jpg", "pilgrim-female-walk-up-0-src.jpg"),
    ("pilgrim-walk-up-1-src-v2.jpg", "pilgrim-female-walk-up-1-src-v2.jpg"),
    ("pilgrim-walk-up-2-src-v7.jpg", "pilgrim-female-walk-up-2-src-v7.jpg"),
    ("pilgrim-walk-up-3-src-v2.jpg", "pilgrim-female-walk-up-3-src-v2.jpg"),
    ("pilgrim-walk-right-0-src-feetfix.jpg", "pilgrim-female-walk-right-0-src-feetfix.jpg"),
    ("pilgrim-walk-right-1-src.jpg", "pilgrim-female-walk-right-1-src.jpg"),
    ("pilgrim-walk-right-2-src-feetfix.jpg", "pilgrim-female-walk-right-2-src-feetfix.jpg"),
    ("pilgrim-walk-right-3-src.jpg", "pilgrim-female-walk-right-3-src.jpg"),
    ("pilgrim-shoot-down-strip.jpg", "pilgrim-female-shoot-down-strip.jpg"),
    ("pilgrim-shoot-up-strip.jpg", "pilgrim-female-shoot-up-strip.jpg"),
    ("pilgrim-shoot-left-strip.jpg", "pilgrim-female-shoot-left-strip.jpg"),
    ("pilgrim-shoot-right-strip.jpg", "pilgrim-female-shoot-right-strip.jpg"),
    ("pilgrim-death-strip.jpg", "pilgrim-female-death-strip.jpg"),
]


def main() -> None:
    for src_name, dst_name in COPY_MAP:
        src = GEN / src_name
        dst = GEN / dst_name
        if not src.exists():
            raise FileNotFoundError(f"Missing male GEN source: {src}")
        feminize_file(src, dst)
    print("done")


if __name__ == "__main__":
    main()