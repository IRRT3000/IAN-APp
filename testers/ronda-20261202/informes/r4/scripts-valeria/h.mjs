import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
export const SHOT='/home/user/IAN-APp/testers/ronda-20261202/informes/r4/Valeria-r4-capturas';
export let aiCalls=0; export const gate={open:false};
export async function open(d,h,mi,{ai=true}={}){
  const ctx=await chromium.launchPersistentContext('/tmp/ixn-perfiles/r4-valeria',{viewport:{width:412,height:915}});
  const page=ctx.pages()[0]||await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERROR',e.message));
  page.on('request',r=>{ if(r.url().includes('generativelanguage')) { aiCalls++; console.log('>>> LLAMADA IA #'+aiCalls); } });
  if(!ai) await ctx.route('https://generativelanguage.googleapis.com/**', r=>r.abort());
  if(ai==='gated') await ctx.route('https://generativelanguage.googleapis.com/**', r=>{ if(gate.open){ console.log('>>> IA REAL'); return r.continue(); } return r.abort(); });
  await page.clock.install({time:new Date(2026,11,d,h,mi)});
  await page.goto('http://127.0.0.1:8099');
  await page.waitForTimeout(3000);
  return {ctx,page};
}
export async function text(page){ return (await page.locator('body').innerText()).replace(/\n{2,}/g,'\n'); }
export async function ls(page){ return await page.evaluate(()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/key|clave|api|gemini/i.test(k)) continue; o[k]=localStorage.getItem(k);}return o;}); }
export async function inputs(page){console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+(/AIza/.test(e.value)?'***':e.value))));}
export async function btns(page){console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=switch],[role=radio],[role=tab]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean).join(' || ')));}
export async function c(page,t,opt={}){await page.getByText(t,{exact:true}).last().click({timeout:6000});await page.waitForTimeout(opt.w??800);}
export async function typ(page,label,v){const e=page.getByLabel(label,{exact:true}).last();await e.click();await page.waitForTimeout(300);await e.press('Control+a');await e.press('Backspace');await e.type(v,{delay:30});await page.waitForTimeout(300);}
export async function shot(page,n){await page.screenshot({path:SHOT+'/'+n+'.png'});}
