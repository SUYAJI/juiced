# Cuts the handwriting and drawings out of the lunchbox photos.
# Each region is perspective-rectified, then the yellow fabric is keyed out:
# brightness is corrected to the 3D fabric color and a feathered ink mask
# keeps the original marker pixels. Run from the project root:
#   python3 tools/extract_lunchbox_decals.py
import cv2, numpy as np
P2 = cv2.imread('assets-src/lunchbox/photos/lunchbox-my-mom-end.jpg')
P3 = cv2.imread('assets-src/lunchbox/photos/lunchbox-this-is-me-end.jpg')
P4 = cv2.imread('assets-src/lunchbox/photos/lunchbox-front-skyler.jpg')
S = 4/3
REF = np.array([16, 150, 214], np.float32)  # BGR of the 3D fabric albedo (#d69610)

def quad(img, pts, w, h):
    src = np.float32([[x*S, y*S] for x, y in pts]); dst = np.float32([[0,0],[w,0],[w,h],[0,h]])
    return cv2.warpPerspective(img, cv2.getPerspectiveTransform(src, dst), (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

def decal(img, t=24, grow=4, feather=9, k=61, keep_bright=None, erase=(), gain=1.0, white_b=40):
    f = img.astype(np.float32)
    bg = np.dstack([cv2.medianBlur(img[:,:,c], k) for c in range(3)]).astype(np.float32)
    B,G,R = [f[:,:,i] for i in range(3)]; bB,bG,bR = [bg[:,:,i] for i in range(3)]
    dark = np.maximum(bR-R, bG-G)                 # most inks darken red/green
    blue = (B-bB) - 0.5*np.maximum(R-bR, 0)       # purple/blue/white raise blue
    m = np.maximum(dark, blue*1.2)
    mask = (m > t).astype(np.uint8)
    # whites (eyes, teeth) only inside given boxes
    if keep_bright:
        lum = f.mean(2); blum = bg.mean(2)
        white = ((lum - blum) > 35) & ((B - bB) > white_b)
        wm = np.zeros_like(mask)
        for (x0,y0,x1,y1) in keep_bright: wm[y0:y1, x0:x1] = 1
        mask |= (white & (wm > 0)).astype(np.uint8)
    # specular glints on marker are brighter than the fabric itself: drop
    # them (except inside keep_bright boxes, where whites are drawn)
    lumv = f.mean(2); blumv = bg.mean(2)
    glint = (lumv > blumv + 18).astype(np.uint8)
    if keep_bright:
        for (x0,y0,x1,y1) in keep_bright: glint[y0:y1, x0:x1] = glint[y0:y1, x0:x1] & ((B[y0:y1, x0:x1] - bB[y0:y1, x0:x1]) < 40)
    mask[glint > 0] = 0
    for poly in erase:
        cv2.fillPoly(mask, [np.int32(poly)], 0)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2,2), np.uint8))
    mask = cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*grow+1, 2*grow+1)))
    a = cv2.GaussianBlur(mask.astype(np.float32), (2*feather+1, 2*feather+1), 0)
    a = np.clip(a*1.6, 0, 1)
    # brightness-only correction keeps marker hues; fabric pixels are then
    # pulled toward the 3D fabric color so feathered edges don't halo
    lum = lambda x: 0.114*x[...,0] + 0.587*x[...,1] + 0.299*x[...,2]
    s = (lum(REF[None,None,:]) / np.maximum(lum(bg), 1))[..., None] * gain
    ink = np.clip(m / 55.0, 0, 1)[..., None]
    col = f * s + (REF - bg * s) * (1 - ink)
    col = np.clip(col, 0, 255)
    hsv = cv2.cvtColor(col.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * (1 + 0.4 * ink[..., 0]), 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * (1 + 0.18 * ink[..., 0]), 0, 255)
    col = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    return np.dstack([col, a*255]).astype(np.uint8)

out = {}
r = quad(P2, [(487,612),(512,262),(722,262),(700,600)], 900, 720)
out['back-skys-lunch-box'] = decal(r, t=26, erase=[[(780,560),(900,560),(900,720),(780,720)]])
r = quad(P2, [(150,590),(520,600),(510,850),(140,830)], 900, 600)
out['end-my-mom-97'] = decal(r, t=26, keep_bright=[(60,150,560,560)],
    erase=[[(0,0),(900,0),(900,95),(0,95)], [(560,0),(900,0),(900,190),(560,110)], [(0,470),(120,470),(120,600),(0,600)], [(860,0),(900,0),(900,600),(860,600)]])
r = quad(P3, [(170,480),(620,480),(620,650),(170,650)], 1000, 380)
out['end-this-is-me'] = decal(r, t=14, grow=6, feather=11, k=81, keep_bright=[(700,60,1000,340)])
for k, v in out.items():
    cv2.imwrite(f'assets-src/lunchbox/decals/{k}.png', v)
