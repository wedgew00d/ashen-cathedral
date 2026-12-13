from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':480,'height':270})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.add_init_script('window.__check={}')
 page.goto(Path('Ashen-Cathedral-v042.html').resolve().as_uri(),timeout=90000)
 assert page.evaluate("window.__check.x===-.24 && __check.z===9.92 && __check.yaw===0 && __check.pitch===-.058 && __check.moving===0 && __check.third"),"Initial view"
 page.keyboard.press('q')
 page.keyboard.down('ShiftRight')
 page.keyboard.down('w')
 page.wait_for_function('window.__check.z<9.88',timeout=90000)
 page.keyboard.up('w')
 page.keyboard.up('ShiftRight')
 print(page.evaluate('window.__check'))
 assert not errors,errors
 print('PASS')
 b.close()
