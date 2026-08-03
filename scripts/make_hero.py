"""Create a feathered, transparent-edged hero version of the Keisha logo so it
blends into the dark setup page instead of sitting in a hard rectangle."""
from PIL import Image, ImageDraw, ImageFilter

SRC = "web/assets/keisha-logo.png"
OUT = "web/assets/keisha-logo-hero.png"

im = Image.open(SRC).convert("RGBA")
w, h = im.size  # 1672 x 941

# Elliptical alpha centered on the wordmark + tagline; feathered via blur.
mask = Image.new("L", (w, h), 0)
d = ImageDraw.Draw(mask)
# bbox tuned to the text area, trimming the reflective floor at the bottom.
d.ellipse([90, 95, 1585, 735], fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(95))

# Extra vertical fade so the bottom floor is fully gone and the top empties out.
fade = Image.new("L", (w, h), 255)
fpx = fade.load()
for y in range(h):
    v = 255
    if y < 60:                      # fade in from the very top
        v = int(255 * y / 60)
    if y > 720:                     # hard fade out over the floor region
        v = max(0, int(255 * (820 - y) / 100))
    for x in range(w):
        fpx[x, y] = v
# Combine the two masks (multiply).
from PIL import ImageChops
alpha = ImageChops.multiply(mask, fade)

im.putalpha(alpha)

# Crop to the non-transparent bounding box to trim wasted transparent margins.
bbox = alpha.getbbox()
im = im.crop(bbox)
im.save(OUT)
print("wrote", OUT, im.size)
