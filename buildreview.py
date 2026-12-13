from pathlib import Path
import subprocess,base64,re,json
read=lambda x:Path(x).read_text()
stage=read('studio.js').split('const C=')[1].split('const curve=')[0]
stage='const C='+stage.replace('hero=createKnight(U)','hero=factory(U)').replace('U.a=', 'U.origin={value:new T.Vector2()};U.a=').replace('vec2 size;', 'vec2 size,origin;').replace('gl_FragCoord.xy-.5','gl_FragCoord.xy-origin-.5').replace('vec3(.38,.19,.07)*exp(-radius*4.)','vec3(.266,.205,.167)*exp(-radius*3.55)').replace('vec3(.34,.15,.048)','vec3(.11,.082,.063)').replace('c*=.27+.73*exp(-2.15*radius);','c*=.51+.49*exp(-2.15*radius);')
js=read('review.js').replace('/* STUDIO */',stage)
code=subprocess.check_output(['node_modules/.bin/esbuild','--bundle','--minify','--loader=js'],input=js.encode()).decode()
target='data:image/webp;base64,'+base64.b64encode(Path('design.webp').read_bytes()).decode()
shell=read('review.head').replace('__DESIGN__',target)
s=read('plates.html')
shell+='<textarea id=plateData hidden>'+s+'</textarea><script>/*'+read('node_modules/three/LICENSE')+'*/'+code+'</script></html>'
Path('Ashen-Cathedral-v042-Atelier.html').write_text(shell)
