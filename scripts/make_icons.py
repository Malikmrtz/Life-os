"""Generates the PWA icons into ./public. Run with: npm run icons (needs Pillow)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

BG = (17, 24, 22)
ELEV = (36, 49, 41)
MINT = (163, 230, 178)
GOLD = (214, 183, 122)
OUT = Path(__file__).resolve().parent.parent / "public"
SS = 4  # supersampling for smooth edges


def draw_mark(size: int, safe: float, rounded: bool) -> Image.Image:
    """Progress-ring mark: a mint arc (~300 degrees) around a gold dot."""
    s = size * SS
    img = Image.new("RGBA", (s, s), BG + (255,))
    d = ImageDraw.Draw(img)
    if rounded:
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.225), fill=255)
        img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        img.paste(Image.new("RGBA", (s, s), BG + (255,)), (0, 0), mask)
        d = ImageDraw.Draw(img)

    cx = cy = s / 2
    r = s * safe / 2          # ring radius (centre of stroke)
    w = s * 0.085 * (safe / 0.56)  # stroke width
    box = (cx - r, cy - r, cx + r, cy + r)
    d.arc(box, start=-90 + 30, end=-90 + 330, fill=ELEV, width=int(w))  # track, keeps ring balanced
    d.arc(box, start=-90, end=-90 + 300, fill=MINT, width=int(w))
    # round caps
    for ang in (-90, -90 + 300):
        x = cx + (r - w / 2) * math.cos(math.radians(ang))
        y = cy + (r - w / 2) * math.sin(math.radians(ang))
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=MINT)
    dot = s * 0.085 * (safe / 0.56) * 1.55
    d.ellipse((cx - dot, cy - dot, cx + dot, cy + dot), fill=GOLD)
    return img.resize((size, size), Image.LANCZOS)


def save(name: str, size: int, safe: float, rounded: bool) -> None:
    draw_mark(size, safe, rounded).save(OUT / name, optimize=True)
    print("wrote", name)


OUT.mkdir(exist_ok=True)
save("pwa-192x192.png", 192, 0.56, True)
save("pwa-512x512.png", 512, 0.56, True)
# Maskable icons are cropped by the OS, so keep the mark inside the central safe zone.
save("maskable-512x512.png", 512, 0.42, False)
save("apple-touch-icon.png", 180, 0.56, False)  # iOS rounds the corners itself
save("favicon-32.png", 32, 0.62, True)

(OUT / "favicon.svg").write_text(
    """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#111816"/>
<circle cx="32" cy="32" r="18" fill="none" stroke="#A3E6B2" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="94 113" transform="rotate(-90 32 32)"/>
<circle cx="32" cy="32" r="6.5" fill="#D6B77A"/>
</svg>
""",
    encoding="utf-8",
)
print("wrote favicon.svg")