print('ok')

# Front of the upper section: the blue splat flowers, red/white dots and
# black squiggles, from the top of the dome down to the zipper. The name
# written across the middle is left out: everything in its box goes except
# the teal flowers and dots.
r = quad(P4, [(0,300),(800,296),(792,652),(0,688)], 1600, 540)
front = decal(r, t=26, grow=3, feather=5, k=61, keep_bright=[(0,120,1600,540)], white_b=85,
              erase=[[(0,0),(1600,0),(1600,22),(0,22)],               # dome edge
                     [(0,0),(600,0),(600,135),(0,165)],               # glare and handle base, left
                     [(1040,0),(1600,0),(1600,175),(1040,140)],       # handle webbing, right
                     [(1480,440),(1600,420),(1600,540),(1460,540)]])  # glare, bottom right
hsv = cv2.cvtColor(front[..., :3], cv2.COLOR_BGR2HSV).astype(np.int32)
on = front[..., 3] > 40
teal = (on & (hsv[..., 0] >= 84) & (hsv[..., 0] <= 102) & (hsv[..., 1] > 50)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(teal, 8)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] < 60: teal[lab == i] = 0
keep = cv2.dilate(teal, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
keep &= ~((hsv[..., 0] >= 103) & (hsv[..., 0] <= 135))  # letter paint next to a dot
name = np.zeros(front.shape[:2], np.uint8)
cv2.fillPoly(name, [np.int32([(195,128),(1272,128),(1278,418),(195,418)])], 1)
front[(name > 0) & ~keep, 3] = 0
cv2.imwrite('assets-src/lunchbox/decals/front-doodles.png', front)

# Where the name was, spread copies of the painted flowers, dots and
# squiggles from the rest of the front so the dome stays evenly decorated.
def mark(img, box):
    x, y, w, h = box
    crop = img[y:y+h, x:x+w].copy()
    m = cv2.dilate((crop[..., 3] > 40).astype(np.uint8), np.ones((7, 7), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    crop[lab != keep, 3] = 0
    return crop

def stamp(dst, src, cx, cy, angle, scale, flip=False):
    if flip: src = src[:, ::-1]
    h, w = src.shape[:2]
    size = int(max(w, h) * scale * 1.5) + 4
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, scale)
    M[:, 2] += (size / 2 - w / 2, size / 2 - h / 2)
    a = src[..., 3:4].astype(np.float32) / 255
    col = cv2.warpAffine(src[..., :3].astype(np.float32) * a, M, (size, size), flags=cv2.INTER_CUBIC)
    al = cv2.warpAffine(a[..., 0], M, (size, size), flags=cv2.INTER_CUBIC)[..., None]
    al = np.clip(al, 0, 1)
    col = col / np.maximum(al, 1e-4)
    x0, y0 = int(cx - size / 2), int(cy - size / 2)
    reg = dst[y0:y0+size, x0:x0+size].astype(np.float32)
    ra = reg[..., 3:4] / 255
    out_a = al + ra * (1 - al)
    out_c = (col * al + reg[..., :3] * ra * (1 - al)) / np.maximum(out_a, 1e-4)
    dst[y0:y0+size, x0:x0+size] = np.dstack([np.clip(out_c, 0, 255), out_a * 255]).astype(np.uint8)

src = front.copy()
flower_big, flower_left, flower_right = mark(src, (628, 372, 146, 110)), mark(src, (50, 247, 148, 101)), mark(src, (1308, 207, 144, 111))
flower_mid, flower_top, flower_low = mark(src, (405, 369, 75, 63)), mark(src, (953, 78, 97, 80)), mark(src, (1311, 420, 87, 56))
dot, squiggle, squiggle2, squiggle3 = mark(src, (234, 334, 42, 42)), mark(src, (83, 165, 81, 67)), mark(src, (1388, 342, 90, 57)), mark(src, (361, 465, 47, 55))
bead = mark(src, (699, 42, 53, 37))
for s, x, y, ang, sc, fl in [
    (flower_mid, 330, 212, 20, 1.3, False),
    (flower_big, 562, 222, -15, 0.85, False),
    (flower_top, 792, 300, 40, 1.1, True),
    (flower_left, 1062, 258, 160, 0.8, False),
    (flower_low, 1236, 182, -30, 1.0, True),
    (squiggle, 452, 152, 10, 0.9, False),
    (squiggle2, 922, 332, -20, 0.8, False),
    (squiggle3, 1132, 398, 35, 0.9, True),
    (bead, 862, 162, 70, 0.9, False),
    (dot, 432, 300, 0, 0.9, False),
    (dot, 672, 302, 90, 0.8, False),
    (dot, 1010, 372, 45, 0.85, False),
]:
    stamp(front, s, x, y, ang, sc, fl)
cv2.imwrite('assets-src/lunchbox/decals/front-doodles.png', front)
