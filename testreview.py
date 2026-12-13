from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':1240,'height':888})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.add_init_script('window.requestAnimationFrame=f=>window.frameFunc=f;window.now=100;')
 page.goto(Path('Ashen-Cathedral-v042-Atelier.html').resolve().as_uri(),timeout=120000)
 def btn(sel,i):page.evaluate('([s,i])=>document.querySelectorAll("#"+s+" button")[i].click()',[sel,i])
 def step(n=1):
  page.evaluate('n=>{for(let i=0;i<n;i++)frameFunc(now+=60)}',n)
  assert not errors,errors
 def save(fname):
  page.screenshot(path=fname+'.png',timeout=90000)
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert not errors,errors
  print('PASS',fname)
 step()
 save('reviewwide')
 if 'preview' in sys.argv: b.close();quit()
 btn('views',4);step();save('close')
 btn('tabs',1);btn('motion',2);btn('views',2);step(5);save('solorun')
 btn('views',5);step(2);btn('motion',3);btn('views',5)
 assert page.locator('#stop').text_content()=='再開'
 btn('tabs',2);assert page.evaluate('design.complete&&design.naturalWidth>0')
 btn('tabs',3)
 for key in '897v':
  f=page.frame_locator('#shots')
  f.locator('#views button').nth('897v'.index(key)).click()
  f.locator('#modes button').nth(0).click()
  f.locator('#stage img').nth(1).wait_for()
  f.locator('#stage img').nth(1).evaluate('(e)=>e.decode()')
  bar=f.locator('#stage').bounding_box()
  page.mouse.move(bar['x']+bar['width']*.5,bar['y']+50)
  page.mouse.down()
  page.mouse.move(bar['x']+bar['width']*.27,bar['y']+60)
  page.mouse.up()
  assert abs(float(f.locator('#split').input_value())-27)<.2
  if key=='8':save('scenes')
  for i in [1,2]:
   f.locator('#modes button').nth(i).click()
   f.locator('#stage img').first.evaluate('(e)=>e.decode()')
   assert f.locator('img').count()==1
 page.set_viewport_size({'width':390,'height':844})
 btn('tabs',0);btn('views',0);btn('motion',0);step(3);save('mobileviewer')
 page.mouse.move(184,221);page.mouse.down();page.mouse.move(270,216);page.mouse.up()
 page.mouse.wheel(0,-650);page.wait_for_timeout(140);step()
 assert int(page.locator('#zoom').input_value())>0
 page.set_viewport_size({'width':844,'height':390})
 btn('views',3);step();save('landscape')
 print('All checks passed.')
 b.close()
