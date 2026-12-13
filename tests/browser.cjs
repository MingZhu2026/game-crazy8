const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
try{
for(const [width,height] of [[1366,768],[375,667],[320,568]]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e));p.setDefaultTimeout(3000);
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8348/');
 const click=id=>p.locator('[data-id="'+id+'"]').first().click();
 const fit=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 await fit();
 await click('less');await click('less');
 await click('options');await p.fill('#seed','try1');await click('save');
 await click('deal');await fit();
 await click('hint');await click('close');
 await click('play-33');await click('close');
 await click('play-33');await click('declare-3');
 await click('moves');assert.match(await p.locator('dialog').innerText(),/Diamonds/);await click('close');
 await click('menu');await click('home');
 await click('options');await p.selectOption('select[data-p="0"]','Medium');await click('save');
 await click('deal');await click('fast');await click('home');
 await p.reload();await click('history');await click('replay-0');
 await click('next');await click('prev');await click('private');await click('close');await fit();
 assert.deepEqual(errors,[]);
 console.log('Browser checks passed',width,height);
 await p.close();
}
}finally{await b.close()}
})();
