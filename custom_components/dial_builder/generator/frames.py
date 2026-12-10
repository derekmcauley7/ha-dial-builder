from __future__ import annotations

import hashlib
import math
import shutil
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps, ImageSequence

from .spec import ANIMATION, Voice

DEFAULT = "default"


def frame_ids(count: int) -> list[str]:
    return [f"voice_{i:02d}" for i in range(count)]


def _circle(size: int) -> Image.Image:
    mask = Image.new("L", (size * 4, size * 4))
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def _from_gif(path: Path, count: int, size: int) -> list[Image.Image]:
    with Image.open(path) as gif:
        src = [f.convert("RGB") for f in ImageSequence.Iterator(gif)]
    mask = _circle(size)
    black = Image.new("RGB", (size, size))
    return [
        Image.composite(ImageOps.fit(src[i * len(src) // count], (size, size), Image.LANCZOS), black, mask)
        for i in range(count)
    ]


def _pulse(count: int, size: int, colour: str) -> list[Image.Image]:
    rgb = tuple(bytes.fromhex(colour[2:]))
    s = size * 2
    mid = s / 2
    frames = []
    for i in range(count):
        t = i / count
        img = Image.new("RGB", (s, s))
        draw = ImageDraw.Draw(img)
        for ring in range(3):
            p = (t + ring / 3) % 1
            r = s * (0.14 + 0.34 * p)
            draw.ellipse(
                (mid - r, mid - r, mid + r, mid + r),
                outline=tuple(int(c * (1 - p)) for c in rgb),
                width=max(2, s // 40),
            )
        r = s * 0.1 * (1 + 0.15 * math.sin(2 * math.pi * t))
        draw.ellipse((mid - r, mid - r, mid + r, mid + r), fill=rgb)
        frames.append(img.resize((size, size), Image.LANCZOS))
    return frames


def write_frames(device_dir: Path, voice: Voice) -> list[Path]:
    """Render voice frames into device_dir/frames, skipping work when nothing changed."""
    stored = device_dir / ANIMATION
    if voice.gif == DEFAULT:
        stored.unlink(missing_ok=True)
    elif voice.gif:
        device_dir.mkdir(parents=True, exist_ok=True)
        if Path(voice.gif).resolve() != stored.resolve():
            shutil.copyfile(voice.gif, stored)

    out = device_dir / "frames"
    source = stored.read_bytes() if stored.exists() else DEFAULT.encode()
    stamp = hashlib.sha256(source + f"round/{voice.frames}/{voice.size}/{voice.colour}".encode()).hexdigest()
    pngs = [out / f"{i}.png" for i in frame_ids(voice.frames)]
    stamp_file = out / ".stamp"
    if stamp_file.exists() and stamp_file.read_text() == stamp and all(p.exists() for p in pngs):
        return []

    images = (
        _from_gif(stored, voice.frames, voice.size)
        if stored.exists()
        else _pulse(voice.frames, voice.size, voice.colour)
    )
    out.mkdir(parents=True, exist_ok=True)
    for img, path in zip(images, pngs, strict=True):
        img.save(path)
    stamp_file.write_text(stamp)
    return pngs
