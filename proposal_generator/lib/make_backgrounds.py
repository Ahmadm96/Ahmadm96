"""Generate dark navy brand-texture backgrounds for CARMA proposal decks.

Produces 1600x900 (16:9) PNGs: a radial-glow navy gradient with a faint
dot-grid, used behind cover / section-divider / closing slides.
"""
import math
import random
from PIL import Image, ImageDraw, ImageFilter

W, H = 1600, 900

NAVY_DARK = (8, 18, 34)      # 081222
NAVY_MID = (14, 32, 58)      # 0E203A
NAVY_GLOW = (22, 54, 92)     # 16365C
ORANGE = (244, 121, 32)      # F47920


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def base_gradient(glow_xy):
    img = Image.new("RGB", (W, H), NAVY_DARK)
    px = img.load()
    gx, gy = glow_xy
    max_d = math.hypot(W, H) * 0.65
    for y in range(H):
        for x in range(0, W, 2):
            d = math.hypot(x - gx, y - gy) / max_d
            t = max(0.0, 1.0 - d)
            t = t ** 1.6
            c = lerp(NAVY_DARK, NAVY_GLOW, t * 0.85)
            px[x, y] = c
            if x + 1 < W:
                px[x + 1, y] = c
    return img


def add_dot_grid(img, spacing=34, radius=1, alpha=26):
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    for y in range(0, H, spacing):
        for x in range(0, W, spacing):
            jx = x + random.randint(-3, 3)
            jy = y + random.randint(-3, 3)
            draw.ellipse(
                [jx - radius, jy - radius, jx + radius, jy + radius],
                fill=(255, 255, 255, alpha),
            )
    img = Image.alpha_composite(img.convert("RGBA"), overlay)
    return img.convert("RGB")


def add_diagonal_lines(img, n=7, alpha=14):
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    random.seed(7)
    for i in range(n):
        x0 = random.randint(-200, W)
        y0 = random.randint(0, H)
        length = random.randint(500, 1200)
        angle = math.radians(28)
        x1 = x0 + length * math.cos(angle)
        y1 = y0 - length * math.sin(angle)
        draw.line([(x0, y0), (x1, y1)], fill=(120, 170, 220, alpha), width=1)
    img = Image.alpha_composite(img.convert("RGBA"), overlay)
    return img.convert("RGB")


def add_vignette(img, strength=90):
    overlay = Image.new("L", (W, H), 0)
    draw = ImageDraw.Draw(overlay)
    draw.rectangle([0, 0, W, H], fill=0)
    grad = Image.new("L", (W, H), 0)
    px = grad.load()
    cx, cy = W / 2, H / 2
    max_d = math.hypot(cx, cy)
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            d = math.hypot(x - cx, y - cy) / max_d
            v = int(min(255, max(0, (d - 0.55) * strength * 3)))
            px[x, y] = v
            if x + 1 < W:
                px[x + 1, y] = v
            if y + 1 < H:
                px[x, y + 1] = v
                if x + 1 < W:
                    px[x + 1, y + 1] = v
    black = Image.new("RGB", (W, H), (0, 0, 0))
    return Image.composite(black, img, grad)


def build(name, glow_xy, seed):
    random.seed(seed)
    img = base_gradient(glow_xy)
    img = add_diagonal_lines(img)
    img = add_dot_grid(img)
    img = add_vignette(img)
    img = img.filter(ImageFilter.GaussianBlur(0.4))
    img.save(f"assets/bg/{name}.png", optimize=True)
    print(f"wrote assets/bg/{name}.png")


if __name__ == "__main__":
    build("bg_cover", glow_xy=(1250, 200), seed=1)
    build("bg_divider", glow_xy=(1300, 720), seed=2)
    build("bg_closing", glow_xy=(1250, 200), seed=3)
