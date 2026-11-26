"""Generate PWA icons (green square + white heart) with stdlib only."""

import struct
import zlib
from pathlib import Path

GREEN = (22, 163, 74, 255)   # #16a34a
WHITE = (255, 255, 255, 255)
OUT = Path(__file__).parent.parent / "public" / "icons"


def heart(px: float, py: float) -> bool:
    """Classic heart curve test: (x²+y²-1)³ - x²y³ <= 0 (y up)."""
    x = (px - 0.5) * 3.0
    y = -(py - 0.55) * 3.0
    return (x * x + y * y - 1) ** 3 - x * x * y**3 <= 0


def make_icon(size: int) -> bytes:
    rows = []
    samples = 3  # 3x3 supersampling for smooth edges
    for j in range(size):
        row = []
        for i in range(size):
            hits = 0
            for sy in range(samples):
                for sx in range(samples):
                    px = (i + (sx + 0.5) / samples) / size
                    py = (j + (sy + 0.5) / samples) / size
                    if heart(px, py):
                        hits += 1
            if hits:
                # blend white over green by coverage
                a = hits / (samples * samples)
                c = tuple(
                    round(WHITE[k] * a + GREEN[k] * (1 - a)) for k in range(3)
                )
                row.append((c[0], c[1], c[2], 255))
            else:
                row.append(GREEN)
        rows.append(row)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = b"".join(
        b"\x00" + b"".join(struct.pack("4B", *px) for px in row)
        for row in rows
    )
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        path = OUT / f"icon-{size}.png"
        path.write_bytes(make_icon(size))
        print(f"wrote {path} ({path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
