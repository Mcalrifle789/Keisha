"""Crisp, full-brightness logo: crop the empty top and the reflective floor from
the original art, keep full color (no darkening mask). Framing/rounding is done in CSS."""
from PIL import Image

im = Image.open("web/assets/keisha-logo.png").convert("RGB")
w, h = im.size  # 1672 x 941
# trim ~5% empty top and the reflective floor (~ bottom 15%)
im = im.crop((0, 46, w, 800))
im.save("web/assets/keisha-logo-clean.png")
print("wrote keisha-logo-clean.png", im.size)
