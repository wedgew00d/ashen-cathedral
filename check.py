from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.add_init_script('window.__check={}; window.noDraw=true; window.requestAnimationFrame=f=>window.tick=f')
 page.goto(Path('Ashen-Cathedral-v042.html').resolve().as_uri())
 assert page.evaluate("window.__check.x===-.24 && __check.z===9.92 && __check.yaw===0 && __check.pitch===-.058 && __check.moving===0 && __check.third"),"Initial view"
 def step(n=1):
  return page.evaluate('n=>{window.tt=window.tt||performance.now()+100;for(let i=0;i<n;i++)tick(tt+=100);return __check}',n)
 for key,expected in [(None,3),('ShiftLeft',6),('ShiftRight',6)]:
  page.keyboard.press('r')
  page.keyboard.down('w')
  if key: page.keyboard.down(key)
  delta=9.92-step(10)['z']
  print(key,delta,flush=True)
  assert abs(delta-expected)<.001
  if key: page.keyboard.up(key)
  page.keyboard.up('w')
 page.keyboard.press('r')
 page.keyboard.down('ShiftLeft')
 page.keyboard.down('ShiftRight')
 page.keyboard.up('ShiftLeft')
 page.keyboard.down('w')
 assert abs(step(10)['z']-3.92)<.001
 page.keyboard.up('ShiftRight')
 assert abs(step(10)['z']-.92)<.001
 page.keyboard.up('w')
 page.keyboard.press('r')
 page.keyboard.down('w')
 assert step(120)['z']==-13.22
 page.keyboard.up('w')
 page.keyboard.down('d')
 assert step(40)['x']==5.14
 page.keyboard.up('d')
 page.keyboard.press('r')
 assert step()['z']==9.92
 # Approach the rear wall, then turn back toward the exit.
 page.keyboard.down('s')
 close=step(19)
 assert close['arm']<.67 and close['shown']==0
 page.keyboard.up('s')
 page.keyboard.down('w')
 assert step(16)['arm']>3.18
 page.keyboard.up('w')
 page.keyboard.press('7')
 for key,angle in [('7',58),('8',42),('9',39),('v',51)]:
  page.keyboard.press(key)
  status=step()
  assert status['third'] and status['fov']==angle and status['shown']==1
 page.keyboard.press('9')
 step()
 page.keyboard.down('w')
 moved=step(9)
 assert moved['fov']==58 and moved['cycle']>0
 page.keyboard.press('t')
 fixed=step()
 assert fixed==step(8)
 page.keyboard.press('ArrowRight')
 page.keyboard.down('ArrowRight')
 orb=step(2)
 page.keyboard.up('ArrowRight')
 assert orb['yaw']!=fixed['yaw'] and orb['cycle']==fixed['cycle']
 page.keyboard.up('w')
 page.keyboard.press('t')
 page.keyboard.press('c')
 assert step()['third']==False
 page.keyboard.press('c')
 assert step()['third']==True
 page.keyboard.press('1')
 assert step()['z']==12.7
 for num in ['2','3','4','5','6']:
  page.keyboard.press(num)
  before=step()
  page.keyboard.press('j')
  assert page.locator('#detail').inner_text().endswith('OFF') and step()==before
  page.keyboard.press('j')
  assert page.locator('#detail').inner_text().endswith('ON') and step()==before
 page.keyboard.press('r')
 for key in ['l','b','p']:
  page.keyboard.press(key)
  assert 'OFF' in page.locator('#'+dict(l='vol',b='age',p='water')[key]).inner_text()
  page.keyboard.press(key)
 page.mouse.move(123,88)
 page.mouse.down()
 page.mouse.move(230,103)
 page.mouse.up()
 camera=step()
 assert abs(camera['yaw'])>.2
 page.keyboard.press('r')
 page.keyboard.down('ShiftRight')
 page.keyboard.down('w')
 page.evaluate("window.dispatchEvent(new Event('blur'))")
 assert step(10)['z']==12.7
 page.keyboard.up('ShiftRight')
 page.keyboard.up('w')
 page.keyboard.press('t')
 step()
 fixed=page.evaluate("fixtureTime")
 page.keyboard.press('5'); step(10)
 assert page.evaluate("fixtureTime")==fixed
 page.keyboard.press('t')
 step(6)
 assert page.evaluate("fixtureTime")!=fixed
 page.keyboard.press('r')
 page.evaluate("document.querySelector('#menu').click()")
 assert page.locator('#panel').is_visible()
 page.evaluate("let el=document.querySelector('#lens');el.value=45;el.dispatchEvent(new Event('input'))")
 assert step()['fov']==45
 page.evaluate("""document.querySelector('[data-shot="6"]').click()""")
 assert step()['fov']==71
 assert page.locator('#panel').is_hidden()
 page.keyboard.press('r')
 page.keyboard.press('7')
 page.evaluate("document.querySelector('#q').click();document.querySelector('#sound').click()")
 assert step()['quality']==2
 dev=page.context.new_cdp_session(page)
 for typ,x,y in [('touchStart',108,310),('touchMove',108,272)]:
  dev.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y}]})
 page.wait_for_timeout(100)
 assert abs(step(5)['z']-8.42)<.001
 dev.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':108,'y':251}]})
 page.wait_for_timeout(100)
 assert abs(step(5)['z']-5.42)<.001
 dev.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 page.evaluate("noDraw=false;tick(tt+=100)")
 page.screenshot(path='mobile.png',timeout=150000)
 with page.expect_download() as down:
  page.evaluate("document.querySelector('#save').click()")
 assert down.value.path().read_bytes()[:8]==bytes.fromhex("89504e470d0a1a0a")
 assert not errors,errors
 print('PASS')
 b.close()
