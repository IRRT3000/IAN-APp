import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
const context = await chromium.launchPersistentContext('/tmp/ixn-perfiles/r3-nico', { viewport:{width:412,height:915} });
await context.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
const page = context.pages()[0] || await context.newPage();
await page.clock.install({ time: new Date(2026,11,11,7,45) });
await context.setOffline(true);
try{ await page.goto('http://127.0.0.1:8099',{timeout:10000}); await page.waitForTimeout(2500); console.log((await page.evaluate(()=>document.body.innerText)).slice(0,300)); }catch(e){ console.log('GOTO OFFLINE ERROR:', e.message.split('\n')[0]); }
await page.screenshot({path:'/home/user/IAN-APp/testers/ronda-20261202/informes/r3/Nico-r3-capturas/tmp.png'});
await context.close();
