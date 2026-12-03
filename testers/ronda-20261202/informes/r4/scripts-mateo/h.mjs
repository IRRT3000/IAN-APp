import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import fs from 'fs';
export const SHOT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/Mateo-r4-capturas';
const CNT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/scripts-mateo/aicount.txt';
export function aiCount(){ try{return +fs.readFileSync(CNT,'utf8')}catch{return 0} }
export async function open(d,h,mi,{ai=false}={}){
  const ctx=await chromium.launchPersistentContext('/tmp/ixn-perfiles/r4-mateo',{viewport:{width:412,height:915}});
  const page=ctx.pages()[0]||await ctx.newPage();
  page.setDefaultTimeout(7000);
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await ctx.route('https://generativelanguage.googleapis.com/**', r=>{
    if(!ai){ console.log('>>> IA BLOQUEADA'); return r.abort(); }
    const n=aiCount()+1; fs.writeFileSync(CNT,String(n)); console.log('>>> LLAMADA IA #'+n); return r.continue();
  });
  await page.clock.install({time:new Date(2026,11,d,h,mi)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(3000);
  return {ctx,page};
}
export async function text(page){ return (await page.locator('body').innerText()).replace(/\n{2,}/g,'\n'); }
export async function ls(page){ return await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);}return o;}); }
export async function inputs(page){return await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+(/AIza/.test(e.value)||/clave|key/i.test((e.getAttribute('aria-label')||'')+e.placeholder)?'***':e.value)));}
export async function btns(page){return await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=tab],[role=checkbox]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean));}
export async function c(page,t,opt={}){const l=(t instanceof RegExp)?page.getByText(t):page.getByText(t,{exact:true}); await l.nth(opt.nth??-1).click({timeout:6000}); await page.waitForTimeout(opt.w??900);}
export async function lab(page,t,opt={}){await page.getByLabel(t,{exact:true}).nth(opt.nth??-1).click({timeout:6000}); await page.waitForTimeout(opt.w??900);}
export async function typ(page,label,v){const e=page.getByLabel(label,{exact:true}).last();await e.click();await page.waitForTimeout(300);await e.press('Control+a');await e.press('Backspace');await e.type(String(v),{delay:30});await page.waitForTimeout(300);}
export async function typp(page,ph,v){const e=page.getByPlaceholder(ph,{exact:true}).last();await e.click();await page.waitForTimeout(300);await e.press('Control+a');await e.press('Backspace');await e.type(String(v),{delay:30});await page.waitForTimeout(300);}
export async function shot(page,n){await page.screenshot({path:SHOT+'/'+n+'.png'});}
