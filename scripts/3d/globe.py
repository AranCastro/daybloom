"""Renders the desk clock's Earth: 18 views of the globe by day and by night, 20 degrees apart, centred on 15 N.

Usage: python3 globe.py <texture folder> <out folder>
The textures are NASA's public-domain Blue Marble and Black Marble (Visible Earth), as shipped in the npm package
three-globe (example/img: earth-blue-marble.jpg, earth-night.jpg, earth-topology.png). Needs numpy and Pillow.
Orthographic projection on a sphere; lib/earth.ts uses the same projection to place the terminator and the cities.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
SIZE, SS, LAT, R = 720, 2, 15.0, 0.94  # R: the globe's radius as a share of half the picture; the rest is air


def load(name, mode, blur=0):
    im = Image.open(os.path.join(src, name)).convert(mode)
    im = im.resize((4096, 2048), Image.LANCZOS)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(im, np.float32) / 255


day, night, topo = load('earth-blue-marble.jpg', 'RGB'), load('earth-night.jpg', 'RGB'), load('earth-topology.png', 'L', 1.2)
# The city lights are the warm part of Black Marble (its blue land and sea are left out), thickened so they survive at this size.
warm = np.clip((night[..., 0] - 0.55 * night[..., 2] - 0.05) * 3.2, 0, 1)
warm = Image.fromarray((warm * 255).astype(np.uint8), 'L')
halo = np.asarray(warm.filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
lamps = np.clip(np.asarray(warm.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255 + halo * 1.5, 0, 1)
gx = np.roll(topo, -2, 1) - np.roll(topo, 2, 1)
gy = np.roll(topo, 2, 0) - np.roll(topo, -2, 0)
relief = np.clip(1 - 3.2 * gx + 3.2 * gy, 0.55, 1.6)  # lit from the north-west, as maps are

n = SIZE * SS
g = (np.arange(n) + 0.5) / n * 2 - 1
X, Y = np.meshgrid(g / R, -g / R)
rr = np.sqrt(X * X + Y * Y)
on = rr < 1
Z = np.sqrt(np.clip(1 - rr * rr, 0, 1))
phi0 = np.radians(LAT)
lat = np.arcsin(np.clip(Y * np.cos(phi0) + Z * np.sin(phi0), -1, 1))
dlon = np.arctan2(X, Z * np.cos(phi0) - Y * np.sin(phi0))
edge = np.clip((1 - rr) * n * R / 2 + 0.5, 0, 1)
air = np.where(rr >= 1, np.exp(-(rr - 1) / 0.018), 0)


def sample(tex, lon0):
    u = ((np.degrees(dlon) + lon0 + 180) % 360) / 360 * tex.shape[1]
    v = (90 - np.degrees(lat)) / 180 * tex.shape[0]
    x0, y0 = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), 0, tex.shape[0] - 2)
    fx, fy = u - x0, v - y0
    if tex.ndim == 3:
        fx, fy = fx[..., None], fy[..., None]
    w = tex.shape[1]
    a = tex[y0, x0 % w] * (1 - fx) + tex[y0, (x0 + 1) % w] * fx
    b = tex[y0 + 1, x0 % w] * (1 - fx) + tex[y0 + 1, (x0 + 1) % w] * fx
    return a * (1 - fy) + b * fy


def save(rgb, glow, name):
    a = np.clip(edge + air * glow[3], 0, 1)
    col = np.where(on[..., None], rgb, np.array(glow[:3], np.float32))
    px = np.dstack([np.clip(col, 0, 1), a])
    px[..., :3] *= px[..., 3:]
    im = np.asarray(px).reshape(SIZE, SS, SIZE, SS, 4).mean((1, 3))
    im[..., :3] /= np.maximum(im[..., 3:], 1e-4)
    Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(out, name), 'WEBP', quality=80, alpha_quality=85, method=6)


os.makedirs(out, exist_ok=True)
rim = (1 - Z)[..., None] ** 2.6
soft = (0.62 + 0.42 * Z)[..., None]
sheen = np.exp(-((X + 0.42) ** 2 + (Y - 0.46) ** 2) / 0.11)[..., None]
for lon0 in range(0, 360, 20):
    d, lights, e = sample(day, lon0), sample(lamps, lon0)[..., None], sample(relief, lon0)[..., None]
    sea = np.clip((d[..., 2:] - d[..., :1]) * 5, 0, 1)
    lit = np.clip(d * 1.55 + 0.02, 0, 1) ** 0.86 * (e * (1 - sea) + sea)
    lit = lit + sea * np.array([0.0, 0.035, 0.085])
    lit = lit * soft + sheen * (0.1 + 0.16 * sea) + rim * np.array([0.32, 0.56, 0.9]) * 0.85
    save(lit, (0.45, 0.7, 1.0, 0.62), f'globe-day-{lon0}.webp')
    dark = np.array([0.02, 0.035, 0.085]) + np.clip(d * 1.5, 0, 1) * np.array([0.10, 0.14, 0.22]) * (e * (1 - sea) + sea * 0.6)
    dark = dark + lights * np.array([1.15, 0.82, 0.42]) + rim * np.array([0.08, 0.16, 0.36]) * 0.8
    save(dark * (0.5 + 0.5 * Z)[..., None], (0.16, 0.3, 0.62, 0.4), f'globe-night-{lon0}.webp')
