"""Pack all 291 artist-authorized original scans as bounded WEBP portrait atlas tiles.
Usage: python scripts/pack-genesis-roster.py ORIGINAL_DIR DEST_DIR"""
import base64,io,json,sys
from pathlib import Path
from PIL import Image,ImageOps
s,d=map(Path,sys.argv[1:]);d.mkdir(parents=True,exist_ok=True)
files=sorted(s.glob('xArtists*.png'));assert [p.name for p in files]==[f'xArtists{i:04}.png' for i in range(1,292)]
tile=144;rows=7;cols=7
for page in range(6):
 canvas=Image.new('RGB',(cols*tile,rows*tile),'#f1efed')
 for i,p in enumerate(files[49*page:49*(page+1)]):
  im=Image.open(p).convert('RGB');im.thumbnail((tile,tile),Image.Resampling.LANCZOS)
  x=(i%cols)*tile+(tile-im.width)//2;y=(i//cols)*tile+(tile-im.height)//2;canvas.paste(im,(x,y))
 dst=io.BytesIO();canvas.save(dst,format='WEBP',quality=78)
 data=base64.b64encode(dst.getvalue()).decode()
 (d/f'roster-{page+1}.mjs').write_text('// Original authorized xArtists artwork thumbnails.\nexport default '+json.dumps(data)+';\n')
 print(page+1,len(data))
