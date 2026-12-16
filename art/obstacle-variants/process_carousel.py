# -*- coding: utf-8 -*-
"""Подготовка спрайта карусели для NocturneCircus: обрезка, прозрачный фон, замеры."""
from PIL import Image
import numpy as np
from collections import deque

SRC = r"C:\Users\Дом\OneDrive\Desktop\ОПД\Препятствия-варианты\obstacle-carousel-03.png"
DST = r"C:\Users\Дом\OneDrive\Desktop\ОПД\NocturneCircus-v2\obstacle-carousel-03.png"

img = Image.open(SRC).convert("RGB")
a = np.asarray(img).astype(np.int16)
h, w, _ = a.shape
print("source:", w, "x", h)

# 1) маска «чёрный фон» — почти чёрные пиксели
near_black = (a.max(axis=2) < 12)

# 2) заливка от краёв: только ВНЕШНИЙ чёрный станет прозрачным, внутренние тени сохранятся
ext = np.zeros((h, w), dtype=bool)
q = deque()
for x in range(w):
    q.append((0, x)); q.append((h - 1, x))
for y in range(h):
    q.append((y, 0)); q.append((y, w - 1))
while q:
    y, x = q.popleft()
    if y < 0 or y >= h or x < 0 or x >= w or ext[y, x] or not near_black[y, x]:
        continue
    ext[y, x] = True
    q.extend(((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)))
print("exterior black px:", int(ext.sum()), " interior dark px kept:", int((near_black & ~ext).sum()))

# 3) альфа-канал: внешний чёрный → 0, остальное → 255
alpha = np.where(ext, 0, 255).astype(np.uint8)
rgba = np.dstack([a.astype(np.uint8), alpha])
im2 = Image.fromarray(rgba, "RGBA")

# 4) обрезка по видимому содержимому
ys, xs = np.where(alpha > 0)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
im2 = im2.crop((x0, y0, x1, y1))
W, H = im2.size
print("cropped:", W, "x", H, " bbox:", (x0, y0, x1, y1))

# 5) замер площадки: профиль заполнения строк (доля непрозрачных пикселей по ширине)
al = np.asarray(im2.split()[-1])
print("\nrow fill profile (fraction of width opaque), bottom half:")
for fy in np.arange(0.50, 1.001, 0.025):
    y = int(round(fy * (H - 1)))
    row = al[y] > 24
    print(f"  y={fy:.3f}  fill={row.mean():.2f}")

im2.save(DST)
print("\nsaved:", DST)
