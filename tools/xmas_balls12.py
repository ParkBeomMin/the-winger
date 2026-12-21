#!/usr/bin/env python3
"""balls7 raw(마젠타 배경) → 칸 120x153 7개, 기존 balls.webp 5칸 뒤에 이어 붙여 12칸 시트로."""
import sys
import numpy as np
from PIL import Image

RAW, OLD, OUT, PREV = sys.argv[1:5]
im = Image.open(RAW).convert("RGB")
a = np.asarray(im).astype(np.float32)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
# 마젠타 정도: r,b 높고 g 낮음
mag = np.clip(((r + b) / 2 - g) / 255.0, 0, 1) * np.clip(np.minimum(r, b) / 200.0, 0, 1)
alpha = np.clip((0.75 - mag) / 0.35, 0, 1)  # 순 마젠타=0, 그림=1
# 디스필: 반투명 가장자리의 r,b 를 g 쪽으로 끌어내림
spill = np.clip(np.minimum(r, b) - g, 0, None) * (1 - alpha)
r2, b2 = r - spill, b - spill
rgba = np.dstack([r2, g, b2, alpha * 255]).clip(0, 255).astype(np.uint8)
mask = alpha > 0.5
H, W = mask.shape
cols = mask.any(axis=0)
# 가로로 덩어리 나누기
segs, on, s = [], False, 0
for x in range(W):
    if cols[x] and not on: on, s = True, x
    if not cols[x] and on:
        on = False
        if x - s > 40: segs.append((s, x))
if on: segs.append((s, W))
print("segments", len(segs), segs)
assert len(segs) == 7, segs
info = []
for x0, x1 in segs:
    m = mask[:, x0:x1]
    ys = np.where(m.any(axis=1))[0]
    top, bot = ys[0], ys[-1]
    capx = np.where(m[top:top + 12].any(axis=0))[0]
    cx = x0 + (capx[0] + capx[-1]) / 2
    # 몸통 지름: 아래쪽 60% 구간 각 행의 폭 최댓값 중 중앙 기준 대칭폭
    widths = []
    for y in range(int(top + (bot - top) * .45), bot):
        xs = np.where(m[y])[0]
        if len(xs): widths.append(min(cx - (x0 + xs[0]), (x0 + xs[-1]) - cx) * 2)
    info.append(dict(x0=x0, x1=x1, top=top, bot=bot, cx=cx, d=max(widths)))
D = float(np.median([i["d"] for i in info]))
print("diam", [round(i["d"]) for i in info], "median", D)
CW, CH, CCX, CCY, CR = 120, 153, 60, 93, 60
k = CR / (D / 2)
old = Image.open(OLD).convert("RGBA")
n_old = old.width // CW
sheet = Image.new("RGBA", (CW * (n_old + 7), CH), (0, 0, 0, 0))
sheet.paste(old, (0, 0))
src = Image.fromarray(rgba, "RGBA")
for i, inf in enumerate(info):
    cy = inf["bot"] - D / 2
    # 원본에서 칸에 해당하는 영역
    sx0, sy0 = inf["cx"] - CCX / k, cy - CCY / k
    crop = src.crop((round(sx0), round(sy0), round(sx0 + CW / k), round(sy0 + CH / k))).resize((CW, CH), Image.LANCZOS)
    sheet.alpha_composite(crop, ((n_old + i) * CW, 0))
sheet.save(OUT, "WEBP", quality=88, method=6)
pv = Image.new("RGBA", sheet.size, (20, 50, 32, 255)); pv.alpha_composite(sheet)
pv = pv.resize((pv.width * 2, pv.height * 2), Image.NEAREST); pv.convert("RGB").save(PREV)
print("sheet", sheet.size)
