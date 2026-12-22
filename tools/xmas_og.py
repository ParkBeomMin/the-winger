#!/usr/bin/env python3
"""이벤트 미리보기 그림 assets/xmas/og.jpg (1200x630, 글자 없음 - 4개 언어 공용)."""
import random
from PIL import Image, ImageFilter

A = "assets/xmas/"
W, H = 1200, 630
bg = Image.open(A + "bg.webp").convert("RGB")
s = W / bg.width
bg = bg.resize((W, round(bg.height * s)), Image.LANCZOS)
y0 = int(bg.height * 0.42) - H // 2
og = bg.crop((0, y0, W, y0 + H)).convert("RGBA")

tree = Image.open(A + "tree.webp").convert("RGBA")
th = 560; tw = round(tree.width * th / tree.height)
tree = tree.resize((tw, th), Image.LANCZOS)
tx, ty = W // 2 + 60, H - th - 20
glow = Image.new("RGBA", og.size, (0, 0, 0, 0))
g = Image.new("RGBA", tree.size, (255, 228, 90, 0)); g.putalpha(tree.getchannel("A").point(lambda a: 90 if a > 10 else 0))
glow.alpha_composite(g, (tx, ty)); glow = glow.filter(ImageFilter.GaussianBlur(24))
og.alpha_composite(glow); og.alpha_composite(tree, (tx, ty))

# 공: 시트 120x153 칸, 원 중심 (60,93) r60
sheet = Image.open(A + "balls.webp").convert("RGBA")
n = sheet.width // 120
alpha = tree.getchannel("A")
random.seed(7)
placed = []
order = list(range(n)); random.shuffle(order)
k = 0; tries = 0
while k < 16 and tries < 4000:
    tries += 1
    x = random.randint(40, tw - 40); y = random.randint(int(th * .18), int(th * .86))
    if any(alpha.getpixel((min(tw - 1, max(0, x + dx)), min(th - 1, y + dy))) < 200 for dx in (-22, 0, 22) for dy in (-22, 0, 22)):
        continue
    if any((x - a) ** 2 + (y - b) ** 2 < 58 ** 2 for a, b in placed):
        continue
    placed.append((x, y))
    i = order[k % n]; k += 1
    cell = sheet.crop((i * 120, 0, i * 120 + 120, 153))
    sc = 21 / 60
    cell = cell.resize((round(120 * sc), round(153 * sc)), Image.LANCZOS)
    og.alpha_composite(cell, (tx + x - round(60 * sc), ty + y - round(93 * sc)))

star = Image.open(A + "star.webp").convert("RGBA").resize((86, 85), Image.LANCZOS)
og.alpha_composite(star, (tx + tw // 2 - 43, ty - 34))

pl = Image.open(A + "player.webp").convert("RGBA")
ph = 330; pl = pl.resize((round(pl.width * ph / pl.height), ph), Image.LANCZOS)
og.alpha_composite(pl, (150, H - ph - 40))
# 차는 공 (큰 공 하나, 날아가는 중)
cell = sheet.crop((11 * 120, 0, 12 * 120, 153)).resize((84, 107), Image.LANCZOS)
og.alpha_composite(cell, (420, 150))

og.convert("RGB").save(A + "og.jpg", "JPEG", quality=84, optimize=True, progressive=True)
import os; print(og.size, os.path.getsize(A + "og.jpg"))
