"""Record the knight on a neutral stage with the exact rig used in the cathedral."""
from pathlib import Path
import os,time,base64,subprocess
from playwright.sync_api import sync_playwright
fps=24
Path("frames").mkdir(exist_ok=True)
js=subprocess.check_output(['node_modules/.bin/esbuild','studio.js','--bundle','--minify']).decode()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROME","/tmp/chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':960,'height':540})
 page.on('console',lambda e:print(e.text[:1024]) if e.type=='error' else None)
 page.on('pageerror',lambda e:print(e))
 page.add_script_tag(content=js)
 t=time.time()
 for i in range(fps*8):
  buf=page.evaluate('p=>take(...p)',[i,fps])
  Path(f'frames/{i:03d}.jpg').write_bytes(base64.b64decode(buf))
  if i%12==0:print(i,round(time.time()-t,2))
 b.close()
subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(fps),'-i','frames/%03d.jpg','-vcodec','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','Ashen-Cathedral-v042-Motion.mp4'],check=True)
