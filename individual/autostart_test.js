'use strict';
const assert=require('assert'), fs=require('fs'), os=require('os'), path=require('path'), vm=require('vm');
const root=path.resolve(__dirname,'..');
const spec=JSON.parse(fs.readFileSync(path.join(root,'apps/rb_apex/app.json'),'utf8'));
const runtime=fs.readFileSync(path.join(root,'kit/runtime/mgu.js'),'utf8');
const match=runtime.match(/class Settings[\s\S]*?\n}\n/);assert(match);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'apex035-'));
const log={info(){},warn(){},error(){}};
try {
 const {Settings}=new Function('fs','path','DATA_DIR','log',match[0]+'\nreturn {Settings};')(fs,path,dir,log);
 fs.writeFileSync(path.join(dir,'settings.json'),JSON.stringify({autoStart:false,hudLayout:'individual',demo:'off'}));
 let settings=new Settings(spec.settings);assert.equal(settings.get('autoStart'),true);assert.equal(settings.get('hudLayout'),'individual');assert.equal(settings.get('demo'),'off');
 settings.set('autoStart',false);settings=new Settings(spec.settings);assert.equal(settings.get('autoStart'),false);assert.equal(settings.get('hudLayout'),'individual');
 console.log('PASS existing settings migrate once, selected theme retained and later user opt-out respected');
 let captured,starts=0,pages=0;class Hud{start(){starts++;}stop(){}}class Page{start(){pages++;}}
 const code=fs.readFileSync(path.join(root,'apps/rb_apex/main.js'),'utf8');
 vm.runInNewContext(code,{require:id=>id==='./kit/mgu'?{run:x=>{captured=x;}}:id==='./hud'?Hud:id==='./page'?Page:require(id), process:{once(){}}});
 const bg={settings:{get:()=>true},log,spec};const engine=captured.background(bg);assert(engine instanceof Hud);assert.equal(starts,1);captured.start({...bg,background:engine});assert.equal(starts,1);assert.equal(pages,1);
 assert.equal(captured.background({...bg,settings:{get:()=>false}}),null);
 console.log('PASS background startup, foreground reuses the same engine, opt-out stays off');
} finally {fs.rmSync(dir,{recursive:true,force:true});}
