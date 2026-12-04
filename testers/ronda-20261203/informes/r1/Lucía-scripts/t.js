const {chromium}=require('playwright');
(async()=>{
 for(let i=0;i<2;i++){
 const c=await chromium.launchPersistentContext('/tmp/ixn-perfiles/r1-Lucía',{viewport:{width:360,height:740}});
 const p=c.pages()[0]||await c.newPage(); await p.goto('http://127.0.0.1:8099'); await p.waitForTimeout(2500);
 console.log(i,await p.evaluate(()=>{const had=localStorage.getItem('zz');localStorage.setItem('zz','1');return had+'|'+Object.keys(localStorage)}));
 await p.waitForTimeout(2000);await c.close();}
})();
