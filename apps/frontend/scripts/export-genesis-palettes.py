"""Generate local clothing accent palettes from the existing authorized roster atlas.
Source artwork is not changed. No claim is made about skin tone or exact sculpting."""
import re,base64,io,json,colorsys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]
rows=[]
for page in range(1,7):
 f=(root/f'public/game/art/genesis-npc/roster-{page}.mjs').read_text()
 im=Image.open(io.BytesIO(base64.b64decode(re.search(r'export default "([^"]+)"',f).group(1)))).convert('RGB')
 for i in range(49):
  if len(rows)>=291:break
  pix=im.crop((i%7*144,i//7*144,(i%7+1)*144,(i//7+1)*144)).resize((36,36)).getdata()
  groups={}
  for r,g,b in pix:
   h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
   if s<.20 or v<.20:continue
   k=int(h*16)%16;weight=s*s*(.35+.65*v)
   acc=groups.setdefault(k,[0,0,0,0]);acc[0]+=weight;acc[1]+=r*weight;acc[2]+=g*weight;acc[3]+=b*weight
  if groups:
   w,r,g,b=max(groups.values(),key=lambda x:x[0]);c=[r/w/255,g/w/255,b/w/255];c=[round(.16+.65*x,3) for x in c]
  else:c=[.52,.49,.43]
  rows.append(c)
assert len(rows)==291
(root/'public/game/city-genesis-palettes.mjs').write_text('// Accent palettes sampled from the 291 author-authorized roster portraits; clothing inspiration, not face reconstruction.\nexport const portraitPalettes=Object.freeze('+json.dumps(rows,separators=(',',':'))+'.map(Object.freeze));\n')
