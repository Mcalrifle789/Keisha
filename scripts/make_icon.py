"""Make a square app icon (keisha.ico) from the 'K' of the logo."""
from PIL import Image

im = Image.open("web/assets/keisha-logo.png").convert("RGB")
# square crop around the capital K
box = (110, 130, 560, 580)
im = im.crop(box)
side = min(im.size)
im = im.crop((0, 0, side, side)).resize((256, 256), Image.LANCZOS)
im.save("web/assets/keisha.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("wrote web/assets/keisha.ico")
