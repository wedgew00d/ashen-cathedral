"""Capture the actual WebGL scene at controlled times with the UI hidden."""
import os,sys
from playwright.sync_api import sync_playwright
from pathlib import Path
Path('proof').mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 w=int(os.getenv('WIDTH',1440));page=b.new_page(viewport={'width':w,'height':round(w*9/16)})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.add_init_script('window.requestAnimationFrame=f=>window.tick=f;window.__check={};window.noDraw=true')
 page.goto(Path('Ashen-Cathedral-v042.html').resolve().as_uri(),timeout=90000)
 assert page.evaluate("window.__check.x===-.24 && __check.z===9.92 && __check.yaw===0 && __check.pitch===-.058 && __check.moving===0 && __check.third"),"Initial view"
 page.keyboard.press('h')
 for key in sys.argv[1:] or ['7','8','9','v','1','5','6','2','3','4']:
  page.keyboard.press(key)
  page.evaluate('noDraw=false;tick(9000)')
  page.screenshot(path='proof/shot'+key+'.png',timeout=160000)
  print('captured',key)
  assert not errors,errors
 b.close()
