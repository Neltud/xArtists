"""Regenerate the public X Dimension marks from the approved vector.
Run from apps/frontend with Python 3, Pillow and DejaVu Sans.
"""
from pathlib import Path
from argparse import ArgumentParser
import hashlib
import json
import re
from PIL import Image, ImageColor, ImageDraw, ImageFont

parser = ArgumentParser(description=__doc__)
parser.add_argument("--og-only", action="store_true", help="Regenerate sharing art and its integrity stamp without changing the existing logos and icons")
args = parser.parse_args()

root = Path(__file__).resolve().parents[1] / "public"
source = (root / "brands/xartists-dimension.svg").read_text()
mark = re.search(r'<svg[^>]*>(.*)</svg>', source, re.S)[1].strip()
ink = "#100b19"
app = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">'
       f'<path fill="{ink}" d="M0 0h192v192H0z"/>'
       f'<g transform="translate(16 41)">{mark}</g></svg>\n')
if not args.og_only:
    for name in ("brands/xartists-dimension-app.svg", "icons/app-icon.svg", "favicon.svg"):
        (root / name).write_text(app)


def draw_mark(canvas, x, y, scale):
    def pairs(d):
        parts = re.findall(r"[MHLZ]|\d+", d)
        coords, prev_y, i = [], 0, 0
        while i < len(parts) and parts[i] != "Z":
            if parts[i] == "H":
                px, py = float(parts[i+1]), prev_y
                i += 2
            else:
                assert parts[i] in "ML", "Unsupported vector command"
                px, py = map(float,parts[i+1:i+3])
                i += 3
            coords.append((x + px * scale, y + py * scale))
            prev_y = py
        return coords
    for d, color, opacity in re.findall(r'<path d="([^"]+)" fill="([^"]+)"(?: fill-opacity="([^"]+)")?/>', mark):
        layer = Image.new("RGBA", canvas.size)
        ImageDraw.Draw(layer).polygon(pairs(d), fill=(*ImageColor.getrgb(color), round(float(opacity or 1)*255)))
        canvas.alpha_composite(layer)


def png(pic, path, size):
    pic.convert("RGB").resize(size,Image.Resampling.LANCZOS).save(root/path,optimize=True)


if not args.og_only:
    for size,path in [(180,"icons/apple-touch-icon.png"),(192,"icons/icon-192.png"),
                      (512,"icons/icon-512.png")]:
        icon=Image.new("RGBA",(1536,1536),ink)
        draw_mark(icon,128,328,8)
        png(icon,path,(size,size))
    (root/"xartists-logo.png").write_bytes((root/"icons/icon-512.png").read_bytes())

social=Image.new("RGBA",(2400,1260),ink)
draw=ImageDraw.Draw(social)
draw.rectangle((1400,0,2399,1259),fill="#191127")
for box in [(60,60,1140,570),(736,108,1104,522)]:
    draw.rectangle(tuple(v*2 for v in box),outline="#4a356a",width=4)
draw.line((1400,120,1400,1140),fill="#4a356a",width=4)
for line in [(736,108,1104,522),(1104,108,736,522)]:
    draw.line(tuple(v*2 for v in line),fill="#7859a7",width=4)
draw.ellipse((1538,328,2142,932),fill=ink,outline="#7b59af",width=4)
draw.rectangle((216,428,332,436),fill="#c6a5ff")
for x,y,text,size,fill in [
    (104,182,"X DIMENSION",24,"#d3c4e5"),
    (104,323,"xArtists",78,"#f8f2ff"),
    (108,384,"Explore. Crée. Construis.",31,"#f8f2ff"),
    (108,484,"ART · DAPP · JEU",25,"#d3c4e5"),
]:
    draw.text((x*2,y*2),text,fill=fill,font=ImageFont.truetype("DejaVuSans.ttf",size*2),anchor="ls")
draw_mark(social,1520,410,4)
png(social,"og-image.png",(1200,630))


names = ["brands/xartists-dimension.svg", "brands/xartists-dimension-app.svg",
         "favicon.svg", "icons/app-icon.svg", "icons/apple-touch-icon.png",
         "icons/icon-192.png", "icons/icon-512.png", "xartists-logo.png", "og-image.png"]
stamp = {name: hashlib.sha256((root/name).read_bytes()).hexdigest() for name in names}
(root/"brands/x-dimension-integrity.json").write_text(json.dumps(stamp, indent=2)+"\n")
