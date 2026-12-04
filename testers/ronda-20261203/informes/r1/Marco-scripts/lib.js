const { chromium } = require('playwright');
const C='/home/user/IAN-APp/testers/ronda-20261203/informes/r1/Marco-capturas/';
async function open(D,H,M){
  const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r1-Marco',{viewport:{width:412,height:915},colorScheme:'dark'});
  await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  const page = context.pages()[0]||await context.newPage();
  await page.clock.install({time:new Date(2026,11,D,H,M)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(2500);
  return {context,page};
}
const shot=(page,n)=>page.screenshot({path:C+n+'.png'});
module.exports={open,shot,C};
