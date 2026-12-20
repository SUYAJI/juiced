# Renders the made-up outdoor brand logo stitched on the front pocket, in
# the spot where the real bag had its maker's script. Black thread, a satin
# stitch sheen, and a slight raise. Needs the Allison script font (SIL OFL,
# from the @fontsource/allison package, converted to .ttf):
#   python3 tools/make_front_logo.py path/to/allison.ttf
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

PX_PER_CM = 1280 / 24.0  # the front panel's bake resolution
WIDTH_CM = 5.6
SS = 4  # supersampling

font = ImageFont.truetype(sys.argv[1], 150 * SS)
text = 'Ollie Strand'
x0, y0, x1, y1 = font.getbbox(text, stroke_width=3 * SS)
pad = 24 * SS
w, h = x1 - x0 + 2 * pad, y1 - y0 + 2 * pad
mask = Image.new('L', (w, h), 0)
ImageDraw.Draw(mask).text((pad - x0, pad - y0), text, font=font, fill=255,
                          stroke_width=3 * SS, stroke_fill=255)

scale = WIDTH_CM * PX_PER_CM / w
tw, th = round(w * scale), round(h * scale)
m = np.asarray(mask.resize((tw, th), Image.LANCZOS)).astype(np.float32) / 255

# thread: near-black with a fine diagonal satin sheen
yy, xx = np.mgrid[0:th, 0:tw].astype(np.float32)
sheen = 0.5 + 0.5 * np.sin((xx + yy * 0.55) * 2.2)
thread = np.array([28, 27, 31], np.float32) + (sheen * 22)[..., None]
# lit from above: lighten the top edges of strokes, darken the bottom
edge = cv2.GaussianBlur(m, (0, 0), 1.0)
gy = np.gradient(edge, axis=0)
thread += np.clip(gy * 90, -20, 26)[..., None]

# a soft shadow on the fabric below and to the right of the stitching
shadow = cv2.GaussianBlur(np.roll(np.roll(m, 1, 0), 1, 1), (0, 0), 1.2) * 0.45
alpha = np.maximum(m, shadow)
rgb = np.where(m[..., None] > 0.02, thread, np.array([60, 40, 6], np.float32))
out = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('assets-src/lunchbox/decals/front-logo.png')
print(tw, th)
